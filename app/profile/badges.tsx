// ============================================================
// Anaxago Mobile — Badges Screen
// ============================================================

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import { useBadges } from '@/src/api/hooks';

// Map badge icon names to MaterialIcons
const BADGE_ICONS: Record<string, React.ComponentProps<typeof MaterialIcons>['name']> = {
  rocket: 'rocket-launch',
  'pie-chart': 'pie-chart',
  flame: 'local-fire-department',
  'check-square': 'how-to-vote',
  'credit-card': 'credit-card',
  users: 'people',
  'book-open': 'menu-book',
  'trending-up': 'trending-up',
};

const CATEGORY_LABELS: Record<string, string> = {
  investment: 'badges.categoryInvestment',
  engagement: 'badges.categoryEngagement',
  governance: 'badges.categoryGovernance',
  card: 'badges.categoryCard',
  social: 'badges.categorySocial',
  content: 'badges.categoryContent',
  general: 'badges.categoryGeneral',
};

interface BadgeItem {
  slug: string;
  name: string;
  description: string;
  category: string;
  icon?: string;
  unlocked: boolean;
  unlockedAt: string | null;
  pointsReward: number;
}

export default function BadgesScreen() {
  const styles = makeStyles();
  const colorScheme = useColorScheme();
  const colors = useColors();

  const { data: badgesData, isLoading } = useBadges();
  const rawBadges: BadgeItem[] = badgesData && 'hydra:member' in (badgesData as any)
    ? (badgesData as any)['hydra:member']
    : Array.isArray(badgesData) ? badgesData : [];

  const earnedCount = rawBadges.filter((b) => b.unlocked).length;
  const totalCount = rawBadges.length;

  // Group by category
  const categories = rawBadges.reduce((acc, badge) => {
    const cat = badge.category ?? 'general';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(badge);
    return acc;
  }, {} as Record<string, BadgeItem[]>);

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={brand.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Summary */}
        <View style={[styles.summaryCard, { backgroundColor: colors.backgroundCard }]}>
          <View style={styles.summaryIcon}>
            <MaterialIcons name="emoji-events" size={32} color={brand.accent} />
          </View>
          <Text style={[styles.summaryCount, { color: colors.text }]}>
            {earnedCount}/{totalCount}
          </Text>
          <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
            {i18n.t('badges.earned')}
          </Text>
        </View>

        {/* Badge Categories */}
        {Object.entries(categories).map(([category, categoryBadges]) => (
          <View key={category} style={styles.categorySection}>
            <Text style={[styles.categoryTitle, { color: colors.textSecondary }]}>
              {i18n.t(CATEGORY_LABELS[category] ?? category)}
            </Text>

            <View style={[styles.badgesCard, { backgroundColor: colors.backgroundCard }]}>
              {categoryBadges.map((badge, index) => {
                const isEarned = badge.unlocked;
                const isLast = index === categoryBadges.length - 1;
                const iconName = BADGE_ICONS[badge.icon ?? ''] ?? 'star';

                return (
                  <View
                    key={badge.slug}
                    style={[
                      styles.badgeRow,
                      !isLast && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
                    ]}
                  >
                    <View
                      style={[
                        styles.badgeIcon,
                        {
                          backgroundColor: isEarned ? brand.accent + '15' : colors.background,
                        },
                      ]}
                    >
                      <MaterialIcons
                        name={iconName}
                        size={24}
                        color={isEarned ? brand.accent : colors.textTertiary}
                      />
                    </View>
                    <View style={styles.badgeInfo}>
                      <Text
                        style={[
                          styles.badgeName,
                          { color: isEarned ? colors.text : colors.textTertiary },
                        ]}
                      >
                        {badge.name}
                      </Text>
                      <Text
                        style={[
                          styles.badgeDescription,
                          { color: isEarned ? colors.textSecondary : colors.textTertiary },
                        ]}
                      >
                        {badge.description}
                      </Text>
                    </View>
                    {isEarned ? (
                      <MaterialIcons name="check-circle" size={20} color={brand.success} />
                    ) : (
                      <MaterialIcons name="lock" size={20} color={colors.textTertiary} />
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        ))}

        {/* Empty State */}
        {rawBadges.length === 0 && (
          <View style={[styles.emptyCard, { backgroundColor: colors.backgroundCard }]}>
            <MaterialIcons name="emoji-events" size={48} color={colors.textTertiary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {i18n.t('badges.emptyTitle')}
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              {i18n.t('badges.emptySubtitle')}
            </Text>
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing['5xl'] },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // Summary
  summaryCard: {
    alignItems: 'center',
    padding: spacing.xl,
    borderRadius: radius.lg,
    marginBottom: spacing.xl,
    ...shadows.card,
  },
  summaryIcon: { marginBottom: spacing.sm },
  summaryCount: { fontSize: fontSize['3xl'], fontWeight: fontWeight.bold },
  summaryLabel: { fontSize: fontSize.sm, marginTop: spacing.xs },

  // Category
  categorySection: { marginBottom: spacing.xl },
  categoryTitle: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  badgesCard: { borderRadius: radius.lg, ...shadows.card },

  // Badge Row
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  badgeIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeInfo: { flex: 1 },
  badgeName: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  badgeDescription: { fontSize: fontSize.sm, marginTop: 2 },

  // Empty
  emptyCard: {
    alignItems: 'center',
    padding: spacing['3xl'],
    borderRadius: radius.lg,
    ...shadows.card,
  },
  emptyTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginTop: spacing.lg },
  emptySubtitle: { fontSize: fontSize.sm, textAlign: 'center', marginTop: spacing.sm },
});
