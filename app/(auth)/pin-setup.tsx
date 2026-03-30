// ============================================================
// Anaxago Mobile — PIN Setup / Login Screen
// Dual mode: "login" (quick auth) vs "setup" (first-time PIN creation)
// ============================================================

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useAuth } from '@/src/providers/auth.provider';
import { brand, spacing, fontSize, fontWeight } from '@/src/constants/theme';
import { i18n } from '@/src/i18n';

const PIN_LENGTH = 4;

type Mode = 'login' | 'setup';
type SetupStep = 'enter' | 'confirm';

export default function PinScreen() {
  const styles = makeStyles();
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();
  const mode: Mode = params.mode === 'setup' ? 'setup' : 'login';

  const { loginWithPin, setPin: savePin } = useAuth();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Setup mode state
  const [setupStep, setSetupStep] = useState<SetupStep>('enter');
  const [firstPin, setFirstPin] = useState('');

  const title =
    mode === 'setup'
      ? setupStep === 'enter'
        ? i18n.t('auth.pinSetupEnter')
        : i18n.t('auth.pinSetupConfirm')
      : i18n.t('auth.pinTitle');

  const handleDigit = async (digit: string) => {
    if (pin.length >= PIN_LENGTH) return;

    const newPin = pin + digit;
    setPin(newPin);

    if (newPin.length === PIN_LENGTH) {
      if (mode === 'login') {
        await handleLogin(newPin);
      } else {
        await handleSetup(newPin);
      }
    } else {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleLogin = async (enteredPin: string) => {
    try {
      setError(null);
      await loginWithPin(enteredPin);
    } catch (e: any) {
      const msg = e?.message?.includes('expired')
        ? i18n.t('auth.sessionExpired')
        : i18n.t('auth.pinError');
      setError(msg);
      setPin('');
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const handleSetup = async (enteredPin: string) => {
    if (setupStep === 'enter') {
      // Save first entry, ask to confirm
      setFirstPin(enteredPin);
      setPin('');
      setSetupStep('confirm');
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else {
      // Confirm step — check match
      if (enteredPin === firstPin) {
        await savePin(enteredPin);
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.back();
      } else {
        setError(i18n.t('auth.pinMismatch'));
        setPin('');
        setFirstPin('');
        setSetupStep('enter');
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    }
  };

  const handleDelete = () => {
    setPin((p) => p.slice(0, -1));
    if (error) setError(null);
  };

  const handleBackToLogin = () => {
    router.replace('/(auth)/login');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>

      {mode === 'setup' && (
        <Text style={styles.subtitle}>
          {setupStep === 'enter'
            ? i18n.t('auth.pinSetupHint')
            : i18n.t('auth.pinSetupConfirmHint')}
        </Text>
      )}

      {/* Dots */}
      <View style={styles.dotsRow}>
        {Array.from({ length: PIN_LENGTH }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i < pin.length ? styles.dotFilled : {},
              error ? styles.dotError : {},
            ]}
          />
        ))}
      </View>

      {error && <Text style={styles.error}>{error}</Text>}

      {/* Numpad */}
      <View style={styles.numpad}>
        {[
          ['1', '2', '3'],
          ['4', '5', '6'],
          ['7', '8', '9'],
          ['', '0', '⌫'],
        ].map((row, ri) => (
          <View key={ri} style={styles.numpadRow}>
            {row.map((key) => (
              <TouchableOpacity
                key={key || 'empty'}
                style={[styles.numpadKey, !key && styles.numpadKeyEmpty]}
                onPress={() => {
                  if (key === '⌫') handleDelete();
                  else if (key) handleDigit(key);
                }}
                disabled={!key}
              >
                <Text style={styles.numpadKeyText}>{key}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </View>

      {/* Back to login (only in login mode) */}
      {mode === 'login' && (
        <TouchableOpacity style={styles.backLink} onPress={handleBackToLogin}>
          <MaterialIcons name="arrow-back" size={16} color={brand.primaryLight} />
          <Text style={styles.backLinkText}>
            {i18n.t('auth.pinBackToLogin')}
          </Text>
        </TouchableOpacity>
      )}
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
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: brand.primary,
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: fontSize.sm,
    color: '#9CA3AF',
    marginBottom: spacing['2xl'],
    textAlign: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    gap: spacing.xl,
    marginBottom: spacing.xl,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: brand.primary,
  },
  dotFilled: {
    backgroundColor: brand.primary,
  },
  dotError: {
    borderColor: brand.error,
    backgroundColor: brand.error,
  },
  error: {
    color: brand.error,
    fontSize: fontSize.sm,
    marginBottom: spacing.lg,
  },
  numpad: {
    marginTop: spacing['2xl'],
    gap: spacing.lg,
  },
  numpadRow: {
    flexDirection: 'row',
    gap: spacing.xl,
  },
  numpadKey: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  numpadKeyEmpty: {
    backgroundColor: 'transparent',
  },
  numpadKeyText: {
    fontSize: fontSize['2xl'],
    fontWeight: fontWeight.semibold,
    color: brand.primary,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing['3xl'],
    gap: spacing.xs,
  },
  backLinkText: {
    fontSize: fontSize.md,
    color: brand.primaryLight,
    fontWeight: fontWeight.medium,
  },
});
