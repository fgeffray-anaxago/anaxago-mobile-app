// ============================================================
// Anaxago Mobile — Magic Code (Email OTP) Screen
// ============================================================

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/src/providers/auth.provider';
import { config } from '@/src/config/env';
import { brand, spacing, radius, fontSize, fontWeight } from '@/src/constants/theme';
import { i18n } from '@/src/i18n';

export default function MagicCodeScreen() {
  const styles = makeStyles();
  const { email } = useLocalSearchParams<{ email: string }>();
  const { requestMagicCode, verifyMagicCode, isLoading } = useAuth();

  const [code, setCode] = useState<string[]>(Array(config.MAGIC_CODE_LENGTH).fill(''));
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(config.MAGIC_CODE_TTL);
  const [codeSent, setCodeSent] = useState(false);

  const inputRefs = useRef<(TextInput | null)[]>([]);

  // Send code on mount
  useEffect(() => {
    if (email) {
      sendCode();
    }
  }, [email]);

  // Countdown timer
  useEffect(() => {
    if (!codeSent || countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((c) => c - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [codeSent, countdown]);

  const sendCode = async () => {
    try {
      await requestMagicCode(email!);
      setCodeSent(true);
      setCountdown(config.MAGIC_CODE_TTL);
    } catch (e) {
      setError(i18n.t('auth.magicCodeSendError'));
    }
  };

  const handleCodeChange = (value: string, index: number) => {
    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);

    // Auto-advance to next input
    if (value && index < config.MAGIC_CODE_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when complete
    if (newCode.every((c) => c.length === 1)) {
      handleSubmit(newCode.join(''));
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleSubmit = async (fullCode: string) => {
    try {
      setError(null);
      await verifyMagicCode(email!, fullCode);
    } catch (e: any) {
      setError(i18n.t('auth.magicCodeInvalid'));
      setCode(Array(config.MAGIC_CODE_LENGTH).fill(''));
      inputRefs.current[0]?.focus();
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const formatCountdown = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.inner}>
        <Text style={styles.title}>{i18n.t('auth.verificationTitle')}</Text>
        <Text style={styles.subtitle}>
          {i18n.t('auth.verificationSubtitle', { length: config.MAGIC_CODE_LENGTH })}{'\n'}
          <Text style={styles.email}>{email}</Text>
        </Text>

        {/* Code inputs */}
        <View style={styles.codeContainer}>
          {Array.from({ length: config.MAGIC_CODE_LENGTH }).map((_, i) => (
            <TextInput
              key={i}
              ref={(ref) => { inputRefs.current[i] = ref; }}
              style={[
                styles.codeInput,
                code[i] ? styles.codeInputFilled : null,
                error ? styles.codeInputError : null,
              ]}
              value={code[i]}
              onChangeText={(v) => handleCodeChange(v, i)}
              onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, i)}
              keyboardType="number-pad"
              maxLength={1}
              textAlign="center"
              autoFocus={i === 0}
            />
          ))}
        </View>

        {/* Error */}
        {error && <Text style={styles.error}>{error}</Text>}

        {/* Loading */}
        {isLoading && <ActivityIndicator color={brand.primary} style={{ marginTop: spacing.lg }} />}

        {/* Resend */}
        <View style={styles.resendContainer}>
          {countdown > 0 ? (
            <Text style={styles.countdownText}>
              {i18n.t('auth.resendIn', { time: formatCountdown(countdown) })}
            </Text>
          ) : (
            <TouchableOpacity onPress={sendCode}>
              <Text style={styles.resendText}>{i18n.t('auth.resend')}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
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
  title: {
    fontSize: fontSize['2xl'],
    fontWeight: fontWeight.bold,
    color: brand.primary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  subtitle: {
    fontSize: fontSize.md,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: spacing['3xl'],
    lineHeight: 22,
  },
  email: {
    fontWeight: fontWeight.semibold,
    color: '#1A1A2E',
  },
  codeContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  codeInput: {
    width: 48,
    height: 56,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: radius.md,
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: '#1A1A2E',
  },
  codeInputFilled: {
    borderColor: brand.primary,
  },
  codeInputError: {
    borderColor: brand.error,
  },
  error: {
    color: brand.error,
    fontSize: fontSize.sm,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  resendContainer: {
    alignItems: 'center',
    marginTop: spacing['2xl'],
  },
  countdownText: {
    color: '#9CA3AF',
    fontSize: fontSize.sm,
  },
  resendText: {
    color: brand.primaryLight,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
});
