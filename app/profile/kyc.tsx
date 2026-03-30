// ============================================================
// Anaxago Mobile — KYC Documents Screen
// ============================================================

import React, { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import { useKycSummary, useUploadKycDocument } from '@/src/api/hooks';
import type { KycDocumentType } from '@/src/types';

// --- Types ---
type DocumentStatus = 'empty' | 'waiting-for-validation' | 'accepted' | 'refused';

interface KycDocument {
  type: string;
  label: string;
  status: DocumentStatus;
  message?: string;
  expirationDate?: string;
}

// --- Helpers ---
function getStatusConfig(status: DocumentStatus) {
  switch (status) {
    case 'accepted':
      return { icon: 'check-circle' as const, color: brand.success, label: i18n.t('kyc.statusAccepted') };
    case 'waiting-for-validation':
      return { icon: 'schedule' as const, color: brand.warning, label: i18n.t('kyc.statusPending') };
    case 'refused':
      return { icon: 'cancel' as const, color: brand.error, label: i18n.t('kyc.statusRefused') };
    default:
      return { icon: 'upload-file' as const, color: '#9CA3AF', label: i18n.t('kyc.statusEmpty') };
  }
}

function getKycGlobalStatus(documents: KycDocument[]) {
  if (documents.every((d) => d.status === 'accepted')) return 'validated';
  if (documents.some((d) => d.status === 'refused')) return 'refused';
  if (documents.some((d) => d.status === 'waiting-for-validation')) return 'pending';
  return 'incomplete';
}

export default function KycScreen() {
  const styles = makeStyles();
  const colorScheme = useColorScheme();
  const colors = useColors();

  const { data: kycData, isLoading, refetch } = useKycSummary();
  const uploadMutation = useUploadKycDocument();

  // Refetch when screen gains focus
  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch]),
  );

  // Map API data to local type, with fallback labels
  const DOC_LABELS: Record<string, string> = {
    'id-card': i18n.t('kyc.docIdCardFront'),
    'id-card-verso': i18n.t('kyc.docIdCardBack'),
    'poa': i18n.t('kyc.docProofOfAddress'),
    'tax_declaration': i18n.t('kyc.docTaxDeclaration'),
    'proof-of-fund': i18n.t('kyc.docProofOfFunds'),
  };

  const docsField = kycData?.documents;
  const rawDocs = Array.isArray(docsField)
    ? docsField
    : Array.isArray(docsField?.['hydra:member'])
      ? docsField['hydra:member']
      : [];
  const documents: KycDocument[] = rawDocs.map((doc: any) => ({
    type: doc.type ?? doc.slug ?? '',
    label: doc.label ?? DOC_LABELS[doc.type] ?? doc.type ?? '',
    status: doc.status ?? 'empty',
    message: doc.refusedReason ?? doc.message,
    expirationDate: doc.expirationDate,
  }));

  const globalStatus = getKycGlobalStatus(documents);
  const completedCount = documents.filter((d) => d.status === 'accepted').length;
  const progressPercent = documents.length > 0 ? Math.round((completedCount / documents.length) * 100) : 0;

  const buildFormData = (uri: string, fileName: string, mimeType: string): FormData => {
    const formData = new FormData();
    formData.append('file', {
      uri: Platform.OS === 'ios' ? uri.replace('file://', '') : uri,
      name: fileName,
      type: mimeType,
    } as any);
    return formData;
  };

  const submitUpload = (docType: string, uri: string, fileName: string, mimeType: string) => {
    const formData = buildFormData(uri, fileName, mimeType);
    uploadMutation.mutate(
      { documentType: docType as KycDocumentType, formData },
      {
        onSuccess: () => Alert.alert(i18n.t('common.success'), i18n.t('common.uploadSuccess')),
        onError: () => Alert.alert(i18n.t('common.error'), i18n.t('common.errorRetry')),
      },
    );
  };

  const pickFromCamera = async (docType: string) => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(i18n.t('common.error'), i18n.t('kyc.cameraPermissionDenied'));
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      submitUpload(docType, asset.uri, asset.fileName ?? `kyc_${docType}.jpg`, asset.mimeType ?? 'image/jpeg');
    }
  };

  const pickFromGallery = async (docType: string) => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(i18n.t('common.error'), i18n.t('kyc.galleryPermissionDenied'));
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      submitUpload(docType, asset.uri, asset.fileName ?? `kyc_${docType}.jpg`, asset.mimeType ?? 'image/jpeg');
    }
  };

  const pickFromFiles = async (docType: string) => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['image/*', 'application/pdf'],
      copyToCacheDirectory: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      submitUpload(docType, asset.uri, asset.name, asset.mimeType ?? 'application/pdf');
    }
  };

  const handleUpload = (docType: string) => {
    Alert.alert(
      i18n.t('kyc.uploadTitle'),
      i18n.t('kyc.uploadMessage'),
      [
        { text: i18n.t('kyc.uploadCamera'), onPress: () => pickFromCamera(docType) },
        { text: i18n.t('kyc.uploadGallery'), onPress: () => pickFromGallery(docType) },
        { text: i18n.t('kyc.uploadFile'), onPress: () => pickFromFiles(docType) },
        { text: i18n.t('common.cancel'), style: 'cancel' },
      ],
    );
  };

  const globalStatusConfig = {
    validated: { icon: 'verified' as const, color: brand.success, label: i18n.t('kyc.globalValidated') },
    pending: { icon: 'hourglass-top' as const, color: brand.warning, label: i18n.t('kyc.globalPending') },
    refused: { icon: 'error' as const, color: brand.error, label: i18n.t('kyc.globalRefused') },
    incomplete: { icon: 'info' as const, color: '#9CA3AF', label: i18n.t('kyc.globalIncomplete') },
  }[globalStatus];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Global Status Banner */}
        <View style={[styles.statusBanner, { backgroundColor: globalStatusConfig.color + '12' }]}>
          <MaterialIcons name={globalStatusConfig.icon} size={24} color={globalStatusConfig.color} />
          <View style={styles.statusBannerContent}>
            <Text style={[styles.statusBannerTitle, { color: globalStatusConfig.color }]}>
              {globalStatusConfig.label}
            </Text>
            <Text style={[styles.statusBannerSubtitle, { color: colors.textSecondary }]}>
              {i18n.t('kyc.progress', { completed: completedCount, total: documents.length })}
            </Text>
          </View>
        </View>

        {/* Progress Bar */}
        <View style={[styles.progressContainer, { backgroundColor: colors.backgroundCard }]}>
          <View style={styles.progressHeader}>
            <Text style={[styles.progressTitle, { color: colors.text }]}>
              {i18n.t('kyc.progressTitle')}
            </Text>
            <Text style={[styles.progressPercent, { color: colors.textSecondary }]}>
              {progressPercent}%
            </Text>
          </View>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${progressPercent}%`, backgroundColor: brand.accent },
              ]}
            />
          </View>
        </View>

        {/* Documents List */}
        <View style={[styles.documentsCard, { backgroundColor: colors.backgroundCard }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {i18n.t('kyc.documentsTitle')}
          </Text>

          {documents.map((doc, index) => {
            const statusConfig = getStatusConfig(doc.status);
            const isLast = index === documents.length - 1;

            return (
              <TouchableOpacity
                key={doc.type}
                style={[
                  styles.documentRow,
                  !isLast && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
                ]}
                onPress={() => {
                  if (doc.status === 'empty' || doc.status === 'refused') {
                    handleUpload(doc.type);
                  }
                }}
                activeOpacity={doc.status === 'accepted' || doc.status === 'waiting-for-validation' ? 1 : 0.7}
              >
                <View style={[styles.docIconContainer, { backgroundColor: statusConfig.color + '15' }]}>
                  <MaterialIcons name={statusConfig.icon} size={20} color={statusConfig.color} />
                </View>

                <View style={styles.docInfo}>
                  <Text style={[styles.docLabel, { color: colors.text }]}>{doc.label}</Text>
                  <Text style={[styles.docStatus, { color: statusConfig.color }]}>
                    {statusConfig.label}
                  </Text>
                  {doc.status === 'refused' && doc.message && (
                    <Text style={[styles.docMessage, { color: brand.error }]}>{doc.message}</Text>
                  )}
                </View>

                {(doc.status === 'empty' || doc.status === 'refused') && (
                  <MaterialIcons name="file-upload" size={20} color={brand.accent} />
                )}
                {doc.status === 'accepted' && (
                  <MaterialIcons name="check" size={20} color={brand.success} />
                )}
                {doc.status === 'waiting-for-validation' && (
                  <MaterialIcons name="more-horiz" size={20} color={brand.warning} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Info Card */}
        <View style={[styles.infoCard, { backgroundColor: colors.backgroundCard }]}>
          <MaterialIcons name="info-outline" size={20} color={colors.textSecondary} />
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            {i18n.t('kyc.infoText')}
          </Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing['5xl'] },

  // Status Banner
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: radius.lg,
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  statusBannerContent: { flex: 1 },
  statusBannerTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  statusBannerSubtitle: { fontSize: fontSize.sm, marginTop: 2 },

  // Progress
  progressContainer: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  progressTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  progressPercent: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  progressBar: { height: 6, backgroundColor: 'rgba(255,255,255,0.20)', borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },

  // Documents
  documentsCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginBottom: spacing.lg },
  documentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  docIconContainer: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  docInfo: { flex: 1 },
  docLabel: { fontSize: fontSize.md, fontWeight: fontWeight.medium },
  docStatus: { fontSize: fontSize.xs, marginTop: 2 },
  docMessage: { fontSize: fontSize.xs, marginTop: 2, fontStyle: 'italic' },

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
