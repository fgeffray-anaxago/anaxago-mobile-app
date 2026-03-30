// ============================================================
// Anaxago Mobile — Card Limits Management Screen
// ============================================================

import React, { useState, useEffect } from 'react';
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
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import { useCard, useUpdateCardLimits } from '@/src/api/hooks';

interface LimitField {
  key: 'perTransaction' | 'dailyMax' | 'monthlyMax';
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  label: string;
  description: string;
}

const LIMIT_FIELDS: LimitField[] = [
  {
    key: 'perTransaction',
    icon: 'shopping-cart',
    label: 'Par transaction',
    description: 'Montant maximum par paiement',
  },
  {
    key: 'dailyMax',
    icon: 'today',
    label: 'Plafond journalier',
    description: 'Montant maximum par jour',
  },
  {
    key: 'monthlyMax',
    icon: 'calendar-month',
    label: 'Plafond mensuel',
    description: 'Montant maximum par mois',
  },
];

export default function CardLimitsScreen() {
  const styles = makeStyles();
  const colorScheme = useColorScheme();
  const colors = useColors();

  const { data: card, isLoading } = useCard();
  const updateLimitsMutation = useUpdateCardLimits();

  const [limits, setLimits] = useState({
    perTransaction: '',
    dailyMax: '',
    monthlyMax: '',
  });
  const [hasChanges, setHasChanges] = useState(false);

  // Initialize from card data
  useEffect(() => {
    if (card?.limits) {
      setLimits({
        perTransaction: String(card.limits.perTransaction.value),
        dailyMax: String(card.limits.dailyMax.value),
        monthlyMax: String(card.limits.monthlyMax.value),
      });
    }
  }, [card]);

  const updateLimit = (key: string, value: string) => {
    setLimits((prev) => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const handleSave = () => {
    const parsed = {
      perTransaction: parseFloat(limits.perTransaction) || 0,
      dailyMax: parseFloat(limits.dailyMax) || 0,
      monthlyMax: parseFloat(limits.monthlyMax) || 0,
    };

    // Validation
    if (parsed.perTransaction > parsed.dailyMax) {
      Alert.alert(i18n.t('common.error'), i18n.t('cardLimits.errorPerTxExceedsDaily'));
      return;
    }
    if (parsed.dailyMax > parsed.monthlyMax) {
      Alert.alert(i18n.t('common.error'), i18n.t('cardLimits.errorDailyExceedsMonthly'));
      return;
    }

    updateLimitsMutation.mutate(parsed, {
      onSuccess: () => {
        setHasChanges(false);
        Alert.alert(i18n.t('common.success'), i18n.t('cardLimits.successMessage'));
      },
      onError: () => Alert.alert(i18n.t('common.error'), i18n.t('common.errorRetry')),
    });
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
        <ActivityIndicator size="large" color={brand.accent} style={{ marginTop: spacing['3xl'] }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Info */}
        <View style={[styles.infoCard, { backgroundColor: colors.backgroundCard }]}>
          <MaterialIcons name="info-outline" size={20} color={colors.textSecondary} />
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            {i18n.t('cardLimits.infoText')}
          </Text>
        </View>

        {/* Limit Fields */}
        <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
          {LIMIT_FIELDS.map((field, index) => {
            const currentValue = card?.limits?.[field.key]?.value ?? 0;
            return (
              <View
                key={field.key}
                style={[
                  styles.limitRow,
                  index < LIMIT_FIELDS.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
                ]}
              >
                <View style={styles.limitHeader}>
                  <MaterialIcons name={field.icon} size={22} color={colors.textSecondary} />
                  <View style={styles.limitInfo}>
                    <Text style={[styles.limitLabel, { color: colors.text }]}>{field.label}</Text>
                    <Text style={[styles.limitDesc, { color: colors.textTertiary }]}>{field.description}</Text>
                  </View>
                </View>
                <View style={[styles.limitInput, { borderColor: colors.border, backgroundColor: colors.background }]}>
                  <TextInput
                    style={[styles.limitValue, { color: colors.text }]}
                    value={limits[field.key]}
                    onChangeText={(v) => updateLimit(field.key, v)}
                    keyboardType="numeric"
                    placeholder={String(currentValue)}
                    placeholderTextColor={colors.textTertiary}
                  />
                  <Text style={[styles.limitCurrency, { color: colors.textSecondary }]}>€</Text>
                </View>
                <Text style={[styles.currentValue, { color: colors.textTertiary }]}>
                  Actuel : {currentValue.toLocaleString('fr-FR')} €
                </Text>
              </View>
            );
          })}
        </View>

        {/* Save Button */}
        <TouchableOpacity
          style={[styles.saveButton, !hasChanges && styles.disabledButton]}
          disabled={!hasChanges || updateLimitsMutation.isPending}
          onPress={handleSave}
        >
          {updateLimitsMutation.isPending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.saveButtonText}>{i18n.t('cardLimits.save')}</Text>
          )}
        </TouchableOpacity>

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

  card: { borderRadius: radius.lg, marginBottom: spacing.xl, ...shadows.card },

  limitRow: { padding: spacing.lg },
  limitHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  limitInfo: { flex: 1 },
  limitLabel: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  limitDesc: { fontSize: fontSize.xs, marginTop: 2 },

  limitInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  limitValue: { flex: 1, fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  limitCurrency: { fontSize: fontSize.md, fontWeight: fontWeight.medium, marginLeft: spacing.sm },

  currentValue: { fontSize: fontSize.xs, marginTop: spacing.xs },

  saveButton: {
    backgroundColor: brand.accent,
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  saveButtonText: { color: '#fff', fontSize: fontSize.md, fontWeight: fontWeight.bold },
  disabledButton: { opacity: 0.5 },
});
