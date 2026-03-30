// ============================================================
// Anaxago Mobile — Articles List Screen
// ============================================================

import React, { useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useArticles } from '@/src/api/hooks';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import { FallbackImage } from '@/src/components/fallback-image';
import type { Article } from '@/src/types';

function formatPublishDate(dateString: string | null): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function ArticlesScreen() {
  const styles = makeStyles();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = useColors();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const {
    data: articlesData,
    isLoading,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
    isRefetching,
  } = useArticles();

  // Extract articles from infinite query pages (handles both Hydra and plain array responses)
  const articles: Article[] = useMemo(() => {
    if (!articlesData?.pages) return [];
    return articlesData.pages.flatMap((page) =>
      Array.isArray(page) ? page : (page['hydra:member'] ?? [])
    );
  }, [articlesData]);

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(articles.map((a) => a.categoryName).filter((c): c is string => !!c)))],
    [articles],
  );

  const filteredArticles = selectedCategory === 'all'
    ? articles
    : articles.filter((a) => a.categoryName === selectedCategory);

  const handleRefresh = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const handleLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const renderArticle = useCallback(({ item: article }: { item: Article }) => (
    <TouchableOpacity
      style={[styles.articleCard, { backgroundColor: colors.backgroundCard }]}
      onPress={() => router.push(`/article/${article.id}` as any)}
      activeOpacity={0.8}
    >
      <FallbackImage
        uri={article.imageUrl}
        style={styles.articleImage}
        resizeMode="cover"
        context="article"
      />
      <View style={styles.articleContent}>
        <View style={styles.articleMeta}>
          {article.categoryName ? (
            <View style={[styles.categoryBadge, { backgroundColor: brand.accent + '20' }]}>
              <Text style={[styles.categoryText, { color: brand.accent }]}>
                {article.categoryName}
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.articleTitle, { color: colors.text }]} numberOfLines={2}>
          {article.title}
        </Text>
        <View style={styles.articleFooter}>
          {article.authorName ? (
            <Text style={[styles.footerText, { color: colors.textTertiary }]}>
              {article.authorName}
            </Text>
          ) : <View />}
          <Text style={[styles.footerText, { color: colors.textTertiary }]}>
            {formatPublishDate(article.publicationDate)}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  ), [colors, router]);

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={brand.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (isError) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
        <View style={styles.errorContainer}>
          <MaterialIcons name="error-outline" size={48} color={brand.error} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            {i18n.t('common.error')}
          </Text>
          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: brand.primary }]}
            onPress={() => refetch()}
          >
            <Text style={styles.retryButtonText}>{i18n.t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <FlatList
        data={filteredArticles}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderArticle}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={handleRefresh} />}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        ListHeaderComponent={
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtersScroll} contentContainerStyle={styles.filtersContent}>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.filterChip,
                  selectedCategory === cat
                    ? { backgroundColor: brand.accent }
                    : { backgroundColor: colors.backgroundCard, borderWidth: 1, borderColor: colors.border },
                ]}
                onPress={() => setSelectedCategory(cat)}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: selectedCategory === cat ? '#fff' : colors.text },
                  ]}
                >
                  {cat === 'all' ? i18n.t('common.all') : cat}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        }
        ListFooterComponent={
          isFetchingNextPage ? (
            <View style={styles.footerLoader}>
              <ActivityIndicator size="small" color={brand.primary} />
            </View>
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <MaterialIcons name="article" size={48} color={colors.textTertiary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {i18n.t('articles.empty')}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing['5xl'] },

  // Filters
  filtersScroll: { marginBottom: spacing.lg, marginHorizontal: -spacing.lg },
  filtersContent: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  filterChip: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radius.full },
  filterText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },

  // Article Card
  articleCard: {
    flexDirection: 'row',
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginBottom: spacing.md,
    ...shadows.card,
  },
  articleImage: {
    width: 100,
    height: 100,
    backgroundColor: '#E5E7EB',
  },
  articleContent: {
    flex: 1,
    padding: spacing.md,
    justifyContent: 'space-between',
  },
  articleMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  categoryBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.xs,
  },
  categoryText: { fontSize: fontSize.xs, fontWeight: fontWeight.semibold },
  articleTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, lineHeight: 22, marginBottom: spacing.sm },
  articleFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerText: { fontSize: fontSize.xs },

  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerLoader: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },

  // Error
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing['2xl'],
  },
  retryButton: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },

  // Empty
  emptyState: { alignItems: 'center', paddingTop: spacing['3xl'] },
  emptyText: { fontSize: fontSize.sm, marginTop: spacing.md, textAlign: 'center' },
});
