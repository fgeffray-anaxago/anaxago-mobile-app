// ============================================================
// Anaxago Mobile — Card Spending History Screen
// ============================================================

import React, { useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { brand, spacing, radius, fontSize, fontWeight, shadows } from '@/src/constants/theme';
import { useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import { useCardTransactions } from '@/src/api/hooks';
import type { CardTransaction } from '@/src/types';

const CATEGORY_ICONS: Record<string, keyof typeof MaterialIcons.glyphMap> = {
  GROCERY: 'local-grocery-store',
  FOOD: 'restaurant',
  TRANSPORT: 'directions-car',
  ENTERTAINMENT: 'movie',
  SHOPPING: 'shopping-bag',
};

function getCategoryIcon(category: string | null): keyof typeof MaterialIcons.glyphMap {
  if (!category) return 'shopping-cart';
  return CATEGORY_ICONS[category] ?? 'shopping-cart';
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export default function CardHistoryScreen() {
  const styles = makeStyles();
  const colors = useColors();

  const {
    data: txData,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useCardTransactions();

  const allTransactions: CardTransaction[] = useMemo(() => {
    if (!txData?.pages) return [];
    return txData.pages.flatMap((page: any) => {
      const items = page?.['hydra:member'] ?? (Array.isArray(page) ? page : []);
      return items;
    });
  }, [txData]);

  // Monthly totals
  const monthlyTotal = useMemo(() => {
    const now = new Date();
    return allTransactions
      .filter((tx) => {
        const d = new Date(tx.date);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      })
      .reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
  }, [allTransactions]);

  const monthlyCount = useMemo(() => {
    const now = new Date();
    return allTransactions.filter((tx) => {
      const d = new Date(tx.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;
  }, [allTransactions]);

  const renderItem = ({ item: tx }: { item: CardTransaction }) => (
    <View style={[styles.txRow, { backgroundColor: colors.backgroundCard }]}>
      <View style={[styles.txIcon, { backgroundColor: brand.primary + '12' }]}>
        <MaterialIcons name={getCategoryIcon(tx.merchantCategory)} size={20} color={brand.primary} />
      </View>
      <View style={styles.txInfo}>
        <Text style={[styles.txLabel, { color: colors.text }]} numberOfLines={1}>
          {tx.merchantName || tx.label}
        </Text>
        <Text style={[styles.txDate, { color: colors.textTertiary }]}>
          {formatDate(tx.date)} · {formatTime(tx.date)}
        </Text>
      </View>
      <Text style={[styles.txAmount, tx.amount < 0 ? { color: colors.text } : { color: brand.accent }]}>
        {tx.amount.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
      </Text>
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
        <ActivityIndicator size="large" color={brand.accent} style={{ marginTop: spacing['3xl'] }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      {/* Monthly Summary Header */}
      <View style={[styles.summaryCard, { backgroundColor: colors.backgroundCard }]}>
        <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
          {i18n.t('cardHistory.thisMonth')}
        </Text>
        <Text style={[styles.summaryAmount, { color: colors.text }]}>
          {monthlyTotal.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
        </Text>
        <Text style={[styles.summaryCount, { color: colors.textTertiary }]}>
          {monthlyCount} {i18n.t('cardHistory.transactions')}
        </Text>
      </View>

      <FlatList
        data={allTransactions}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        onEndReached={() => hasNextPage && fetchNextPage()}
        onEndReachedThreshold={0.3}
        ListFooterComponent={
          isFetchingNextPage ? (
            <ActivityIndicator size="small" color={brand.accent} style={{ marginVertical: spacing.lg }} />
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialIcons name="shopping-cart" size={48} color={colors.textTertiary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {i18n.t('cardHistory.emptyTitle')}
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              {i18n.t('cardHistory.emptySubtitle')}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  listContent: { padding: spacing.lg, paddingBottom: spacing['5xl'] },

  // Summary
  summaryCard: {
    padding: spacing.xl,
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    borderRadius: radius.lg,
    alignItems: 'center',
    ...shadows.card,
  },
  summaryLabel: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  summaryAmount: { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold, marginTop: spacing.xs },
  summaryCount: { fontSize: fontSize.sm, marginTop: spacing.xs },

  // Transactions
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: radius.lg,
    marginTop: spacing.sm,
    gap: spacing.md,
    ...shadows.card,
  },
  txIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  txInfo: { flex: 1 },
  txLabel: { fontSize: fontSize.md, fontWeight: fontWeight.medium },
  txDate: { fontSize: fontSize.xs, marginTop: 2 },
  txAmount: { fontSize: fontSize.md, fontWeight: fontWeight.bold },

  // Empty
  emptyContainer: {
    alignItems: 'center',
    padding: spacing['3xl'],
  },
  emptyTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginTop: spacing.lg },
  emptySubtitle: { fontSize: fontSize.sm, textAlign: 'center', marginTop: spacing.sm },
});
