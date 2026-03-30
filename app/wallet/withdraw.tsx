// ============================================================
// Anaxago Mobile — Withdraw Screen (Bottom Sheet)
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
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import BottomSheet, { BottomSheetBackdrop, BottomSheetView, BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { brand, spacing, radius, fontSize, fontWeight, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import { useLinkedAccounts, useWalletData, usePayOut, useBankAccounts } from '@/src/api/hooks';

export default function WithdrawScreen() {
  const styles = makeStyles();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = useColors();
  const bottomSheetRef = useRef<BottomSheet>(null);
  const [amount, setAmount] = useState('');

  const { data: accounts } = useLinkedAccounts();
  const primaryAccount = Array.isArray(accounts) ? accounts[0] : (accounts as any)?.['hydra:member']?.[0];
  const linkedAccountId = primaryAccount?.id ? String(primaryAccount.id) : '';

  const { data: wallet } = useWalletData(linkedAccountId);
  const { data: bankAccounts } = useBankAccounts();
  const payOut = usePayOut(linkedAccountId);

  const balance = (wallet as any)?.balance ?? 0;
  const primaryBank = Array.isArray(bankAccounts) ? bankAccounts[0] : (bankAccounts as any)?.['hydra:member']?.[0];

  const renderBackdrop = useCallback(
    (props: any) => (
      <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} pressBehavior="close" />
    ),
    [],
  );

  const handleWithdraw = () => {
    const numAmount = parseFloat(amount.replace(/\s/g, '').replace(',', '.'));
    if (isNaN(numAmount) || numAmount < 10) {
      Alert.alert(i18n.t('common.error'), i18n.t('wallet.withdrawMinError'));
      return;
    }
    if (numAmount > balance) {
      Alert.alert(i18n.t('common.error'), i18n.t('wallet.withdrawMaxError'));
      return;
    }
    if (!primaryBank?.id) {
      Alert.alert(i18n.t('common.error'), i18n.t('wallet.noLinkedAccount'));
      return;
    }

    Alert.alert(
      i18n.t('wallet.withdrawConfirm'),
      `${numAmount.toLocaleString('fr-FR')} €`,
      [
        { text: i18n.t('common.cancel'), style: 'cancel' },
        {
          text: i18n.t('wallet.withdrawConfirm'),
          onPress: () => {
            payOut.mutate(
              { amount: numAmount, bankAccountId: String(primaryBank.id) },
              {
                onSuccess: () => {
                  Alert.alert(i18n.t('common.success'), i18n.t('wallet.withdrawSuccess'));
                  router.back();
                },
                onError: () => {
                  Alert.alert(i18n.t('common.error'), i18n.t('wallet.withdrawError'));
                },
              },
            );
          },
        },
      ],
    );
  };

  return (
    <BottomSheet
      ref={bottomSheetRef}
      enableDynamicSizing
      enablePanDownToClose
      onClose={() => router.back()}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.backgroundCard }}
      handleIndicatorStyle={{ backgroundColor: 'rgba(128,128,128,0.4)' }}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
    >
      <BottomSheetView style={styles.content}>
        {/* Title */}
        <Text style={[styles.title, { color: colors.text }]}>{i18n.t('wallet.withdrawTitle')}</Text>

        <Text style={[styles.desc, { color: colors.textSecondary }]}>
          {i18n.t('wallet.withdrawDesc')}
        </Text>

        <Text style={[styles.available, { color: colors.textTertiary }]}>
          {i18n.t('wallet.withdrawAvailable', { amount: balance.toLocaleString('fr-FR', { minimumFractionDigits: 2 }) })}
        </Text>

        {/* Amount input */}
        <View style={[styles.inputRow, { backgroundColor: colors.background }]}>
          <BottomSheetTextInput
            style={[styles.input, { color: colors.text }]}
            value={amount}
            onChangeText={setAmount}
            placeholder=""
            keyboardType="numeric"
            returnKeyType="done"
          />
          <Text style={[styles.currency, { color: colors.textSecondary }]}>€</Text>
        </View>

        {/* CTA */}
        <TouchableOpacity
          style={[styles.ctaButton, payOut.isPending && { opacity: 0.6 }]}
          onPress={handleWithdraw}
          disabled={payOut.isPending}
        >
          {payOut.isPending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.ctaText}>{i18n.t('wallet.withdrawConfirm')}</Text>
          )}
        </TouchableOpacity>
      </BottomSheetView>
    </BottomSheet>
  );
}

const makeStyles = () => StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  title: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginBottom: spacing.xs },
  desc: { fontSize: fontSize.sm, lineHeight: 20, marginBottom: spacing.sm },
  available: { fontSize: fontSize.md, fontWeight: fontWeight.medium, marginBottom: spacing.lg },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.lg,
  },
  input: { flex: 1, fontSize: fontSize['2xl'], fontWeight: fontWeight.bold },
  currency: { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold, marginLeft: spacing.sm },
  ctaButton: {
    backgroundColor: brand.accent,
    padding: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  ctaText: { color: '#fff', fontSize: fontSize.lg, fontWeight: fontWeight.bold },
});
