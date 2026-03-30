// ============================================================
// Anaxago Mobile — Opportunities (Investir) Screen
// ============================================================

import React, { useMemo, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import { useCampaigns } from '@/src/api/hooks';
import { FallbackImage } from '@/src/components/fallback-image';
import type { Campaign } from '@/src/types';

// --- State label & color matching the web ---
const STATE_CONFIG: Record<string, { label: string; color: string }> = {
  sales: { label: 'Réservations ouvertes', color: brand.success },
  'on-going': { label: 'Souscriptions ouvertes', color: brand.success },
  subscription_finished: { label: 'Souscriptions terminées', color: brand.warning },
  done: { label: 'Opération financée', color: brand.info },
};

function getStateInfo(state: string | null) {
  if (!state) return null;
  return STATE_CONFIG[state] ?? null;
}

// --- Distribution label (matching DistributionEnum on backend) ---
const DISTRIBUTION_LABELS: Record<string, string> = {
  monthly: 'Mensuelle',
  quarterly: 'Trimestrielle',
  biannual: 'Semestrielle',
  annual: 'Annuelle',
  in_fine: 'In-fine',
  progressive: 'Progressive',
  customizable: 'Sur mesure',
};

function getDistributionLabel(value: string | null): string | null {
  if (!value) return null;
  return DISTRIBUTION_LABELS[value] ?? value;
}

// --- Funding progress percentage ---
function getFundingPercent(campaign: Campaign): number {
  if (!campaign.targetAmount || campaign.targetAmount <= 0) return 0;
  return Math.min(100, Math.round(((campaign.raisedAmount ?? 0) / campaign.targetAmount) * 100));
}

export default function OpportunitiesScreen() {
  const styles = makeStyles();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = useColors();

  const {
    data: campaignsData,
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useCampaigns();

  const campaigns: Campaign[] = useMemo(() => {
    if (!campaignsData) return [];
    if (Array.isArray(campaignsData)) return campaignsData;
    if (campaignsData['hydra:member']) return campaignsData['hydra:member'];
    return [];
  }, [campaignsData]);

  const renderCampaign = useCallback(({ item: campaign }: { item: Campaign }) => {
    const stateInfo = getStateInfo(campaign.state);
    const fundingPercent = getFundingPercent(campaign);
    const suptitle = campaign.themes?.length ? campaign.themes.join(' · ') : null;

    return (
      <TouchableOpacity
        style={[styles.card, { backgroundColor: colors.backgroundCard }]}
        onPress={() => router.push(`/campaign/${campaign.id}` as any)}
        activeOpacity={0.9}
      >
        {/* Status badge */}
        {stateInfo && (
          <View style={[styles.statusBadge, { backgroundColor: stateInfo.color + '15' }]}>
            <View style={[styles.statusDot, { backgroundColor: stateInfo.color }]} />
            <Text style={[styles.statusText, { color: stateInfo.color }]}>{stateInfo.label}</Text>
          </View>
        )}

        {/* Image */}
        <FallbackImage
          uri={campaign.imageUrl}
          style={styles.cardImage}
          resizeMode="cover"
          context="campaign"
        />

        <View style={styles.cardBody}>
          {/* Suptitle (themes / product) */}
          {suptitle && (
            <Text style={[styles.suptitle, { color: colors.textTertiary }]}>{suptitle}</Text>
          )}

          {/* Title */}
          <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={2}>
            {campaign.title}
          </Text>

          {/* Short description */}
          {campaign.shortDescription && (
            <Text style={[styles.description, { color: colors.textSecondary }]} numberOfLines={2}>
              {campaign.shortDescription}
            </Text>
          )}

          {/* Sectors */}
          {campaign.sectors && campaign.sectors.length > 0 && (
            <View style={styles.sectorsRow}>
              {campaign.sectors.map((sector) => (
                <View key={sector} style={[styles.sectorChip, { backgroundColor: colors.background }]}>
                  <Text style={[styles.sectorText, { color: colors.textSecondary }]}>{sector}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Key figures — matching the web: Taux cible, Horizon, Distribution */}
          <View style={styles.keysRow}>
            {campaign.targetRate && (
              <View style={styles.keyItem}>
                <Text style={[styles.keyLabel, { color: colors.textTertiary }]}>
                  {i18n.t('opportunities.targetRate')}
                </Text>
                <Text style={[styles.keyValue, { color: colors.text }]}>
                  {campaign.targetRate}
                </Text>
              </View>
            )}
            {campaign.horizon && (
              <View style={styles.keyItem}>
                <Text style={[styles.keyLabel, { color: colors.textTertiary }]}>
                  {i18n.t('opportunities.horizon')}
                </Text>
                <Text style={[styles.keyValue, { color: colors.text }]}>
                  {campaign.horizon}
                </Text>
              </View>
            )}
            {campaign.distribution && (
              <View style={styles.keyItem}>
                <Text style={[styles.keyLabel, { color: colors.textTertiary }]}>
                  {i18n.t('opportunities.distribution')}
                </Text>
                <Text style={[styles.keyValue, { color: colors.text }]}>
                  {getDistributionLabel(campaign.distribution)}
                </Text>
              </View>
            )}
          </View>

          {/* Funding progress (hidden if hideProgressBar) */}
          {!campaign.hideProgressBar && campaign.targetAmount && campaign.targetAmount > 0 && (
            <View style={styles.fundingContainer}>
              <View style={[styles.fundingBar, { backgroundColor: 'rgba(255,255,255,0.20)' }]}>
                <View
                  style={[
                    styles.fundingFill,
                    {
                      width: `${fundingPercent}%`,
                      backgroundColor: fundingPercent >= 90 ? brand.warning : brand.primary,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.fundingText, { color: colors.textTertiary }]}>
                {i18n.t('opportunities.funded', { percent: fundingPercent })}
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  }, [colors, router]);

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={brand.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (isError) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.centerContainer}>
          <MaterialIcons name="error-outline" size={48} color={colors.textTertiary} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            {i18n.t('common.error')}
          </Text>
          <TouchableOpacity onPress={() => refetch()} style={styles.retryButton}>
            <Text style={styles.retryText}>{i18n.t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={campaigns}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderCampaign}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} />}
        ListHeaderComponent={
          <Text style={[styles.screenTitle, { color: colors.text }]}>{i18n.t('opportunities.title')}</Text>
        }
        ListEmptyComponent={
          <View style={styles.centerContainer}>
            <MaterialIcons name="search-off" size={48} color={colors.textTertiary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {i18n.t('opportunities.empty')}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing['5xl'] },
  screenTitle: { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold, marginBottom: spacing.lg },

  // Loading / Empty / Error
  centerContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: spacing['5xl'] },
  emptyText: { fontSize: fontSize.md, marginTop: spacing.md, textAlign: 'center', paddingHorizontal: spacing.lg },
  retryButton: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: brand.primary,
    borderRadius: radius.md,
  },
  retryText: { color: '#fff', fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  footerLoader: { paddingVertical: spacing.lg, alignItems: 'center' },

  // Campaign Card
  card: { borderRadius: radius.lg, overflow: 'hidden', marginBottom: spacing.lg, ...shadows.card },

  // Status badge (top of card)
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: fontSize.xs, fontWeight: fontWeight.semibold },

  // Image
  cardImage: { height: 132, backgroundColor: '#E5E7EB' },

  // Body
  cardBody: { padding: spacing.lg },
  suptitle: { fontSize: fontSize.xs, fontWeight: fontWeight.medium, marginBottom: spacing.xs, textTransform: 'uppercase', letterSpacing: 0.5 },
  cardTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginBottom: spacing.xs },
  description: { fontSize: fontSize.sm, lineHeight: 20, marginBottom: spacing.md },

  // Sectors
  sectorsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md },
  sectorChip: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.xs },
  sectorText: { fontSize: fontSize.xs },

  // Key figures
  keysRow: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.06)', paddingTop: spacing.md },
  keyItem: { flex: 1 },
  keyLabel: { fontSize: fontSize.xs, marginBottom: 2 },
  keyValue: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },

  // Funding progress
  fundingContainer: { marginTop: spacing.md },
  fundingBar: { height: 4, borderRadius: 2, overflow: 'hidden' },
  fundingFill: { height: '100%', borderRadius: 2 },
  fundingText: { fontSize: fontSize.xs, marginTop: spacing.xs },
});
