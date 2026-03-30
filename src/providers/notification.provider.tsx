// ============================================================
// Anaxago Mobile — Notification Provider
// Push token registration, foreground refresh, deep link, badge
// ============================================================

import React, { createContext, useCallback, useContext, useEffect, useReducer, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { AppState, Platform } from 'react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { api, API_ROUTES } from '@/src/api/client';
import { NOTIFICATION_CHANNELS } from '@/src/constants/notifications';
import { useAuth } from '@/src/providers/auth.provider';

// --- State ---
interface NotifState {
  unreadCount: number;
  permissionGranted: boolean;
}

type NotifAction =
  | { type: 'SET_UNREAD'; payload: number }
  | { type: 'DECREMENT_UNREAD' }
  | { type: 'CLEAR_UNREAD' }
  | { type: 'SET_PERMISSION'; payload: boolean };

function notifReducer(state: NotifState, action: NotifAction): NotifState {
  switch (action.type) {
    case 'SET_UNREAD':
      return { ...state, unreadCount: action.payload };
    case 'DECREMENT_UNREAD':
      return { ...state, unreadCount: Math.max(0, state.unreadCount - 1) };
    case 'CLEAR_UNREAD':
      return { ...state, unreadCount: 0 };
    case 'SET_PERMISSION':
      return { ...state, permissionGranted: action.payload };
    default:
      return state;
  }
}

// --- Context ---
interface NotifContextValue extends NotifState {
  markAsRead: (id: number) => void;
  markAllAsRead: () => void;
  refreshNotifications: () => void;
}

const NotifContext = createContext<NotifContextValue | null>(null);

// --- Provider ---
export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(notifReducer, {
    unreadCount: 0,
    permissionGranted: false,
  });

  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const appState = useRef(AppState.currentState);

  // ---- Push token registration ----
  useEffect(() => {
    if (!isAuthenticated) return;

    (async () => {
      // Notification display handler
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
          shouldShowBanner: true,
          shouldShowList: true,
        }),
      });

      // Android channels
      if (Platform.OS === 'android') {
        for (const channel of Object.values(NOTIFICATION_CHANNELS)) {
          await Notifications.setNotificationChannelAsync(channel.id, {
            name: channel.name,
            description: channel.description,
            importance: channel.importance,
            sound: channel.sound,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#1B3A5C',
          });
        }
      }

      // Register push token on real devices only
      if (Device.isDevice) {
        const { status: existing } = await Notifications.getPermissionsAsync();
        let finalStatus = existing;
        if (existing !== 'granted') {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }
        dispatch({ type: 'SET_PERMISSION', payload: finalStatus === 'granted' });

        if (finalStatus === 'granted') {
          const projectId = Constants.expoConfig?.extra?.eas?.projectId;
          if (projectId) {
            try {
              const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
              await api.post(API_ROUTES.DEVICE_TOKEN, {
                token: tokenData.data,
                platform: Platform.OS,
              });
            } catch (e) {
              console.warn('Push token registration failed:', e);
            }
          }
        }
      }
    })().catch((e) => console.warn('Notification init failed:', e));
  }, [isAuthenticated]);

  // ---- Sync unreadCount from API on startup ----
  useEffect(() => {
    if (!isAuthenticated) return;
    (async () => {
      try {
        const data = await api.get<any>(API_ROUTES.NOTIFICATIONS);
        const items = data?.['hydra:member'] ?? (Array.isArray(data) ? data : []);
        const unread = items.filter((n: any) => !n.readAt && !n.isRead).length;
        dispatch({ type: 'SET_UNREAD', payload: unread });
        await Notifications.setBadgeCountAsync(unread).catch(() => {});
      } catch {
        // Non-critical — keep badge at 0
      }
    })();
  }, [isAuthenticated]);

  // ---- Incoming notification while app is open → increment badge ----
  // Use a ref to avoid stale closure on unreadCount
  const unreadRef = useRef(state.unreadCount);
  unreadRef.current = state.unreadCount;

  useEffect(() => {
    const sub = Notifications.addNotificationReceivedListener(() => {
      dispatch({ type: 'SET_UNREAD', payload: unreadRef.current + 1 });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    });
    return () => sub.remove();
  }, [queryClient]);

  // ---- Deep link when user taps a notification ----
  const handleNotificationResponse = useCallback((response: Notifications.NotificationResponse) => {
    const data = response.notification.request.content.data;
    if (data?.route && typeof data.route === 'string') {
      router.push(data.route as any);
    }
    // Mark as read if we have an ID
    if (data?.notificationId) {
      dispatch({ type: 'DECREMENT_UNREAD' });
      api.put(API_ROUTES.NOTIFICATIONS_READ(String(data.notificationId))).catch(() => {});
    }
  }, []);

  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener(handleNotificationResponse);
    return () => sub.remove();
  }, [handleNotificationResponse]);

  // ---- Cold-start: check if app was opened via notification tap ----
  useEffect(() => {
    if (!isAuthenticated) return;
    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response) {
        handleNotificationResponse(response);
      }
    }).catch(() => {});
  }, [isAuthenticated, handleNotificationResponse]);

  // ---- Foreground refresh: when app comes back from background, refetch notifications ----
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextAppState) => {
      if (appState.current.match(/inactive|background/) && nextAppState === 'active' && isAuthenticated) {
        queryClient.invalidateQueries({ queryKey: ['notifications'] });
        // Reset badge count on the app icon
        Notifications.setBadgeCountAsync(0).catch(() => {});
      }
      appState.current = nextAppState;
    });
    return () => sub.remove();
  }, [isAuthenticated, queryClient]);

  // ---- Actions ----
  const markAsRead = useCallback((id: number) => {
    dispatch({ type: 'DECREMENT_UNREAD' });
    api.put(API_ROUTES.NOTIFICATIONS_READ(String(id))).catch(() => {});
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  }, [queryClient]);

  const markAllAsRead = useCallback(() => {
    dispatch({ type: 'CLEAR_UNREAD' });
    api.post(API_ROUTES.NOTIFICATIONS_READ_ALL).catch(() => {});
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
    Notifications.setBadgeCountAsync(0).catch(() => {});
  }, [queryClient]);

  const refreshNotifications = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  }, [queryClient]);

  const value: NotifContextValue = {
    ...state,
    markAsRead,
    markAllAsRead,
    refreshNotifications,
  };

  return <NotifContext.Provider value={value}>{children}</NotifContext.Provider>;
}

// --- Hook ---
export function useNotifications(): NotifContextValue {
  const context = useContext(NotifContext);
  if (!context) throw new Error('useNotifications must be used within NotificationProvider');
  return context;
}
