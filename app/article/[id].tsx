// ============================================================
// Anaxago Mobile — Article Detail Screen
// ============================================================

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Share,
  Image,
  Linking,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useArticle, useMarkArticleRead, useTrackGamificationAction } from '@/src/api/hooks';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import { FallbackImage } from '@/src/components/fallback-image';
import { parseHtmlToBlocks, type ContentBlock, type InlineSegment } from '@/src/utils/html-parser';
import type { Article } from '@/src/types';

function formatDate(dateString: string | null): string {
  if (!dateString) return '';
  return new Date(dateString).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/** Renders inline segments (text, links, bold, italic) as nested Text */
function InlineText({ segments, baseStyle, colors }: {
  segments: InlineSegment[];
  baseStyle: any;
  colors: any;
}) {
  return (
    <Text style={baseStyle}>
      {segments.map((seg, i) => {
        const style: any[] = [];
        if (seg.bold) style.push({ fontWeight: '700' });
        if (seg.italic) style.push({ fontStyle: 'italic' });
        if (seg.href) style.push({ color: brand.accent, textDecorationLine: 'underline' as const });

        if (seg.href) {
          return (
            <Text
              key={i}
              style={style}
              onPress={() => Linking.openURL(seg.href!)}
            >
              {seg.text}
            </Text>
          );
        }

        return style.length > 0
          ? <Text key={i} style={style}>{seg.text}</Text>
          : <React.Fragment key={i}>{seg.text}</React.Fragment>;
      })}
    </Text>
  );
}

function ArticleBlock({ block, colors }: { block: ContentBlock; colors: any }) {
  const styles = makeStyles();
  switch (block.type) {
    case 'heading':
      return (
        <InlineText
          segments={block.segments ?? []}
          baseStyle={[
            block.level === 1 ? styles.h1 : block.level === 2 ? styles.h2 : styles.h3,
            { color: colors.text },
          ]}
          colors={colors}
        />
      );

    case 'paragraph': {
      const segs = block.segments ?? [];
      const isSoloLink = segs.length === 1 && segs[0].href;
      if (isSoloLink) {
        return (
          <TouchableOpacity
            style={styles.soloLink}
            onPress={() => Linking.openURL(segs[0].href!)}
          >
            <Text style={styles.soloLinkText}>{segs[0].text.trim()}</Text>
          </TouchableOpacity>
        );
      }
      return (
        <InlineText
          segments={segs}
          baseStyle={[styles.paragraph, { color: colors.text }]}
          colors={colors}
        />
      );
    }

    case 'quote':
      return (
        <View style={[styles.quote, { borderLeftColor: brand.primary }]}>
          <InlineText
            segments={block.segments ?? []}
            baseStyle={[styles.quoteText, { color: colors.textSecondary }]}
            colors={colors}
          />
        </View>
      );

    case 'list':
      return (
        <View style={styles.list}>
          {(block.items ?? []).map((itemSegments, idx) => (
            <View key={idx} style={styles.listItem}>
              <Text style={[styles.listBullet, { color: colors.textSecondary }]}>
                {block.ordered ? `${idx + 1}.` : '•'}
              </Text>
              <InlineText
                segments={itemSegments}
                baseStyle={[styles.listText, { color: colors.text }]}
                colors={colors}
              />
            </View>
          ))}
        </View>
      );

    case 'image':
      return block.src ? (
        <Image
          source={{ uri: block.src }}
          style={styles.contentImage}
          resizeMode="cover"
        />
      ) : null;

    default:
      return null;
  }
}

export default function ArticleDetailScreen() {
  const styles = makeStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = useColors();
  const { data: article, isLoading } = useArticle(id);
  const markRead = useMarkArticleRead();
  const trackAction = useTrackGamificationAction();

  React.useEffect(() => {
    if (article) {
      markRead.mutate(id);
      trackAction.mutate({ action: 'READ_ARTICLE' });
    }
  }, [article?.id]);

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={brand.accent} />
      </View>
    );
  }

  if (!article) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <MaterialIcons name="error-outline" size={48} color={colors.textTertiary} />
        <Text style={{ color: colors.textSecondary, marginTop: spacing.sm }}>
          {i18n.t('common.error')}
        </Text>
      </View>
    );
  }

  const a = article as Article;
  const blocks = parseHtmlToBlocks(a.content ?? a.description ?? '');

  const handleShare = async () => {
    try {
      await Share.share({
        message: `${a.title ?? ''} — Anaxago\nhttps://anaxago.com/articles/${a.slug ?? id}`,
      });
    } catch {
      // cancelled
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Hero */}
        <FallbackImage uri={a.imageUrl} style={styles.heroImage} resizeMode="cover" context="article" />

        {/* Back */}
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        {/* Meta */}
        <View style={styles.meta}>
          {a.categoryName ? (
            <View style={[styles.categoryBadge, { backgroundColor: brand.accent + '20' }]}>
              <Text style={[styles.categoryText, { color: brand.accent }]}>{a.categoryName}</Text>
            </View>
          ) : null}
          <View style={styles.metaRow}>
            {a.authorName ? <Text style={[styles.metaText, { color: colors.textSecondary }]}>{a.authorName}</Text> : null}
            {a.authorName && a.publicationDate ? <Text style={{ color: colors.textTertiary }}> · </Text> : null}
            {a.publicationDate ? <Text style={[styles.metaText, { color: colors.textSecondary }]}>{formatDate(a.publicationDate)}</Text> : null}
          </View>
        </View>

        {/* Title */}
        <Text style={[styles.title, { color: colors.text }]}>{a.title}</Text>

        {/* Short description */}
        {a.shortDescription ? (
          <Text style={[styles.shortDesc, { color: colors.textSecondary }]}>{a.shortDescription}</Text>
        ) : null}

        {/* Content blocks */}
        <View style={styles.body}>
          {blocks.map((block, idx) => (
            <ArticleBlock key={idx} block={block} colors={colors} />
          ))}
        </View>

        {/* Share */}
        <TouchableOpacity style={[styles.shareButton, { backgroundColor: colors.backgroundCard }]} onPress={handleShare}>
          <MaterialIcons name="share" size={20} color={brand.accent} />
          <Text style={[styles.shareText, { color: brand.accent }]}>{i18n.t('article.share')}</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { paddingBottom: spacing['5xl'] },

  heroImage: { height: 220, backgroundColor: '#E5E7EB' },
  backButton: {
    position: 'absolute',
    top: spacing['3xl'],
    left: spacing.md,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  meta: { padding: spacing.lg, paddingBottom: 0 },
  categoryBadge: { alignSelf: 'flex-start', paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.xs, marginBottom: spacing.md },
  categoryText: { fontSize: fontSize.xs, fontWeight: fontWeight.semibold },
  metaRow: { flexDirection: 'row', alignItems: 'center' },
  metaText: { fontSize: fontSize.sm },

  title: { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold, paddingHorizontal: spacing.lg, marginTop: spacing.md, marginBottom: spacing.sm },
  shortDesc: { fontSize: fontSize.md, paddingHorizontal: spacing.lg, marginBottom: spacing.lg, lineHeight: 24 },

  body: { paddingHorizontal: spacing.lg },

  h1: { fontSize: 22, fontWeight: fontWeight.bold, marginTop: spacing.xl, marginBottom: spacing.sm },
  h2: { fontSize: 19, fontWeight: fontWeight.bold, marginTop: spacing.lg, marginBottom: spacing.sm },
  h3: { fontSize: 17, fontWeight: fontWeight.semibold, marginTop: spacing.md, marginBottom: spacing.xs },

  paragraph: { fontSize: 16, lineHeight: 26, marginBottom: spacing.md },

  quote: { borderLeftWidth: 3, paddingLeft: spacing.md, marginVertical: spacing.md },
  quoteText: { fontSize: 16, lineHeight: 26, fontStyle: 'italic' },

  list: { marginBottom: spacing.md },
  listItem: { flexDirection: 'row', marginBottom: spacing.xs, paddingRight: spacing.lg },
  listBullet: { width: 20, fontSize: 16, lineHeight: 26 },
  listText: { flex: 1, fontSize: 16, lineHeight: 26 },

  contentImage: { width: '100%', height: 200, borderRadius: radius.md, marginVertical: spacing.md },

  soloLink: {
    alignSelf: 'center',
    backgroundColor: brand.accent + '12',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    marginVertical: spacing.sm,
  },
  soloLinkText: {
    color: brand.accent,
    fontSize: 15,
    fontWeight: fontWeight.semibold,
    textAlign: 'center',
  },

  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.md,
    marginTop: spacing.lg,
    ...shadows.card,
  },
  shareText: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
});
