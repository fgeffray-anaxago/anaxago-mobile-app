// ============================================================
// Anaxago Mobile — Campaign Detail Screen
// ============================================================

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useCampaign } from '@/src/api/hooks';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import { FallbackImage } from '@/src/components/fallback-image';
import type { Campaign } from '@/src/types';
import { parseHtmlToBlocks, type ContentBlock, type InlineSegment } from '@/src/utils/html-parser';
import { Linking } from 'react-native';

// --- Reuse same configs as the list screen ---
const STATE_CONFIG: Record<string, { label: string; color: string }> = {
  sales: { label: 'Réservations ouvertes', color: brand.success },
  'on-going': { label: 'Souscriptions ouvertes', color: brand.success },
  subscription_finished: { label: 'Souscriptions terminées', color: brand.warning },
  done: { label: 'Opération financée', color: brand.info },
};

const DISTRIBUTION_LABELS: Record<string, string> = {
  monthly: 'Mensuelle',
  quarterly: 'Trimestrielle',
  biannual: 'Semestrielle',
  annual: 'Annuelle',
  in_fine: 'In-fine',
  progressive: 'Progressive',
  customizable: 'Sur mesure',
};

/** Renders inline segments (text, links, bold, italic) */
function CampaignInlineText({ segments, baseStyle }: { segments: InlineSegment[]; baseStyle: any }) {
  return (
    <Text style={baseStyle}>
      {segments.map((seg, i) => {
        const style: any[] = [];
        if (seg.bold) style.push({ fontWeight: '700' });
        if (seg.italic) style.push({ fontStyle: 'italic' });
        if (seg.href) style.push({ color: brand.accent, textDecorationLine: 'underline' as const });
        if (seg.href) {
          return <Text key={i} style={style} onPress={() => Linking.openURL(seg.href!)}>{seg.text}</Text>;
        }
        return style.length > 0 ? <Text key={i} style={style}>{seg.text}</Text> : <React.Fragment key={i}>{seg.text}</React.Fragment>;
      })}
    </Text>
  );
}

function CampaignBlock({ block, colors }: { block: ContentBlock; colors: any }) {
  const styles = makeStyles();
  switch (block.type) {
    case 'heading':
      return <CampaignInlineText segments={block.segments ?? []} baseStyle={[styles.descH2, { color: colors.text }]} />;
    case 'paragraph':
      return <CampaignInlineText segments={block.segments ?? []} baseStyle={[styles.descParagraph, { color: colors.textSecondary }]} />;
    case 'quote':
      return (
        <View style={[styles.descQuote, { borderLeftColor: brand.primary }]}>
          <CampaignInlineText segments={block.segments ?? []} baseStyle={[styles.descParagraph, { color: colors.textSecondary, fontStyle: 'italic' }]} />
        </View>
      );
    case 'list':
      return (
        <View style={{ marginBottom: spacing.md }}>
          {(block.items ?? []).map((itemSegs, idx) => (
            <View key={idx} style={{ flexDirection: 'row', marginBottom: spacing.xs }}>
              <Text style={{ color: colors.textSecondary, width: 20, fontSize: 15, lineHeight: 24 }}>{block.ordered ? `${idx + 1}.` : '•'}</Text>
              <CampaignInlineText segments={itemSegs} baseStyle={[{ flex: 1, fontSize: 15, lineHeight: 24, color: colors.textSecondary }]} />
            </View>
          ))}
        </View>
      );
    default:
      return null;
  }
}

function getFundingPercent(campaign: Campaign): number {
  if (!campaign.targetAmount || campaign.targetAmount <= 0) return 0;
  return Math.min(100, Math.round(((campaign.raisedAmount ?? 0) / campaign.targetAmount) * 100));
}

export default function CampaignDetailScreen() {
  const styles = makeStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = useColors();
  const { data: campaign, isLoading } = useCampaign(id);

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={brand.accent} />
      </View>
    );
  }

  if (!campaign) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <MaterialIcons name="inbox" size={48} color={colors.textTertiary} />
        <Text style={{ color: colors.textSecondary, marginTop: spacing.sm }}>
          {i18n.t('common.errorRetry')}
        </Text>
      </View>
    );
  }

  const stateInfo = campaign.state ? STATE_CONFIG[campaign.state] ?? null : null;
  const fundingPercent = getFundingPercent(campaign);
  const showProgress = !campaign.hideProgressBar && campaign.targetAmount && campaign.targetAmount > 0;

  const themesField = campaign.themes;
  const themes: string[] = Array.isArray(themesField) ? themesField : (themesField?.['hydra:member'] ?? []);
  const sectorsField = campaign.sectors;
  const sectors: string[] = Array.isArray(sectorsField) ? sectorsField : (sectorsField?.['hydra:member'] ?? []);
  const docsField = campaign.documents;
  const campaignDocs: any[] = Array.isArray(docsField) ? docsField : (docsField?.['hydra:member'] ?? []);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Hero Image */}
        <FallbackImage
          uri={campaign.imageUrl}
          style={styles.heroImage}
          resizeMode="cover"
          context="campaign"
        />

        {/* Back button overlay */}
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        {/* Header */}
        <View style={styles.headerSection}>
          {/* State badge + themes */}
          <View style={styles.tagsRow}>
            {stateInfo && (
              <View style={[styles.tag, { backgroundColor: stateInfo.color + '20' }]}>
                <Text style={[styles.tagText, { color: stateInfo.color }]}>{stateInfo.label}</Text>
              </View>
            )}
            {themes.map((theme, idx) => (
              <View key={idx} style={[styles.tag, { backgroundColor: brand.accent + '15' }]}>
                <Text style={[styles.tagText, { color: brand.accent }]}>{theme}</Text>
              </View>
            ))}
          </View>

          <Text style={[styles.title, { color: colors.text }]}>{campaign.title ?? i18n.t('campaign.fallbackTitle')}</Text>
          <Text style={[styles.description, { color: colors.textSecondary }]}>{campaign.shortDescription ?? ''}</Text>

          {/* Sectors */}
          {sectors.length > 0 && (
            <View style={styles.sectorsRow}>
              {sectors.map((sector, idx) => (
                <View key={idx} style={[styles.sectorChip, { backgroundColor: colors.backgroundCard }]}>
                  <Text style={[styles.sectorText, { color: colors.textSecondary }]}>{sector}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Key Figures */}
        <View style={[styles.figuresCard, { backgroundColor: colors.backgroundCard }]}>
          <View style={styles.figuresRow}>
            {campaign.targetRate && (
              <>
                <View style={styles.figure}>
                  <Text style={[styles.figureValue, { color: brand.success }]}>{campaign.targetRate}</Text>
                  <Text style={[styles.figureLabel, { color: colors.textTertiary }]}>{i18n.t('opportunities.targetRate')}</Text>
                </View>
                <View style={[styles.figureDivider, { backgroundColor: colors.borderLight }]} />
              </>
            )}
            {campaign.horizon && (
              <>
                <View style={styles.figure}>
                  <Text style={[styles.figureValue, { color: colors.text }]}>{campaign.horizon}</Text>
                  <Text style={[styles.figureLabel, { color: colors.textTertiary }]}>{i18n.t('opportunities.horizon')}</Text>
                </View>
                <View style={[styles.figureDivider, { backgroundColor: colors.borderLight }]} />
              </>
            )}
            {campaign.distribution && (
              <View style={styles.figure}>
                <Text style={[styles.figureValue, { color: colors.text }]}>{DISTRIBUTION_LABELS[campaign.distribution] ?? campaign.distribution}</Text>
                <Text style={[styles.figureLabel, { color: colors.textTertiary }]}>{i18n.t('opportunities.distribution')}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Funding Progress */}
        {showProgress && (
          <View style={[styles.fundingCard, { backgroundColor: colors.backgroundCard }]}>
            <View style={styles.fundingHeader}>
              <Text style={[styles.fundingAmount, { color: colors.text }]}>
                {(campaign.raisedAmount ?? 0).toLocaleString('fr-FR')} €
              </Text>
              <Text style={[styles.fundingTarget, { color: colors.textTertiary }]}>
                / {(campaign.targetAmount ?? 0).toLocaleString('fr-FR')} €
              </Text>
            </View>
            <View style={styles.fundingBar}>
              <View
                style={[
                  styles.fundingFill,
                  {
                    width: `${fundingPercent}%`,
                    backgroundColor: fundingPercent >= 90 ? brand.warning : brand.accent,
                  },
                ]}
              />
            </View>
            <Text style={[styles.fundingPercent, { color: colors.textSecondary }]}>
              {i18n.t('opportunities.funded', { percent: fundingPercent })}
            </Text>
          </View>
        )}

        {/* Details Card */}
        <View style={[styles.detailsCard, { backgroundColor: colors.backgroundCard }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{i18n.t('campaign.details')}</Text>
          {[
            campaign.financialSecurityType && { label: i18n.t('campaign.securityType'), value: campaign.financialSecurityType },
            campaign.minimumPledge && { label: i18n.t('campaign.minimum'), value: `${campaign.minimumPledge.toLocaleString('fr-FR')} €` },
            campaign.duration && { label: i18n.t('campaign.horizon'), value: `${campaign.duration} mois` },
            campaign.distribution && { label: i18n.t('campaign.distribution'), value: DISTRIBUTION_LABELS[campaign.distribution] ?? campaign.distribution },
            sectors.length > 0 && { label: i18n.t('campaign.sectors'), value: sectors.join(', ') },
          ].filter(Boolean).map((item: any, i: number) => (
            <View key={i} style={[styles.detailRow, i > 0 && { borderTopWidth: 1, borderTopColor: colors.borderLight }]}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>{item.label}</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>{item.value}</Text>
            </View>
          ))}
        </View>

        {/* ESG Marks */}
        {(campaign.mark || campaign.markE || campaign.markS || campaign.markG) && (
          <View style={[styles.detailsCard, { backgroundColor: colors.backgroundCard }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>ESG</Text>
            <View style={styles.esgRow}>
              {campaign.mark && (
                <View style={styles.esgItem}>
                  <Text style={[styles.esgValue, { color: brand.accent }]}>{campaign.mark}</Text>
                  <Text style={[styles.esgLabel, { color: colors.textTertiary }]}>Global</Text>
                </View>
              )}
              {campaign.markE && (
                <View style={styles.esgItem}>
                  <Text style={[styles.esgValue, { color: brand.success }]}>{campaign.markE}</Text>
                  <Text style={[styles.esgLabel, { color: colors.textTertiary }]}>E</Text>
                </View>
              )}
              {campaign.markS && (
                <View style={styles.esgItem}>
                  <Text style={[styles.esgValue, { color: brand.info }]}>{campaign.markS}</Text>
                  <Text style={[styles.esgLabel, { color: colors.textTertiary }]}>S</Text>
                </View>
              )}
              {campaign.markG && (
                <View style={styles.esgItem}>
                  <Text style={[styles.esgValue, { color: brand.warning }]}>{campaign.markG}</Text>
                  <Text style={[styles.esgLabel, { color: colors.textTertiary }]}>G</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Description */}
        {campaign.description && (() => {
          const blocks = parseHtmlToBlocks(campaign.description);
          return blocks.length > 0 ? (
            <View style={[styles.detailsCard, { backgroundColor: colors.backgroundCard }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Description</Text>
              {blocks.map((block, idx) => (
                <CampaignBlock key={idx} block={block} colors={colors} />
              ))}
            </View>
          ) : null;
        })()}

        {/* Documents */}
        {campaignDocs.length > 0 && (
          <View style={[styles.detailsCard, { backgroundColor: colors.backgroundCard }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{i18n.t('campaign.documentsTitle')}</Text>
            {campaignDocs.map((doc, idx) => (
              <TouchableOpacity
                key={doc.id ?? idx}
                style={[
                  styles.docRow,
                  idx < campaignDocs.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
                ]}
                onPress={() => doc.url ? router.push({ pathname: '/document/viewer', params: { url: doc.url, title: doc.title ?? '' } }) : undefined}
              >
                <MaterialIcons name="picture-as-pdf" size={22} color={brand.error} />
                <Text style={[styles.docName, { color: colors.text }]} numberOfLines={2}>{doc.title}</Text>
                <MaterialIcons name="open-in-new" size={18} color={brand.accent} />
              </TouchableOpacity>
            ))}
          </View>
        )}

      </ScrollView>

      {/* CTA Buttons */}
      <View style={[styles.ctaContainer, { backgroundColor: colors.background, borderTopColor: colors.borderLight }]}>
        <TouchableOpacity
          style={[styles.ctaSecondary, { borderColor: brand.accent }]}
          activeOpacity={0.9}
          onPress={() => router.push(`/simulator/${id}` as any)}
        >
          <MaterialIcons name="calculate" size={18} color={brand.accent} />
          <Text style={[styles.ctaSecondaryText, { color: brand.accent }]}>{i18n.t('campaign.simulate')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.ctaButton}
          activeOpacity={0.9}
          onPress={() => router.push(`/campaign/checkout?id=${id}` as any)}
        >
          <Text style={styles.ctaText}>{i18n.t('campaign.invest')}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { paddingBottom: spacing['6xl'] },

  // Hero
  heroImage: { height: 220, backgroundColor: '#E5E7EB' },

  // Back button
  backButton: {
    position: 'absolute',
    top: spacing['3xl'],
    left: spacing.md,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Header
  headerSection: { padding: spacing.lg },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  tag: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.xs },
  tagText: { fontSize: fontSize.xs, fontWeight: fontWeight.semibold },
  title: { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold, marginBottom: spacing.sm },
  description: { fontSize: fontSize.sm, lineHeight: 22 },
  sectorsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.md },
  sectorChip: { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.xs },
  sectorText: { fontSize: fontSize.xs },

  // Figures
  figuresCard: {
    marginHorizontal: spacing.lg,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  figuresRow: { flexDirection: 'row', alignItems: 'center' },
  figure: { flex: 1, alignItems: 'center' },
  figureValue: { fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  figureLabel: { fontSize: fontSize.xs, marginTop: spacing.xs },
  figureDivider: { width: 1, height: 40 },

  // Funding
  fundingCard: {
    marginHorizontal: spacing.lg,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  fundingHeader: { flexDirection: 'row', alignItems: 'baseline', marginBottom: spacing.sm },
  fundingAmount: { fontSize: fontSize.xl, fontWeight: fontWeight.bold },
  fundingTarget: { fontSize: fontSize.sm, marginLeft: spacing.xs },
  fundingBar: { height: 8, backgroundColor: 'rgba(255,255,255,0.20)', borderRadius: 4, overflow: 'hidden' },
  fundingFill: { height: '100%', borderRadius: 4 },
  fundingPercent: { fontSize: fontSize.sm, marginTop: spacing.sm },

  // Details
  detailsCard: {
    marginHorizontal: spacing.lg,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginBottom: spacing.lg },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.md },
  detailLabel: { fontSize: fontSize.sm },
  detailValue: { fontSize: fontSize.sm, fontWeight: fontWeight.medium, textAlign: 'right', flex: 1, marginLeft: spacing.lg },

  // ESG
  esgRow: { flexDirection: 'row', justifyContent: 'space-around' },
  esgItem: { alignItems: 'center' },
  esgValue: { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold },
  esgLabel: { fontSize: fontSize.xs, marginTop: spacing.xs },

  // Description body
  descH2: { fontSize: 18, fontWeight: fontWeight.bold, marginTop: spacing.lg, marginBottom: spacing.sm },
  descParagraph: { fontSize: 15, lineHeight: 24, marginBottom: spacing.md },
  descQuote: { borderLeftWidth: 3, paddingLeft: spacing.md, marginVertical: spacing.md },

  // Documents
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  docName: { flex: 1, fontSize: fontSize.sm, fontWeight: fontWeight.medium },

  // CTA
  ctaContainer: {
    padding: spacing.lg,
    borderTopWidth: 1,
    gap: spacing.sm,
  },
  ctaSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  ctaSecondaryText: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  ctaButton: {
    backgroundColor: brand.accent,
    padding: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  ctaText: { color: '#fff', fontSize: fontSize.lg, fontWeight: fontWeight.bold },
});
