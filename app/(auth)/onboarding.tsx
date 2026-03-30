// ============================================================
// Anaxago Mobile — Onboarding (First Launch Welcome)
// ============================================================

import React, { useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  FlatList,
  TouchableOpacity,
  NativeSyntheticEvent,
  NativeScrollEvent,
  ViewToken,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { brand, spacing, radius, fontSize, fontWeight, shadows } from '@/src/constants/theme';
import { config } from '@/src/config/env';
import { i18n } from '@/src/i18n';
import { useOnboarding } from '@/app/_layout';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface OnboardingPage {
  key: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  titleKey: string;
  subtitleKey: string;
  color: string;
}

const PAGES: OnboardingPage[] = [
  {
    key: 'invest',
    icon: 'trending-up',
    titleKey: 'onboarding.page1Title',
    subtitleKey: 'onboarding.page1Subtitle',
    color: brand.primary,
  },
  {
    key: 'earn',
    icon: 'account-balance-wallet',
    titleKey: 'onboarding.page2Title',
    subtitleKey: 'onboarding.page2Subtitle',
    color: brand.primaryLight,
  },
  {
    key: 'spend',
    icon: 'credit-card',
    titleKey: 'onboarding.page3Title',
    subtitleKey: 'onboarding.page3Subtitle',
    color: brand.accent,
  },
  {
    key: 'rewards',
    icon: 'emoji-events',
    titleKey: 'onboarding.page4Title',
    subtitleKey: 'onboarding.page4Subtitle',
    color: brand.success,
  },
];

export default function OnboardingScreen() {
  const styles = makeStyles();
  const router = useRouter();
  const { markOnboardingDone } = useOnboarding();
  const flatListRef = useRef<FlatList>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index != null) {
        setCurrentIndex(viewableItems[0].index);
      }
    },
    [],
  );

  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const handleNext = () => {
    if (currentIndex < PAGES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1, animated: true });
    } else {
      finishOnboarding();
    }
  };

  const handleSkip = () => {
    finishOnboarding();
  };

  const finishOnboarding = async () => {
    await SecureStore.setItemAsync(config.ONBOARDING_DONE_KEY, 'true');
    markOnboardingDone(); // update parent state so the guard doesn't re-redirect
    router.replace('/(auth)/login');
  };

  const isLastPage = currentIndex === PAGES.length - 1;

  const renderPage = ({ item }: { item: OnboardingPage }) => (
    <View style={styles.page}>
      <View style={[styles.iconCircle, { backgroundColor: item.color + '15' }]}>
        <MaterialIcons name={item.icon} size={64} color={item.color} />
      </View>
      <Text style={styles.pageTitle}>{i18n.t(item.titleKey)}</Text>
      <Text style={styles.pageSubtitle}>{i18n.t(item.subtitleKey)}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Logo */}
      <View style={styles.header}>
        <Text style={styles.logoText}>ANAXAGO</Text>
      </View>

      {/* Pages */}
      <FlatList
        ref={flatListRef}
        data={PAGES}
        renderItem={renderPage}
        keyExtractor={(item) => item.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        getItemLayout={(_, index) => ({
          length: SCREEN_WIDTH,
          offset: SCREEN_WIDTH * index,
          index,
        })}
      />

      {/* Dots */}
      <View style={styles.dotsContainer}>
        {PAGES.map((page, index) => (
          <View
            key={page.key}
            style={[
              styles.dot,
              index === currentIndex ? styles.dotActive : styles.dotInactive,
            ]}
          />
        ))}
      </View>

      {/* Actions */}
      <View style={styles.actionsContainer}>
        {!isLastPage && (
          <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
            <Text style={styles.skipText}>{i18n.t('onboarding.skip')}</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.nextButton, isLastPage && styles.nextButtonFull]}
          onPress={handleNext}
        >
          <Text style={styles.nextText}>
            {isLastPage ? i18n.t('onboarding.start') : i18n.t('common.continue')}
          </Text>
          {!isLastPage && (
            <MaterialIcons name="arrow-forward" size={20} color="#fff" />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const makeStyles = () => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    alignItems: 'center',
    paddingTop: spacing['6xl'],
    paddingBottom: spacing.xl,
  },
  logoText: {
    fontSize: fontSize['2xl'],
    fontWeight: fontWeight.heavy,
    color: brand.primary,
    letterSpacing: 4,
  },
  page: {
    width: SCREEN_WIDTH,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing['3xl'],
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing['3xl'],
  },
  pageTitle: {
    fontSize: fontSize['2xl'],
    fontWeight: fontWeight.bold,
    color: '#1A1A2E',
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  pageSubtitle: {
    fontSize: fontSize.lg,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 26,
    paddingHorizontal: spacing.lg,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xl,
    gap: spacing.sm,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    width: 24,
    backgroundColor: brand.primary,
  },
  dotInactive: {
    width: 8,
    backgroundColor: '#E5E7EB',
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing['2xl'],
    paddingBottom: spacing['5xl'],
    gap: spacing.lg,
  },
  skipButton: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  skipText: {
    fontSize: fontSize.md,
    color: '#9CA3AF',
    fontWeight: fontWeight.medium,
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: brand.primary,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing['2xl'],
    borderRadius: radius.md,
    gap: spacing.sm,
    ...shadows.md,
  },
  nextButtonFull: {
    flex: 1,
    justifyContent: 'center',
  },
  nextText: {
    color: '#fff',
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
});
