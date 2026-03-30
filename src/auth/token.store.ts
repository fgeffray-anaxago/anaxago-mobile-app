// ============================================================
// Anaxago Mobile — Token Store (no dependencies)
// Breaks the cycle: auth.store ↔ api/client
// ============================================================

import * as SecureStore from 'expo-secure-store';

const JWT_KEY = 'anaxago_jwt';
const JWT_EXPIRY_KEY = 'anaxago_jwt_expiry';

export interface StoredTokens {
  accessToken: string;
}

/**
 * Minimal in-memory token holder.
 * No refresh token — Lexik JWT TTL is 3h.
 * When expired, user must re-authenticate.
 */
let currentToken: string | null = null;
let expiresAt: number | null = null;

export const tokenStore = {
  /** Get current access token (sync, from memory) */
  getAccessToken(): string | null {
    // Check if token is expired
    if (expiresAt && Date.now() >= expiresAt) {
      currentToken = null;
      expiresAt = null;
      return null;
    }
    return currentToken;
  },

  /** Check if token is valid and not expired */
  isTokenValid(): boolean {
    return !!currentToken && (!expiresAt || Date.now() < expiresAt);
  },

  /** Set token (in memory + persist). ttl in seconds (default 10800 = 3h) */
  async setToken(token: string, ttl: number = 10800): Promise<void> {
    currentToken = token;
    expiresAt = Date.now() + ttl * 1000;
    await SecureStore.setItemAsync(JWT_KEY, token);
    await SecureStore.setItemAsync(JWT_EXPIRY_KEY, String(expiresAt));
  },

  /** Clear tokens */
  async clearTokens(): Promise<void> {
    currentToken = null;
    expiresAt = null;
    await SecureStore.deleteItemAsync(JWT_KEY);
    await SecureStore.deleteItemAsync(JWT_EXPIRY_KEY);
  },

  /** Restore token from secure storage (app startup) */
  async restoreTokens(): Promise<StoredTokens | null> {
    const token = await SecureStore.getItemAsync(JWT_KEY);
    const expiry = await SecureStore.getItemAsync(JWT_EXPIRY_KEY);

    if (token && expiry) {
      const expiryTs = Number(expiry);
      if (Date.now() < expiryTs) {
        currentToken = token;
        expiresAt = expiryTs;
        return { accessToken: token };
      }
      // Token expired — clean up
      await this.clearTokens();
    }

    return null;
  },
};
