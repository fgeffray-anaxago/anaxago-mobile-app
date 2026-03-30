// ============================================================
// Anaxago Mobile — Fund Wallet Screen (Bottom Sheet)
// ============================================================

import React, { useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import BottomSheet, { BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
import { brand, spacing, radius, fontSize, fontWeight, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import { useLinkedAccounts, useBankingAlias } from '@/src/api/hooks';

export default function FundWalletScreen() {
  const styles = makeStyles();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = useColors();
  const bottomSheetRef = useRef<BottomSheet>(null);

  const { data: accounts } = useLinkedAccounts();
  const primaryAccount = Array.isArray(accounts) ? accounts[0] : (accounts as any)?.['hydra:member']?.[0];
  const linkedAccountId = primaryAccount?.id ? String(primaryAccount.id) : '';

  const { data: bankingAlias, isLoading } = useBankingAlias(linkedAccountId);

  const copyToClipboard = async (text: string) => {
    await Clipboard.setStringAsync(text);
    Alert.alert(i18n.t('wallet.fundCopied'));
  };

  const renderBackdrop = useCallback(
    (props: any) => (
      <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} pressBehavior="close" />
    ),
    [],
  );

  return (
    <BottomSheet
      ref={bottomSheetRef}
      enableDynamicSizing
      enablePanDownToClose
      onClose={() => router.back()}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.backgroundCard }}
      handleIndicatorStyle={{ backgroundColor: 'rgba(128,128,128,0.4)' }}
    >
      <BottomSheetView style={styles.content}>
        {/* Title */}
        <View style={styles.titleRow}>
          <MaterialIcons name="account-balance" size={24} color={brand.accent} />
          <Text style={[styles.title, { color: colors.text }]}>{i18n.t('wallet.fundTitle')}</Text>
        </View>

        <Text style={[styles.desc, { color: colors.textSecondary }]}>
          {i18n.t('wallet.fundByWireDesc')}
        </Text>

        {isLoading ? (
          <ActivityIndicator color={brand.accent} style={{ marginVertical: spacing.xl }} />
        ) : bankingAlias ? (
          <View style={styles.fieldsContainer}>
            <CopyField
              label={i18n.t('wallet.fundIban')}
              value={bankingAlias.iban ?? ''}
              onCopy={copyToClipboard}
              colors={colors}
            />
            <CopyField
              label={i18n.t('wallet.fundBic')}
              value={bankingAlias.bic ?? ''}
              onCopy={copyToClipboard}
              colors={colors}
            />
            {bankingAlias.reference && (
              <CopyField
                label={i18n.t('wallet.fundRef')}
                value={bankingAlias.reference}
                onCopy={copyToClipboard}
                colors={colors}
              />
            )}
          </View>
        ) : (
          <Text style={[styles.desc, { color: colors.textTertiary, marginTop: spacing.md, textAlign: 'center' }]}>
            {i18n.t('wallet.noLinkedAccount')}
          </Text>
        )}
      </BottomSheetView>
    </BottomSheet>
  );
}

function CopyField({ label, value, onCopy, colors }: {
  label: string;
  value: string;
  onCopy: (text: string) => void;
  colors: any;
}) {
  const styles = makeStyles();
  return (
    <View style={styles.fieldRow}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.fieldLabel, { color: colors.textTertiary }]}>{label}</Text>
        <Text style={[styles.fieldValue, { color: colors.text }]} selectable>{value}</Text>
      </View>
      <TouchableOpacity onPress={() => onCopy(value)} style={styles.copyButton}>
        <MaterialIcons name="content-copy" size={20} color={brand.accent} />
      </TouchableOpacity>
    </View>
  );
}

const makeStyles = () => StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  title: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold },
  desc: { fontSize: fontSize.sm, lineHeight: 20, marginBottom: spacing.md },
  fieldsContainer: { gap: spacing.md },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  fieldLabel: { fontSize: fontSize.xs, marginBottom: 2 },
  fieldValue: { fontSize: fontSize.md, fontWeight: fontWeight.medium, letterSpacing: 0.5 },
  copyButton: { padding: spacing.sm },
});
