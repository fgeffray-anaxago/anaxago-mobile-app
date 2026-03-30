// ============================================================
// Anaxago Mobile — Notification Settings Screen
// ============================================================

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Switch,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import { useNotificationPreferences, useUpdateNotificationPreferences } from '@/src/api/hooks';

interface NotifSetting {
  key: string;
  label: string;
  description: string;
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  push: boolean;
  email: boolean;
}

export default function NotificationsSettingsScreen() {
  const styles = makeStyles();
  const colorScheme = useColorScheme();
  const colors = useColors();

  const NOTIF_CATEGORIES: { key: string; labelKey: string; descKey: string; icon: React.ComponentProps<typeof MaterialIcons>['name'] }[] = [
    { key: 'financial', labelKey: 'notifSettings.financial', descKey: 'notifSettings.financialDesc', icon: 'account-balance-wallet' },
    { key: 'investment', labelKey: 'notifSettings.investment', descKey: 'notifSettings.investmentDesc', icon: 'trending-up' },
    { key: 'campaigns', labelKey: 'notifSettings.campaigns', descKey: 'notifSettings.campaignsDesc', icon: 'campaign' },
    { key: 'gamification', labelKey: 'notifSettings.gamification', descKey: 'notifSettings.gamificationDesc', icon: 'emoji-events' },
    { key: 'content', labelKey: 'notifSettings.content', descKey: 'notifSettings.contentDesc', icon: 'article' },
    { key: 'reminders', labelKey: 'notifSettings.reminders', descKey: 'notifSettings.remindersDesc', icon: 'notifications-active' },
  ];

  const { data: prefsData } = useNotificationPreferences();
  const [initialized, setInitialized] = useState(false);

  const [settings, setSettings] = useState<NotifSetting[]>(
    NOTIF_CATEGORIES.map((cat) => ({
      key: cat.key,
      label: i18n.t(cat.labelKey),
      description: i18n.t(cat.descKey),
      icon: cat.icon,
      push: true,
      email: true,
    })),
  );

  // Load saved preferences from API
  React.useEffect(() => {
    if (prefsData && !initialized) {
      setSettings((prev) =>
        prev.map((s) => ({
          ...s,
          push: prefsData.push?.[s.key] ?? s.push,
          email: prefsData.email?.[s.key] ?? s.email,
        })),
      );
      setInitialized(true);
    }
  }, [prefsData, initialized]);

  const updatePrefs = useUpdateNotificationPreferences();

  const toggleSetting = (key: string, channel: 'push' | 'email') => {
    setSettings((prev) => {
      const updated = prev.map((s) => (s.key === key ? { ...s, [channel]: !s[channel] } : s));
      // Build payload and save to API
      const pushPrefs: Record<string, boolean> = {};
      const emailPrefs: Record<string, boolean> = {};
      for (const s of updated) {
        pushPrefs[s.key] = s.push;
        emailPrefs[s.key] = s.email;
      }
      updatePrefs.mutate({ push: pushPrefs, email: emailPrefs } as any);
      return updated;
    });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Header info */}
        <View style={[styles.infoCard, { backgroundColor: colors.backgroundCard }]}>
          <MaterialIcons name="info-outline" size={20} color={colors.textSecondary} />
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            {i18n.t('notifSettings.infoText')}
          </Text>
        </View>

        {/* Column Headers */}
        <View style={styles.columnHeaders}>
          <View style={{ flex: 1 }} />
          <Text style={[styles.columnLabel, { color: colors.textTertiary }]}>Push</Text>
          <Text style={[styles.columnLabel, { color: colors.textTertiary }]}>Email</Text>
        </View>

        {/* Settings List */}
        <View style={[styles.settingsCard, { backgroundColor: colors.backgroundCard }]}>
          {settings.map((setting, index) => (
            <View
              key={setting.key}
              style={[
                styles.settingRow,
                index < settings.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
              ]}
            >
              <View style={styles.settingInfo}>
                <MaterialIcons name={setting.icon} size={20} color={colors.textSecondary} />
                <View style={styles.settingText}>
                  <Text style={[styles.settingLabel, { color: colors.text }]}>{setting.label}</Text>
                  <Text style={[styles.settingDesc, { color: colors.textTertiary }]}>{setting.description}</Text>
                </View>
              </View>
              <View style={styles.switchesRow}>
                <Switch
                  value={setting.push}
                  onValueChange={() => toggleSetting(setting.key, 'push')}
                  trackColor={{ false: colors.border, true: brand.primary + '80' }}
                  thumbColor={setting.push ? brand.primary : colors.border}
                  style={styles.switchCompact}
                />
                <Switch
                  value={setting.email}
                  onValueChange={() => toggleSetting(setting.key, 'email')}
                  trackColor={{ false: colors.border, true: brand.primary + '80' }}
                  thumbColor={setting.email ? brand.primary : colors.border}
                  style={styles.switchCompact}
                />
              </View>
            </View>
          ))}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing['5xl'] },

  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.lg,
    borderRadius: radius.lg,
    gap: spacing.md,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  infoText: { flex: 1, fontSize: fontSize.sm, lineHeight: 20 },

  columnHeaders: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xs,
  },
  columnLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    textTransform: 'uppercase',
    width: 52,
    textAlign: 'center',
  },

  settingsCard: { borderRadius: radius.lg, ...shadows.card },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
  },
  settingInfo: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  settingText: { flex: 1 },
  settingLabel: { fontSize: fontSize.md, fontWeight: fontWeight.medium },
  settingDesc: { fontSize: fontSize.xs, marginTop: 2, lineHeight: 16 },
  switchesRow: { flexDirection: 'row', gap: spacing.sm },
  switchCompact: { transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] },
});
