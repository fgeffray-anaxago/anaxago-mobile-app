// ============================================================
// Anaxago Mobile — Tax (Fiscalité) Screen
// ============================================================

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import { useTaxInfo, useUpdateTaxInfo } from '@/src/api/hooks';

// --- Types ---

export default function TaxScreen() {
  const styles = makeStyles();
  const colorScheme = useColorScheme();
  const colors = useColors();
  const [isEditing, setIsEditing] = useState(false);

  const { data: taxData, isLoading } = useTaxInfo();
  const updateMutation = useUpdateTaxInfo();
  const [initialized, setInitialized] = useState(false);

  const [nif, setNif] = useState('');
  const [amountIrLastYear, setAmountIrLastYear] = useState('');
  const [amountIfiLastYear, setAmountIfiLastYear] = useState('');
  const [annualIncome, setAnnualIncome] = useState('');
  const [pfuExcluded, setPfuExcluded] = useState(false);

  React.useEffect(() => {
    if (taxData && !initialized) {
      setNif(taxData.tin ?? '');
      setAmountIrLastYear(taxData.amountIrLastYear?.toString() ?? '');
      setAmountIfiLastYear(taxData.amountIfiLastYear?.toString() ?? '');
      setAnnualIncome(taxData.annualIncome?.toString() ?? '');
      setPfuExcluded(taxData.pfuExcluded ?? false);
      setInitialized(true);
    }
  }, [taxData, initialized]);

  const handleSave = () => {
    updateMutation.mutate(
      {
        tin: nif || null,
        amountIrLastYear: parseInt(amountIrLastYear, 10) || 0,
        amountIfiLastYear: parseInt(amountIfiLastYear, 10) || 0,
        annualIncome: parseInt(annualIncome, 10) || 0,
        pfuExcluded,
      } as any,
      {
        onSuccess: () => {
          setIsEditing(false);
          Alert.alert(i18n.t('tax.saveSuccess'));
        },
        onError: () => Alert.alert(i18n.t('common.error'), i18n.t('common.errorRetry')),
      },
    );
  };

  const formatAmount = (value: string) => {
    const num = parseInt(value, 10);
    if (isNaN(num)) return '0 €';
    return num.toLocaleString('fr-FR') + ' \u20AC';
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Edit Toggle */}
        <View style={styles.editRow}>
          <TouchableOpacity onPress={() => isEditing ? handleSave() : setIsEditing(true)}>
            <Text style={[styles.editButton, { color: brand.accent }]}>
              {isEditing ? i18n.t('tax.save') : i18n.t('tax.edit')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* NIF */}
        <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {i18n.t('tax.sectionIdentification')}
          </Text>

          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              {i18n.t('tax.nif')}
            </Text>
            {isEditing ? (
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                value={nif}
                onChangeText={setNif}
                keyboardType="number-pad"
                placeholder="13 chiffres"
                placeholderTextColor={colors.textTertiary}
              />
            ) : (
              <Text style={[styles.fieldValue, { color: colors.text }]}>
                {nif || i18n.t('personal.notProvided')}
              </Text>
            )}
          </View>
        </View>

        {/* Revenus & Impôts */}
        <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {i18n.t('tax.sectionIncome')}
          </Text>

          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              {i18n.t('tax.amountIr')}
            </Text>
            {isEditing ? (
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                value={amountIrLastYear}
                onChangeText={setAmountIrLastYear}
                keyboardType="numeric"
                placeholderTextColor={colors.textTertiary}
              />
            ) : (
              <Text style={[styles.fieldValue, { color: colors.text }]}>
                {formatAmount(amountIrLastYear)}
              </Text>
            )}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              {i18n.t('tax.amountIfi')}
            </Text>
            {isEditing ? (
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                value={amountIfiLastYear}
                onChangeText={setAmountIfiLastYear}
                keyboardType="numeric"
                placeholderTextColor={colors.textTertiary}
              />
            ) : (
              <Text style={[styles.fieldValue, { color: colors.text }]}>
                {formatAmount(amountIfiLastYear)}
              </Text>
            )}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              {i18n.t('tax.annualIncome')}
            </Text>
            {isEditing ? (
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                value={annualIncome}
                onChangeText={setAnnualIncome}
                keyboardType="numeric"
                placeholderTextColor={colors.textTertiary}
              />
            ) : (
              <Text style={[styles.fieldValue, { color: colors.text }]}>
                {formatAmount(annualIncome)}
              </Text>
            )}
          </View>
        </View>

        {/* PFU Option */}
        <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {i18n.t('tax.sectionPfu')}
          </Text>
          <Text style={[styles.pfuDescription, { color: colors.textSecondary }]}>
            {i18n.t('tax.pfuDescription')}
          </Text>

          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { color: colors.text }]}>
              {i18n.t('tax.pfuExcluded')}
            </Text>
            <Switch
              value={pfuExcluded}
              onValueChange={setPfuExcluded}
              disabled={!isEditing}
              trackColor={{ false: colors.border, true: brand.primary + '80' }}
              thumbColor={pfuExcluded ? brand.primary : colors.border}
              style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
            />
          </View>
          <Text style={[styles.pfuHint, { color: colors.textTertiary }]}>
            {pfuExcluded ? i18n.t('tax.pfuExcludedHint') : i18n.t('tax.pfuIncludedHint')}
          </Text>
        </View>

        {/* Info */}
        <View style={[styles.infoCard, { backgroundColor: colors.backgroundCard }]}>
          <MaterialIcons name="info-outline" size={20} color={colors.textSecondary} />
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            {i18n.t('tax.infoText')}
          </Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing['5xl'] },

  editRow: { alignItems: 'flex-end', marginBottom: spacing.md },
  editButton: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },

  card: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginBottom: spacing.lg },

  fieldGroup: { marginBottom: spacing.lg },
  fieldLabel: { fontSize: fontSize.sm, fontWeight: fontWeight.medium, marginBottom: spacing.xs },
  fieldValue: { fontSize: fontSize.md },
  input: {
    fontSize: fontSize.md,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },

  // PFU
  pfuDescription: { fontSize: fontSize.sm, lineHeight: 20, marginBottom: spacing.lg },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  switchLabel: { fontSize: fontSize.md, fontWeight: fontWeight.medium, flex: 1, marginRight: spacing.md },
  pfuHint: { fontSize: fontSize.xs, lineHeight: 18 },

  // Info
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.lg,
    borderRadius: radius.lg,
    gap: spacing.md,
    ...shadows.card,
  },
  infoText: { flex: 1, fontSize: fontSize.sm, lineHeight: 20 },
});
