// ============================================================
// Anaxago Mobile — Root App Provider
// ============================================================

import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider, type Theme } from '@react-navigation/native';
import { AuthProvider } from '@/src/providers/auth.provider';
import { NotificationProvider } from '@/src/providers/notification.provider';
import { ThemePreferenceProvider, useTheme } from '@/src/providers/theme.provider';
import { config } from '@/src/config/env';
import { brand } from '@/src/constants/theme';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: config.STALE_TIME,
      gcTime: config.CACHE_TTL,
      retry: 2,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 1,
    },
  },
});

export { queryClient };

export function AppProvider({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemePreferenceProvider>
        <NavigationThemeBridge>
          <AuthProvider>
            <NotificationProvider>
              {children}
            </NotificationProvider>
          </AuthProvider>
        </NavigationThemeBridge>
      </ThemePreferenceProvider>
    </QueryClientProvider>
  );
}

/** Bridges our ThemePreferenceProvider → React Navigation ThemeProvider */
function NavigationThemeBridge({ children }: { children: React.ReactNode }) {
  const { colorScheme, colors } = useTheme();
  const navTheme: Theme = {
    dark: colorScheme === 'dark',
    fonts: {
      regular: { fontFamily: 'System', fontWeight: '400' },
      medium: { fontFamily: 'System', fontWeight: '500' },
      bold: { fontFamily: 'System', fontWeight: '700' },
      heavy: { fontFamily: 'System', fontWeight: '800' },
    },
    colors: {
      primary: colors.tint,
      background: colors.background,
      card: colors.backgroundCard,
      text: colors.text,
      border: colors.border,
      notification: brand.error,
    },
  };
  return (
    <ThemeProvider value={navTheme}>
      {children}
    </ThemeProvider>
  );
}
