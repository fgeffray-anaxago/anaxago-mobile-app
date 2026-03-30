// ============================================================
// Anaxago Mobile — Investment Detail Screen
// ============================================================

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useInvestment } from '@/src/api/hooks';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';

type InvestmentStatus = 'active' | 'reimbursed' | 'pending' | 'defaulted';

function getStatusConfig(status: InvestmentStatus) {
  switch (status) {
    case 'active':
      return { icon: 'check-circle' as const, color: brand.success, label: i18n.t('investmentDetail.statusActive') };
    case 'reimbursed':
      return { icon: 'paid' as const, color: brand.info, label: i18n.t('investmentDetail.statusReimbursed') };
    case 'pending':
      return { icon: 'schedule' as const, color: brand.warning, label: i18n.t('investmentDetail.statusPending') };
    case 'defaulted':
      return { icon: 'warning' as const, color: brand.error, label: i18n.t('investmentDetail.statusDefaulted') };
    default:
      return { icon: 'info' as const, color: '#9CA3AF', label: status };
  }
}

export default function InvestmentDetailScreen() {
  const styles = makeStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = useColors();
  const { data: investment, isLoading } = useInvestment(id);

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={brand.accent} />
      </View>
    );
  }

  if (!investment) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <MaterialIcons name="inbox" size={48} color={colors.textTertiary} />
        <Text style={{ color: colors.textSecondary, marginTop: spacing.sm }}>
          {i18n.t('common.errorRetry')}
        </Text>
      </View>
    );
  }

  const status = ((investment as any).status?.toLowerCase() ?? 'pending') as InvestmentStatus;
  const performance = (investment as any).performance ?? 0;
  const currentValue = (investment as any).currentValue ?? (investment as any).amount?.value ?? 0;
  const amount = (investment as any).amount?.value ?? 0;
  const revenuesField = (investment as any).revenues;
  const revenues = Array.isArray(revenuesField) ? revenuesField : (revenuesField?.['hydra:member'] ?? []);
  const documentsField = (investment as any).documents;
  const documents = Array.isArray(documentsField) ? documentsField : (documentsField?.['hydra:member'] ?? []);
  const eventsField = (investment as any).upcomingEvents;
  const upcomingEvents = Array.isArray(eventsField) ? eventsField : (eventsField?.['hydra:member'] ?? []);

  const statusConfig = getStatusConfig(status);
  const perfSign = performance >= 0 ? '+' : '';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Back button overlay */}
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        {/* Value Card */}
        <View style={[styles.valueCard, { backgroundColor: brand.primary }]}>
          <Text style={styles.valueLabel}>{i18n.t('investmentDetail.currentValue')}</Text>
          <Text style={styles.valueAmount}>{currentValue.toLocaleString('fr-FR')} €</Text>
          <View style={styles.valueRow}>
            <Text style={[styles.valuePerf, { color: performance >= 0 ? '#2ECC71' : brand.error }]}>
              {perfSign}{performance}%
            </Text>
            <Text style={styles.valueInitial}>
              {i18n.t('investmentDetail.invested', { amount: amount.toLocaleString('fr-FR') })}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusConfig.color + '25' }]}>
            <MaterialIcons name={statusConfig.icon} size={14} color={statusConfig.color} />
            <Text style={[styles.statusText, { color: statusConfig.color }]}>{statusConfig.label}</Text>
          </View>
        </View>

        {/* Title */}
        <View style={styles.titleSection}>
          <Text style={[styles.title, { color: colors.text }]}>{(investment as any).campaignTitle ?? ''}</Text>
          <View style={[styles.assetTag, { backgroundColor: brand.accent + '20' }]}>
            <Text style={[styles.assetTagText, { color: brand.accent }]}>{(investment as any).assetClass ?? ''}</Text>
          </View>
        </View>

        {/* Details */}
        <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{i18n.t('investmentDetail.details')}</Text>
          {[
            { label: i18n.t('investmentDetail.investmentDate'), value: (investment as any).investmentDate ?? i18n.t('investmentDetail.notProvided') },
            { label: i18n.t('investmentDetail.maturityDate'), value: (investment as any).maturityDate ?? i18n.t('investmentDetail.notProvided') },
            { label: i18n.t('investmentDetail.securityType'), value: (investment as any).securityType ?? i18n.t('investmentDetail.notProvided') },
            { label: i18n.t('investmentDetail.taxation'), value: (investment as any).taxation ?? i18n.t('investmentDetail.notProvided') },
            { label: i18n.t('investmentDetail.account'), value: (investment as any).linkedAccount ?? i18n.t('investmentDetail.notProvided') },
          ].map((item, i) => (
            <View key={i} style={[styles.detailRow, i > 0 && { borderTopWidth: 1, borderTopColor: colors.borderLight }]}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>{item.label}</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>{item.value}</Text>
            </View>
          ))}
        </View>

        {/* Revenues */}
        <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{i18n.t('investmentDetail.revenues')}</Text>
          {revenues.length > 0 ? revenues.map((rev: any, i: number) => (
            <View
              key={i}
              style={[
                styles.revenueRow,
                i < revenues.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
              ]}
            >
              <View style={[styles.revenueIcon, { backgroundColor: brand.success + '12' }]}>
                <MaterialIcons name="payments" size={18} color={brand.success} />
              </View>
              <View style={styles.revenueInfo}>
                <Text style={[styles.revenueLabel, { color: colors.text }]}>{rev.label}</Text>
                <Text style={[styles.revenueDate, { color: colors.textTertiary }]}>{rev.date}</Text>
              </View>
              <Text style={[styles.revenueAmount, { color: brand.success }]}>+{rev.amount} €</Text>
            </View>
          )) : (
            <View style={{ alignItems: 'center', paddingVertical: spacing.md }}>
              <MaterialIcons name="payments" size={28} color={colors.textTertiary} />
              <Text style={{ color: colors.textTertiary, fontSize: fontSize.sm, marginTop: spacing.xs, textAlign: 'center' }}>
                {i18n.t('investmentDetail.emptyRevenues')}
              </Text>
            </View>
          )}
        </View>

        {/* Upcoming Events */}
        <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{i18n.t('investmentDetail.upcoming')}</Text>
          {upcomingEvents.length > 0 ? upcomingEvents.map((ev: any, i: number) => (
            <View key={i} style={styles.eventRow}>
              <MaterialIcons name={ev.icon ?? 'event'} size={20} color={colors.textSecondary} />
              <View style={styles.eventInfo}>
                <Text style={[styles.eventLabel, { color: colors.text }]}>{ev.label}</Text>
                <Text style={[styles.eventDate, { color: colors.textTertiary }]}>{ev.date}</Text>
              </View>
            </View>
          )) : (
            <View style={{ alignItems: 'center', paddingVertical: spacing.md }}>
              <MaterialIcons name="event-available" size={28} color={colors.textTertiary} />
              <Text style={{ color: colors.textTertiary, fontSize: fontSize.sm, marginTop: spacing.xs, textAlign: 'center' }}>
                {i18n.t('investmentDetail.emptyUpcoming')}
              </Text>
            </View>
          )}
        </View>

        {/* Documents */}
        <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{i18n.t('investmentDetail.documents')}</Text>
          {documents.length > 0 ? documents.map((doc: any, i: number) => (
            <TouchableOpacity
              key={i}
              style={[
                styles.docRow,
                i < documents.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
              ]}
              onPress={() => doc.url ? router.push({ pathname: '/document/viewer', params: { url: doc.url, title: doc.name ?? '' } }) : undefined}
            >
              <MaterialIcons name="picture-as-pdf" size={22} color={brand.error} />
              <View style={styles.docInfo}>
                <Text style={[styles.docName, { color: colors.text }]}>{doc.name}</Text>
                <Text style={[styles.docDate, { color: colors.textTertiary }]}>{doc.date}</Text>
              </View>
              <MaterialIcons name="file-download" size={20} color={brand.accent} />
            </TouchableOpacity>
          )) : (
            <View style={{ alignItems: 'center', paddingVertical: spacing.md }}>
              <MaterialIcons name="folder-open" size={28} color={colors.textTertiary} />
              <Text style={{ color: colors.textTertiary, fontSize: fontSize.sm, marginTop: spacing.xs, textAlign: 'center' }}>
                {i18n.t('investmentDetail.emptyDocuments')}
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
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { paddingBottom: spacing['5xl'] },

  // Back button
  backButton: {
    position: 'absolute',
    top: spacing['3xl'],
    left: spacing.md,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },

  // Value Card
  valueCard: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  valueLabel: { color: 'rgba(255,255,255,0.7)', fontSize: fontSize.sm },
  valueAmount: { color: '#fff', fontSize: fontSize['4xl'], fontWeight: fontWeight.bold, marginTop: spacing.xs },
  valueRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm },
  valuePerf: { fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  valueInitial: { color: 'rgba(255,255,255,0.6)', fontSize: fontSize.sm },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    marginTop: spacing.md,
  },
  statusText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },

  // Title
  titleSection: {
    padding: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, flex: 1 },
  assetTag: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.xs },
  assetTagText: { fontSize: fontSize.xs, fontWeight: fontWeight.semibold },

  // Card
  card: {
    marginHorizontal: spacing.lg,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginBottom: spacing.lg },

  // Details
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.md },
  detailLabel: { fontSize: fontSize.sm },
  detailValue: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },

  // Revenues
  revenueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  revenueIcon: { width: 36, height: 36, borderRadius: radius.sm, justifyContent: 'center', alignItems: 'center' },
  revenueInfo: { flex: 1 },
  revenueLabel: { fontSize: fontSize.md, fontWeight: fontWeight.medium },
  revenueDate: { fontSize: fontSize.xs, marginTop: 2 },
  revenueAmount: { fontSize: fontSize.md, fontWeight: fontWeight.bold },

  // Events
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  eventInfo: { flex: 1 },
  eventLabel: { fontSize: fontSize.md, fontWeight: fontWeight.medium },
  eventDate: { fontSize: fontSize.xs, marginTop: 2 },

  // Documents
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  docInfo: { flex: 1 },
  docName: { fontSize: fontSize.md, fontWeight: fontWeight.medium },
  docDate: { fontSize: fontSize.xs, marginTop: 2 },
});
