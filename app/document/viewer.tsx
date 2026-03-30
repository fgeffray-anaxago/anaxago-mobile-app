// ============================================================
// Anaxago Mobile — In-App PDF / Document Viewer
// ============================================================

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Platform,
  Share,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as WebBrowser from 'expo-web-browser';
import { brand, spacing, fontSize, fontWeight, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';

export default function DocumentViewerScreen() {
  const styles = makeStyles();
  const { url, title } = useLocalSearchParams<{ url: string; title?: string }>();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = useColors();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const displayTitle = title || i18n.t('documentViewer.defaultTitle');

  // Google Docs Viewer works on both platforms for PDF rendering inside a WebView
  const viewerUrl = Platform.select({
    ios: url ?? '',
    android: `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(url ?? '')}`,
  }) ?? '';

  const handleShare = async () => {
    if (!url) return;
    try {
      await Share.share({
        url: url,
        title: displayTitle,
        message: Platform.OS === 'android' ? url : undefined,
      });
    } catch {
      // cancelled
    }
  };

  const handleOpenExternal = () => {
    if (url) WebBrowser.openBrowserAsync(url);
  };

  if (!url) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.centered}>
          <MaterialIcons name="error-outline" size={48} color={colors.textTertiary} />
          <Text style={[styles.errorText, { color: colors.textSecondary }]}>
            {i18n.t('documentViewer.noUrl')}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.backgroundCard, borderBottomColor: colors.borderLight }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
          <MaterialIcons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
          {displayTitle}
        </Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={handleShare} style={styles.headerBtn}>
            <MaterialIcons name="share" size={22} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleOpenExternal} style={styles.headerBtn}>
            <MaterialIcons name="open-in-new" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      {/* WebView */}
      <View style={styles.webviewContainer}>
        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={brand.accent} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
              {i18n.t('documentViewer.loading')}
            </Text>
          </View>
        )}

        {error ? (
          <View style={styles.centered}>
            <MaterialIcons name="error-outline" size={48} color={colors.textTertiary} />
            <Text style={[styles.errorText, { color: colors.textSecondary }]}>
              {i18n.t('documentViewer.loadError')}
            </Text>
            <TouchableOpacity
              style={[styles.retryBtn, { backgroundColor: brand.accent }]}
              onPress={handleOpenExternal}
            >
              <MaterialIcons name="open-in-new" size={18} color="#fff" />
              <Text style={styles.retryBtnText}>{i18n.t('documentViewer.openExternal')}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <WebView
            source={{ uri: viewerUrl }}
            style={styles.webview}
            onLoadEnd={() => setLoading(false)}
            onError={() => {
              setLoading(false);
              setError(true);
            }}
            onHttpError={() => {
              setLoading(false);
              setError(true);
            }}
            startInLoadingState={false}
            javaScriptEnabled
            scalesPageToFit
            allowsInlineMediaPlayback
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  headerBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginHorizontal: spacing.xs,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 2,
  },

  // WebView
  webviewContainer: { flex: 1 },
  webview: { flex: 1 },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
    zIndex: 10,
  },
  loadingText: {
    marginTop: spacing.sm,
    fontSize: fontSize.sm,
  },

  // Error
  errorText: {
    fontSize: fontSize.md,
    textAlign: 'center',
    marginTop: spacing.md,
    lineHeight: 22,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    marginTop: spacing.lg,
  },
  retryBtnText: {
    color: '#fff',
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
});
