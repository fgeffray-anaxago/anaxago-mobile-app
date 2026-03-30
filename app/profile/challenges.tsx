// ============================================================
// Anaxago Mobile — Challenges Screen
// ============================================================

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useChallenges } from '@/src/api/hooks';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';

// --- Types ---
type ChallengeStatus = 'active' | 'completed' | 'expired';

interface Challenge {
  id: string;
  title: string;
  description: string;
  reward: number;
  durationDays: number;
  status: ChallengeStatus;
  progress: number; // 0-100
  daysLeft?: number;
}

function getStatusConfig(status: ChallengeStatus, themeColors: (typeof Colors)['light'] | (typeof Colors)['dark']) {
  switch (status) {
    case 'completed':
      return { icon: 'check-circle' as const, color: brand.success, label: i18n.t('challenges.statusCompleted') };
    case 'expired':
      return { icon: 'timer-off' as const, color: themeColors.textTertiary, label: i18n.t('challenges.statusExpired') };
    default:
      return { icon: 'play-circle-filled' as const, color: brand.accent, label: i18n.t('challenges.statusActive') };
  }
}

export default function ChallengesScreen() {
  const styles = makeStyles();
  const colorScheme = useColorScheme();
  const themeColors = Colors[colorScheme ?? 'light'];

  const { data: challengesData, isLoading } = useChallenges();

  const rawChallenges = challengesData && 'hydra:member' in (challengesData as any)
    ? (challengesData as any)['hydra:member']
    : Array.isArray(challengesData) ? challengesData : [];
  const challenges: Challenge[] = rawChallenges.map((c: any) => {
    const target = c.targetValue ?? 1;
    const current = c.currentValue ?? 0;
    const progress = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
    return {
      id: c.id ?? '',
      title: c.title ?? '—',
      description: c.description ?? '',
      reward: c.pointsReward ?? c.reward ?? 0,
      durationDays: c.durationDays ?? 30,
      status: (c.status?.toLowerCase() ?? 'active') as ChallengeStatus,
      progress,
      daysLeft: c.daysLeft,
    };
  });

  const activeChallenges = challenges.filter((c) => c.status === 'active');
  const pastChallenges = challenges.filter((c) => c.status !== 'active');

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: themeColors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Active Challenges */}
        {activeChallenges.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: themeColors.textSecondary }]}>
              {i18n.t('challenges.sectionActive')}
            </Text>

            {activeChallenges.map((challenge) => (
              <View key={challenge.id} style={[styles.challengeCard, { backgroundColor: themeColors.backgroundCard }]}>
                <View style={styles.challengeHeader}>
                  <View style={[styles.rewardBadge, { backgroundColor: brand.accent + '15' }]}>
                    <MaterialIcons name="star" size={14} color={brand.accent} />
                    <Text style={[styles.rewardText, { color: brand.accent }]}>
                      +{challenge.reward} pts
                    </Text>
                  </View>
                  {challenge.daysLeft !== undefined && (
                    <Text style={[styles.daysLeft, { color: challenge.daysLeft <= 3 ? brand.error : themeColors.textSecondary }]}>
                      {i18n.t('challenges.daysLeft', { count: challenge.daysLeft })}
                    </Text>
                  )}
                </View>

                <Text style={[styles.challengeTitle, { color: themeColors.text }]}>
                  {challenge.title}
                </Text>
                <Text style={[styles.challengeDescription, { color: themeColors.textSecondary }]}>
                  {challenge.description}
                </Text>

                {/* Progress */}
                <View style={styles.progressContainer}>
                  <View style={styles.progressBar}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${challenge.progress}%`, backgroundColor: brand.accent },
                      ]}
                    />
                  </View>
                  <Text style={[styles.progressText, { color: themeColors.textTertiary }]}>
                    {challenge.progress}%
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Past Challenges */}
        {pastChallenges.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: themeColors.textSecondary }]}>
              {i18n.t('challenges.sectionPast')}
            </Text>

            {pastChallenges.map((challenge) => {
              const statusConfig = getStatusConfig(challenge.status, themeColors);
              return (
                <View
                  key={challenge.id}
                  style={[
                    styles.challengeCard,
                    { backgroundColor: themeColors.backgroundCard, opacity: challenge.status === 'expired' ? 0.6 : 1 },
                  ]}
                >
                  <View style={styles.challengeHeader}>
                    <View style={[styles.statusBadge, { backgroundColor: statusConfig.color + '15' }]}>
                      <MaterialIcons name={statusConfig.icon} size={14} color={statusConfig.color} />
                      <Text style={[styles.statusText, { color: statusConfig.color }]}>
                        {statusConfig.label}
                      </Text>
                    </View>
                    <Text style={[styles.rewardSmall, { color: themeColors.textTertiary }]}>
                      +{challenge.reward} pts
                    </Text>
                  </View>
                  <Text style={[styles.challengeTitle, { color: themeColors.text }]}>{challenge.title}</Text>
                  <Text style={[styles.challengeDescription, { color: themeColors.textSecondary }]}>
                    {challenge.description}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        {/* Empty State */}
        {challenges.length === 0 && (
          <View style={[styles.emptyCard, { backgroundColor: themeColors.backgroundCard }]}>
            <MaterialIcons name="track-changes" size={48} color={themeColors.textTertiary} />
            <Text style={[styles.emptyTitle, { color: themeColors.text }]}>
              {i18n.t('challenges.emptyTitle')}
            </Text>
            <Text style={[styles.emptySubtitle, { color: themeColors.textSecondary }]}>
              {i18n.t('challenges.emptySubtitle')}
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

  section: { marginBottom: spacing.xl },
  sectionTitle: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },

  // Challenge Card
  challengeCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  challengeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  rewardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.xs,
  },
  rewardText: { fontSize: fontSize.sm, fontWeight: fontWeight.bold },
  daysLeft: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  challengeTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginBottom: spacing.xs },
  challengeDescription: { fontSize: fontSize.sm, lineHeight: 20, marginBottom: spacing.md },

  // Progress
  progressContainer: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  progressBar: { flex: 1, height: 6, backgroundColor: 'rgba(255,255,255,0.20)', borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  progressText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium, width: 36 },

  // Status
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.xs,
  },
  statusText: { fontSize: fontSize.xs, fontWeight: fontWeight.medium },
  rewardSmall: { fontSize: fontSize.sm },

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
