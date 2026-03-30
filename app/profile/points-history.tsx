// ============================================================
// Anaxago Mobile — Points History Screen
// ============================================================

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LEVELS } from '@/src/constants/gamification';
import type { LevelDefinition } from '@/src/constants/gamification';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors, levelColors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { useGamificationData, usePointsHistory } from '@/src/api/hooks';
import { i18n } from '@/src/i18n';

// --- Types ---
interface PointEntry {
  id: string;
  action: string;
  points: number;
  date: string;
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
}

export default function PointsHistoryScreen() {
  const styles = makeStyles();
  const colorScheme = useColorScheme();
  const colors = useColors();
  const { data: gamification } = useGamificationData();
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'earned' | 'spent'>('all');

  const points = gamification?.points ?? 300;

  // Compute level
  let currentLevel: LevelDefinition = LEVELS[0];
  for (const level of LEVELS) {
    if (points >= level.threshold) currentLevel = level;
  }
  const currentIdx = LEVELS.findIndex((l) => l.name === currentLevel.name);
  const nextLevel = currentIdx < LEVELS.length - 1 ? LEVELS[currentIdx + 1] : null;
  const progressPercent = nextLevel
    ? Math.min(100, Math.round(((points - currentLevel.threshold) / (nextLevel.threshold - currentLevel.threshold)) * 100))
    : 100;

  const { data: historyData, isLoading: isLoadingHistory } = usePointsHistory();

  const ACTION_ICONS: Record<string, React.ComponentProps<typeof MaterialIcons>['name']> = {
    APP_OPEN: 'phone-iphone',
    ARTICLE_READ: 'menu-book',
    STREAK_7: 'local-fire-department',
    CARD_ACTIVATION: 'credit-card',
    PORTFOLIO_VIEW: 'pie-chart',
    BIOMETRIC_SETUP: 'fingerprint',
    INVESTMENT: 'trending-up',
    REFERRAL: 'people',
    DAILY_LOGIN: 'login',
  };

  const rawHistory = historyData?.pages
    ? historyData.pages.flatMap((page: any) => Array.isArray(page) ? page : (page['hydra:member'] ?? []))
    : [];
  const history: PointEntry[] = rawHistory.map((entry: any, idx: number) => ({
    id: entry.id?.toString() ?? idx.toString(),
    action: entry.action ?? entry.label ?? '—',
    points: entry.pointsAwarded ?? entry.points ?? 0,
    date: entry.createdAt ? new Date(entry.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }) : '—',
    icon: ACTION_ICONS[entry.action] ?? 'star',
  }));

  const filters = [
    { key: 'all' as const, label: i18n.t('common.all') },
    { key: 'earned' as const, label: i18n.t('pointsHistory.filterEarned') },
    { key: 'spent' as const, label: i18n.t('pointsHistory.filterSpent') },
  ];

  const filteredHistory = history.filter((entry) => {
    if (selectedFilter === 'earned') return entry.points > 0;
    if (selectedFilter === 'spent') return entry.points < 0;
    return true;
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Points Summary */}
        <View style={[styles.summaryCard, { backgroundColor: brand.primary }]}>
          <Text style={styles.summaryLabel}>{i18n.t('pointsHistory.totalPoints')}</Text>
          <Text style={styles.summaryPoints}>{points.toLocaleString('fr-FR')}</Text>
          <View style={styles.levelRow}>
            <View style={[styles.levelDot, { backgroundColor: levelColors[currentLevel.name] }]} />
            <Text style={styles.levelName}>{currentLevel.name}</Text>
          </View>
          {nextLevel && (
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${progressPercent}%`, backgroundColor: levelColors[currentLevel.name] },
                  ]}
                />
              </View>
              <Text style={styles.progressText}>
                {i18n.t('pointsHistory.nextLevel', { points: (nextLevel.threshold - points).toLocaleString('fr-FR'), level: nextLevel.name })}
              </Text>
            </View>
          )}
        </View>

        {/* Filters */}
        <View style={styles.filtersRow}>
          {filters.map((f) => (
            <TouchableOpacity
              key={f.key}
              style={[
                styles.filterChip,
                selectedFilter === f.key
                  ? { backgroundColor: brand.accent }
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
        </View>

        {/* History List */}
        <View style={[styles.historyCard, { backgroundColor: colors.backgroundCard }]}>
          {filteredHistory.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialIcons name="history" size={40} color={colors.textTertiary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {i18n.t('pointsHistory.empty')}
              </Text>
            </View>
          ) : (
            filteredHistory.map((entry, index) => {
              const isLast = index === filteredHistory.length - 1;
              return (
                <View
                  key={entry.id}
                  style={[
                    styles.historyRow,
                    !isLast && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
                  ]}
                >
                  <View style={[styles.historyIcon, { backgroundColor: (entry.points > 0 ? brand.success : brand.error) + '12' }]}>
                    <MaterialIcons
                      name={entry.icon}
                      size={20}
                      color={entry.points > 0 ? brand.success : brand.error}
                    />
                  </View>
                  <View style={styles.historyInfo}>
                    <Text style={[styles.historyAction, { color: colors.text }]}>{entry.action}</Text>
                    <Text style={[styles.historyDate, { color: colors.textTertiary }]}>{entry.date}</Text>
                  </View>
                  <Text
                    style={[
                      styles.historyPoints,
                      { color: entry.points > 0 ? brand.success : brand.error },
                    ]}
                  >
                    {entry.points > 0 ? '+' : ''}{entry.points} pts
                  </Text>
                </View>
              );
            })
          )}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing['5xl'] },

  // Summary
  summaryCard: {
    borderRadius: radius.lg,
    padding: spacing.xl,
    marginBottom: spacing.xl,
    alignItems: 'center',
    ...shadows.lg,
  },
  summaryLabel: { color: 'rgba(255,255,255,0.7)', fontSize: fontSize.sm },
  summaryPoints: { color: '#fff', fontSize: fontSize.hero, fontWeight: fontWeight.bold, marginTop: spacing.xs },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.sm },
  levelDot: { width: 10, height: 10, borderRadius: 5 },
  levelName: { color: '#fff', fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  progressContainer: { width: '100%', marginTop: spacing.lg },
  progressBar: { height: 6, backgroundColor: 'rgba(255,255,255,0.20)', borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  progressText: { color: 'rgba(255,255,255,0.6)', fontSize: fontSize.xs, marginTop: spacing.xs, textAlign: 'center' },

  // Filters
  filtersRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  filterChip: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radius.full },
  filterText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },

  // History
  historyCard: { borderRadius: radius.lg, ...shadows.card },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  historyIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  historyInfo: { flex: 1 },
  historyAction: { fontSize: fontSize.md, fontWeight: fontWeight.medium },
  historyDate: { fontSize: fontSize.xs, marginTop: 2 },
  historyPoints: { fontSize: fontSize.md, fontWeight: fontWeight.bold },

  // Empty
  emptyState: { alignItems: 'center', padding: spacing['3xl'] },
  emptyText: { fontSize: fontSize.sm, marginTop: spacing.md },
});
