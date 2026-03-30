// ============================================================
// Anaxago Mobile — Legal Notices Screen
// ============================================================

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import Constants from 'expo-constants';
import { i18n } from '@/src/i18n';
import { useLegalInfo } from '@/src/api/hooks';

interface LegalLink {
  key: string;
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  label: string;
}

/** Link definitions — URLs come from the API */
const LEGAL_LINKS: LegalLink[] = [
  { key: 'cgu', icon: 'description', label: i18n.t('legal.cgu') },
  { key: 'privacy', icon: 'privacy-tip', label: i18n.t('legal.privacy') },
  { key: 'mentions', icon: 'gavel', label: i18n.t('legal.mentions') },
  { key: 'agrement', icon: 'verified-user', label: i18n.t('legal.amf') },
  { key: 'complaints', icon: 'report-problem', label: i18n.t('legal.complaints') },
  { key: 'conflicts', icon: 'swap-horiz', label: i18n.t('legal.conflicts') },
];

export default function LegalScreen() {
  const styles = makeStyles();
  const colorScheme = useColorScheme();
  const colors = useColors();
  const { data: legal, isLoading } = useLegalInfo();

  const links = legal?.links ?? {};

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>

        {isLoading ? (
          <ActivityIndicator size="large" color={brand.accent} style={{ marginTop: spacing['3xl'] }} />
        ) : (
          <>
            {/* Company Info */}
            <View style={[styles.companyCard, { backgroundColor: colors.backgroundCard }]}>
              <Text style={[styles.companyName, { color: colors.text }]}>
                {legal?.companyName ?? 'Anaxago'}
              </Text>
              <Text style={[styles.companyInfo, { color: colors.textSecondary }]}>
                {legal
                  ? `${legal.companyName} ${legal.companyLegalForm}, ${legal.fullAddress}. Prestataire de Services de Financement Participatif (PSFP) agréé par l'AMF sous le n°${legal.amfAuthorization}. Immatriculé à l'ORIAS sous le n°${legal.oriasNumber}.`
                  : i18n.t('legal.companyInfo')}
              </Text>
              <View style={styles.registrations}>
                <View style={styles.regRow}>
                  <Text style={[styles.regLabel, { color: colors.textTertiary }]}>ORIAS</Text>
                  <Text style={[styles.regValue, { color: colors.text }]}>
                    {legal?.oriasNumber ?? '—'}
                  </Text>
                </View>
                <View style={styles.regRow}>
                  <Text style={[styles.regLabel, { color: colors.textTertiary }]}>RCS Paris</Text>
                  <Text style={[styles.regValue, { color: colors.text }]}>
                    {legal?.rcs ?? '—'}
                  </Text>
                </View>
                <View style={styles.regRow}>
                  <Text style={[styles.regLabel, { color: colors.textTertiary }]}>AMF</Text>
                  <Text style={[styles.regValue, { color: colors.text }]}>
                    {legal?.amfAuthorization ?? '—'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Legal Links */}
            <View style={[styles.linksCard, { backgroundColor: colors.backgroundCard }]}>
              {LEGAL_LINKS.filter((l) => !!links[l.key]).map((link, index, arr) => (
                <TouchableOpacity
                  key={link.key}
                  style={[
                    styles.linkRow,
                    index < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
                  ]}
                  onPress={() => Linking.openURL(links[link.key])}
                >
                  <MaterialIcons name={link.icon} size={20} color={colors.textSecondary} />
                  <Text style={[styles.linkLabel, { color: colors.text }]}>{link.label}</Text>
                  <MaterialIcons name="open-in-new" size={16} color={colors.textTertiary} />
                </TouchableOpacity>
              ))}
            </View>

            {/* Disclaimers */}
            <View style={[styles.disclaimerCard, { backgroundColor: colors.backgroundCard }]}>
              <MaterialIcons name="warning-amber" size={20} color={brand.warning} />
              <Text style={[styles.disclaimerText, { color: colors.textSecondary }]}>
                {legal?.disclaimer ?? i18n.t('legal.disclaimer')}
              </Text>
            </View>
          </>
        )}

        {/* App Version */}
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

  // Company
  companyCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  companyName: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, marginBottom: spacing.sm },
  companyInfo: { fontSize: fontSize.sm, lineHeight: 20, marginBottom: spacing.lg },
  registrations: { gap: spacing.sm },
  regRow: { flexDirection: 'row', justifyContent: 'space-between' },
  regLabel: { fontSize: fontSize.sm },
  regValue: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },

  // Links
  linksCard: { borderRadius: radius.lg, marginBottom: spacing.lg, ...shadows.card },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  linkLabel: { flex: 1, fontSize: fontSize.md },

  // Disclaimer
  disclaimerCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.lg,
    borderRadius: radius.lg,
    gap: spacing.md,
    marginBottom: spacing.xl,
    ...shadows.card,
  },
  disclaimerText: { flex: 1, fontSize: fontSize.xs, lineHeight: 18 },

  // Version
  versionText: { textAlign: 'center', fontSize: fontSize.xs },
});
