// ============================================================
// Anaxago Mobile — Pulse (Home) Screen
// ============================================================

import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useAuth } from '@/src/providers/auth.provider';
import { useNotifications } from '@/src/providers/notification.provider';
import { useGamificationData, useWalletData, useCard, usePortfolio, usePulse, usePortfolioPerformance } from '@/src/api/hooks';
import { Sparkline } from '@/src/components/sparkline';
import { LEVELS } from '@/src/constants/gamification';
import type { LevelDefinition } from '@/src/constants/gamification';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors, levelColors } from '@/src/constants/theme';
import type { GamificationLevelName } from '@/src/types';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import type { PulseEvent } from '@/src/types';

function getLevelInfo(points: number): { currentLevel: LevelDefinition; nextLevel: LevelDefinition | null; progressPercent: number } {
  let current = LEVELS[0];
  for (const level of LEVELS) {
    if (points >= level.threshold) current = level;
  }
  const idx = LEVELS.findIndex((l) => l.name === current.name);
  const next = idx < LEVELS.length - 1 ? LEVELS[idx + 1] : null;
  let progress = 100;
  if (next) {
    progress = Math.min(100, Math.round(((points - current.threshold) / (next.threshold - current.threshold)) * 100));
  }
  return { currentLevel: current, nextLevel: next, progressPercent: progress };
}

const EVENT_TYPE_COLOR: Record<PulseEvent['type'], string> = {
  DIVIDEND: brand.success,
  INVESTMENT: brand.primary,
  ARTICLE: brand.accent,
  CAMPAIGN: brand.info,
  CARD_PAYMENT: brand.warning,
  LEVEL_UP: brand.accent,
  BADGE: brand.accent,
};

function formatEur(value: number): string {
  return value.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
}

export default function PulseScreen() {
  const styles = makeStyles();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const [refreshing, setRefreshing] = useState(false);

  const { user } = useAuth();
  const { unreadCount } = useNotifications();
  const { data: gamification } = useGamificationData();
  const { data: card } = useCard();
  const { data: portfolio, isLoading: portfolioLoading, error: portfolioError, refetch: refetchPortfolio } = usePortfolio();
  const { data: pulse, refetch: refetchPulse } = usePulse();
  const { data: perfHistory } = usePortfolioPerformance();

  const { width: screenWidth } = useWindowDimensions();
  const colors = useColors();
  const points = gamification?.points ?? 0;
  const { currentLevel, nextLevel, progressPercent } = getLevelInfo(points);
  const streakDays = gamification?.currentStreak ?? 0;
  const pointsToNext = nextLevel ? nextLevel.threshold - points : 0;

  // Sparkline data
  const sparkData = useMemo(() => {
    if (!perfHistory) return [];
    const raw = Array.isArray(perfHistory) ? perfHistory : (perfHistory as any)['hydra:member'] ?? [];
    return raw as { date: string; value: number }[];
  }, [perfHistory]);

  // Portfolio values
  const patrimoineValue = portfolio?.totalValue?.value;
  const patrimoineFormatted = patrimoineValue != null ? formatEur(patrimoineValue) : formatEur(0);
  const performanceYTD = portfolio?.performanceYTD;
  const performanceLabel =
    performanceYTD != null
      ? `${performanceYTD >= 0 ? '\u25B2' : '\u25BC'} ${performanceYTD >= 0 ? '+' : ''}${performanceYTD.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}% depuis janv.`
      : '';

  // Activity feed — prefer real pulse events, fallback to demo
  const pulseEvents = pulse?.recentEvents;
  const hasRealEvents = pulseEvents && pulseEvents.length > 0;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetchPortfolio(), refetchPulse()]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchPortfolio, refetchPulse]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.greeting, { color: colors.text }]}>
              {i18n.t('home.greeting', { name: user?.firstName ?? i18n.t('home.defaultUser') })}
            </Text>
            <View style={styles.levelBadge}>
              <View style={[styles.levelDot, { backgroundColor: levelColors[currentLevel.name] }]} />
              <Text style={[styles.levelText, { color: colors.textSecondary }]}>
                {currentLevel.name} · {points} pts
              </Text>
            </View>
          </View>
          <TouchableOpacity style={styles.notifButton} onPress={() => router.push('/notifications')}>
            <MaterialIcons name="notifications" size={24} color={colors.text} />
            {unreadCount > 0 && (
              <View style={styles.notifBadge}>
                <Text style={styles.notifBadgeText}>{unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Patrimoine */}
        <TouchableOpacity
          style={[styles.card, styles.patrimoineCard, { backgroundColor: brand.primary }]}
          onPress={() => router.push('/(tabs)/portfolio' as any)}
          activeOpacity={0.9}
        >
          <Text style={styles.patrimoineLabel}>{i18n.t('home.patrimonyLabel')}</Text>
          {portfolioLoading ? (
            <ActivityIndicator color="#fff" size="small" style={{ marginVertical: spacing.md }} />
          ) : portfolioError ? (
            <Text style={styles.patrimoineAmount}>{patrimoineFormatted}</Text>
          ) : (
            <Text style={styles.patrimoineAmount}>{patrimoineFormatted}</Text>
          )}
          <View style={styles.performanceRow}>
            <Text style={styles.performanceText}>{performanceLabel}</Text>
          </View>
          <View style={styles.sparklineContainer}>
            <Text style={styles.sparklineLabel}>{i18n.t('home.sparklineTitle')}</Text>
            <Sparkline
              data={sparkData.length >= 2 ? sparkData : [{ date: '', value: 0 }, { date: '', value: 0 }]}
              width={screenWidth - spacing.lg * 4}
              height={40}
              lineColor="#2ECC71"
            />
            {sparkData.length < 2 && (
              <View style={styles.sparklineEmptyOverlay}>
                <MaterialIcons name="show-chart" size={16} color="rgba(255,255,255,0.5)" />
                <Text style={styles.sparklineEmptyText}>
                  {i18n.t('home.sparklineEmpty')}
                </Text>
              </View>
            )}
          </View>
        </TouchableOpacity>

        {/* Carte Anaxago */}
        <TouchableOpacity
          style={[styles.card, { backgroundColor: colors.backgroundCard }]}
          onPress={() => router.push('/(tabs)/wallet' as any)}
          activeOpacity={0.9}
        >
          <View style={styles.cardRow}>
            <MaterialIcons name="credit-card" size={24} color={brand.accent} />
            <View style={styles.cardInfo}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>{i18n.t('home.cardLabel')}</Text>
              <Text style={[styles.cardBalance, { color: colors.textSecondary }]}>
                {i18n.t('home.balanceLabel', { amount: pulse?.wallet?.balance?.value != null ? formatEur(pulse.wallet.balance.value) : '0,00 €' })}{card?.last4 ? ` · \u2022\u2022\u2022${card.last4}` : ''}
              </Text>
            </View>
            <Text style={{ color: colors.textTertiary, fontSize: 20 }}>{'\u203A'}</Text>
          </View>
        </TouchableOpacity>

        {/* Regularite & Progression */}
        <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
          <View style={styles.streakRow}>
            <MaterialIcons name="local-fire-department" size={20} color={brand.warning} />
            <View>
              <Text style={[styles.streakText, { color: colors.text }]}>
                {streakDays > 0
                  ? i18n.t('home.streakDays', { count: streakDays })
                  : i18n.t('home.streakStart')}
              </Text>
              <Text style={[styles.streakSubtext, { color: colors.textTertiary }]}>
                {streakDays > 0
                  ? i18n.t('home.streakContinue')
                  : i18n.t('home.streakBegin')}
              </Text>
            </View>
          </View>
          <View style={styles.levelProgressContainer}>
            <View style={styles.progressBar}>
              <View
                style={[styles.progressFill, { width: `${progressPercent}%`, backgroundColor: levelColors[currentLevel.name] }]}
              />
            </View>
            <Text style={[styles.progressLabel, { color: colors.textTertiary }]}>
              {nextLevel
                ? i18n.t('home.pointsBeforeLevel', { points: pointsToNext.toLocaleString('fr-FR'), level: nextLevel.name })
                : i18n.t('home.maxLevel')}
            </Text>
          </View>
        </View>

        {/* Fil du jour */}
        <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.lg }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <MaterialIcons name="article" size={20} color={colors.text} />
              <Text style={[{ fontSize: fontSize.lg, fontWeight: fontWeight.semibold }, { color: colors.text }]}>{i18n.t('home.feedTitle')}</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/articles' as any)}>
              <Text style={{ color: brand.accent, fontSize: fontSize.sm, fontWeight: fontWeight.semibold }}>{i18n.t('home.seeAll')}</Text>
            </TouchableOpacity>
          </View>
          {hasRealEvents
            ? pulseEvents.map((ev) => (
                <TouchableOpacity
                  key={ev.id}
                  style={styles.eventRow}
                  onPress={() => ev.actionUrl && router.push(ev.actionUrl as any)}
                >
                  <View style={[styles.eventDot, { backgroundColor: EVENT_TYPE_COLOR[ev.type] ?? brand.accent }]} />
                  <View style={styles.eventContent}>
                    <Text style={[styles.eventTitle, { color: colors.text }]}>{ev.title}</Text>
                    <Text style={[styles.eventSubtitle, { color: colors.textSecondary }]}>{ev.subtitle ?? ''}</Text>
                  </View>
                </TouchableOpacity>
              ))
            : (
              <View style={{ alignItems: 'center', paddingVertical: spacing.lg }}>
                <MaterialIcons name="feed" size={32} color={colors.textTertiary} />
                <Text style={{ color: colors.textTertiary, fontSize: fontSize.sm, marginTop: spacing.sm, textAlign: 'center' }}>
                  {i18n.t('home.feedEmpty')}
                </Text>
              </View>
            )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing['5xl'] },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.xl },
  greeting: { fontSize: fontSize.xl, fontWeight: fontWeight.bold },
  levelBadge: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.xs, gap: spacing.xs },
  levelDot: { width: 8, height: 8, borderRadius: 4 },
  levelText: { fontSize: fontSize.sm },
  notifButton: { position: 'relative', padding: spacing.xs },
  notifBadge: { position: 'absolute', top: 0, right: 0, backgroundColor: brand.error, borderRadius: 10, minWidth: 18, height: 18, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 3 },
  notifBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  card: { borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md, ...shadows.card },
  patrimoineCard: { paddingVertical: spacing.xl },
  patrimoineLabel: { color: 'rgba(255,255,255,0.7)', fontSize: fontSize.sm, marginBottom: spacing.xs },
  patrimoineAmount: { color: '#fff', fontSize: fontSize['3xl'], fontWeight: fontWeight.bold },
  performanceRow: { flexDirection: 'row', marginTop: spacing.xs },
  performanceText: { color: '#2ECC71', fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  sparklineContainer: { marginTop: spacing.md },
  sparklineLabel: { color: 'rgba(255,255,255,0.5)', fontSize: fontSize.xs, marginBottom: spacing.xs },
  sparklineEmptyOverlay: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, marginTop: spacing.xs },
  sparklineEmptyText: { color: 'rgba(255,255,255,0.4)', fontSize: fontSize.xs },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  cardInfo: { flex: 1 },
  cardTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  cardBalance: { fontSize: fontSize.sm, marginTop: 2 },
  streakRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, marginBottom: spacing.md },
  streakText: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  streakSubtext: { fontSize: fontSize.xs, marginTop: 2, opacity: 0.6 },
  levelProgressContainer: { marginTop: spacing.xs },
  progressBar: { height: 6, backgroundColor: 'rgba(255,255,255,0.20)', borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  progressLabel: { fontSize: fontSize.xs, marginTop: spacing.xs },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginBottom: spacing.lg },
  eventRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.md, gap: spacing.md },
  eventDot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
  eventContent: { flex: 1 },
  eventTitle: { fontSize: fontSize.md, fontWeight: fontWeight.medium },
  eventSubtitle: { fontSize: fontSize.sm, marginTop: 2 },
});
