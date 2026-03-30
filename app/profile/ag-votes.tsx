// ============================================================
// Anaxago Mobile — AG Votes Screen
// ============================================================

import React, { useState, useCallback } from 'react';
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
import { brand, spacing, radius, fontSize, fontWeight, shadows, type ThemeColors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import { usePortfolio, useAgVote } from '@/src/api/hooks';
import type { PortfolioEvent } from '@/src/types';

type VoteAnswer = 'YES' | 'NO' | 'ABSTAIN';

interface AgResolution {
  eventId: string;
  investmentId: string;
  label: string;
  date: string;
  amount: { value: number; currency: string } | null;
}

// Sub-component for a single AG vote card so the mutation hook is called at top level
function AgVoteCard({
  event,
  colors,
  voteButtons,
}: {
  event: AgResolution;
  colors: ThemeColors;
  voteButtons: { answer: VoteAnswer; labelKey: string; color: string }[];
}) {
  const styles = makeStyles();
  const agVoteMutation = useAgVote(event.eventId);
  const [voted, setVoted] = useState<VoteAnswer | null>(null);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const handleVote = useCallback((answer: VoteAnswer) => {
    Alert.alert(
      i18n.t('agVotes.confirmTitle'),
      i18n.t('agVotes.confirmMessage', { vote: i18n.t(`agVotes.vote${answer}`) }),
      [
        { text: i18n.t('common.cancel'), style: 'cancel' },
        {
          text: i18n.t('agVotes.confirmAction'),
          onPress: async () => {
            try {
              await agVoteMutation.mutateAsync({
                resolutionId: event.eventId,
                answer,
              });
              setVoted(answer);
              Alert.alert(i18n.t('common.success'), i18n.t('agVotes.voteSuccess'));
            } catch {
              Alert.alert(i18n.t('common.error'), i18n.t('agVotes.voteError'));
            }
          },
        },
      ],
    );
  }, [agVoteMutation, event.eventId]);

  return (
    <View style={[styles.voteCard, { backgroundColor: colors.backgroundCard }]}>
      {/* Header */}
      <View style={styles.voteHeader}>
        <View style={styles.voteHeaderLeft}>
          <MaterialIcons name="business" size={20} color={brand.primary} />
          <Text style={[styles.voteCampaignName, { color: colors.text }]} numberOfLines={2}>
            {event.label}
          </Text>
        </View>
        {voted && (
          <View style={[styles.votedBadge, { backgroundColor: brand.success + '15' }]}>
            <MaterialIcons name="check" size={14} color={brand.success} />
            <Text style={[styles.votedBadgeText, { color: brand.success }]}>
              {i18n.t('agVotes.voted')}
            </Text>
          </View>
        )}
      </View>

      {/* Date */}
      <View style={styles.voteDetailRow}>
        <MaterialIcons name="event" size={16} color={colors.textSecondary} />
        <Text style={[styles.voteDetailText, { color: colors.textSecondary }]}>
          {formatDate(event.date)}
        </Text>
      </View>

      {/* Vote buttons or voted state */}
      {voted ? (
        <View style={[styles.votedResult, { backgroundColor: colors.background }]}>
          <Text style={[styles.votedResultLabel, { color: colors.textSecondary }]}>
            {i18n.t('agVotes.yourVote')}
          </Text>
          <Text style={[styles.votedResultValue, { color: colors.text }]}>
            {i18n.t(`agVotes.vote${voted}`)}
          </Text>
        </View>
      ) : (
        <View style={styles.voteButtonsRow}>
          {voteButtons.map(({ answer, labelKey, color }) => (
            <TouchableOpacity
              key={answer}
              style={[
                styles.voteButton,
                { borderColor: color, backgroundColor: color + '10' },
              ]}
              onPress={() => handleVote(answer)}
              disabled={agVoteMutation.isPending}
            >
              {agVoteMutation.isPending ? (
                <ActivityIndicator size="small" color={color} />
              ) : (
                <Text style={[styles.voteButtonText, { color }]}>
                  {i18n.t(labelKey)}
                </Text>
              )}
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

export default function AgVotesScreen() {
  const styles = makeStyles();
  const colorScheme = useColorScheme();
  const colors = useColors();

  const { data: portfolio, isLoading } = usePortfolio();

  // Filter AG events from portfolio upcoming events
  const evField = portfolio?.upcomingEvents;
  const allEvents: any[] = Array.isArray(evField) ? evField : (evField?.['hydra:member'] ?? []);
  const agEvents: AgResolution[] = allEvents
    .filter((e: PortfolioEvent) => e.type === 'AG')
    .map((e: PortfolioEvent) => ({
      eventId: e.id,
      investmentId: e.investmentId,
      label: e.label,
      date: e.date,
      amount: e.amount,
    }));

  const voteButtons: { answer: VoteAnswer; labelKey: string; color: string }[] = [
    { answer: 'YES', labelKey: 'agVotes.voteYES', color: brand.success },
    { answer: 'NO', labelKey: 'agVotes.voteNO', color: brand.error },
    { answer: 'ABSTAIN', labelKey: 'agVotes.voteABSTAIN', color: brand.warning },
  ];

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

        {/* Summary */}
        <View style={[styles.summaryCard, { backgroundColor: colors.backgroundCard }]}>
          <View style={styles.summaryIcon}>
            <MaterialIcons name="how-to-vote" size={32} color={brand.primary} />
          </View>
          <Text style={[styles.summaryCount, { color: colors.text }]}>
            {agEvents.length}
          </Text>
          <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
            {i18n.t('agVotes.pendingVotes')}
          </Text>
        </View>

        {/* Empty state */}
        {agEvents.length === 0 && (
          <View style={styles.emptyContainer}>
            <MaterialIcons name="check-circle" size={48} color={colors.textTertiary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {i18n.t('agVotes.emptyTitle')}
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              {i18n.t('agVotes.emptySubtitle')}
            </Text>
          </View>
        )}

        {/* AG Vote Cards */}
        {agEvents.map((event) => (
          <AgVoteCard
            key={event.eventId}
            event={event}
            colors={colors}
            voteButtons={voteButtons}
          />
        ))}

        {/* Info text */}
        {agEvents.length > 0 && (
          <Text style={[styles.infoText, { color: colors.textTertiary }]}>
            {i18n.t('agVotes.infoText')}
          </Text>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing['5xl'] },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // Summary
  summaryCard: {
    alignItems: 'center',
    padding: spacing.xl,
    borderRadius: radius.lg,
    marginBottom: spacing.xl,
    ...shadows.card,
  },
  summaryIcon: { marginBottom: spacing.sm },
  summaryCount: { fontSize: fontSize['3xl'], fontWeight: fontWeight.bold },
  summaryLabel: { fontSize: fontSize.sm, marginTop: spacing.xs },

  // Empty
  emptyContainer: { alignItems: 'center', paddingVertical: spacing['4xl'] },
  emptyTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginTop: spacing.lg },
  emptySubtitle: { fontSize: fontSize.md, textAlign: 'center', marginTop: spacing.sm, paddingHorizontal: spacing.xl },

  // Vote Card
  voteCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  voteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  voteHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  voteCampaignName: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, flex: 1 },
  votedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
  votedBadgeText: { fontSize: fontSize.xs, fontWeight: fontWeight.semibold },

  // Detail row
  voteDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  voteDetailText: { fontSize: fontSize.sm },

  // Vote buttons
  voteButtonsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  voteButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  voteButtonText: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold },

  // Voted result
  votedResult: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
  },
  votedResultLabel: { fontSize: fontSize.sm },
  votedResultValue: { fontSize: fontSize.md, fontWeight: fontWeight.bold },

  // Info
  infoText: {
    fontSize: fontSize.xs,
    textAlign: 'center',
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    lineHeight: fontSize.xs * 1.6,
  },
});
