// ============================================================
// Anaxago Mobile — Notifications Screen
// ============================================================

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  LayoutAnimation,
  Platform,
  UIManager,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Swipeable } from 'react-native-gesture-handler';
import {
  useNotifications as useNotificationsQuery,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
  useDeleteNotification,
} from '@/src/api/hooks';
import { useNotifications } from '@/src/providers/notification.provider';
import { brand, spacing, radius, fontSize, fontWeight, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import type { AppNotification } from '@/src/types';
import { i18n } from '@/src/i18n';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const ACTION_WIDTH = 75;

// --- Map backend notification types to icons ---
const TYPE_ICON: Record<string, React.ComponentProps<typeof MaterialIcons>['name']> = {
  kyc_valid: 'verified-user',
  kyc_moral_valid: 'verified-user',
  payment_valid: 'payments',
  payment_error: 'error-outline',
  reporting: 'assessment',
  refund_done: 'undo',
  cancel_done: 'cancel',
  sales_open: 'storefront',
  doc_refused: 'description',
  GENERAL_MEETING_CALLED: 'how-to-vote',
};

const TYPE_COLOR: Record<string, string> = {
  kyc_valid: brand.success,
  kyc_moral_valid: brand.success,
  payment_valid: brand.success,
  payment_error: brand.error,
  reporting: brand.info,
  refund_done: brand.warning,
  cancel_done: brand.warning,
  sales_open: brand.accent,
  doc_refused: brand.error,
  GENERAL_MEETING_CALLED: brand.primary,
};

// ---- Swipeable Notification Item ----

function SwipeableNotification({
  item,
  colors,
  onPress,
  onMarkRead,
  onDelete,
}: {
  item: AppNotification;
  colors: any;
  onPress: () => void;
  onMarkRead: () => void;
  onDelete: () => void;
}) {
  const styles = makeStyles();
  const swipeableRef = useRef<Swipeable>(null);

  const closeSwipeable = () => {
    swipeableRef.current?.close();
  };

  const renderRightActions = () => (
    <View style={styles.actionsContainer}>
      <TouchableOpacity
        style={[styles.actionBtn, { backgroundColor: brand.primary }]}
        onPress={() => {
          closeSwipeable();
          onMarkRead();
        }}
      >
        <MaterialIcons name={item.read ? 'mark-email-unread' : 'done-all'} size={20} color="#fff" />
        <Text style={styles.actionBtnText}>
          {item.read ? i18n.t('notifications.markUnread') : i18n.t('notifications.markRead')}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.actionBtn, { backgroundColor: brand.error }]}
        onPress={() => {
          closeSwipeable();
          onDelete();
        }}
      >
        <MaterialIcons name="delete-outline" size={20} color="#fff" />
        <Text style={styles.actionBtnText}>{i18n.t('notifications.delete')}</Text>
      </TouchableOpacity>
    </View>
  );

  const notifType = item.type ?? '';
  const iconColor = TYPE_COLOR[notifType] ?? colors.textSecondary;
  const iconBg = iconColor + '15';
  const iconName = TYPE_ICON[notifType] ?? 'notifications';

  return (
    <Swipeable
      ref={swipeableRef}
      renderRightActions={renderRightActions}
      rightThreshold={40}
      overshootRight={false}
    >
      <TouchableOpacity
        style={[
          styles.notificationItem,
          { backgroundColor: colors.background },
          !item.read && { borderLeftWidth: 3, borderLeftColor: brand.accent },
        ]}
        onPress={onPress}
        activeOpacity={0.7}
      >
        {/* Icon */}
        <View style={[styles.notifIconContainer, { backgroundColor: iconBg }]}>
          <MaterialIcons name={iconName} size={20} color={iconColor} />
        </View>

        {/* Content */}
        <View style={styles.notifContent}>
          <View style={styles.notifHeader}>
            <Text
              style={[
                styles.notifTitle,
                { color: colors.text },
                !item.read && { fontWeight: fontWeight.bold },
              ]}
              numberOfLines={2}
            >
              {item.message ?? ''}
            </Text>
            <Text style={[styles.notifTime, { color: colors.textTertiary }]}>
              {item.createdAt ? formatNotificationDate(item.createdAt) : ''}
            </Text>
          </View>

          {/* Type badge */}
          {item.type && (
            <View style={styles.notifFooter}>
              <View style={[styles.categoryBadge, { backgroundColor: iconColor + '12' }]}>
                <Text style={[styles.categoryBadgeText, { color: iconColor }]}>
                  {getTypeLabel(item.type)}
                </Text>
              </View>
              {item.route && (
                <MaterialIcons name="chevron-right" size={16} color={colors.textTertiary} />
              )}
            </View>
          )}
        </View>

        {/* Unread indicator */}
        {!item.read && <View style={styles.unreadDot} />}
      </TouchableOpacity>
    </Swipeable>
  );
}

// ---- Main Screen ----

export default function NotificationsScreen() {
  const styles = makeStyles();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = useColors();

  const {
    data: notificationsData,
    isLoading,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  } = useNotificationsQuery();
  const { markAsRead: markAsReadLocal, markAllAsRead: markAllAsReadLocal } = useNotifications();
  const markReadMutation = useMarkNotificationRead();
  const markAllReadMutation = useMarkAllNotificationsRead();
  const deleteMutation = useDeleteNotification();

  // Extract notifications from infinite query pages
  const notifications: AppNotification[] = useMemo(() => {
    if (!notificationsData?.pages) return [];
    return notificationsData.pages.flatMap((page) =>
      Array.isArray(page) ? page : (page['hydra:member'] ?? []),
    );
  }, [notificationsData]);

  const [localReadIds, setLocalReadIds] = useState<Set<number>>(new Set());
  const [deletedIds, setDeletedIds] = useState<Set<number>>(new Set());

  const visibleNotifications = useMemo(
    () =>
      notifications
        .filter((n) => !deletedIds.has(n.id))
        .map((n) => (localReadIds.has(n.id) ? { ...n, read: true } : n)),
    [notifications, deletedIds, localReadIds],
  );

  const hasUnread = visibleNotifications.some((n) => !n.read);
  const unreadCount = visibleNotifications.filter((n) => !n.read).length;

  const handleNotificationPress = useCallback(
    (notification: AppNotification) => {
      if (!notification.read) {
        setLocalReadIds((prev) => new Set(prev).add(notification.id));
        markAsReadLocal(notification.id);
        markReadMutation.mutate(String(notification.id));
      }
      if (notification.route) {
        router.push(notification.route as any);
      }
    },
    [router, markAsReadLocal, markReadMutation],
  );

  const handleMarkRead = useCallback(
    (id: number) => {
      setLocalReadIds((prev) => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
        } else {
          next.add(id);
        }
        return next;
      });
      markReadMutation.mutate(String(id));
    },
    [markReadMutation],
  );

  const handleDelete = useCallback(
    (id: number) => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setDeletedIds((prev) => new Set(prev).add(id));
      deleteMutation.mutate(String(id));
    },
    [deleteMutation],
  );

  const handleMarkAllAsRead = useCallback(() => {
    setLocalReadIds(new Set(visibleNotifications.map((n) => n.id)));
    markAllAsReadLocal();
    markAllReadMutation.mutate();
  }, [visibleNotifications, markAllAsReadLocal, markAllReadMutation]);

  const renderNotification = useCallback(
    ({ item }: { item: AppNotification }) => (
      <SwipeableNotification
        item={item}
        colors={colors}
        onPress={() => handleNotificationPress(item)}
        onMarkRead={() => handleMarkRead(item.id)}
        onDelete={() => handleDelete(item.id)}
      />
    ),
    [colors, handleNotificationPress, handleMarkRead, handleDelete],
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={brand.primary} />
        </View>
      ) : isError ? (
        <View style={styles.emptyContainer}>
          <View style={[styles.emptyIconContainer, { backgroundColor: colors.borderLight }]}>
            <MaterialIcons name="error-outline" size={40} color={brand.error} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>{i18n.t('common.error')}</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            {i18n.t('common.errorRetry')}
          </Text>
          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: brand.primary }]}
            onPress={() => refetch()}
          >
            <Text style={styles.retryButtonText}>{i18n.t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={visibleNotifications}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderNotification}
          contentContainerStyle={styles.listContent}
          refreshing={false}
          onRefresh={() => refetch()}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) {
              fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            isFetchingNextPage ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={brand.primary} />
              </View>
            ) : null
          }
          ListHeaderComponent={
            <View>
              {/* Mark all as read + unread count */}
              {hasUnread && (
                <View style={styles.markAllRow}>
                  <Text style={[styles.unreadCountText, { color: colors.textSecondary }]}>
                    {i18n.t('notifications.unreadCount', { count: unreadCount })}
                  </Text>
                  <TouchableOpacity onPress={handleMarkAllAsRead}>
                    <Text style={[styles.markAllText, { color: brand.accent }]}>
                      {i18n.t('notifications.markAllRead')}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={[styles.emptyIconContainer, { backgroundColor: colors.borderLight }]}>
                <MaterialIcons name="notifications-none" size={40} color={colors.textTertiary} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {i18n.t('notifications.emptyTitle')}
              </Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                {i18n.t('notifications.emptySubtitle')}
              </Text>
            </View>
          }
          ItemSeparatorComponent={() => (
            <View style={[styles.separator, { backgroundColor: colors.borderLight }]} />
          )}
        />
      )}
    </SafeAreaView>
  );
}

// --- Helpers ---

const TYPE_LABELS: Record<string, string> = {
  kyc_valid: 'KYC validé',
  kyc_moral_valid: 'Compte validé',
  payment_valid: 'Paiement',
  payment_error: 'Erreur paiement',
  reporting: 'Reporting',
  refund_done: 'Remboursement',
  cancel_done: 'Annulation',
  sales_open: 'Appel de fonds',
  doc_refused: 'Documents',
  GENERAL_MEETING_CALLED: 'Assemblée Générale',
};

function getTypeLabel(type: string): string {
  return TYPE_LABELS[type] ?? type;
}

function formatNotificationDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60_000);

  if (diffMin < 1) return i18n.t('notifications.timeNow');
  if (diffMin < 60) return i18n.t('notifications.timeMinutes', { count: diffMin });

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return i18n.t('notifications.timeHours', { count: diffHours });

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return i18n.t('notifications.timeYesterday');
  if (diffDays < 7) return i18n.t('notifications.timeDays', { count: diffDays });

  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

// --- Styles ---

const makeStyles = () => StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: spacing['5xl'],
  },

  // Mark all
  markAllRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  unreadCountText: {
    fontSize: fontSize.sm,
  },
  markAllText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },

  // Swipe actions
  actionsContainer: {
    flexDirection: 'row',
    width: ACTION_WIDTH * 2,
  },
  actionBtn: {
    width: ACTION_WIDTH,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  actionBtnText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: fontWeight.medium,
  },

  // Notification item
  notificationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  notifIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  notifContent: {
    flex: 1,
  },
  notifHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
    gap: spacing.sm,
  },
  notifTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    flex: 1,
    lineHeight: 20,
  },
  notifTime: {
    fontSize: fontSize.xs,
    marginTop: 2,
  },
  notifFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  categoryBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.xs,
  },
  categoryBadgeText: {
    fontSize: 10,
    fontWeight: fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  unreadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: brand.accent,
    marginTop: 6,
  },

  // Separator
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: spacing.lg + 44 + spacing.md,
  },

  // Empty state
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing['6xl'],
    paddingHorizontal: spacing['2xl'],
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  emptyTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.sm,
  },
  emptySubtitle: {
    fontSize: fontSize.md,
    textAlign: 'center',
    lineHeight: 22,
  },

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

  // Error / Retry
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
});
