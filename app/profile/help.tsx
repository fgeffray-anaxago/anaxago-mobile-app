// ============================================================
// Anaxago Mobile — Help & FAQ Screen
// ============================================================

import React, { useState } from 'react';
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
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import { useFaq } from '@/src/api/hooks';

export default function HelpScreen() {
  const styles = makeStyles();
  const colorScheme = useColorScheme();
  const colors = useColors();
  const router = useRouter();
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const { data: remoteFaq, isLoading: faqLoading } = useFaq();

  const faqItems = (remoteFaq ?? []).map((f) => ({ question: f.question, answer: f.answer }));

  const handleContact = (method: 'email' | 'phone' | 'chat') => {
    switch (method) {
      case 'email':
        Linking.openURL('mailto:support@anaxago.com');
        break;
      case 'phone':
        Linking.openURL('tel:+33176440080');
        break;
      case 'chat':
        router.push('/support/chat' as any);
        break;
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Contact Cards */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          {i18n.t('help.contactTitle')}
        </Text>
        <View style={styles.contactRow}>
          <TouchableOpacity
            style={[styles.contactCard, { backgroundColor: colors.backgroundCard }]}
            onPress={() => handleContact('email')}
          >
            <MaterialIcons name="email" size={28} color={brand.accent} />
            <Text style={[styles.contactLabel, { color: colors.text }]}>{i18n.t('help.contactEmail')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.contactCard, { backgroundColor: colors.backgroundCard }]}
            onPress={() => handleContact('phone')}
          >
            <MaterialIcons name="phone" size={28} color={brand.accent} />
            <Text style={[styles.contactLabel, { color: colors.text }]}>{i18n.t('help.contactPhone')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.contactCard, { backgroundColor: colors.backgroundCard }]}
            onPress={() => handleContact('chat')}
          >
            <MaterialIcons name="chat" size={28} color={brand.accent} />
            <Text style={[styles.contactLabel, { color: colors.text }]}>{i18n.t('help.contactChat')}</Text>
          </TouchableOpacity>
        </View>

        {/* FAQ */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          {i18n.t('help.faqTitle')}
        </Text>
        <View style={[styles.faqCard, { backgroundColor: colors.backgroundCard }]}>
          {faqLoading ? (
            <View style={{ padding: spacing.lg, alignItems: 'center' }}>
              <ActivityIndicator size="small" color={brand.accent} />
            </View>
          ) : faqItems.length === 0 ? (
            <View style={{ padding: spacing.lg, alignItems: 'center' }}>
              <MaterialIcons name="help-outline" size={28} color={colors.textTertiary} />
              <Text style={{ color: colors.textTertiary, fontSize: fontSize.sm, marginTop: spacing.xs, textAlign: 'center' }}>
                {i18n.t('help.faqEmpty')}
              </Text>
            </View>
          ) : (
            faqItems.map((item, index) => {
              const isExpanded = expandedIndex === index;
              const isLast = index === faqItems.length - 1;

              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.faqRow,
                    !isLast && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
                  ]}
                  onPress={() => setExpandedIndex(isExpanded ? null : index)}
                  activeOpacity={0.7}
                >
                  <View style={styles.faqQuestion}>
                    <Text style={[styles.faqQuestionText, { color: colors.text }]}>
                      {item.question}
                    </Text>
                    <MaterialIcons
                      name={isExpanded ? 'expand-less' : 'expand-more'}
                      size={24}
                      color={colors.textTertiary}
                    />
                  </View>
                  {isExpanded && (
                    <Text style={[styles.faqAnswer, { color: colors.textSecondary }]}>
                      {item.answer}
                    </Text>
                  )}
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* Help Center Link */}
        <TouchableOpacity
          style={[styles.helpCenterButton, { backgroundColor: colors.backgroundCard }]}
          onPress={() => Linking.openURL('https://anaxago.com/faq')}
        >
          <MaterialIcons name="open-in-new" size={20} color={brand.accent} />
          <Text style={[styles.helpCenterText, { color: brand.accent }]}>
            {i18n.t('help.helpCenter')}
          </Text>
        </TouchableOpacity>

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

  // Contact
  contactRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.xl },
  contactCard: {
    flex: 1,
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: radius.lg,
    gap: spacing.sm,
    ...shadows.card,
  },
  contactLabel: { fontSize: fontSize.xs, fontWeight: fontWeight.medium, textAlign: 'center' },

  // FAQ
  faqCard: { borderRadius: radius.lg, marginBottom: spacing.lg, ...shadows.card },
  faqRow: { padding: spacing.lg },
  faqQuestion: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  faqQuestionText: { flex: 1, fontSize: fontSize.md, fontWeight: fontWeight.medium, marginRight: spacing.sm },
  faqAnswer: { fontSize: fontSize.sm, lineHeight: 22, marginTop: spacing.md },

  // Help Center
  helpCenterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    ...shadows.card,
  },
  helpCenterText: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
});
