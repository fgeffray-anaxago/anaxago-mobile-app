// ============================================================
// Anaxago Mobile — Referral Screen
// ============================================================

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Share,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as Clipboard from 'expo-clipboard';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { useAuth } from '@/src/providers/auth.provider';
import { useReferralInfo } from '@/src/api/hooks';
import { i18n } from '@/src/i18n';

export default function ReferralScreen() {
  const styles = makeStyles();
  const colorScheme = useColorScheme();
  const colors = useColors();
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);

  const { data: referralData, isLoading } = useReferralInfo();

  const referralCode = referralData?.referralCode ?? referralData?.code ?? '';
  const referralLink = referralData?.referralUrl ?? referralData?.shareUrl ?? `https://anaxago.com/r/${referralCode}`;
  const referralCount = referralData?.totalReferred ?? referralData?.referralCount ?? 0;
  const totalEarned = referralData?.totalEarned ?? 0;

  const referralsField = referralData?.referrals;
  const rawReferrals = Array.isArray(referralsField)
    ? referralsField
    : Array.isArray(referralsField?.['hydra:member'])
      ? referralsField['hydra:member']
      : [];
  const referrals = rawReferrals.map((r: any) => ({
    name: r.firstName ?? r.name ?? '—',
    date: r.date ?? '',
    status: r.status ?? 'pending',
    earnedAmount: r.earnedAmount ?? 0,
  }));

  const handleCopyCode = async () => {
    await Clipboard.setStringAsync(referralCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: i18n.t('referral.shareMessage', { link: referralLink }) ?? '',
      });
    } catch {
      // User cancelled
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Hero Card */}
        <View style={[styles.heroCard, { backgroundColor: brand.primary }]}>
          <MaterialIcons name="people" size={40} color={brand.accent} />
          <Text style={styles.heroTitle}>{i18n.t('referral.heroTitle')}</Text>
          <Text style={styles.heroSubtitle}>
            {i18n.t('referral.heroSubtitle')}
          </Text>
        </View>

        {/* Referral Code */}
        <View style={[styles.codeCard, { backgroundColor: colors.backgroundCard }]}>
          <Text style={[styles.codeLabel, { color: colors.textSecondary }]}>
            {i18n.t('referral.yourCode')}
          </Text>
          <View style={styles.codeRow}>
            <Text style={[styles.codeText, { color: colors.text }]}>{referralCode}</Text>
            <TouchableOpacity
              style={[styles.copyButton, { backgroundColor: copied ? brand.success + '15' : brand.accent + '15' }]}
              onPress={handleCopyCode}
            >
              <MaterialIcons
                name={copied ? 'check' : 'content-copy'}
                size={18}
                color={copied ? brand.success : brand.accent}
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
            <MaterialIcons name="share" size={20} color="#fff" />
            <Text style={styles.shareButtonText}>{i18n.t('referral.share')}</Text>
          </TouchableOpacity>
        </View>

        {/* Stats */}
        <View style={[styles.statsCard, { backgroundColor: colors.backgroundCard }]}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.text }]}>{referralCount}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              {i18n.t('referral.referrals')}
            </Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: brand.success }]}>+{totalEarned.toLocaleString('fr-FR')} €</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              {i18n.t('referral.earned')}
            </Text>
          </View>
        </View>

        {/* Referral History */}
        {referrals.length > 0 && (
          <View style={[styles.historyCard, { backgroundColor: colors.backgroundCard }]}>
            <Text style={[styles.historyTitle, { color: colors.text }]}>
              {i18n.t('referral.historyTitle')}
            </Text>

            {referrals.map((ref, index) => (
              <View
                key={index}
                style={[
                  styles.referralRow,
                  index < referrals.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
                ]}
              >
                <View style={[styles.referralAvatar, { backgroundColor: brand.primary + '12' }]}>
                  <Text style={[styles.referralInitial, { color: brand.primary }]}>
                    {ref.name[0]}
                  </Text>
                </View>
                <View style={styles.referralInfo}>
                  <Text style={[styles.referralName, { color: colors.text }]}>{ref.name}</Text>
                  <Text style={[styles.referralDate, { color: colors.textTertiary }]}>{ref.date}</Text>
                </View>
                <View style={[styles.referralStatus, {
                  backgroundColor: ref.status === 'completed' ? brand.success + '15' : brand.warning + '15',
                }]}>
                  <MaterialIcons
                    name={ref.status === 'completed' ? 'check-circle' : 'schedule'}
                    size={12}
                    color={ref.status === 'completed' ? brand.success : brand.warning}
                  />
                  <Text style={[styles.referralStatusText, {
                    color: ref.status === 'completed' ? brand.success : brand.warning,
                  }]}>
                    {ref.status === 'completed' ? `+${ref.earnedAmount} €` : i18n.t('referral.pending')}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* How it works */}
        <View style={[styles.howCard, { backgroundColor: colors.backgroundCard }]}>
          <Text style={[styles.howTitle, { color: colors.text }]}>
            {i18n.t('referral.howTitle')}
          </Text>
          {[
            { step: '1', text: i18n.t('referral.step1') },
            { step: '2', text: i18n.t('referral.step2') },
            { step: '3', text: i18n.t('referral.step3') },
          ].map((item) => (
            <View key={item.step} style={styles.howStep}>
              <View style={[styles.stepCircle, { backgroundColor: brand.accent + '15' }]}>
                <Text style={[styles.stepNumber, { color: brand.accent }]}>{item.step}</Text>
              </View>
              <Text style={[styles.stepText, { color: colors.textSecondary }]}>{item.text}</Text>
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

  // Hero
  heroCard: {
    borderRadius: radius.lg,
    padding: spacing.xl,
    alignItems: 'center',
    marginBottom: spacing.lg,
    ...shadows.lg,
  },
  heroTitle: { color: '#fff', fontSize: fontSize['2xl'], fontWeight: fontWeight.bold, marginTop: spacing.md },
  heroSubtitle: { color: 'rgba(255,255,255,0.7)', fontSize: fontSize.md, textAlign: 'center', marginTop: spacing.sm },

  // Code
  codeCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  codeLabel: { fontSize: fontSize.sm, marginBottom: spacing.sm },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  codeText: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, letterSpacing: 2, flex: 1 },
  copyButton: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: brand.accent,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  shareButtonText: { color: '#fff', fontSize: fontSize.md, fontWeight: fontWeight.semibold },

  // Stats
  statsCard: {
    flexDirection: 'row',
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold },
  statLabel: { fontSize: fontSize.xs, marginTop: spacing.xs },
  statDivider: { width: 1, height: '100%' },

  // History
  historyCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  historyTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginBottom: spacing.lg },
  referralRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  referralAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  referralInitial: { fontSize: fontSize.md, fontWeight: fontWeight.bold },
  referralInfo: { flex: 1 },
  referralName: { fontSize: fontSize.md, fontWeight: fontWeight.medium },
  referralDate: { fontSize: fontSize.xs, marginTop: 2 },
  referralStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.xs,
  },
  referralStatusText: { fontSize: fontSize.xs, fontWeight: fontWeight.medium },

  // How it works
  howCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...shadows.card,
  },
  howTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginBottom: spacing.lg },
  howStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumber: { fontSize: fontSize.md, fontWeight: fontWeight.bold },
  stepText: { flex: 1, fontSize: fontSize.sm, lineHeight: 20 },
});
