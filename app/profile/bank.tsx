// ============================================================
// Anaxago Mobile — Bank Account Screen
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
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import { useBankAccounts, useCreateBankAccount, useDeleteBankAccount, useUploadRib } from '@/src/api/hooks';

// --- Types ---
type BankAccountStatus = 'validated' | 'completed' | 'pending' | 'refused' | 'expired';

interface BankAccountData {
  id: string;
  iban: string;
  obfuscatedIban: string;
  bic: string;
  ownerFullName: string;
  status: BankAccountStatus;
  createdAt: string;
}

// --- Helpers ---
function getStatusConfig(status: BankAccountStatus) {
  switch (status) {
    case 'validated':
      return { icon: 'check-circle' as const, color: brand.success, label: i18n.t('bank.statusValidated') };
    case 'completed':
      return { icon: 'schedule' as const, color: brand.info, label: i18n.t('bank.statusCompleted') };
    case 'pending':
      return { icon: 'hourglass-top' as const, color: brand.warning, label: i18n.t('bank.statusPending') };
    case 'refused':
      return { icon: 'cancel' as const, color: brand.error, label: i18n.t('bank.statusRefused') };
    case 'expired':
      return { icon: 'warning' as const, color: brand.warning, label: i18n.t('bank.statusExpired') };
    default:
      return { icon: 'info' as const, color: '#9CA3AF', label: status };
  }
}

function formatIban(iban: string) {
  return iban.replace(/(.{4})/g, '$1 ').trim();
}

export default function BankScreen() {
  const styles = makeStyles();
  const colorScheme = useColorScheme();
  const colors = useColors();
  const [showAddForm, setShowAddForm] = useState(false);
  const [newIban, setNewIban] = useState('');
  const [newBic, setNewBic] = useState('');
  const [newOwner, setNewOwner] = useState('');

  const [ribFileName, setRibFileName] = useState<string | null>(null);
  const [ribFormData, setRibFormData] = useState<FormData | null>(null);

  const { data: bankAccountsData, isLoading: isLoadingAccounts } = useBankAccounts();
  const createMutation = useCreateBankAccount();
  const deleteMutation = useDeleteBankAccount();
  const uploadRibMutation = useUploadRib();

  // Map API data to local type
  const rawAccounts = bankAccountsData && 'hydra:member' in bankAccountsData
    ? (bankAccountsData as any)['hydra:member']
    : Array.isArray(bankAccountsData) ? bankAccountsData : [];
  const accounts: BankAccountData[] = rawAccounts.map((acc: any) => ({
    id: acc.id ?? acc['@id'] ?? '',
    iban: acc.iban ?? '',
    obfuscatedIban: acc.obfuscatedIban ?? acc.iban ?? '',
    bic: acc.bic ?? '',
    ownerFullName: acc.ownerFullName ?? acc.ownerName ?? '—',
    status: acc.status ?? 'pending',
    createdAt: acc.createdAt ?? '',
  }));

  const handleArchive = (accountId: string) => {
    Alert.alert(
      i18n.t('bank.archiveTitle'),
      i18n.t('bank.archiveMessage'),
      [
        { text: i18n.t('common.cancel'), style: 'cancel' },
        {
          text: i18n.t('bank.archiveConfirm'),
          style: 'destructive',
          onPress: () => {
            deleteMutation.mutate(accountId, {
              onSuccess: () => Alert.alert(i18n.t('common.success'), i18n.t('common.archiveSuccess')),
              onError: () => Alert.alert(i18n.t('common.error'), i18n.t('common.errorRetry')),
            });
          },
        },
      ],
    );
  };

  const handleAddAccount = () => {
    if (!newIban || !newBic || !newOwner) {
      Alert.alert(i18n.t('common.error'), i18n.t('bank.fieldsRequired'));
      return;
    }
    createMutation.mutate(
      { iban: newIban, bic: newBic, ownerFullName: newOwner },
      {
        onSuccess: (data: any) => {
          const newAccountId = data?.id ?? data?.['@id']?.split('/').pop();
          // Upload RIB if one was selected
          if (ribFormData && newAccountId) {
            uploadRibMutation.mutate(
              { bankAccountId: newAccountId, formData: ribFormData },
              {
                onSuccess: () => Alert.alert(i18n.t('common.success'), i18n.t('bank.addSuccessWithRib')),
                onError: () => Alert.alert(i18n.t('common.success'), i18n.t('bank.addSuccessRibFailed')),
              },
            );
          } else {
            Alert.alert(i18n.t('common.success'), i18n.t('bank.addSuccess'));
          }
          setShowAddForm(false);
          setNewIban('');
          setNewBic('');
          setNewOwner('');
          setRibFormData(null);
          setRibFileName(null);
        },
        onError: () => Alert.alert(i18n.t('common.error'), i18n.t('common.errorRetry')),
      },
    );
  };

  const buildRibFormData = (uri: string, fileName: string, mimeType: string): FormData => {
    const formData = new FormData();
    formData.append('file', {
      uri: Platform.OS === 'ios' ? uri.replace('file://', '') : uri,
      name: fileName,
      type: mimeType,
    } as any);
    return formData;
  };

  const storeRibFile = (uri: string, fileName: string, mimeType: string) => {
    setRibFormData(buildRibFormData(uri, fileName, mimeType));
    setRibFileName(fileName);
  };

  const pickRibFromCamera = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(i18n.t('common.error'), i18n.t('kyc.cameraPermissionDenied'));
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      storeRibFile(asset.uri, asset.fileName ?? 'rib.jpg', asset.mimeType ?? 'image/jpeg');
    }
  };

  const pickRibFromGallery = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(i18n.t('common.error'), i18n.t('kyc.galleryPermissionDenied'));
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      storeRibFile(asset.uri, asset.fileName ?? 'rib.jpg', asset.mimeType ?? 'image/jpeg');
    }
  };

  const pickRibFromFiles = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['image/*', 'application/pdf'],
      copyToCacheDirectory: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      storeRibFile(asset.uri, asset.name, asset.mimeType ?? 'application/pdf');
    }
  };

  const handleUploadRib = () => {
    Alert.alert(
      i18n.t('bank.ribUploadTitle'),
      i18n.t('bank.ribUploadMessage'),
      [
        { text: i18n.t('kyc.uploadCamera'), onPress: pickRibFromCamera },
        { text: i18n.t('kyc.uploadGallery'), onPress: pickRibFromGallery },
        { text: i18n.t('kyc.uploadFile'), onPress: pickRibFromFiles },
        { text: i18n.t('common.cancel'), style: 'cancel' },
      ],
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Existing Accounts */}
        {accounts.map((account) => {
          const statusConfig = getStatusConfig(account.status);

          return (
            <View key={account.id} style={[styles.accountCard, { backgroundColor: colors.backgroundCard }]}>
              {/* Header */}
              <View style={styles.accountHeader}>
                <View style={[styles.bankIcon, { backgroundColor: brand.primary + '12' }]}>
                  <MaterialIcons name="account-balance" size={24} color={brand.primary} />
                </View>
                <View style={styles.accountHeaderInfo}>
                  <Text style={[styles.accountOwner, { color: colors.text }]}>{account.ownerFullName}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: statusConfig.color + '15' }]}>
                    <MaterialIcons name={statusConfig.icon} size={12} color={statusConfig.color} />
                    <Text style={[styles.statusLabel, { color: statusConfig.color }]}>
                      {statusConfig.label}
                    </Text>
                  </View>
                </View>
              </View>

              {/* IBAN */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>IBAN</Text>
                <Text style={[styles.fieldValue, { color: colors.text }]}>
                  {formatIban(account.obfuscatedIban)}
                </Text>
              </View>

              {/* BIC */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>BIC</Text>
                <Text style={[styles.fieldValue, { color: colors.text }]}>{account.bic}</Text>
              </View>

              {/* Actions */}
              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={[styles.actionButton, { borderColor: colors.border }]}
                  onPress={() => handleArchive(account.id)}
                >
                  <MaterialIcons name="delete-outline" size={18} color={brand.error} />
                  <Text style={[styles.actionText, { color: brand.error }]}>{i18n.t('bank.archive')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}

        {/* Empty State */}
        {accounts.length === 0 && !showAddForm && (
          <View style={[styles.emptyCard, { backgroundColor: colors.backgroundCard }]}>
            <MaterialIcons name="account-balance" size={48} color={colors.textTertiary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>{i18n.t('bank.emptyTitle')}</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>{i18n.t('bank.emptySubtitle')}</Text>
          </View>
        )}

        {/* Add Account Form */}
        {showAddForm ? (
          <View style={[styles.formCard, { backgroundColor: colors.backgroundCard }]}>
            <Text style={[styles.formTitle, { color: colors.text }]}>{i18n.t('bank.addTitle')}</Text>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>IBAN</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                value={newIban}
                onChangeText={setNewIban}
                placeholder="FR76 3000 6000 0112 3456 7890 189"
                placeholderTextColor={colors.textTertiary}
                autoCapitalize="characters"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>BIC</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                value={newBic}
                onChangeText={setNewBic}
                placeholder="BNPAFRPP"
                placeholderTextColor={colors.textTertiary}
                autoCapitalize="characters"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{i18n.t('bank.ownerName')}</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                value={newOwner}
                onChangeText={setNewOwner}
                placeholder="Jean Dupont"
                placeholderTextColor={colors.textTertiary}
              />
            </View>

            {/* RIB Upload */}
            <TouchableOpacity
              style={[styles.ribUploadButton, { borderColor: ribFileName ? brand.success : colors.border }]}
              onPress={handleUploadRib}
            >
              <MaterialIcons name={ribFileName ? 'check-circle' : 'upload-file'} size={20} color={ribFileName ? brand.success : brand.accent} />
              <Text style={[styles.ribUploadText, { color: colors.text }]}>
                {ribFileName ?? i18n.t('bank.uploadRib')}
              </Text>
            </TouchableOpacity>

            {/* Submit Buttons */}
            <View style={styles.formActions}>
              <TouchableOpacity
                style={[styles.cancelButton, { borderColor: colors.border }]}
                onPress={() => setShowAddForm(false)}
              >
                <Text style={[styles.cancelButtonText, { color: colors.text }]}>{i18n.t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.submitButton} onPress={handleAddAccount}>
                <Text style={styles.submitButtonText}>{i18n.t('bank.addConfirm')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.addButton, { backgroundColor: colors.backgroundCard }]}
            onPress={() => setShowAddForm(true)}
          >
            <MaterialIcons name="add-circle-outline" size={24} color={brand.accent} />
            <Text style={[styles.addButtonText, { color: brand.accent }]}>{i18n.t('bank.addAccount')}</Text>
          </TouchableOpacity>
        )}

        {/* Info */}
        <View style={[styles.infoCard, { backgroundColor: colors.backgroundCard }]}>
          <MaterialIcons name="info-outline" size={20} color={colors.textSecondary} />
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            {i18n.t('bank.infoText')}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing['5xl'] },

  // Account Card
  accountCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  accountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  bankIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  accountHeaderInfo: { flex: 1 },
  accountOwner: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.xs,
    marginTop: spacing.xs,
  },
  statusLabel: { fontSize: fontSize.xs, fontWeight: fontWeight.medium },

  fieldGroup: { marginBottom: spacing.md },
  fieldLabel: { fontSize: fontSize.xs, marginBottom: 2 },
  fieldValue: { fontSize: fontSize.md, fontWeight: fontWeight.medium, letterSpacing: 1 },

  actionsRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  actionText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },

  // Empty
  emptyCard: {
    alignItems: 'center',
    padding: spacing['3xl'],
    borderRadius: radius.lg,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  emptyTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginTop: spacing.lg },
  emptySubtitle: { fontSize: fontSize.sm, textAlign: 'center', marginTop: spacing.sm },

  // Add Button
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  addButtonText: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },

  // Form
  formCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  formTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginBottom: spacing.xl },
  inputGroup: { marginBottom: spacing.lg },
  inputLabel: { fontSize: fontSize.sm, fontWeight: fontWeight.medium, marginBottom: spacing.xs },
  input: {
    fontSize: fontSize.md,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  ribUploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    marginBottom: spacing.xl,
  },
  ribUploadText: { fontSize: fontSize.md, fontWeight: fontWeight.medium },
  formActions: { flexDirection: 'row', gap: spacing.md },
  cancelButton: {
    flex: 1,
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  cancelButtonText: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  submitButton: {
    flex: 1,
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: brand.accent,
  },
  submitButtonText: { color: '#fff', fontSize: fontSize.md, fontWeight: fontWeight.semibold },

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
