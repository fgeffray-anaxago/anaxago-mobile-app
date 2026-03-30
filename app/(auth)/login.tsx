// ============================================================
// Anaxago Mobile — Login Screen
// ============================================================

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useAuth } from '@/src/providers/auth.provider';
import { brand, spacing, radius, fontSize, fontWeight } from '@/src/constants/theme';
import { i18n } from '@/src/i18n';

export default function LoginScreen() {
  const styles = makeStyles();
  const router = useRouter();
  const {
    loginWithCredentials,
    loginWithBiometric,
    biometricAvailable,
    biometricEnabled,
    pinEnabled,
    isLoading,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showPasswordField, setShowPasswordField] = useState(false);

  // Auto-trigger biometric on mount if available
  useEffect(() => {
    if (biometricEnabled && biometricAvailable) {
      handleBiometricLogin();
    }
  }, [biometricEnabled, biometricAvailable]);

  const handleBiometricLogin = async () => {
    try {
      setError(null);
      await loginWithBiometric();
    } catch (e: any) {
      // Silently fail — user can use other methods
      console.log('Biometric login skipped');
    }
  };

  const handleEmailSubmit = () => {
    if (!email.trim()) return;
    setShowPasswordField(true);
  };

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) return;
    try {
      setError(null);
      await loginWithCredentials(email, password);
    } catch (e: any) {
      setError(i18n.t('auth.loginError'));
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const handleMagicCode = () => {
    if (!email.trim()) return;
    router.push({ pathname: '/(auth)/magic-code', params: { email } });
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.inner}>
        {/* Logo */}
        <View style={styles.logoContainer}>
          <Text style={styles.logoText}>ANAXAGO</Text>
          <Text style={styles.tagline}>{i18n.t('auth.tagline')}</Text>
        </View>

        {/* Biometric quick login */}
        {biometricEnabled && biometricAvailable && (
          <TouchableOpacity
            style={styles.biometricButton}
            onPress={handleBiometricLogin}
          >
            <MaterialIcons name="fingerprint" size={24} color="#fff" />
            <Text style={styles.biometricText}>{i18n.t('auth.loginBiometric')}</Text>
          </TouchableOpacity>
        )}

        {/* PIN quick login — always shown when PIN is enabled */}
        {pinEnabled && (
          <TouchableOpacity
            style={[
              styles.biometricButton,
              biometricEnabled && styles.pinSecondaryButton,
            ]}
            onPress={() => router.push({ pathname: '/(auth)/pin-setup', params: { mode: 'login' } } as any)}
          >
            <MaterialIcons name="dialpad" size={20} color={biometricEnabled ? brand.primary : '#fff'} />
            <Text
              style={[
                styles.biometricText,
                biometricEnabled && styles.pinSecondaryText,
              ]}
            >
              {i18n.t('auth.loginPin')}
            </Text>
          </TouchableOpacity>
        )}

        {/* Divider */}
        {(biometricEnabled || pinEnabled) && (
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>{i18n.t('common.or')}</Text>
            <View style={styles.dividerLine} />
          </View>
        )}

        {/* Email field */}
        <TextInput
          style={styles.input}
          placeholder={i18n.t('auth.emailPlaceholder')}
          placeholderTextColor="#9CA3AF"
          value={email}
          onChangeText={setEmail}
          onSubmitEditing={handleEmailSubmit}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          returnKeyType="next"
        />

        {/* Password field (shown after email) */}
        {showPasswordField && (
          <TextInput
            style={styles.input}
            placeholder={i18n.t('auth.passwordPlaceholder')}
            placeholderTextColor="#9CA3AF"
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={handleLogin}
            secureTextEntry
            autoComplete="password"
            returnKeyType="done"
          />
        )}

        {/* Error */}
        {error && <Text style={styles.error}>{error}</Text>}

        {/* Actions */}
        {!showPasswordField ? (
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleEmailSubmit}
            disabled={!email.trim()}
          >
            <Text style={styles.primaryButtonText}>{i18n.t('common.continue')}</Text>
          </TouchableOpacity>
        ) : (
          <>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleLogin}
              disabled={isLoading || !password.trim()}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryButtonText}>{i18n.t('auth.login')}</Text>
              )}
            </TouchableOpacity>

            {/* Magic code alternative */}
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={handleMagicCode}
            >
              <Text style={styles.secondaryButtonText}>
                {i18n.t('auth.magicCodeCta')}
              </Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  inner: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing['2xl'],
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: spacing['5xl'],
  },
  logoText: {
    fontSize: fontSize['3xl'],
    fontWeight: fontWeight.heavy,
    color: brand.primary,
    letterSpacing: 4,
  },
  tagline: {
    fontSize: fontSize.md,
    color: brand.primaryLight,
    marginTop: spacing.sm,
  },
  biometricButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: brand.primary,
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  biometricIcon: {
    fontSize: 24,
  },
  biometricText: {
    color: '#fff',
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
  pinSecondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: brand.primary,
  },
  pinSecondaryText: {
    color: brand.primary,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  dividerText: {
    paddingHorizontal: spacing.lg,
    color: '#9CA3AF',
    fontSize: fontSize.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    fontSize: fontSize.md,
    marginBottom: spacing.md,
    color: '#1A1A2E',
  },
  error: {
    color: brand.error,
    fontSize: fontSize.sm,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  primaryButton: {
    backgroundColor: brand.primary,
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  secondaryButton: {
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: brand.primaryLight,
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },
});
