// ============================================================
// Anaxago Mobile — Appearance Screen
// ============================================================

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  StyleSheet,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { brand, spacing, radius, fontSize, fontWeight, shadows } from '@/src/constants/theme';
import { useTheme, type ThemePreference } from '@/src/providers/theme.provider';
import { i18n } from '@/src/i18n';

const THEME_OPTIONS: { value: ThemePreference; icon: React.ComponentProps<typeof MaterialIcons>['name']; labelKey: string; descKey: string }[] = [
  { value: 'auto', icon: 'brightness-auto', labelKey: 'appearance.auto', descKey: 'appearance.autoDesc' },
  { value: 'light', icon: 'light-mode', labelKey: 'appearance.light', descKey: 'appearance.lightDesc' },
  { value: 'dark', icon: 'dark-mode', labelKey: 'appearance.dark', descKey: 'appearance.darkDesc' },
];

export default function AppearanceScreen() {
  const styles = makeStyles();
  const { preference, setPreference, colors, accessibility, setAccessibility } = useTheme();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>

        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          {i18n.t('appearance.themeSection')}
        </Text>

        <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
          {THEME_OPTIONS.map((option, index) => {
            const selected = preference === option.value;
            return (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.themeOption,
                  index < THEME_OPTIONS.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
                ]}
                onPress={() => setPreference(option.value)}
              >
                <View style={[styles.themeIconWrapper, { backgroundColor: (selected ? brand.primary : colors.icon) + '15' }]}>
                  <MaterialIcons
                    name={option.icon}
                    size={22}
                    color={selected ? brand.primary : colors.icon}
                  />
                </View>
                <View style={styles.themeTexts}>
                  <Text style={[styles.themeLabel, { color: colors.text }]}>
                    {i18n.t(option.labelKey)}
                  </Text>
                  <Text style={[styles.themeDesc, { color: colors.textSecondary }]}>
                    {i18n.t(option.descKey)}
                  </Text>
                </View>
                {selected && (
                  <MaterialIcons name="check-circle" size={22} color={brand.primary} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          {i18n.t('appearance.accessibilitySection')}
        </Text>

        <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
          <View style={styles.a11yRow}>
            <View style={[styles.themeIconWrapper, { backgroundColor: (accessibility ? brand.primary : colors.icon) + '15' }]}>
              <MaterialIcons
                name="accessibility-new"
                size={22}
                color={accessibility ? brand.primary : colors.icon}
              />
            </View>
            <View style={styles.themeTexts}>
              <Text style={[styles.themeLabel, { color: colors.text }]}>
                {i18n.t('appearance.accessibility')}
              </Text>
              <Text style={[styles.themeDesc, { color: colors.textSecondary }]}>
                {i18n.t('appearance.accessibilityDesc')}
              </Text>
            </View>
            <Switch
              value={accessibility}
              onValueChange={setAccessibility}
              trackColor={{ false: Platform.OS === 'ios' ? '#E5E7EB' : '#9CA3AF', true: brand.primary }}
              thumbColor={Platform.OS === 'ios' ? '#FFFFFF' : accessibility ? brand.primaryLight : '#F4F4F5'}
            />
          </View>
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

  card: {
    borderRadius: radius.lg,
    marginBottom: spacing.xl,
    ...shadows.card,
  },

  themeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  themeIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  themeTexts: { flex: 1 },
  themeLabel: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },
  themeDesc: {
    fontSize: fontSize.sm,
    marginTop: 2,
  },

  a11yRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
});
