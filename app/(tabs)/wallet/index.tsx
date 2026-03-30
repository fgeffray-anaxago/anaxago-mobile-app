// ============================================================
// Anaxago Mobile — Wallet & Card Screen
// ============================================================

import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';
import {
  useCard,
  useCardDetails,
  useCreateCard,
  useActivateCard,
  useFreezeCard,
  useUnfreezeCard,
  useAddCardToWallet,
  useTrackGamificationAction,
  useLinkedAccounts,
  useWalletData,
} from '@/src/api/hooks';
import { CardWallet } from '@/modules/card-wallet';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import type { WalletMovement } from '@/src/types';

// Map movement type to a Material icon name
function getMovementIcon(type: WalletMovement['type']): React.ComponentProps<typeof MaterialIcons>['name'] {
  switch (type) {
    case 'CARD_PAYMENT': return 'shopping-cart';
    case 'PAYIN_WIRE': return 'arrow-downward';
    case 'PAYIN_CARD': return 'credit-card';
    case 'PAYOUT': return 'arrow-upward';
    case 'INVESTMENT': return 'trending-up';
    case 'DIVIDEND': return 'payments';
    case 'REFUND': return 'replay';
    default: return 'swap-horiz';
  }
}

// Format a date string to a short display label
function formatMovementDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return i18n.t('wallet.today') ?? "Aujourd'hui";
  if (diffDays === 1) return i18n.t('wallet.yesterday') ?? 'Hier';
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
}

export default function WalletScreen() {
  const styles = makeStyles();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = useColors();

  // Fetch linked accounts to get the primary account ID
  const { data: linkedAccounts, isLoading: isLoadingAccounts } = useLinkedAccounts();
  const primaryAccountId = useMemo(() => {
    if (!linkedAccounts) return '';
    if (Array.isArray(linkedAccounts) && linkedAccounts.length > 0) return linkedAccounts[0].id;
    return '';
  }, [linkedAccounts]);

  // Fetch wallet data using the primary linked account
  const {
    data: walletData,
    isLoading: isLoadingWallet,
    isError: isWalletError,
    refetch: refetchWallet,
    isRefetching: isRefetchingWallet,
  } = useWalletData(primaryAccountId);

  const balance = walletData?.balance?.value ?? 0;
  const movementsField = walletData?.movements;
  const movements = Array.isArray(movementsField) ? movementsField : (movementsField?.['hydra:member'] ?? []);
  const monthlyStats = walletData?.monthlyStats;

  const { data: cardFromApi } = useCard();
  const card = cardFromApi ?? null;
  const { data: cardDetails, refetch: fetchCardDetails } = useCardDetails();
  const createCardMutation = useCreateCard();
  const activateCardMutation = useActivateCard();
  const freezeCardMutation = useFreezeCard();
  const unfreezeCardMutation = useUnfreezeCard();
  const addCardToWalletMutation = useAddCardToWallet();
  const trackAction = useTrackGamificationAction();

  const [isCardDetailsRevealed, setIsCardDetailsRevealed] = useState(false);

  const isLoading = isLoadingAccounts || (!!primaryAccountId && isLoadingWallet);

  const handleRevealDetails = async () => {
    if (isCardDetailsRevealed) {
      setIsCardDetailsRevealed(false);
      return;
    }
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: i18n.t('wallet.biometricPrompt'),
        cancelLabel: i18n.t('common.cancel'),
      });
      if (result.success) {
        await fetchCardDetails();
        setIsCardDetailsRevealed(true);
      }
    } catch (e) {
      Alert.alert(i18n.t('common.error'), i18n.t('wallet.biometricError'));
    }
  };

  const handleFreeze = () => {
    if (card?.isFrozen) {
      unfreezeCardMutation.mutate();
    } else {
      Alert.alert(
        i18n.t('wallet.freezeTitle'),
        i18n.t('wallet.freezeMessage'),
        [
          { text: i18n.t('common.cancel'), style: 'cancel' },
          { text: i18n.t('wallet.freezeConfirm'), style: 'destructive', onPress: () => freezeCardMutation.mutate() },
        ],
      );
    }
  };

  const handleActivateCard = () => {
    activateCardMutation.mutate(undefined as any, {
      onSuccess: () => Alert.alert(i18n.t('common.success'), i18n.t('wallet.cardActivated')),
      onError: () => Alert.alert(
        i18n.t('wallet.cardActivateErrorTitle'),
        i18n.t('wallet.cardActivateErrorMessage'),
      ),
    });
  };

  const [canAddToWallet, setCanAddToWallet] = useState(false);

  useEffect(() => {
    CardWallet.canAddToWallet().then(setCanAddToWallet);
  }, []);

  const handleToggleWallet = async () => {
    if (card?.isAddedToWallet) {
      Alert.alert(i18n.t('common.info'), i18n.t('wallet.alreadyInWallet'));
      return;
    }

    if (!canAddToWallet) {
      Alert.alert(i18n.t('common.error'), i18n.t('wallet.walletNotSupported'));
      return;
    }

    const platform: 'ios' | 'android' = Platform.OS === 'ios' ? 'ios' : 'android';

    try {
      // 1. Get provisioning data from the backend (Swan)
      const response = await addCardToWalletMutation.mutateAsync(platform);
      const provisioningData = response?.provisioningData as Record<string, unknown> | undefined;

      if (!provisioningData) {
        Alert.alert(i18n.t('common.error'), i18n.t('wallet.walletProvisionError'));
        return;
      }

      // 2. Pass data to native module to start Apple/Google Wallet flow
      await CardWallet.startProvisioning(provisioningData as any);

      // 3. Success
      Alert.alert(i18n.t('common.success'), i18n.t('wallet.addedToWallet'));
    } catch (e: any) {
      if (e?.message?.includes('CANCELLED') || e?.code === 'CANCELLED') {
        // User cancelled — no error needed
        return;
      }
      Alert.alert(i18n.t('common.error'), i18n.t('wallet.walletProvisionError'));
    }
  };

  const handleRefresh = () => {
    refetchWallet();
  };

  // Format an Amount value for display
  const formatAmount = (value: number) => {
    return value.toLocaleString('fr-FR', { minimumFractionDigits: 2 });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={isRefetchingWallet} onRefresh={handleRefresh} />
        }
      >
        {/* Header */}
        <Text style={[styles.screenTitle, { color: colors.text }]}>{i18n.t('wallet.title')}</Text>

        {/* Card Visual */}
        <View style={styles.cardVisual}>
          <View style={styles.cardFace}>
            <Text style={styles.cardBrand}>A N A X A G O</Text>
            {card && card.status !== 'NOT_PROVISIONED' ? (
              <>
                <Text style={styles.cardNumber}>
                  {isCardDetailsRevealed && cardDetails
                    ? cardDetails.pan.replace(/(.{4})/g, '$1 ').trim()
                    : `•••• •••• •••• ${card.last4 ?? '----'}`}
                </Text>
                <View style={styles.cardBottom}>
                  <View>
                    <Text style={styles.cardLabel}>{i18n.t('wallet.cardHolder')}</Text>
                    <Text style={styles.cardValue}>{card.holderName}</Text>
                  </View>
                  {card.expirationDate && (
                    <View>
                      <Text style={styles.cardLabel}>{i18n.t('wallet.cardExpiry')}</Text>
                      <Text style={styles.cardValue}>{card.expirationDate}</Text>
                    </View>
                  )}
                  {isCardDetailsRevealed && cardDetails?.cvv && (
                    <View>
                      <Text style={styles.cardLabel}>CVV</Text>
                      <Text style={styles.cardValue}>{cardDetails.cvv}</Text>
                    </View>
                  )}
                </View>
                {card.isFrozen && (
                  <View style={styles.frozenOverlay}>
                    <MaterialIcons name="lock" size={24} color="#fff" />
                    <Text style={styles.frozenText}>{i18n.t('wallet.cardFrozen')}</Text>
                  </View>
                )}
              </>
            ) : (
              <View style={styles.noCardContainer}>
                <Text style={styles.noCardText}>
                  {card?.status === 'NOT_PROVISIONED'
                    ? i18n.t('wallet.cardNotProvisioned')
                    : card?.status === 'PENDING_ACTIVATION'
                      ? i18n.t('wallet.activatePrompt')
                      : i18n.t('wallet.activatePrompt')}
                </Text>
                {card?.status === 'NOT_PROVISIONED' ? (
                  <TouchableOpacity
                    style={[styles.activateButton, createCardMutation.isPending && { opacity: 0.6 }]}
                    onPress={() => {
                      createCardMutation.mutate(undefined as any, {
                        onSuccess: () => Alert.alert(i18n.t('common.success'), i18n.t('wallet.cardCreated')),
                        onError: () => Alert.alert(i18n.t('common.error'), i18n.t('wallet.cardCreateError')),
                      });
                    }}
                    disabled={createCardMutation.isPending}
                  >
                    {createCardMutation.isPending ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={styles.activateButtonText}>{i18n.t('wallet.orderCard')}</Text>
                    )}
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={styles.activateButton}
                    onPress={handleActivateCard}
                  >
                    <Text style={styles.activateButtonText}>{i18n.t('common.activate')}</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        </View>

        {/* Balance */}
        <View style={[styles.balanceCard, { backgroundColor: colors.backgroundCard }]}>
          <Text style={[styles.balanceLabel, { color: colors.textSecondary }]}>
            {i18n.t('wallet.availableBalance')}
          </Text>
          {isLoading ? (
            <ActivityIndicator size="small" color={brand.primary} style={{ marginTop: spacing.sm }} />
          ) : !primaryAccountId ? (
            <Text style={{ color: colors.textTertiary, fontSize: fontSize.sm, textAlign: 'center', marginTop: spacing.md }}>
              {i18n.t('wallet.noLinkedAccount')}
            </Text>
          ) : (
            <Text style={[styles.balanceAmount, { color: colors.text }]}>
              {formatAmount(balance)} €
            </Text>
          )}
        </View>

        {/* Quick Actions */}
        {card && card.status !== 'NOT_PROVISIONED' && (
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.backgroundCard }]}
              onPress={() => router.push('/wallet/fund' as any)}
            >
              <MaterialIcons name="arrow-downward" size={24} color={brand.success} />
              <Text style={[styles.actionLabel, { color: colors.text }]}>{i18n.t('wallet.actionFund')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.backgroundCard }]}
              onPress={() => router.push('/wallet/withdraw' as any)}
            >
              <MaterialIcons name="arrow-upward" size={24} color={brand.primary} />
              <Text style={[styles.actionLabel, { color: colors.text }]}>{i18n.t('wallet.actionWithdraw')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.backgroundCard }]}
              onPress={handleFreeze}
            >
              <MaterialIcons name={card.isFrozen ? 'lock-open' : 'lock'} size={24} color={colors.text} />
              <Text style={[styles.actionLabel, { color: colors.text }]}>
                {card.isFrozen ? i18n.t('wallet.actionUnfreeze') : i18n.t('wallet.actionFreeze')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.backgroundCard }]}
              onPress={handleRevealDetails}
            >
              <MaterialIcons name={isCardDetailsRevealed ? 'visibility-off' : 'visibility'} size={24} color={colors.text} />
              <Text style={[styles.actionLabel, { color: colors.text }]}>
                {isCardDetailsRevealed ? i18n.t('wallet.actionHide') : i18n.t('wallet.actionDetails')}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Add to Wallet */}
        {card && card.status !== 'NOT_PROVISIONED' && !card.isAddedToWallet && canAddToWallet && (
          <TouchableOpacity
            style={styles.addToWalletButton}
            onPress={handleToggleWallet}
            disabled={addCardToWalletMutation.isPending}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <MaterialIcons name="account-balance-wallet" size={20} color="#fff" />
              <Text style={styles.addToWalletText}>
                {addCardToWalletMutation.isPending
                  ? i18n.t('common.loading')
                  : `${i18n.t('wallet.addToWallet')} ${CardWallet.getWalletName()}`}
              </Text>
            </View>
          </TouchableOpacity>
        )}

        {/* Card Management */}
        {card && card.status !== 'NOT_PROVISIONED' && (
          <View style={[styles.section, { backgroundColor: colors.backgroundCard }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{i18n.t('wallet.cardManagement')}</Text>
            <TouchableOpacity style={styles.mgmtRow} onPress={() => router.push('/wallet/card-limits' as any)}>
              <MaterialIcons name="tune" size={20} color={colors.textSecondary} />
              <Text style={[styles.mgmtLabel, { color: colors.text }]}>{i18n.t('wallet.manageLimits')}</Text>
              <Text style={{ color: colors.textTertiary, fontSize: 16 }}>›</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.mgmtRow} onPress={() => router.push('/wallet/card-history' as any)}>
              <MaterialIcons name="receipt-long" size={20} color={colors.textSecondary} />
              <Text style={[styles.mgmtLabel, { color: colors.text }]}>{i18n.t('wallet.cardHistory')}</Text>
              <Text style={{ color: colors.textTertiary, fontSize: 16 }}>›</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.mgmtRow} onPress={() => router.push('/wallet/report-card' as any)}>
              <MaterialIcons name="report-problem" size={20} color={brand.error} />
              <Text style={[styles.mgmtLabel, { color: brand.error }]}>{i18n.t('wallet.reportCard')}</Text>
              <Text style={{ color: colors.textTertiary, fontSize: 16 }}>›</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Transactions */}
        <View style={[styles.section, { backgroundColor: colors.backgroundCard }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {i18n.t('wallet.recentOperations')}
          </Text>

          {isLoading && (
            <ActivityIndicator size="small" color={brand.primary} style={{ marginVertical: spacing.lg }} />
          )}

          {!isLoading && !primaryAccountId && (
            <Text style={[styles.emptyText, { color: colors.textTertiary }]}>
              {i18n.t('wallet.noLinkedAccount')}
            </Text>
          )}

          {!isLoading && primaryAccountId && movements.length === 0 && (
            <Text style={[styles.emptyText, { color: colors.textTertiary }]}>
              {i18n.t('wallet.noMovements')}
            </Text>
          )}

          {!isLoading && movements.map((mv) => {
            const isPositive = mv.amount.value >= 0;
            return (
              <View key={mv.id} style={styles.txRow}>
                <MaterialIcons
                  name={getMovementIcon(mv.type)}
                  size={20}
                  color={isPositive ? brand.success : colors.textSecondary}
                />
                <View style={styles.txInfo}>
                  <Text style={[styles.txLabel, { color: colors.text }]}>{mv.label}</Text>
                  <Text style={[styles.txDate, { color: colors.textTertiary }]}>
                    {formatMovementDate(mv.date)}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.txAmount,
                    { color: isPositive ? brand.success : colors.text },
                  ]}
                >
                  {isPositive ? '+' : ''}
                  {mv.amount.value.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
                </Text>
              </View>
            );
          })}
        </View>

        {/* Monthly Summary */}
        <View style={[styles.section, { backgroundColor: colors.backgroundCard }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{i18n.t('wallet.thisMonth')}</Text>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>{i18n.t('wallet.inflows')}</Text>
              <Text style={[styles.summaryValue, { color: brand.success }]}>
                +{formatAmount(monthlyStats?.totalIn?.value ?? 0)} €
              </Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>{i18n.t('wallet.outflows')}</Text>
              <Text style={[styles.summaryValue, { color: colors.text }]}>
                -{formatAmount(monthlyStats?.totalOut?.value ?? 0)} €
              </Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>{i18n.t('wallet.net')}</Text>
              <Text style={[styles.summaryValue, { color: (monthlyStats?.net?.value ?? 0) >= 0 ? brand.success : colors.text }]}>
                {(monthlyStats?.net?.value ?? 0) >= 0 ? '+' : ''}{formatAmount(monthlyStats?.net?.value ?? 0)} €
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing['5xl'] },
  screenTitle: { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold, marginBottom: spacing.xl },

  // Card visual
  cardVisual: { marginBottom: spacing.xl, alignItems: 'center' },
  cardFace: {
    width: '100%',
    aspectRatio: 1.586,
    backgroundColor: brand.primary,
    borderRadius: radius.xl,
    padding: spacing.xl,
    justifyContent: 'space-between',
    ...shadows.lg,
  },
  cardBrand: { color: brand.accentLight, fontSize: fontSize.lg, fontWeight: fontWeight.heavy, letterSpacing: 4 },
  cardNumber: { color: '#fff', fontSize: fontSize.xl, fontWeight: fontWeight.medium, letterSpacing: 2 },
  cardBottom: { flexDirection: 'row', gap: spacing['2xl'] },
  cardLabel: { color: 'rgba(255,255,255,0.5)', fontSize: fontSize.xs, marginBottom: 2 },
  cardValue: { color: '#fff', fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  frozenOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: radius.xl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  frozenText: { color: '#fff', fontSize: fontSize.xl, fontWeight: fontWeight.bold },
  noCardContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  noCardText: { color: 'rgba(255,255,255,0.7)', fontSize: fontSize.md, marginBottom: spacing.lg },
  activateButton: {
    backgroundColor: brand.accent,
    paddingHorizontal: spacing['2xl'],
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
  activateButtonText: { color: '#fff', fontWeight: fontWeight.bold, fontSize: fontSize.md },

  // Balance
  balanceCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  balanceLabel: { fontSize: fontSize.sm },
  balanceAmount: { fontSize: fontSize['3xl'], fontWeight: fontWeight.bold, marginTop: spacing.xs },

  // Actions
  actionsRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  actionButton: {
    flex: 1,
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    ...shadows.sm,
  },
  actionIcon: { fontSize: 24, marginBottom: spacing.xs },
  actionLabel: { fontSize: fontSize.xs, fontWeight: fontWeight.medium },

  // Add to wallet
  addToWalletButton: {
    backgroundColor: '#000',
    padding: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  addToWalletText: { color: '#fff', fontSize: fontSize.md, fontWeight: fontWeight.semibold },

  // Transactions
  section: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginBottom: spacing.lg },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  txInfo: { flex: 1 },
  txLabel: { fontSize: fontSize.md, fontWeight: fontWeight.medium },
  txDate: { fontSize: fontSize.xs, marginTop: 2 },
  txAmount: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  emptyText: { fontSize: fontSize.sm, textAlign: 'center', paddingVertical: spacing.lg },

  // Card Management
  mgmtRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E7EB',
  },
  mgmtLabel: { flex: 1, fontSize: fontSize.md, fontWeight: fontWeight.medium },

  // Summary
  summaryRow: { flexDirection: 'row', alignItems: 'center' },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryDivider: { width: 1, height: 40, backgroundColor: '#E5E7EB' },
  summaryLabel: { fontSize: fontSize.xs, marginBottom: spacing.xs },
  summaryValue: { fontSize: fontSize.lg, fontWeight: fontWeight.bold },
});
