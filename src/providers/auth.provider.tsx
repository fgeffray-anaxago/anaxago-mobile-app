// ============================================================
// Anaxago Mobile — Auth Context
// Adapted for Lexik JWT (no refresh token, TTL 3h)
// ============================================================

import React, { createContext, useCallback, useContext, useEffect, useReducer } from 'react';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import { config } from '@/src/config/env';
import { tokenStore } from '@/src/auth/token.store';
import { api, API_ROUTES } from '@/src/api/client';
import type { AuthMethod, User } from '@/src/types';

// --- State ---
interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  authMethod: AuthMethod | null;
  biometricAvailable: boolean;
  biometricEnabled: boolean;
  pinEnabled: boolean;
}

type AuthAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'LOGIN_SUCCESS'; payload: { user?: User; method: AuthMethod } }
  | { type: 'SET_USER'; payload: User }
  | { type: 'LOGOUT' }
  | { type: 'SET_BIOMETRIC'; payload: { available: boolean; enabled: boolean } }
  | { type: 'SET_PIN_ENABLED'; payload: boolean }
  | { type: 'INIT_DONE'; payload: Partial<AuthState> };

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'LOGIN_SUCCESS':
      return {
        ...state,
        isAuthenticated: true,
        isLoading: false,
        authMethod: action.payload.method,
        user: action.payload.user ?? state.user,
      };
    case 'SET_USER':
      return { ...state, user: action.payload };
    case 'LOGOUT':
      return { ...state, user: null, isAuthenticated: false, authMethod: null, isLoading: false };
    case 'SET_BIOMETRIC':
      return { ...state, biometricAvailable: action.payload.available, biometricEnabled: action.payload.enabled };
    case 'SET_PIN_ENABLED':
      return { ...state, pinEnabled: action.payload };
    case 'INIT_DONE':
      return { ...state, ...action.payload, isLoading: false };
    default:
      return state;
  }
}

// --- Context ---
interface AuthContextValue extends AuthState {
  loginWithCredentials: (email: string, password: string) => Promise<void>;
  requestMagicCode: (email: string) => Promise<void>;
  verifyMagicCode: (email: string, code: string) => Promise<void>;
  loginWithBiometric: () => Promise<void>;
  loginWithPin: (pin: string) => Promise<void>;
  logout: () => Promise<void>;
  enableBiometric: () => Promise<boolean>;
  disableBiometric: () => Promise<void>;
  setPin: (pin: string) => Promise<void>;
  removePin: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// --- Provider ---
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, {
    user: null,
    isAuthenticated: false,
    isLoading: true,
    authMethod: null,
    biometricAvailable: false,
    biometricEnabled: false,
    pinEnabled: false,
  });

  // Bootstrap on mount
  useEffect(() => {
    (async () => {
      try {
        // Check biometric
        const compatible = await LocalAuthentication.hasHardwareAsync();
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        const bioEnabled = await SecureStore.getItemAsync(config.BIOMETRIC_ENABLED_KEY);
        const pinStored = await SecureStore.getItemAsync(config.PIN_STORAGE_KEY);

        const biometricAvailable = compatible && enrolled;

        // Try restore session (JWT still valid?)
        const restored = await tokenStore.restoreTokens();
        let isAuthenticated = false;
        let user: User | null = null;

        if (restored && tokenStore.isTokenValid()) {
          isAuthenticated = true;
          try {
            user = await api.get<User>(API_ROUTES.ME);
          } catch {
            // JWT rejected by server — session invalid
            isAuthenticated = false;
            await tokenStore.clearTokens();
          }
        }

        dispatch({
          type: 'INIT_DONE',
          payload: {
            isAuthenticated,
            user,
            biometricAvailable,
            biometricEnabled: bioEnabled === 'true',
            pinEnabled: !!pinStored,
          },
        });
      } catch (error) {
        console.warn('Auth init failed:', error);
        dispatch({ type: 'INIT_DONE', payload: { isAuthenticated: false } });
      }
    })();
  }, []);

  // --- Actions ---

  const loginWithCredentials = useCallback(async (email: string, password: string) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      // Lexik JWT returns { token: "..." }
      const response = await api.post<{ token: string }>(
        API_ROUTES.LOGIN,
        { username: email, password },
        { public: true },
      );
      await tokenStore.setToken(response.token);
      const user = await api.get<User>(API_ROUTES.ME).catch(() => null);
      dispatch({ type: 'LOGIN_SUCCESS', payload: { user: user ?? undefined, method: 'credentials' } });
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false });
      throw error;
    }
  }, []);

  const requestMagicCode = useCallback(async (email: string) => {
    await api.post(API_ROUTES.MAGIC_CODE_REQUEST, { email }, { public: true });
  }, []);

  const verifyMagicCode = useCallback(async (email: string, code: string) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    const response = await api.post<{ token: string }>(
      API_ROUTES.MAGIC_CODE_VERIFY, { email, code }, { public: true },
    );
    await tokenStore.setToken(response.token);
    const user = await api.get<User>(API_ROUTES.ME).catch(() => null);
    dispatch({ type: 'LOGIN_SUCCESS', payload: { user: user ?? undefined, method: 'magic_code' } });
  }, []);

  const loginWithBiometric = useCallback(async () => {
    if (!state.biometricAvailable || !state.biometricEnabled) {
      throw new Error('Biometric not available');
    }
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Connectez-vous à Anaxago',
      cancelLabel: 'Annuler',
      fallbackLabel: 'Utiliser le code PIN',
    });
    if (!result.success) throw new Error('Biometric failed');

    // Check if stored JWT is still valid
    const restored = await tokenStore.restoreTokens();
    if (!restored || !tokenStore.isTokenValid()) {
      throw new Error('Session expired — please log in again');
    }

    const user = await api.get<User>(API_ROUTES.ME).catch(() => null);
    dispatch({ type: 'LOGIN_SUCCESS', payload: { user: user ?? undefined, method: 'biometric' } });
  }, [state.biometricAvailable, state.biometricEnabled]);

  const loginWithPin = useCallback(async (pin: string) => {
    const storedPin = await SecureStore.getItemAsync(config.PIN_STORAGE_KEY);
    if (storedPin !== pin) throw new Error('Code PIN incorrect');

    // Check if stored JWT is still valid
    const restored = await tokenStore.restoreTokens();
    if (!restored || !tokenStore.isTokenValid()) {
      throw new Error('Session expired — please log in again');
    }

    const user = await api.get<User>(API_ROUTES.ME).catch(() => null);
    dispatch({ type: 'LOGIN_SUCCESS', payload: { user: user ?? undefined, method: 'pin' } });
  }, []);

  const logout = useCallback(async () => {
    api.post(API_ROUTES.LOGOUT).catch(() => {});
    await tokenStore.clearTokens();
    dispatch({ type: 'LOGOUT' });
  }, []);

  const enableBiometric = useCallback(async () => {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Activer la connexion biométrique',
      cancelLabel: 'Annuler',
    });
    if (result.success) {
      await SecureStore.setItemAsync(config.BIOMETRIC_ENABLED_KEY, 'true');
      dispatch({ type: 'SET_BIOMETRIC', payload: { available: true, enabled: true } });
      return true;
    }
    return false;
  }, []);

  const disableBiometric = useCallback(async () => {
    await SecureStore.deleteItemAsync(config.BIOMETRIC_ENABLED_KEY);
    dispatch({ type: 'SET_BIOMETRIC', payload: { available: state.biometricAvailable, enabled: false } });
  }, [state.biometricAvailable]);

  const setPin = useCallback(async (pin: string) => {
    await SecureStore.setItemAsync(config.PIN_STORAGE_KEY, pin);
    dispatch({ type: 'SET_PIN_ENABLED', payload: true });
  }, []);

  const removePin = useCallback(async () => {
    await SecureStore.deleteItemAsync(config.PIN_STORAGE_KEY);
    dispatch({ type: 'SET_PIN_ENABLED', payload: false });
  }, []);

  const value: AuthContextValue = {
    ...state,
    loginWithCredentials,
    requestMagicCode,
    verifyMagicCode,
    loginWithBiometric,
    loginWithPin,
    logout,
    enableBiometric,
    disableBiometric,
    setPin,
    removePin,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// --- Hook ---
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
