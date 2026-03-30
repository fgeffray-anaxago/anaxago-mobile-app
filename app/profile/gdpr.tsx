// ============================================================
// Anaxago Mobile — GDPR Rights Screen
// ============================================================

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import { useGdprRequests, useExerciseGdprRight } from '@/src/api/hooks';
import type { GdprRightType, GdprRightResponse } from '@/src/types';

/** Aligned with App\Domain\User\Enum\GdprRight backend enum */
const GDPR_RIGHT_OPTIONS: { type: GdprRightType; iconName: React.ComponentProps<typeof MaterialIcons>['name'] }[] = [
  { type: 'personnalDataAccess', iconName: 'visibility' },
  { type: 'stopRightOfUse', iconName: 'block' },
  { type: 'extractPersonnalData', iconName: 'cloud-download' },
  { type: 'deletePersonnalData', iconName: 'delete-outline' },
];

const STATUS_CONFIG: Record<string, { color: string; labelKey: string }> = {
  PENDING: { color: brand.warning, labelKey: 'gdpr.statusPending' },
  PROCESSED: { color: brand.success, labelKey: 'gdpr.statusProcessed' },
};

export default function GdprScreen() {
  const styles = makeStyles();
  const colorScheme = useColorScheme();
  const colors = useColors();

  const { data: requests, isLoading, refetch } = useGdprRequests();
  const exerciseRight = useExerciseGdprRight();
  const [showNewRequest, setShowNewRequest] = useState(false);

  const rawRequests = Array.isArray(requests) ? requests : (requests as any)?.['hydra:member'] ?? [];
  const gdprRequests: GdprRightResponse[] = rawRequests;

  const handleExerciseRight = (type: GdprRightType) => {
    const rightLabel = i18n.t(`gdpr.${type}`);

    Alert.alert(
      i18n.t('gdpr.confirmTitle'),
      i18n.t('gdpr.confirmMessage', { right: rightLabel }),
      [
        { text: i18n.t('common.cancel'), style: 'cancel' },
        {
          text: i18n.t('gdpr.confirmAction'),
          onPress: async () => {
            try {
              await exerciseRight.mutateAsync({ type });
              setShowNewRequest(false);
              refetch();
              Alert.alert(i18n.t('common.success'), i18n.t('common.requestSent'));
            } catch {
              Alert.alert(i18n.t('common.error'), i18n.t('gdpr.requestError'));
            }
          },
        },
      ],
    );
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const getRightLabel = (request: GdprRightResponse): string => {
    // Prefer the label from the backend, fallback to i18n
    return request.label || i18n.t(`gdpr.${request.type}`);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={brand.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Info card */}
        <View style={[styles.infoCard, { backgroundColor: brand.info + '10' }]}>
          <MaterialIcons name="shield" size={24} color={brand.info} />
          <Text style={[styles.infoCardText, { color: colors.text }]}>
            {i18n.t('gdpr.infoText')}
          </Text>
        </View>

        {/* New request button */}
        <TouchableOpacity
          style={[styles.newRequestButton, { backgroundColor: brand.primary }]}
          onPress={() => setShowNewRequest(!showNewRequest)}
        >
          <MaterialIcons name={showNewRequest ? 'close' : 'add'} size={20} color="#FFFFFF" />
          <Text style={styles.newRequestButtonText}>
            {showNewRequest ? i18n.t('common.cancel') : i18n.t('gdpr.newRequest')}
          </Text>
        </TouchableOpacity>

        {/* Right options (visible when showNewRequest is true) */}
        {showNewRequest && (
          <View style={[styles.rightsCard, { backgroundColor: colors.backgroundCard }]}>
            <Text style={[styles.rightsSectionTitle, { color: colors.textSecondary }]}>
              {i18n.t('gdpr.chooseRight')}
            </Text>
            {GDPR_RIGHT_OPTIONS.map((option, index) => {
              const isLast = index === GDPR_RIGHT_OPTIONS.length - 1;
              return (
                <TouchableOpacity
                  key={option.type}
                  style={[
                    styles.rightOption,
                    !isLast && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
                  ]}
                  onPress={() => handleExerciseRight(option.type)}
                  disabled={exerciseRight.isPending}
                >
                  <View style={[styles.rightOptionIcon, { backgroundColor: brand.primary + '10' }]}>
                    <MaterialIcons name={option.iconName} size={22} color={brand.primary} />
                  </View>
                  <View style={styles.rightOptionInfo}>
                    <Text style={[styles.rightOptionLabel, { color: colors.text }]}>
                      {i18n.t(`gdpr.${option.type}`)}
                    </Text>
                    <Text style={[styles.rightOptionDesc, { color: colors.textSecondary }]}>
                      {i18n.t(`gdpr.${option.type}Desc`)}
                    </Text>
                  </View>
                  {exerciseRight.isPending ? (
                    <ActivityIndicator size="small" color={brand.primary} />
                  ) : (
                    <MaterialIcons name="chevron-right" size={20} color={colors.textTertiary} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Past requests */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          {i18n.t('gdpr.historyTitle')}
        </Text>

        {gdprRequests.length === 0 ? (
          <View style={styles.emptyContainer}>
            <MaterialIcons name="history" size={48} color={colors.textTertiary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {i18n.t('gdpr.emptyTitle')}
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              {i18n.t('gdpr.emptySubtitle')}
            </Text>
          </View>
        ) : (
          <View style={[styles.requestsCard, { backgroundColor: colors.backgroundCard }]}>
            {gdprRequests.map((request, index) => {
              const isLast = index === gdprRequests.length - 1;
              const statusConfig = STATUS_CONFIG[request.status] ?? STATUS_CONFIG.PENDING;

              return (
                <View
                  key={request.id}
                  style={[
                    styles.requestRow,
                    !isLast && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
                  ]}
                >
                  <View style={styles.requestInfo}>
                    <Text style={[styles.requestType, { color: colors.text }]}>
                      {getRightLabel(request)}
                    </Text>
                    <Text style={[styles.requestDate, { color: colors.textSecondary }]}>
                      {formatDate(request.createdAt)}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: statusConfig.color + '15' }]}>
                    <Text style={[styles.statusText, { color: statusConfig.color }]}>
                      {i18n.t(statusConfig.labelKey)}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Disclaimer */}
        <Text style={[styles.disclaimerText, { color: colors.textTertiary }]}>
          {i18n.t('gdpr.disclaimer')}
        </Text>

      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing['5xl'] },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // Info card
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: radius.lg,
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  infoCardText: { flex: 1, fontSize: fontSize.sm, lineHeight: fontSize.sm * 1.5 },

  // New request button
  newRequestButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    borderRadius: radius.lg,
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  newRequestButtonText: { color: '#FFFFFF', fontSize: fontSize.md, fontWeight: fontWeight.semibold },

  // Rights selection
  rightsCard: {
    borderRadius: radius.lg,
    marginBottom: spacing.xl,
    ...shadows.card,
  },
  rightsSectionTitle: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 1,
    padding: spacing.lg,
    paddingBottom: spacing.sm,
  },
  rightOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  rightOptionIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rightOptionInfo: { flex: 1 },
  rightOptionLabel: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  rightOptionDesc: { fontSize: fontSize.sm, marginTop: 2 },

  // Section title
  sectionTitle: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },

  // Empty
  emptyContainer: { alignItems: 'center', paddingVertical: spacing['4xl'] },
  emptyTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginTop: spacing.lg },
  emptySubtitle: { fontSize: fontSize.md, textAlign: 'center', marginTop: spacing.sm, paddingHorizontal: spacing.xl },

  // Requests list
  requestsCard: {
    borderRadius: radius.lg,
    ...shadows.card,
  },
  requestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    justifyContent: 'space-between',
  },
  requestInfo: { flex: 1 },
  requestType: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  requestDate: { fontSize: fontSize.sm, marginTop: 2 },

  // Status badge
  statusBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
  statusText: { fontSize: fontSize.xs, fontWeight: fontWeight.semibold },

  // Disclaimer
  disclaimerText: {
    fontSize: fontSize.xs,
    textAlign: 'center',
    marginTop: spacing.xl,
    paddingHorizontal: spacing.lg,
    lineHeight: fontSize.xs * 1.6,
  },
});
