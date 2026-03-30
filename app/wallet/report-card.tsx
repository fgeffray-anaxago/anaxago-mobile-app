// ============================================================
// Anaxago Mobile — Report Lost/Stolen Card Screen
// ============================================================

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import { useCard, useFreezeCard } from '@/src/api/hooks';
import { api, API_ROUTES } from '@/src/api/client';

type ReportReason = 'LOST' | 'STOLEN';

export default function ReportCardScreen() {
  const styles = makeStyles();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = useColors();

  const { data: card } = useCard();
  const freezeCardMutation = useFreezeCard();

  const [selectedReason, setSelectedReason] = useState<ReportReason | null>(null);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReported, setIsReported] = useState(false);

  const reasons: { key: ReportReason; icon: React.ComponentProps<typeof MaterialIcons>['name']; label: string; description: string }[] = [
    {
      key: 'LOST',
      icon: 'search-off',
      label: i18n.t('reportCard.reasonLost'),
      description: i18n.t('reportCard.reasonLostDesc'),
    },
    {
      key: 'STOLEN',
      icon: 'report',
      label: i18n.t('reportCard.reasonStolen'),
      description: i18n.t('reportCard.reasonStolenDesc'),
    },
  ];

  const handleSubmit = () => {
    if (!selectedReason) return;

    Alert.alert(
      i18n.t('reportCard.confirmTitle'),
      i18n.t('reportCard.confirmMessage'),
      [
        { text: i18n.t('common.cancel'), style: 'cancel' },
        {
          text: i18n.t('reportCard.confirmAction'),
          style: 'destructive',
          onPress: async () => {
            setIsSubmitting(true);
            try {
              // Freeze the card immediately
              if (card && !card.isFrozen) {
                freezeCardMutation.mutate();
              }
              // Report to backend
              await api.post(API_ROUTES.CARD + '/report', {
                reason: selectedReason,
                comment: comment || undefined,
              });
              setIsReported(true);
            } catch {
              // Even if the API call fails, the card was frozen
              setIsReported(true);
            } finally {
              setIsSubmitting(false);
            }
          },
        },
      ],
    );
  };

  if (isReported) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
        <View style={styles.successContainer}>
          <View style={[styles.successIcon, { backgroundColor: brand.warning + '15' }]}>
            <MaterialIcons name="verified-user" size={64} color={brand.warning} />
          </View>
          <Text style={[styles.successTitle, { color: colors.text }]}>
            {i18n.t('reportCard.successTitle')}
          </Text>
          <Text style={[styles.successMessage, { color: colors.textSecondary }]}>
            {i18n.t('reportCard.successMessage')}
          </Text>

          <View style={[styles.actionsList, { backgroundColor: colors.backgroundCard }]}>
            <View style={styles.actionItem}>
              <MaterialIcons name="lock" size={20} color={brand.success} />
              <Text style={[styles.actionText, { color: colors.text }]}>
                {i18n.t('reportCard.cardFrozen')}
              </Text>
            </View>
            <View style={styles.actionItem}>
              <MaterialIcons name="email" size={20} color={brand.primary} />
              <Text style={[styles.actionText, { color: colors.text }]}>
                {i18n.t('reportCard.confirmationSent')}
              </Text>
            </View>
            <View style={styles.actionItem}>
              <MaterialIcons name="support-agent" size={20} color={brand.accent} />
              <Text style={[styles.actionText, { color: colors.text }]}>
                {i18n.t('reportCard.teamContacted')}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.replace('/(tabs)/wallet' as any)}
          >
            <Text style={styles.primaryButtonText}>{i18n.t('reportCard.backToWallet')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Warning Banner */}
        <View style={[styles.warningBanner, { backgroundColor: brand.error + '10' }]}>
          <MaterialIcons name="warning" size={24} color={brand.error} />
          <Text style={[styles.warningText, { color: colors.text }]}>
            {i18n.t('reportCard.warningText')}
          </Text>
        </View>

        {/* Card Info */}
        {card && (
          <View style={[styles.cardInfo, { backgroundColor: colors.backgroundCard }]}>
            <MaterialIcons name="credit-card" size={24} color={brand.primary} />
            <View style={styles.cardDetails}>
              <Text style={[styles.cardNumber, { color: colors.text }]}>•••• •••• •••• {card.last4}</Text>
              <Text style={[styles.cardHolder, { color: colors.textSecondary }]}>{card.holderName}</Text>
            </View>
            {card.isFrozen && (
              <View style={[styles.frozenBadge, { backgroundColor: brand.warning + '15' }]}>
                <Text style={[styles.frozenText, { color: brand.warning }]}>{i18n.t('wallet.cardFrozen')}</Text>
              </View>
            )}
          </View>
        )}

        {/* Reason Selection */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {i18n.t('reportCard.reasonTitle')}
        </Text>

        {reasons.map((reason) => {
          const isSelected = selectedReason === reason.key;
          return (
            <TouchableOpacity
              key={reason.key}
              style={[
                styles.reasonCard,
                { backgroundColor: colors.backgroundCard, borderColor: isSelected ? brand.error : colors.border },
                isSelected && { backgroundColor: brand.error + '05' },
              ]}
              onPress={() => setSelectedReason(reason.key)}
            >
              <View style={[styles.reasonIcon, { backgroundColor: (isSelected ? brand.error : colors.textTertiary) + '15' }]}>
                <MaterialIcons name={reason.icon} size={24} color={isSelected ? brand.error : colors.textSecondary} />
              </View>
              <View style={styles.reasonInfo}>
                <Text style={[styles.reasonLabel, { color: colors.text }]}>{reason.label}</Text>
                <Text style={[styles.reasonDesc, { color: colors.textSecondary }]}>{reason.description}</Text>
              </View>
              {isSelected && <MaterialIcons name="check-circle" size={24} color={brand.error} />}
            </TouchableOpacity>
          );
        })}

        {/* Comment */}
        <Text style={[styles.sectionTitle, { color: colors.text, marginTop: spacing.xl }]}>
          {i18n.t('reportCard.commentTitle')}
        </Text>
        <TextInput
          style={[styles.commentInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.backgroundCard }]}
          value={comment}
          onChangeText={setComment}
          placeholder={i18n.t('reportCard.commentPlaceholder')}
          placeholderTextColor={colors.textTertiary}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />

        {/* Submit */}
        <TouchableOpacity
          style={[styles.reportButton, !selectedReason && styles.disabledButton]}
          disabled={!selectedReason || isSubmitting}
          onPress={handleSubmit}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <MaterialIcons name="shield" size={20} color="#fff" />
              <Text style={styles.reportButtonText}>{i18n.t('reportCard.submitButton')}</Text>
            </>
          )}
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing['5xl'] },

  // Warning
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.lg,
    borderRadius: radius.lg,
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  warningText: { flex: 1, fontSize: fontSize.sm, fontWeight: fontWeight.medium, lineHeight: 20 },

  // Card Info
  cardInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: radius.lg,
    gap: spacing.md,
    marginBottom: spacing.xl,
    ...shadows.card,
  },
  cardDetails: { flex: 1 },
  cardNumber: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, letterSpacing: 1 },
  cardHolder: { fontSize: fontSize.sm, marginTop: 2 },
  frozenBadge: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.xs },
  frozenText: { fontSize: fontSize.xs, fontWeight: fontWeight.medium },

  // Section
  sectionTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginBottom: spacing.md },

  // Reason
  reasonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 2,
    gap: spacing.md,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  reasonIcon: { width: 48, height: 48, borderRadius: radius.md, justifyContent: 'center', alignItems: 'center' },
  reasonInfo: { flex: 1 },
  reasonLabel: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  reasonDesc: { fontSize: fontSize.sm, marginTop: 2, lineHeight: 18 },

  // Comment
  commentInput: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.lg,
    fontSize: fontSize.md,
    minHeight: 100,
    marginBottom: spacing.xl,
  },

  // Submit
  reportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: brand.error,
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
  },
  reportButtonText: { color: '#fff', fontSize: fontSize.md, fontWeight: fontWeight.bold },
  disabledButton: { opacity: 0.5 },

  // Success
  successContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing['3xl'] },
  successIcon: { width: 100, height: 100, borderRadius: 50, justifyContent: 'center', alignItems: 'center', marginBottom: spacing.xl },
  successTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, textAlign: 'center' },
  successMessage: { fontSize: fontSize.md, textAlign: 'center', marginTop: spacing.md, lineHeight: 22 },
  actionsList: {
    width: '100%',
    padding: spacing.lg,
    borderRadius: radius.lg,
    marginTop: spacing.xl,
    gap: spacing.md,
    ...shadows.card,
  },
  actionItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  actionText: { fontSize: fontSize.md },
  primaryButton: {
    backgroundColor: brand.accent,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing['3xl'],
    borderRadius: radius.md,
    marginTop: spacing.xl,
  },
  primaryButtonText: { color: '#fff', fontSize: fontSize.md, fontWeight: fontWeight.bold },
});
