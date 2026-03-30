// ============================================================
// Anaxago Mobile — Investment Checkout Screen
// ============================================================

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import { useCampaign, useLinkedAccounts, useCreateInvestment } from '@/src/api/hooks';
import type { LinkedAccount } from '@/src/types';

type Step = 'amount' | 'account' | 'review' | 'success';

export default function CheckoutScreen() {
  const styles = makeStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = useColors();

  const { data: campaign, isLoading: campaignLoading } = useCampaign(id ?? '');
  const { data: linkedAccountsRaw, isLoading: accountsLoading } = useLinkedAccounts();
  const createInvestmentMutation = useCreateInvestment();

  const linkedAccounts: LinkedAccount[] = useMemo(() => {
    if (!linkedAccountsRaw) return [];
    if (Array.isArray(linkedAccountsRaw)) return linkedAccountsRaw;
    return (linkedAccountsRaw as any)?.['hydra:member'] ?? [];
  }, [linkedAccountsRaw]);

  const [step, setStep] = useState<Step>('amount');
  const [amount, setAmount] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);

  const parsedAmount = parseFloat(amount.replace(/\s/g, '').replace(',', '.')) || 0;
  const minimumPledge = campaign?.minimumPledge ?? 1000;
  const isAmountValid = parsedAmount >= minimumPledge;
  const selectedAccount = linkedAccounts.find((a) => String(a.id) === selectedAccountId);
  const getBalance = (a: LinkedAccount): number => {
    if (a.walletBalance == null) return 0;
    return typeof a.walletBalance === 'number' ? a.walletBalance : (a.walletBalance as any).value ?? 0;
  };
  const hasEnoughBalance = selectedAccount ? getBalance(selectedAccount) >= parsedAmount : false;

  const isLoading = campaignLoading || accountsLoading;

  const handleConfirm = () => {
    if (!id || !selectedAccountId) return;

    createInvestmentMutation.mutate(
      { campaignId: id, linkedAccountId: selectedAccountId, amount: parsedAmount },
      {
        onSuccess: () => setStep('success'),
        onError: () => Alert.alert(i18n.t('common.error'), i18n.t('checkout.errorMessage')),
      },
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
        <ActivityIndicator size="large" color={brand.accent} style={{ marginTop: spacing['3xl'] }} />
      </SafeAreaView>
    );
  }

  // ---- Step: Success ----
  if (step === 'success') {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
        <View style={styles.successContainer}>
          <View style={[styles.successIcon, { backgroundColor: brand.success + '15' }]}>
            <MaterialIcons name="check-circle" size={64} color={brand.success} />
          </View>
          <Text style={[styles.successTitle, { color: colors.text }]}>
            {i18n.t('checkout.successTitle')}
          </Text>
          <Text style={[styles.successMessage, { color: colors.textSecondary }]}>
            {i18n.t('checkout.successMessage')}
          </Text>

          <View style={[styles.successCard, { backgroundColor: colors.backgroundCard }]}>
            <View style={styles.successRow}>
              <Text style={[styles.successLabel, { color: colors.textSecondary }]}>{i18n.t('checkout.project')}</Text>
              <Text style={[styles.successValue, { color: colors.text }]}>{campaign?.title ?? ''}</Text>
            </View>
            <View style={styles.successRow}>
              <Text style={[styles.successLabel, { color: colors.textSecondary }]}>{i18n.t('checkout.amount')}</Text>
              <Text style={[styles.successValue, { color: colors.text }]}>
                {parsedAmount.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.replace('/(tabs)' as any)}
          >
            <Text style={styles.primaryButtonText}>{i18n.t('checkout.backToHome')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      {/* Step Indicator */}
      <View style={styles.stepIndicator}>
        {(['amount', 'account', 'review'] as Step[]).map((s, i) => (
          <React.Fragment key={s}>
            {i > 0 && <View style={[styles.stepLine, step === s || step === 'review' && i < 2 ? { backgroundColor: brand.accent } : { backgroundColor: colors.border }]} />}
            <View style={[
              styles.stepDot,
              step === s && { backgroundColor: brand.accent, borderColor: brand.accent },
              (['amount', 'account', 'review'].indexOf(step) > i) && { backgroundColor: brand.accent, borderColor: brand.accent },
              step !== s && (['amount', 'account', 'review'].indexOf(step) <= i) && { borderColor: colors.border },
            ]}>
              {(['amount', 'account', 'review'].indexOf(step) > i) ? (
                <MaterialIcons name="check" size={12} color="#fff" />
              ) : (
                <Text style={[styles.stepNumber, step === s ? { color: '#fff' } : { color: colors.textTertiary }]}>
                  {i + 1}
                </Text>
              )}
            </View>
          </React.Fragment>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Campaign Summary */}
        <View style={[styles.campaignBanner, { backgroundColor: colors.backgroundCard }]}>
          <Text style={[styles.campaignTitle, { color: colors.text }]}>{campaign?.title ?? '—'}</Text>
          <View style={styles.campaignMeta}>
            {campaign?.financialSecurityType && (
              <View style={[styles.badge, { backgroundColor: brand.accent + '15' }]}>
                <Text style={[styles.badgeText, { color: brand.accent }]}>{campaign.financialSecurityType}</Text>
              </View>
            )}
            {campaign?.targetRate && (
              <Text style={[styles.campaignRate, { color: brand.success }]}>{campaign.targetRate}</Text>
            )}
          </View>
        </View>

        {/* ---- Step 1: Amount ---- */}
        {step === 'amount' && (
          <View style={[styles.stepCard, { backgroundColor: colors.backgroundCard }]}>
            <Text style={[styles.stepTitle, { color: colors.text }]}>{i18n.t('checkout.amountTitle')}</Text>
            <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
              {i18n.t('checkout.minimumAmount', { amount: minimumPledge.toLocaleString('fr-FR') })}
            </Text>

            <View style={[styles.amountInput, { borderColor: isAmountValid || !amount ? colors.border : brand.error }]}>
              <TextInput
                style={[styles.amountText, { color: colors.text }]}
                value={amount}
                onChangeText={setAmount}
                placeholder={minimumPledge.toLocaleString('fr-FR')}
                placeholderTextColor={colors.textTertiary}
                keyboardType="numeric"
                autoFocus
              />
              <Text style={[styles.amountCurrency, { color: colors.textSecondary }]}>€</Text>
            </View>

            {amount && !isAmountValid && (
              <Text style={styles.errorText}>
                {i18n.t('checkout.amountTooLow', { amount: minimumPledge.toLocaleString('fr-FR') })}
              </Text>
            )}

            {/* Quick Amount Chips */}
            <View style={styles.chipsRow}>
              {[1000, 2500, 5000, 10000].map((v) => (
                <TouchableOpacity
                  key={v}
                  style={[styles.chip, parsedAmount === v && { backgroundColor: brand.accent }, { borderColor: colors.border }]}
                  onPress={() => setAmount(String(v))}
                >
                  <Text style={[styles.chipText, parsedAmount === v ? { color: '#fff' } : { color: colors.text }]}>
                    {v.toLocaleString('fr-FR')} €
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={[styles.primaryButton, !isAmountValid && styles.disabledButton]}
              disabled={!isAmountValid}
              onPress={() => {
                if (linkedAccounts.length === 1) {
                  setSelectedAccountId(String(linkedAccounts[0].id));
                }
                setStep('account');
              }}
            >
              <Text style={styles.primaryButtonText}>{i18n.t('common.continue')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ---- Step 2: Account Selection ---- */}
        {step === 'account' && (
          <View style={[styles.stepCard, { backgroundColor: colors.backgroundCard }]}>
            <Text style={[styles.stepTitle, { color: colors.text }]}>{i18n.t('checkout.accountTitle')}</Text>
            <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
              {i18n.t('checkout.accountDesc')}
            </Text>

            {linkedAccounts.length === 0 ? (
              <View style={{ alignItems: 'center', paddingVertical: spacing.xl }}>
                <MaterialIcons name="account-balance-wallet" size={40} color={colors.textTertiary} />
                <Text style={{ color: colors.textTertiary, fontSize: fontSize.sm, textAlign: 'center', marginTop: spacing.sm }}>
                  {i18n.t('checkout.noAccount')}
                </Text>
              </View>
            ) : (
              linkedAccounts.map((account) => {
                const accountId = String(account.id);
                const isSelected = selectedAccountId === accountId;
                const balance = getBalance(account);
                const hasFunds = balance >= parsedAmount;
                return (
                  <TouchableOpacity
                    key={accountId}
                    style={[
                      styles.accountCard,
                      { borderColor: isSelected ? brand.accent : colors.border },
                      isSelected && { backgroundColor: brand.accent + '08' },
                    ]}
                    onPress={() => setSelectedAccountId(accountId)}
                  >
                    <View style={styles.accountRow}>
                      <View style={[styles.accountIcon, { backgroundColor: brand.primary + '15' }]}>
                        <MaterialIcons name="account-balance-wallet" size={20} color={brand.primary} />
                      </View>
                      <View style={styles.accountInfo}>
                        <Text style={[styles.accountType, { color: colors.text }]}>{(account as any).label ?? account.type}</Text>
                        <Text style={[styles.accountBalance, { color: hasFunds ? colors.textSecondary : brand.error }]}>
                          {balance.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
                        </Text>
                      </View>
                      {isSelected && <MaterialIcons name="check-circle" size={24} color={brand.accent} />}
                    </View>
                    {!hasFunds && (
                      <Text style={styles.insufficientText}>{i18n.t('checkout.insufficientFunds')}</Text>
                    )}
                  </TouchableOpacity>
                );
              })
            )}

            <View style={styles.navRow}>
              <TouchableOpacity style={[styles.navButton, styles.secondaryButton, { borderColor: colors.border }]} onPress={() => setStep('amount')}>
                <Text style={[styles.secondaryButtonText, { color: colors.text }]}>{i18n.t('common.back')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.navButton, styles.confirmButton, (!selectedAccountId || !hasEnoughBalance) && styles.disabledButton]}
                disabled={!selectedAccountId || !hasEnoughBalance}
                onPress={() => setStep('review')}
              >
                <Text style={styles.confirmButtonText}>{i18n.t('common.continue')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ---- Step 3: Review ---- */}
        {step === 'review' && (
          <View style={[styles.stepCard, { backgroundColor: colors.backgroundCard }]}>
            <Text style={[styles.stepTitle, { color: colors.text }]}>{i18n.t('checkout.reviewTitle')}</Text>

            <View style={styles.reviewSection}>
              <View style={styles.reviewRow}>
                <Text style={[styles.reviewLabel, { color: colors.textSecondary }]}>{i18n.t('checkout.project')}</Text>
                <Text style={[styles.reviewValue, { color: colors.text }]}>{campaign?.title}</Text>
              </View>
              <View style={styles.reviewRow}>
                <Text style={[styles.reviewLabel, { color: colors.textSecondary }]}>{i18n.t('checkout.amount')}</Text>
                <Text style={[styles.reviewAmount, { color: colors.text }]}>
                  {parsedAmount.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
                </Text>
              </View>
              <View style={styles.reviewRow}>
                <Text style={[styles.reviewLabel, { color: colors.textSecondary }]}>{i18n.t('checkout.account')}</Text>
                <Text style={[styles.reviewValue, { color: colors.text }]}>{selectedAccount?.type}</Text>
              </View>
              {campaign?.targetRate && (
                <View style={styles.reviewRow}>
                  <Text style={[styles.reviewLabel, { color: colors.textSecondary }]}>{i18n.t('checkout.expectedReturn')}</Text>
                  <Text style={[styles.reviewValue, { color: brand.success }]}>{campaign.targetRate}</Text>
                </View>
              )}
            </View>

            {/* Legal Warning */}
            <View style={[styles.warningCard, { backgroundColor: brand.warning + '10' }]}>
              <MaterialIcons name="warning-amber" size={20} color={brand.warning} />
              <Text style={[styles.warningText, { color: colors.textSecondary }]}>
                {i18n.t('checkout.riskWarning')}
              </Text>
            </View>

            <View style={styles.navRow}>
              <TouchableOpacity
                style={[styles.secondaryButton, { borderColor: colors.border }]}
                onPress={() => linkedAccounts.length > 1 ? setStep('account') : setStep('amount')}
              >
                <Text style={[styles.secondaryButtonText, { color: colors.text }]}>{i18n.t('common.back')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmButton, createInvestmentMutation.isPending && styles.disabledButton]}
                disabled={createInvestmentMutation.isPending}
                onPress={handleConfirm}
              >
                {createInvestmentMutation.isPending ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.confirmButtonText}>{i18n.t('checkout.confirm')}</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing['5xl'] },

  // Step Indicator
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing['3xl'],
    gap: 0,
  },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumber: { fontSize: fontSize.xs, fontWeight: fontWeight.semibold },
  stepLine: { flex: 1, height: 2, marginHorizontal: spacing.sm },

  // Campaign Banner
  campaignBanner: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  campaignTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold },
  campaignMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm },
  badge: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.xs },
  badgeText: { fontSize: fontSize.xs, fontWeight: fontWeight.medium },
  campaignRate: { fontSize: fontSize.md, fontWeight: fontWeight.bold },

  // Step Card
  stepCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    ...shadows.card,
  },
  stepTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, marginBottom: spacing.sm },
  stepDesc: { fontSize: fontSize.sm, lineHeight: 20, marginBottom: spacing.xl },

  // Amount Input
  amountInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    marginBottom: spacing.sm,
  },
  amountText: { flex: 1, fontSize: fontSize['2xl'], fontWeight: fontWeight.bold },
  amountCurrency: { fontSize: fontSize.xl, fontWeight: fontWeight.semibold, marginLeft: spacing.sm },
  errorText: { color: brand.error, fontSize: fontSize.xs, marginBottom: spacing.md },

  // Chips
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginVertical: spacing.lg },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  chipText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },

  // Account Selection
  accountCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 2,
    marginBottom: spacing.md,
  },
  accountRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  accountIcon: { width: 40, height: 40, borderRadius: radius.md, justifyContent: 'center', alignItems: 'center' },
  accountInfo: { flex: 1 },
  accountType: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  accountBalance: { fontSize: fontSize.sm, marginTop: 2 },
  insufficientText: { color: brand.error, fontSize: fontSize.xs, marginTop: spacing.sm, marginLeft: 52 },

  // Review
  reviewSection: { marginBottom: spacing.xl },
  reviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E7EB',
  },
  reviewLabel: { fontSize: fontSize.sm },
  reviewValue: { fontSize: fontSize.md, fontWeight: fontWeight.medium },
  reviewAmount: { fontSize: fontSize.lg, fontWeight: fontWeight.bold },

  // Warning
  warningCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.lg,
    borderRadius: radius.md,
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  warningText: { flex: 1, fontSize: fontSize.xs, lineHeight: 18 },

  // Buttons
  primaryButton: {
    backgroundColor: brand.accent,
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  primaryButtonText: { color: '#fff', fontSize: fontSize.md, fontWeight: fontWeight.bold },
  secondaryButton: {
    flex: 1,
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
    borderWidth: 1,
  },
  secondaryButtonText: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  confirmButton: {
    flex: 2,
    backgroundColor: brand.accent,
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  confirmButtonText: { color: '#fff', fontSize: fontSize.md, fontWeight: fontWeight.bold },
  disabledButton: { opacity: 0.5 },
  navRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  navButton: { flex: 2 },

  // Success
  successContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing['3xl'] },
  successIcon: { width: 100, height: 100, borderRadius: 50, justifyContent: 'center', alignItems: 'center', marginBottom: spacing.xl },
  successTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, textAlign: 'center' },
  successMessage: { fontSize: fontSize.md, textAlign: 'center', marginTop: spacing.md, lineHeight: 22 },
  successCard: {
    width: '100%',
    padding: spacing.lg,
    borderRadius: radius.lg,
    marginTop: spacing.xl,
    ...shadows.card,
  },
  successRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  successLabel: { fontSize: fontSize.sm },
  successValue: { fontSize: fontSize.md, fontWeight: fontWeight.medium },
});
