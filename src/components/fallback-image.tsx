// ============================================================
// FallbackImage — Image with real placeholder on 404/error
// ============================================================

import React, { useState } from 'react';
import {
  Image,
  ImageStyle,
  StyleProp,
  ImageResizeMode,
  ImageSourcePropType,
} from 'react-native';

export type FallbackContext =
  | 'campaign'    // Opportunities / investments
  | 'article'     // Blog articles / news
  | 'investment'  // Investment detail
  | 'generic';    // Default

/** Real placeholder images per context */
const PLACEHOLDERS: Record<FallbackContext, ImageSourcePropType> = {
  campaign: require('@/assets/images/placeholder-campaign.jpg'),
  article: require('@/assets/images/placeholder-article.jpg'),
  investment: require('@/assets/images/placeholder-campaign.jpg'),
  generic: require('@/assets/images/placeholder-generic.jpg'),
};

interface FallbackImageProps {
  uri: string | null | undefined;
  style: StyleProp<ImageStyle>;
  resizeMode?: ImageResizeMode;
  context?: FallbackContext;
}

export function FallbackImage({
  uri,
  style,
  resizeMode = 'cover',
  context = 'generic',
}: FallbackImageProps) {
  const [hasError, setHasError] = useState(false);

  // No URI or error → show contextual placeholder image
  if (!uri || hasError) {
    return (
      <Image
        source={PLACEHOLDERS[context]}
        style={style}
        resizeMode={resizeMode}
      />
    );
  }

  return (
    <Image
      source={{ uri }}
      style={style}
      resizeMode={resizeMode}
      onError={() => setHasError(true)}
    />
  );
}
