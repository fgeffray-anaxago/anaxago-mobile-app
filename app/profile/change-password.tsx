// ============================================================
// Anaxago Mobile — Change Password Screen (Bottom Sheet)
// ============================================================

import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import BottomSheet, { BottomSheetBackdrop, BottomSheetView, BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { brand, spacing, radius, fontSize, fontWeight, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import { useChangePassword } from '@/src/api/hooks';

export default function ChangePasswordScreen() {
  const styles = makeStyles();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = useColors();
  const bottomSheetRef = useRef<BottomSheet>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const changePasswordMutation = useChangePassword();

  const renderBackdrop = useCallback(
    (props: any) => (
      <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} pressBehavior="close" />
    ),
    [],
  );

  const handleSubmit = () => {
    if (!currentPassword || !newPassword) {
      Alert.alert(i18n.t('common.error'), i18n.t('security.allFieldsRequired'));
      return;
    }
    if (newPassword.length < 8) {
      Alert.alert(i18n.t('common.error'), i18n.t('security.passwordTooShort'));
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert(i18n.t('common.error'), i18n.t('security.passwordMismatch'));
      return;
    }

    changePasswordMutation.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          Alert.alert(i18n.t('common.success'), i18n.t('security.passwordChanged'));
          router.back();
        },
        onError: () => {
          Alert.alert(i18n.t('common.error'), i18n.t('security.passwordChangeFailed'));
        },
      },
    );
  };

  return (
    <BottomSheet
      ref={bottomSheetRef}
      enableDynamicSizing
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      onClose={() => router.back()}
      backgroundStyle={{ backgroundColor: colors.backgroundCard }}
      handleIndicatorStyle={{ backgroundColor: colors.textTertiary }}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
    >
      <BottomSheetView style={styles.content}>
        <Text style={[styles.title, { color: colors.text }]}>
          {i18n.t('security.changePassword')}
        </Text>

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
            {i18n.t('security.currentPasswordLabel')}
          </Text>
          <BottomSheetTextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            secureTextEntry
            value={currentPassword}
            onChangeText={setCurrentPassword}
            autoComplete="current-password"
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
            {i18n.t('security.newPasswordLabel')}
          </Text>
          <BottomSheetTextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            secureTextEntry
            value={newPassword}
            onChangeText={setNewPassword}
            autoComplete="new-password"
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
            {i18n.t('security.confirmPasswordLabel')}
          </Text>
          <BottomSheetTextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            secureTextEntry
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            autoComplete="new-password"
          />
        </View>

        <TouchableOpacity
          style={[styles.submitButton, changePasswordMutation.isPending && { opacity: 0.6 }]}
          onPress={handleSubmit}
          disabled={changePasswordMutation.isPending}
        >
          {changePasswordMutation.isPending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>{i18n.t('common.confirm')}</Text>
          )}
        </TouchableOpacity>
      </BottomSheetView>
    </BottomSheet>
  );
}

const makeStyles = () => StyleSheet.create({
  content: {
    padding: spacing.lg,
    paddingBottom: spacing['3xl'],
  },
  title: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.xl,
    textAlign: 'center',
  },
  fieldGroup: { marginBottom: spacing.lg },
  fieldLabel: { fontSize: fontSize.sm, fontWeight: fontWeight.medium, marginBottom: spacing.xs },
  input: {
    fontSize: fontSize.md,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  submitButton: {
    backgroundColor: brand.primary,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  submitButtonText: { color: '#fff', fontSize: fontSize.md, fontWeight: fontWeight.semibold },
});
