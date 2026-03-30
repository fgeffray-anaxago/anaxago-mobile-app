// ============================================================
// Anaxago Mobile — Personal Information Screen
// ============================================================

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useAuth } from '@/src/providers/auth.provider';
import { usePersonalInfos, useUpdatePersonalInfos } from '@/src/api/hooks';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import { SelectField } from '@/src/components/select-field';
import {
  SOCIO_PROFESSIONAL_GROUPS,
  ACTIVITY_SECTORS,
  FAMILY_STATUSES,
  MATRIMONIAL_REGIMES,
  DEPENDENTS_OPTIONS,
  COUNTRIES,
} from '@/src/constants/reference-data';
import type { PersonalInfos, Gender } from '@/src/types';

const GENDER_OPTIONS: { value: Gender; labelKey: string }[] = [
  { value: 'M', labelKey: 'personal.genderM' },
  { value: 'F', labelKey: 'personal.genderF' },
];

export default function PersonalScreen() {
  const styles = makeStyles();
  const colorScheme = useColorScheme();
  const colors = useColors();
  const { user } = useAuth();
  const { data: personalInfos, isLoading } = usePersonalInfos();
  const updateMutation = useUpdatePersonalInfos();

  const defaultForm: PersonalInfos = {
    firstName: '',
    lastName: '',
  };

  const [form, setForm] = useState<PersonalInfos>(defaultForm);
  const [initialized, setInitialized] = useState(false);

  // Initialize form when API data arrives
  React.useEffect(() => {
    if (personalInfos && !initialized) {
      setForm(personalInfos);
      setInitialized(true);
    }
  }, [personalInfos, initialized]);
  const [saving, setSaving] = useState(false);

  const updateField = (key: keyof PersonalInfos, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateMutation.mutateAsync(form as any);
      Alert.alert(i18n.t('personal.saveSuccess'));
    } catch {
      Alert.alert(i18n.t('common.error'), i18n.t('personal.saveError'));
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  // Régime matrimonial conditionnel
  const regimeOptions = MATRIMONIAL_REGIMES[form.matrimonialSituation ?? ''] ?? [];
  const showRegime = regimeOptions.length > 0;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>

          {/* Identité */}
          <SectionHeader title={i18n.t('personal.sectionIdentity')} colors={colors} />
          <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
            <FieldLabel label={i18n.t('personal.gender')} colors={colors} />
            <View style={styles.genderRow}>
              {GENDER_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    styles.genderChip,
                    {
                      backgroundColor: form.gender === opt.value ? brand.primary : colors.background,
                      borderColor: form.gender === opt.value ? brand.primary : colors.border,
                    },
                  ]}
                  onPress={() => updateField('gender', opt.value)}
                >
                  <Text
                    style={[
                      styles.genderChipText,
                      { color: form.gender === opt.value ? '#fff' : colors.text },
                    ]}
                  >
                    {i18n.t(opt.labelKey)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <ReadonlyField label={i18n.t('personal.firstName')} value={form.firstName} colors={colors} />
            <ReadonlyField label={i18n.t('personal.lastName')} value={form.lastName} colors={colors} />
            <EditableField
              label={i18n.t('personal.maidenName')}
              value={form.maidenName ?? ''}
              placeholder={i18n.t('personal.notProvided')}
              onChangeText={(v) => updateField('maidenName', v)}
              colors={colors}
            />
            <ReadonlyField label={i18n.t('personal.birthDate')} value={formatDate(form.birthDate)} colors={colors} />
            <ReadonlyField label={i18n.t('personal.birthLocation')} value={form.birthLocation ?? ''} colors={colors} />
            <SelectField
              label={i18n.t('personal.birthLocationCountry')}
              value={form.birthLocationCountry ?? ''}
              options={COUNTRIES}
              onSelect={(v) => updateField('birthLocationCountry', v)}
              colors={colors}
            />
            <SelectField
              label={i18n.t('personal.nationality')}
              value={form.nationality ?? ''}
              options={COUNTRIES}
              onSelect={(v) => updateField('nationality', v)}
              colors={colors}
            />
          </View>

          {/* Coordonnées */}
          <SectionHeader title={i18n.t('personal.sectionContact')} colors={colors} />
          <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
            <ReadonlyField
              label={i18n.t('personal.email')}
              value={user?.email ?? ''}
              colors={colors}
              hint={i18n.t('personal.emailReadonly')}
            />
            <EditableField
              label={i18n.t('personal.mobile')}
              value={form.mobile ?? ''}
              onChangeText={(v) => updateField('mobile', v)}
              keyboardType="phone-pad"
              colors={colors}
            />
          </View>

          {/* Adresse fiscale */}
          <SectionHeader title={i18n.t('personal.sectionAddress')} colors={colors} />
          <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
            <EditableField
              label={i18n.t('personal.street')}
              value={form.street ?? ''}
              onChangeText={(v) => updateField('street', v)}
              colors={colors}
            />
            <EditableField
              label={i18n.t('personal.complement')}
              value={form.complement ?? ''}
              placeholder={i18n.t('personal.notProvided')}
              onChangeText={(v) => updateField('complement', v)}
              colors={colors}
            />
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <EditableField
                  label={i18n.t('personal.postalCode')}
                  value={form.postalCode ?? ''}
                  onChangeText={(v) => updateField('postalCode', v)}
                  keyboardType="number-pad"
                  colors={colors}
                />
              </View>
              <View style={{ flex: 2 }}>
                <EditableField
                  label={i18n.t('personal.city')}
                  value={form.city ?? ''}
                  onChangeText={(v) => updateField('city', v)}
                  colors={colors}
                />
              </View>
            </View>
            <SelectField
              label={i18n.t('personal.country')}
              value={form.country ?? ''}
              options={COUNTRIES}
              onSelect={(v) => updateField('country', v)}
              colors={colors}
            />
          </View>

          {/* Situation professionnelle */}
          <SectionHeader title={i18n.t('personal.sectionProfessional')} colors={colors} />
          <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
            <EditableField
              label={i18n.t('personal.profession')}
              value={form.profession ?? ''}
              placeholder={i18n.t('personal.notProvided')}
              onChangeText={(v) => updateField('profession', v)}
              colors={colors}
            />
            <SelectField
              label={i18n.t('personal.socioProfessionalGroup')}
              value={form.socioProfessionalGroup ?? ''}
              options={SOCIO_PROFESSIONAL_GROUPS}
              onSelect={(v) => updateField('socioProfessionalGroup', v)}
              colors={colors}
            />
            <SelectField
              label={i18n.t('personal.activitySector')}
              value={form.activitySector ?? ''}
              options={ACTIVITY_SECTORS}
              onSelect={(v) => updateField('activitySector', v)}
              colors={colors}
            />
          </View>

          {/* Situation familiale */}
          <SectionHeader title={i18n.t('personal.sectionFamily')} colors={colors} />
          <View style={[styles.card, { backgroundColor: colors.backgroundCard }]}>
            <SelectField
              label={i18n.t('personal.matrimonialSituation')}
              value={form.matrimonialSituation ?? ''}
              options={FAMILY_STATUSES}
              onSelect={(v) => {
                updateField('matrimonialSituation', v);
                // Reset régime si la situation change
                if (!MATRIMONIAL_REGIMES[v]) {
                  updateField('matrimonialRegime', '');
                }
              }}
              colors={colors}
            />
            {showRegime && (
              <SelectField
                label={i18n.t('personal.matrimonialRegime')}
                value={form.matrimonialRegime ?? ''}
                options={regimeOptions}
                onSelect={(v) => updateField('matrimonialRegime', v)}
                colors={colors}
              />
            )}
            <SelectField
              label={i18n.t('personal.numberOfDependents')}
              value={form.numberOfDependents ?? '0'}
              options={DEPENDENTS_OPTIONS}
              onSelect={(v) => updateField('numberOfDependents', v)}
              colors={colors}
            />
          </View>

          {/* Save button */}
          <TouchableOpacity
            style={[styles.saveButton, saving && { opacity: 0.6 }]}
            onPress={handleSave}
            disabled={saving}
          >
            <Text style={styles.saveButtonText}>
              {saving ? '...' : i18n.t('personal.save')}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// --- Sub-components ---

function SectionHeader({ title, colors }: { title: string; colors: any }) {
  const styles = makeStyles();
  return (
    <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{title}</Text>
  );
}

function FieldLabel({ label, colors }: { label: string; colors: any }) {
  const styles = makeStyles();
  return <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{label}</Text>;
}

function ReadonlyField({
  label,
  value,
  colors,
  hint,
}: {
  label: string;
  value: string;
  colors: any;
  hint?: string;
}) {
  const styles = makeStyles();
  return (
    <View style={styles.fieldContainer}>
      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{label}</Text>
      <View style={[styles.readonlyInput, { backgroundColor: colors.background, borderColor: colors.borderLight }]}>
        <Text style={[styles.readonlyText, { color: colors.text }]}>
          {value || i18n.t('personal.notProvided')}
        </Text>
        <MaterialIcons name="lock" size={14} color={colors.textTertiary} />
      </View>
      {hint && <Text style={[styles.fieldHint, { color: colors.textTertiary }]}>{hint}</Text>}
    </View>
  );
}

function EditableField({
  label,
  value,
  placeholder,
  onChangeText,
  keyboardType,
  colors,
}: {
  label: string;
  value: string;
  placeholder?: string;
  onChangeText: (v: string) => void;
  keyboardType?: 'default' | 'phone-pad' | 'number-pad' | 'email-address';
  colors: any;
}) {
  const styles = makeStyles();
  return (
    <View style={styles.fieldContainer}>
      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{label}</Text>
      <TextInput
        style={[styles.textInput, { color: colors.text, backgroundColor: colors.background, borderColor: colors.border }]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textTertiary}
        keyboardType={keyboardType ?? 'default'}
      />
    </View>
  );
}

// --- Styles ---

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing['5xl'] },

  sectionTitle: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
    marginTop: spacing.xl,
    marginLeft: spacing.xs,
  },

  card: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...shadows.card,
  },

  fieldContainer: {
    marginBottom: spacing.lg,
  },

  fieldLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    marginBottom: spacing.xs,
  },

  textInput: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: fontSize.md,
  },

  readonlyInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },

  readonlyText: {
    fontSize: fontSize.md,
    flex: 1,
  },

  fieldHint: {
    fontSize: fontSize.xs,
    marginTop: spacing.xs,
  },

  genderRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },

  genderChip: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },

  genderChipText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },

  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },

  saveButton: {
    backgroundColor: brand.primary,
    padding: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
    marginTop: spacing.xl,
  },

  saveButtonText: {
    color: '#fff',
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
  },
});
