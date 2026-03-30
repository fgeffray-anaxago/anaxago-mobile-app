// ============================================================
// Anaxago Mobile — Tab Layout
// ============================================================

import { Tabs } from 'expo-router';
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors, brand } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { useNotifications } from '@/src/providers/notification.provider';
import { i18n } from '@/src/i18n';

function NotificationBadge() {
  const styles = makeStyles();
  const { unreadCount } = useNotifications();
  if (unreadCount === 0) return null;

  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
    </View>
  );
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const colors = useColors();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.tint,
        tabBarInactiveTintColor: colors.tabIconDefault,
        tabBarStyle: { backgroundColor: colors.tabBar, borderTopColor: colors.tabBarBorder },
        headerShown: false,
        tabBarButton: HapticTab,
      }}
    >
      <Tabs.Screen name="index" options={{ title: i18n.t('tabs.home'), tabBarIcon: ({ color }) => <IconSymbol size={26} name="house.fill" color={color} /> }} />
      <Tabs.Screen name="portfolio/index" options={{ title: i18n.t('tabs.portfolio'), tabBarIcon: ({ color }) => <IconSymbol size={26} name="chart.pie.fill" color={color} /> }} />
      <Tabs.Screen name="wallet/index" options={{ title: i18n.t('tabs.card'), tabBarIcon: ({ color }) => <IconSymbol size={26} name="creditcard.fill" color={color} /> }} />
      <Tabs.Screen name="opportunities/index" options={{ title: i18n.t('tabs.invest'), tabBarIcon: ({ color }) => <IconSymbol size={26} name="magnifyingglass" color={color} /> }} />
      <Tabs.Screen name="profile/index" options={{ title: i18n.t('tabs.profile'), tabBarIcon: ({ color }) => (<View><IconSymbol size={26} name="person.fill" color={color} /><NotificationBadge /></View>) }} />
    </Tabs>
  );
}

const makeStyles = () => StyleSheet.create({
  badge: { position: 'absolute', top: -4, right: -10, backgroundColor: brand.error, borderRadius: 10, minWidth: 18, height: 18, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
});
