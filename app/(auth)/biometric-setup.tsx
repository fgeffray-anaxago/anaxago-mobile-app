// ============================================================
// Anaxago Mobile — Biometric Setup Screen
// ============================================================

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useAuth } from '@/src/providers/auth.provider';
import { brand, spacing, fontSize, fontWeight, radius } from '@/src/constants/theme';
import { i18n } from '@/src/i18n';

export default function BiometricSetupScreen() {
  const styles = makeStyles();
  const router = useRouter();
  const { enableBiometric } = useAuth();

  const handleEnable = async () => {
    const success = await enableBiometric();
    if (success) {
      router.replace('/(tabs)' as any);
    }
  };

  const handleSkip = () => {
    router.replace('/(tabs)' as any);
  };

  return (
    <View style={styles.container}>
      <MaterialIcons name="fingerprint" size={64} color={brand.primary} style={{ marginBottom: spacing['2xl'] }} />
      <Text style={styles.title}>{i18n.t('auth.biometricTitle')}</Text>
      <Text style={styles.subtitle}>
        {i18n.t('auth.biometricSubtitle')}
      </Text>

      <TouchableOpacity style={styles.primaryButton} onPress={handleEnable}>
        <Text style={styles.primaryButtonText}>{i18n.t('common.activate')}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
        <Text style={styles.skipButtonText}>{i18n.t('common.later')}</Text>
      </TouchableOpacity>
    </View>
  );
}

const makeStyles = () => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing['2xl'],
  },
  title: {
    fontSize: fontSize['2xl'],
    fontWeight: fontWeight.bold,
    color: brand.primary,
    marginBottom: spacing.md,
  },
  subtitle: {
    fontSize: fontSize.md,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: spacing['3xl'],
    lineHeight: 22,
  },
  primaryButton: {
    backgroundColor: brand.primary,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing['5xl'],
    borderRadius: radius.md,
    marginBottom: spacing.lg,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  skipButton: {
    padding: spacing.md,
  },
  skipButtonText: {
    color: '#9CA3AF',
    fontSize: fontSize.md,
  },
});
