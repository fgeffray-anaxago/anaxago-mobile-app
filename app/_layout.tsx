// ============================================================
// Anaxago Mobile — Root Layout
// ============================================================

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as ExpoSplashScreen from 'expo-splash-screen';
import * as SecureStore from 'expo-secure-store';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';
import { AppProvider } from '@/src/providers/app.provider';
import { SplashScreen } from '@/src/components/splash-screen';
import { ErrorBoundary } from '@/src/components/error-boundary';
import { useAuth } from '@/src/providers/auth.provider';
import { useTheme } from '@/src/providers/theme.provider';
import { config } from '@/src/config/env';
import { i18n } from '@/src/i18n';

// Empêche le splash natif de se cacher automatiquement
ExpoSplashScreen.preventAutoHideAsync();

// Context to let onboarding screen signal completion without relying on SecureStore re-read
const OnboardingContext = createContext<{ markOnboardingDone: () => void }>({ markOnboardingDone: () => {} });
export function useOnboarding() { return useContext(OnboardingContext); }

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ErrorBoundary>
        <AppProvider>
          <AppContent />
        </AppProvider>
      </ErrorBoundary>
    </GestureHandlerRootView>
  );
}

function AppContent() {
  const { isLoading, isAuthenticated } = useAuth();
  const { preference, colorScheme, colors } = useTheme();
  const statusBarStyle = preference === 'auto' ? 'auto' : (colorScheme === 'dark' ? 'light' : 'dark');
  const router = useRouter();
  const segments = useSegments();
  const [splashDone, setSplashDone] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);

  // Check onboarding status on mount
  useEffect(() => {
    SecureStore.getItemAsync(config.ONBOARDING_DONE_KEY).then((value) => {
      setOnboardingDone(value === 'true');
    });
  }, []);

  // Quand l'auth a fini de charger, les données sont prêtes
  useEffect(() => {
    if (!isLoading && onboardingDone !== null) {
      setDataReady(true);
    }
  }, [isLoading, onboardingDone]);

  // Auth guard — redirect based on auth state
  useEffect(() => {
    if (isLoading || !splashDone || onboardingDone === null) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!onboardingDone && segments[1] !== 'onboarding') {
      // First launch — show onboarding
      router.replace('/(auth)/onboarding');
    } else if (!isAuthenticated && !inAuthGroup) {
      // Not authenticated — redirect to login
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      // Authenticated — redirect to main tabs
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, isLoading, splashDone, segments, onboardingDone]);

  useEffect(() => {
    // Cache le splash natif dès que le JS est chargé (notre custom splash prend le relais)
    ExpoSplashScreen.hideAsync();
  }, []);

  const handleSplashFinish = useCallback(() => {
    setSplashDone(true);
  }, []);

  const markOnboardingDone = useCallback(() => {
    setOnboardingDone(true);
  }, []);

  return (
    <OnboardingContext.Provider value={{ markOnboardingDone }}>
      {!splashDone && <SplashScreen dataReady={dataReady} onFinish={handleSplashFinish} />}
      <Stack screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        headerStyle: { backgroundColor: colors.backgroundCard },
        headerTintColor: colors.tint,
        headerShadowVisible: false,
      }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="campaign/[id]"
          options={{
            headerShown: true,
            headerTitle: '',
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="simulator/[id]"
          options={{
            headerShown: true,
            headerTitle: i18n.t('simulator.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="investment/[id]"
          options={{
            headerShown: true,
            headerTitle: '',
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="article/[id]"
          options={{
            headerShown: true,
            headerTitle: '',
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="articles/index"
          options={{
            headerShown: true,
            headerTitle: i18n.t('articles.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="document/viewer"
          options={{
            headerShown: false,
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="notifications/index"
          options={{
            headerShown: true,
            headerTitle: i18n.t('notifications.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="profile/personal"
          options={{
            headerShown: true,
            headerTitle: i18n.t('personal.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="profile/kyc"
          options={{
            headerShown: true,
            headerTitle: i18n.t('kyc.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="profile/bank"
          options={{
            headerShown: true,
            headerTitle: i18n.t('bank.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="profile/tax"
          options={{
            headerShown: true,
            headerTitle: i18n.t('tax.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="profile/badges"
          options={{
            headerShown: true,
            headerTitle: i18n.t('badges.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="profile/points-history"
          options={{
            headerShown: true,
            headerTitle: i18n.t('pointsHistory.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="profile/challenges"
          options={{
            headerShown: true,
            headerTitle: i18n.t('challenges.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="profile/referral"
          options={{
            headerShown: true,
            headerTitle: i18n.t('referral.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="profile/notifications-settings"
          options={{
            headerShown: true,
            headerTitle: i18n.t('notifSettings.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="profile/security"
          options={{
            headerShown: true,
            headerTitle: i18n.t('security.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="profile/help"
          options={{
            headerShown: true,
            headerTitle: i18n.t('help.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="profile/legal"
          options={{
            headerShown: true,
            headerTitle: i18n.t('legal.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="profile/ag-votes"
          options={{
            headerShown: true,
            headerTitle: i18n.t('agVotes.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="profile/gdpr"
          options={{
            headerShown: true,
            headerTitle: i18n.t('gdpr.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="profile/appearance"
          options={{
            headerShown: true,
            headerTitle: i18n.t('appearance.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="profile/change-password"
          options={{ headerShown: false, presentation: 'transparentModal', animation: 'none' }}
        />
        <Stack.Screen
          name="campaign/checkout"
          options={{
            headerShown: true,
            headerTitle: i18n.t('checkout.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="wallet/fund"
          options={{
            headerShown: false,
            presentation: 'transparentModal',
            animation: 'none',
          }}
        />
        <Stack.Screen
          name="wallet/withdraw"
          options={{
            headerShown: false,
            presentation: 'transparentModal',
            animation: 'none',
          }}
        />
        <Stack.Screen
          name="wallet/card-limits"
          options={{
            headerShown: true,
            headerTitle: i18n.t('cardLimits.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="wallet/card-history"
          options={{
            headerShown: true,
            headerTitle: i18n.t('cardHistory.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="wallet/report-card"
          options={{
            headerShown: true,
            headerTitle: i18n.t('reportCard.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="support/chat"
          options={{
            headerShown: true,
            headerTitle: i18n.t('chat.title'),
            headerBackTitle: i18n.t('common.back'),

            presentation: 'card',
          }}
        />
      </Stack>
      <StatusBar style={statusBarStyle} />
    </OnboardingContext.Provider>
  );
}
