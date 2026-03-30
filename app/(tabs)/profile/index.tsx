// ============================================================
// Anaxago Mobile — Profile Screen
// ============================================================

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import Constants from 'expo-constants';
import { useAuth } from '@/src/providers/auth.provider';
import { useGamificationData } from '@/src/api/hooks';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors, levelColors } from '@/src/constants/theme';
import { LEVELS } from '@/src/constants/gamification';
import type { LevelDefinition } from '@/src/constants/gamification';
import type { GamificationLevelName } from '@/src/types';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';

export default function ProfileScreen() {
  const styles = makeStyles();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = useColors();
  const { user, biometricEnabled, logout } = useAuth();
  const { data: gamification } = useGamificationData();

  // Compute level info from points
  const points = gamification?.points ?? 0;
  const currentLevel: LevelDefinition = (() => {
    let current = LEVELS[0];
    for (const level of LEVELS) {
      if (points >= level.threshold) current = level;
    }
    return current;
  })();
  const currentIdx = LEVELS.findIndex((l) => l.name === currentLevel.name);
  const nextLevel = currentIdx < LEVELS.length - 1 ? LEVELS[currentIdx + 1] : null;
  const progressPercent = nextLevel
    ? Math.min(100, Math.round(((points - currentLevel.threshold) / (nextLevel.threshold - currentLevel.threshold)) * 100))
    : 100;

  const handleLogout = () => {
    Alert.alert(
      i18n.t('profile.logoutTitle'),
      i18n.t('profile.logoutMessage'),
      [
        { text: i18n.t('common.cancel'), style: 'cancel' },
        { text: i18n.t('profile.logoutConfirm'), style: 'destructive', onPress: logout },
      ],
    );
  };

  const menuSections: { title: string; items: { icon: React.ComponentProps<typeof MaterialIcons>['name']; label: string; route: string }[] }[] = [
    {
      title: i18n.t('profile.sectionAccount'),
      items: [
        { icon: 'person', label: i18n.t('profile.personalInfo'), route: '/profile/personal' },
        { icon: 'description', label: i18n.t('profile.kycDocuments'), route: '/profile/kyc' },
        { icon: 'account-balance', label: i18n.t('profile.bankAccount'), route: '/profile/bank' },
        { icon: 'payments', label: i18n.t('profile.tax'), route: '/profile/tax' },
        { icon: 'how-to-vote', label: i18n.t('profile.agVotes'), route: '/profile/ag-votes' },
      ],
    },
    {
      title: i18n.t('profile.sectionRewards'),
      items: [
        { icon: 'emoji-events', label: i18n.t('profile.badges'), route: '/profile/badges' },
        { icon: 'bar-chart', label: i18n.t('profile.pointsHistory'), route: '/profile/points-history' },
        { icon: 'track-changes', label: i18n.t('profile.challenges'), route: '/profile/challenges' },
        { icon: 'people', label: i18n.t('profile.referral'), route: '/profile/referral' },
      ],
    },
    {
      title: i18n.t('profile.sectionSettings'),
      items: [
        { icon: 'palette', label: i18n.t('profile.appearance'), route: '/profile/appearance' },
        { icon: 'notifications', label: i18n.t('profile.notifications'), route: '/profile/notifications-settings' },
        { icon: 'lock', label: i18n.t('profile.security'), route: '/profile/security' },
        { icon: 'help-outline', label: i18n.t('profile.help'), route: '/profile/help' },
        { icon: 'gavel', label: i18n.t('profile.legal'), route: '/profile/legal' },
        { icon: 'shield', label: i18n.t('profile.gdprRights'), route: '/profile/gdpr' },
      ],
    },
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={[styles.screenTitle, { color: colors.text }]}>{i18n.t('profile.title')}</Text>

        {/* User Info */}
        <View style={[styles.userCard, { backgroundColor: colors.backgroundCard }]}>
          <View style={styles.avatarContainer}>
            <Text style={styles.avatarText}>
              {(user?.firstName?.[0] ?? 'A')}{(user?.lastName?.[0] ?? '')}
            </Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={[styles.userName, { color: colors.text }]}>
              {user?.firstNameLastName ?? i18n.t('profile.defaultName')}
            </Text>
            <Text style={[styles.userEmail, { color: colors.textSecondary }]}>
              {user?.email ?? ''}
            </Text>
          </View>
        </View>

        {/* Gamification Summary */}
        <View style={[styles.gamificationCard, { backgroundColor: colors.backgroundCard }]}>
          <View style={styles.gamificationHeader}>
            <View style={styles.levelInfo}>
              <View
                style={[
                  styles.levelBadge,
                  { backgroundColor: levelColors[currentLevel?.name ?? 'BRONZE'] + '20' },
                ]}
              >
                <Text
                  style={[
                    styles.levelBadgeText,
                    { color: levelColors[currentLevel?.name ?? 'BRONZE'] },
                  ]}
                >
                  {currentLevel?.name ?? 'BRONZE'}
                </Text>
              </View>
              <Text style={[styles.pointsText, { color: colors.text }]}>
                {(gamification?.points ?? 0).toLocaleString('fr-FR')} {i18n.t('profile.pointsLabel')}
              </Text>
            </View>
            <View style={styles.streakBadge}>
              <MaterialIcons name="local-fire-department" size={18} color={brand.warning} />
              <Text style={[styles.streakDays, { color: colors.text }]}>
                {(gamification?.currentStreak ?? 0) > 0
                  ? i18n.t('gamification.streakDaysShort', { count: gamification?.currentStreak })
                  : i18n.t('gamification.streakDaysShort', { count: 0 })}
              </Text>
            </View>
          </View>

          {/* Progress to next level */}
          {nextLevel && (
            <View style={styles.levelProgress}>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${progressPercent}%`,
                      backgroundColor: levelColors[currentLevel?.name ?? 'BRONZE'],
                    },
                  ]}
                />
              </View>
              <Text style={[styles.nextLevelText, { color: colors.textSecondary }]}>
                {i18n.t('gamification.pointsBeforeLevel', { points: nextLevel.threshold - (gamification?.points ?? 0), level: nextLevel.name })}
              </Text>
            </View>
          )}

          {/* Level benefits preview */}
          <View style={styles.benefitsPreview}>
            {currentLevel?.benefits?.slice(0, 2).map((b: string, i: number) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                <MaterialIcons name="check" size={14} color={colors.textSecondary} />
                <Text style={[styles.benefitText, { color: colors.textSecondary }]}>
                  {b}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Menu Sections */}
        {menuSections.map((section) => (
          <View key={section.title} style={styles.menuSection}>
            <Text style={[styles.menuSectionTitle, { color: colors.textSecondary }]}>
              {section.title}
            </Text>
            <View style={[styles.menuCard, { backgroundColor: colors.backgroundCard }]}>
              {section.items.map((item, i) => (
                <TouchableOpacity
                  key={item.label}
                  style={[
                    styles.menuItem,
                    i < section.items.length - 1
                      ? { borderBottomWidth: 1, borderBottomColor: colors.borderLight }
                      : {},
                  ]}
                  onPress={() => router.push(item.route as any)}
                >
                  <MaterialIcons name={item.icon} size={20} color={colors.textSecondary} />
                  <Text style={[styles.menuLabel, { color: colors.text }]}>{item.label}</Text>
                  <Text style={{ color: colors.textTertiary, fontSize: 16 }}>›</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {/* Logout */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>{i18n.t('profile.logout')}</Text>
        </TouchableOpacity>

        {/* Version */}
        <Text style={[styles.versionText, { color: colors.textTertiary }]}>
          Anaxago v{Constants.expoConfig?.version ?? '1.0.0'}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing['5xl'] },
  screenTitle: { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold, marginBottom: spacing.xl },

  // User card
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: radius.lg,
    gap: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  avatarContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: brand.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { color: '#fff', fontSize: fontSize.xl, fontWeight: fontWeight.bold },
  userInfo: { flex: 1 },
  userName: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold },
  userEmail: { fontSize: fontSize.sm, marginTop: 2 },

  // Gamification
  gamificationCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    marginBottom: spacing.xl,
    ...shadows.card,
  },
  gamificationHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  levelInfo: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  levelBadge: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.sm },
  levelBadgeText: { fontSize: fontSize.sm, fontWeight: fontWeight.bold },
  pointsText: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  streakBadge: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  streakDays: { fontSize: fontSize.md, fontWeight: fontWeight.bold },
  levelProgress: { marginTop: spacing.lg },
  progressBar: { height: 6, backgroundColor: 'rgba(255,255,255,0.20)', borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  nextLevelText: { fontSize: fontSize.xs, marginTop: spacing.xs },
  benefitsPreview: { marginTop: spacing.md, gap: spacing.xs },
  benefitText: { fontSize: fontSize.sm },

  // Menu
  menuSection: { marginBottom: spacing.xl },
  menuSectionTitle: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  menuCard: { borderRadius: radius.lg, ...shadows.card },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  menuLabel: { flex: 1, fontSize: fontSize.md },

  // Logout
  logoutButton: {
    padding: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  logoutText: { color: brand.error, fontSize: fontSize.md, fontWeight: fontWeight.semibold },

  // Version
  versionText: { textAlign: 'center', fontSize: fontSize.xs, marginTop: spacing.lg },
});
