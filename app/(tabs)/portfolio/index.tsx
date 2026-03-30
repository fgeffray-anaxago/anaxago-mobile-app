// ============================================================
// Anaxago Mobile — Portfolio Screen
// ============================================================

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import Svg, { Circle } from 'react-native-svg';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { usePortfolio, useInvestments } from '@/src/api/hooks';
import type { AssetClass, AllocationItem, Investment } from '@/src/types';
import { i18n } from '@/src/i18n';

// Asset class display config
const ASSET_CLASS_COLORS: Record<AssetClass, string> = {
  REAL_ESTATE: '#3498DB',
  PRIVATE_EQUITY: '#9B59B6',
  SCPI: '#2ECC71',
  LIFE_INSURANCE: '#F39C12',
  BOND: '#E74C3C',
  OTHER: '#95A5A6',
};

const ASSET_CLASS_I18N: Record<AssetClass, string> = {
  REAL_ESTATE: 'portfolio.assetRealEstate',
  PRIVATE_EQUITY: 'portfolio.assetPrivateEquity',
  SCPI: 'portfolio.assetSCPI',
  LIFE_INSURANCE: 'portfolio.assetInsurance',
  BOND: 'portfolio.assetBonds',
  OTHER: 'portfolio.assetOther',
};

function formatEur(value: number): string {
  return value.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' \u20AC';
}

function filterInvestments(investments: Investment[], filter: string): Investment[] {
  if (filter === 'ALL') return investments;
  return investments.filter((inv) => inv.status === filter);
}

export default function PortfolioScreen() {
  const styles = makeStyles();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = useColors();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<string>('ALL');

  const {
    data: portfolio,
    isLoading: portfolioLoading,
    error: portfolioError,
    refetch: refetchPortfolio,
  } = usePortfolio();

  const {
    data: investmentsData,
    isLoading: investmentsLoading,
    error: investmentsError,
    refetch: refetchInvestments,
  } = useInvestments();

  // Extract real data with fallbacks
  const allocationField = portfolio?.allocation;
  const allocation = Array.isArray(allocationField) ? allocationField : (allocationField?.['hydra:member'] ?? []);

  const totalValue = portfolio?.totalValue?.value;
  const totalFormatted = totalValue != null ? formatEur(totalValue) : formatEur(0);

  const performanceYTD = portfolio?.performanceYTD;
  const performanceLabel =
    performanceYTD != null
      ? `${performanceYTD >= 0 ? '\u25B2' : '\u25BC'} ${performanceYTD >= 0 ? '+' : ''}${performanceYTD.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}% depuis janv.`
      : '';

  // Investments from Hydra collection (hydra:member) with empty state fallback
  const rawInvestments = Array.isArray(investmentsData) ? investmentsData : (investmentsData?.['hydra:member'] ?? []);
  const hasRealInvestments = rawInvestments && rawInvestments.length > 0;
  const realFiltered = hasRealInvestments ? filterInvestments(rawInvestments, selectedFilter) : [];

  const isLoading = portfolioLoading || investmentsLoading;

  const filters = [
    { key: 'ALL', label: i18n.t('portfolio.filterAll') },
    { key: 'ACTIVE', label: i18n.t('portfolio.filterActive') },
    { key: 'REIMBURSED', label: i18n.t('portfolio.filterReimbursed') },
    { key: 'PENDING', label: i18n.t('portfolio.filterPending') },
  ];

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetchPortfolio(), refetchInvestments()]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchPortfolio, refetchInvestments]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <Text style={[styles.screenTitle, { color: colors.text }]}>{i18n.t('portfolio.title')}</Text>

        {/* Total Value */}
        <View style={[styles.totalCard, { backgroundColor: brand.primary }]}>
          <Text style={styles.totalLabel}>{i18n.t('portfolio.totalValue')}</Text>
          {portfolioLoading ? (
            <ActivityIndicator color="#fff" size="small" style={{ marginVertical: spacing.md }} />
          ) : (
            <Text style={styles.totalAmount}>{totalFormatted}</Text>
          )}
          <View style={styles.perfRow}>
            <Text style={styles.perfText}>{performanceLabel}</Text>
            {totalValue != null && performanceYTD != null && (
              <Text style={styles.perfSubtext}>
                {performanceYTD >= 0 ? '+' : ''}{formatEur(totalValue * performanceYTD / 100)}
              </Text>
            )}
          </View>
        </View>

        {/* Loading state */}
        {isLoading && !portfolioLoading && (
          <ActivityIndicator color={brand.primary} size="large" style={{ marginVertical: spacing.xl }} />
        )}

        {/* Error state */}
        {!!(portfolioError || investmentsError) && (
          <View style={[styles.card, { backgroundColor: colors.backgroundCard, alignItems: 'center', paddingVertical: spacing.xl }]}>
            <MaterialIcons name="error-outline" size={32} color={brand.error} />
            <Text style={[{ color: colors.textSecondary, marginTop: spacing.sm, textAlign: 'center', fontSize: fontSize.sm }]}>
              {i18n.t('common.errorRetry') ?? 'Impossible de charger les donn\u00E9es. Tirez pour rafra\u00EEchir.'}
            </Text>
          </View>
        )}

        {/* Allocation Donut Chart */}
        <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{i18n.t('portfolio.allocation')}</Text>
          {allocation.length > 0 ? (
            <View style={styles.donutContainer}>
              <View style={styles.donutWrapper}>
                <Svg width={160} height={160} viewBox="0 0 160 160">
                  {(() => {
                    const cx = 80, cy = 80, r = 60, strokeWidth = 20;
                    const circumference = 2 * Math.PI * r;
                    let offset = 0;
                    return allocation.map((item) => {
                      const segmentLength = (item.percentage / 100) * circumference;
                      const gap = allocation.length > 1 ? 3 : 0;
                      const arcLength = Math.max(0, segmentLength - gap);
                      const el = (
                        <Circle
                          key={item.assetClass}
                          cx={cx}
                          cy={cy}
                          r={r}
                          fill="none"
                          stroke={ASSET_CLASS_COLORS[item.assetClass]}
                          strokeWidth={strokeWidth}
                          strokeDasharray={`${arcLength} ${circumference - arcLength}`}
                          strokeDashoffset={-offset}
                          strokeLinecap="round"
                          rotation={-90}
                          origin={`${cx}, ${cy}`}
                        />
                      );
                      offset += segmentLength;
                      return el;
                    });
                  })()}
                </Svg>
              </View>
              <View style={styles.donutLegend}>
                {allocation.map((item) => (
                  <View key={item.assetClass} style={styles.legendRow}>
                    <View style={[styles.allocDot, { backgroundColor: ASSET_CLASS_COLORS[item.assetClass] }]} />
                    <Text style={[styles.legendLabel, { color: colors.text }]} numberOfLines={1}>
                      {i18n.t(ASSET_CLASS_I18N[item.assetClass])}
                    </Text>
                    <Text style={[styles.legendPercent, { color: colors.textSecondary }]}>
                      {item.percentage}%
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <View style={{ alignItems: 'center', paddingVertical: spacing.lg }}>
              <MaterialIcons name="pie-chart-outline" size={32} color={colors.textTertiary} />
              <Text style={{ color: colors.textTertiary, fontSize: fontSize.sm, marginTop: spacing.sm, textAlign: 'center' }}>
                {i18n.t('portfolio.emptyAllocation')}
              </Text>
            </View>
          )}
        </View>

        {/* Filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtersScroll}>
          {filters.map((f) => (
            <TouchableOpacity
              key={f.key}
              style={[
                styles.filterChip,
                selectedFilter === f.key
                  ? { backgroundColor: brand.primary }
                  : { backgroundColor: colors.backgroundCard, borderWidth: 1, borderColor: colors.border },
              ]}
              onPress={() => setSelectedFilter(f.key)}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: selectedFilter === f.key ? '#fff' : colors.text },
                ]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Investments List */}
        <View style={styles.investmentsList}>
          {investmentsLoading && (
            <ActivityIndicator color={brand.primary} size="large" style={{ marginVertical: spacing.xl }} />
          )}
          {hasRealInvestments
            ? realFiltered.map((inv) => (
                <TouchableOpacity
                  key={inv.id}
                  style={[styles.investmentCard, { backgroundColor: colors.backgroundCard }]}
                  onPress={() => router.push(`/investment/${inv.id}` as any)}
                >
                  <View style={styles.investmentHeader}>
                    {inv.assetClass && ASSET_CLASS_I18N[inv.assetClass] ? (
                      <View
                        style={[
                          styles.assetBadge,
                          { backgroundColor: (ASSET_CLASS_COLORS[inv.assetClass] ?? '#95A5A6') + '20' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.assetBadgeText,
                            { color: ASSET_CLASS_COLORS[inv.assetClass] ?? '#95A5A6' },
                          ]}
                        >
                          {i18n.t(ASSET_CLASS_I18N[inv.assetClass])}
                        </Text>
                      </View>
                    ) : null}
                    {inv.performance != null && (
                      <Text
                        style={[
                          styles.investmentPerf,
                          { color: inv.performance >= 0 ? brand.success : brand.error },
                        ]}
                      >
                        {inv.performance >= 0 ? '+' : ''}{inv.performance}%
                      </Text>
                    )}
                  </View>
                  <Text style={[styles.investmentTitle, { color: colors.text }]}>
                    {inv.campaignTitle}
                  </Text>
                  <Text style={[styles.investmentAmount, { color: colors.textSecondary }]}>
                    {(typeof inv.amount === 'number' ? inv.amount : (inv.amount?.value ?? 0)).toLocaleString('fr-FR')} €
                  </Text>
                </TouchableOpacity>
              ))
            : !investmentsLoading && (
              <View style={{ alignItems: 'center', paddingVertical: spacing.xl }}>
                <MaterialIcons name="inbox" size={40} color={colors.textTertiary} />
                <Text style={{ color: colors.textTertiary, fontSize: fontSize.sm, marginTop: spacing.sm }}>
                  {i18n.t('portfolio.emptyInvestments') ?? 'Aucun investissement pour le moment.'}
                </Text>
              </View>
            )}
          {hasRealInvestments && realFiltered.length === 0 && !investmentsLoading && (
            <View style={{ alignItems: 'center', paddingVertical: spacing.xl }}>
              <Text style={{ color: colors.textTertiary, fontSize: fontSize.sm }}>
                {i18n.t('portfolio.emptyCategory') ?? 'Aucun investissement dans cette catégorie.'}
              </Text>
            </View>
          )}
        </View>

        {/* Upcoming Events */}
        <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {i18n.t('portfolio.upcomingEvents')}
          </Text>
          {(() => {
            const evField = portfolio?.upcomingEvents;
            const events: any[] = Array.isArray(evField) ? evField : (evField?.['hydra:member'] ?? []);
            return events.length > 0 ? events.map((ev: any, i: number) => (
              <View key={i} style={styles.eventRow}>
                <MaterialIcons name={ev.icon ?? 'event'} size={20} color={colors.textSecondary} />
                <View style={styles.eventInfo}>
                  <Text style={[styles.eventLabel, { color: colors.text }]}>{ev.label}</Text>
                  <Text style={[styles.eventDate, { color: colors.textTertiary }]}>{ev.date}</Text>
                </View>
                {ev.amount && (
                  <Text style={[styles.eventAmount, { color: brand.success }]}>{ev.amount}</Text>
                )}
              </View>
            )) : (
              <View style={{ alignItems: 'center', paddingVertical: spacing.lg }}>
                <MaterialIcons name="event-available" size={32} color={colors.textTertiary} />
                <Text style={{ color: colors.textTertiary, fontSize: fontSize.sm, marginTop: spacing.sm, textAlign: 'center' }}>
                  {i18n.t('portfolio.emptyUpcomingEvents')}
                </Text>
              </View>
            );
          })()}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing['5xl'] },
  screenTitle: { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold, marginBottom: spacing.xl },

  // Total
  totalCard: { borderRadius: radius.lg, padding: spacing.xl, marginBottom: spacing.xl, ...shadows.lg },
  totalLabel: { color: 'rgba(255,255,255,0.7)', fontSize: fontSize.sm },
  totalAmount: { color: '#fff', fontSize: fontSize['4xl'], fontWeight: fontWeight.bold, marginTop: spacing.xs },
  perfRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm },
  perfText: { color: '#2ECC71', fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  perfSubtext: { color: 'rgba(255,255,255,0.6)', fontSize: fontSize.md },

  // Card
  card: { borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.lg, ...shadows.card },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginBottom: spacing.lg },

  // Donut
  donutContainer: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  donutWrapper: { width: 160, height: 160 },
  donutLegend: { flex: 1, gap: spacing.sm },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  allocDot: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: { fontSize: fontSize.sm, flex: 1 },
  legendPercent: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },

  // Filters
  filtersScroll: { marginBottom: spacing.lg },
  filterChip: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radius.full, marginRight: spacing.sm },
  filterText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },

  // Investments
  investmentsList: { gap: spacing.md, marginBottom: spacing.xl },
  investmentCard: { borderRadius: radius.lg, padding: spacing.lg, ...shadows.card },
  investmentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  assetBadge: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.xs },
  assetBadgeText: { fontSize: fontSize.xs, fontWeight: fontWeight.semibold },
  investmentTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, marginBottom: spacing.xs },
  investmentAmount: { fontSize: fontSize.sm },
  investmentPerf: { fontSize: fontSize.md, fontWeight: fontWeight.bold },

  // Events
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  eventIcon: { fontSize: 20 },
  eventInfo: { flex: 1 },
  eventLabel: { fontSize: fontSize.md, fontWeight: fontWeight.medium },
  eventDate: { fontSize: fontSize.xs, marginTop: 2 },
  eventAmount: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
});
