// ============================================================
// Anaxago Mobile — Security & Login Screen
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
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useAuth } from '@/src/providers/auth.provider';
import {
  useToggleBiometric,
  useSessions,
  useRevokeSession,
} from '@/src/api/hooks';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';

export default function SecurityScreen() {
  const styles = makeStyles();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = useColors();
  const {
    biometricAvailable,
    biometricEnabled,
    pinEnabled: authPinEnabled,
    enableBiometric,
    disableBiometric,
    removePin,
  } = useAuth();

  const toggleBiometricApi = useToggleBiometric();
  const { data: sessions, isLoading: sessionsLoading } = useSessions();
  const revokeSessionMutation = useRevokeSession();

  const handleToggleBiometric = async (value: boolean) => {
    try {
      if (value) {
        const success = await enableBiometric();
        if (success) {
          // Also persist to backend
          toggleBiometricApi.mutate(true);
        }
      } else {
        await disableBiometric();
        toggleBiometricApi.mutate(false);
      }
    } catch {
      Alert.alert(i18n.t('common.error'), i18n.t('common.errorRetry'));
    }
  };

  const handleTogglePin = (value: boolean) => {
    if (value) {
      // Navigate to PIN setup
      router.push({ pathname: '/(auth)/pin-setup', params: { mode: 'setup' } } as any);
    } else {
      Alert.alert(
        i18n.t('security.pin'),
        i18n.t('security.disablePinConfirm'),
        [
          { text: i18n.t('common.cancel'), style: 'cancel' },
          {
            text: i18n.t('common.confirm'),
            style: 'destructive',
            onPress: async () => {
              await removePin();
            },
          },
        ],
      );
    }
  };

  const handleChangePin = () => {
    router.push({ pathname: '/(auth)/pin-setup', params: { mode: 'change' } } as any);
  };

  const handleChangePassword = () => {
    router.push('/profile/change-password' as any);
  };

  const handleRevokeSession = (sessionId: string) => {
    Alert.alert(
      i18n.t('security.sectionSessions'),
      i18n.t('security.revokeSessionConfirm'),
      [
        { text: i18n.t('common.cancel'), style: 'cancel' },
        {
          text: i18n.t('security.revoke'),
          style: 'destructive',
          onPress: () => revokeSessionMutation.mutate(sessionId),
        },
      ],
    );
  };

  const sessionsList = Array.isArray(sessions) ? sessions : [];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Authentication */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          {i18n.t('security.sectionAuth')}
        </Text>
        <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
          {/* Biometric */}
          {biometricAvailable && (
            <View style={[styles.settingRow, { borderBottomWidth: 1, borderBottomColor: colors.borderLight }]}>
              <MaterialIcons name="fingerprint" size={22} color={colors.textSecondary} />
              <View style={styles.settingInfo}>
                <Text style={[styles.settingLabel, { color: colors.text }]}>
                  {i18n.t('security.biometric')}
                </Text>
                <Text style={[styles.settingDesc, { color: colors.textTertiary }]}>
                  {i18n.t('security.biometricDesc')}
                </Text>
              </View>
              <Switch
                value={biometricEnabled}
                onValueChange={handleToggleBiometric}
                trackColor={{ false: colors.border, true: brand.primary + '80' }}
                thumbColor={biometricEnabled ? brand.primary : colors.border}
                style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
              />
            </View>
          )}

          {/* PIN */}
          <View style={[styles.settingRow, { borderBottomWidth: 1, borderBottomColor: colors.borderLight }]}>
            <MaterialIcons name="pin" size={22} color={colors.textSecondary} />
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>
                {i18n.t('security.pin')}
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textTertiary }]}>
                {i18n.t('security.pinDesc')}
              </Text>
            </View>
            <Switch
              value={authPinEnabled ?? false}
              onValueChange={handleTogglePin}
              trackColor={{ false: colors.border, true: brand.primary + '80' }}
              thumbColor={authPinEnabled ? brand.primary : colors.border}
              style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
            />
          </View>

          {/* Change PIN — only if PIN is enabled */}
          {authPinEnabled && (
            <TouchableOpacity style={styles.settingRow} onPress={handleChangePin}>
              <MaterialIcons name="dialpad" size={22} color={colors.textSecondary} />
              <View style={styles.settingInfo}>
                <Text style={[styles.settingLabel, { color: colors.text }]}>
                  {i18n.t('security.changePin')}
                </Text>
              </View>
              <Text style={{ color: colors.textTertiary, fontSize: 16 }}>›</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Password */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          {i18n.t('security.sectionPassword')}
        </Text>
        <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
          <TouchableOpacity style={styles.settingRow} onPress={handleChangePassword}>
            <MaterialIcons name="lock" size={22} color={colors.textSecondary} />
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>
                {i18n.t('security.changePassword')}
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textTertiary }]}>
                {i18n.t('security.changePasswordDesc')}
              </Text>
            </View>
            <Text style={{ color: colors.textTertiary, fontSize: 16 }}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Sessions */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          {i18n.t('security.sectionSessions')}
        </Text>
        <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
          {sessionsLoading ? (
            <ActivityIndicator size="small" color={brand.accent} style={{ padding: spacing.lg }} />
          ) : sessionsList.length > 0 ? (
            sessionsList.map((session, idx) => (
              <View
                key={session.id}
                style={[
                  styles.sessionRow,
                  idx < sessionsList.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
                ]}
              >
                <MaterialIcons
                  name={session.platform === 'IOS' ? 'phone-iphone' : session.platform === 'ANDROID' ? 'phone-android' : 'computer'}
                  size={22}
                  color={session.isCurrent ? brand.success : colors.textSecondary}
                />
                <View style={styles.settingInfo}>
                  <Text style={[styles.settingLabel, { color: colors.text }]}>
                    {session.deviceName ?? (session.isCurrent ? i18n.t('security.currentDevice') : i18n.t('security.webBrowser'))}
                  </Text>
                  <Text style={[styles.settingDesc, { color: colors.textTertiary }]}>
                    {session.isCurrent ? i18n.t('security.activeNow') : i18n.t('security.lastSeen', { date: new Date(session.lastActiveAt).toLocaleDateString('fr-FR') })}
                  </Text>
                </View>
                {session.isCurrent ? (
                  <View style={[styles.activeBadge, { backgroundColor: brand.success + '15' }]}>
                    <Text style={[styles.activeText, { color: brand.success }]}>
                      {i18n.t('security.active')}
                    </Text>
                  </View>
                ) : (
                  <TouchableOpacity onPress={() => handleRevokeSession(session.id)}>
                    <MaterialIcons name="logout" size={20} color={brand.error} />
                  </TouchableOpacity>
                )}
              </View>
            ))
          ) : (
            <View style={styles.sessionRow}>
              <MaterialIcons name="phone-iphone" size={22} color={brand.success} />
              <View style={styles.settingInfo}>
                <Text style={[styles.settingLabel, { color: colors.text }]}>
                  {i18n.t('security.currentDevice')}
                </Text>
                <Text style={[styles.settingDesc, { color: colors.textTertiary }]}>
                  {i18n.t('security.activeNow')}
                </Text>
              </View>
              <View style={[styles.activeBadge, { backgroundColor: brand.success + '15' }]}>
                <Text style={[styles.activeText, { color: brand.success }]}>
                  {i18n.t('security.active')}
                </Text>
              </View>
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

  sectionTitle: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
    marginTop: spacing.md,
  },

  card: { borderRadius: radius.lg, marginBottom: spacing.lg, ...shadows.card },

  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  settingInfo: { flex: 1 },
  settingLabel: { fontSize: fontSize.md, fontWeight: fontWeight.medium },
  settingDesc: { fontSize: fontSize.xs, marginTop: 2 },

  activeBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.xs,
  },
  activeText: { fontSize: fontSize.xs, fontWeight: fontWeight.medium },
});
