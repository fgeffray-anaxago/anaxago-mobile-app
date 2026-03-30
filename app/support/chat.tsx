// ============================================================
// Anaxago Mobile — Support Chat Screen
// ============================================================

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  Pressable,
  StyleSheet,
  Platform,
  ActivityIndicator,
  Keyboard,
  InputAccessoryView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useChatMessages, useSendChatMessage } from '@/src/api/hooks';
import { brand, spacing, radius, fontSize, fontWeight, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';
import type { ChatMessage } from '@/src/types';

const INPUT_ACCESSORY_ID = 'chat-input';

function formatTime(dateString: string): string {
  const d = new Date(dateString);
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

function formatDateSeparator(dateString: string): string {
  const d = new Date(dateString);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const oneDay = 86_400_000;

  if (diff < oneDay && d.getDate() === now.getDate()) return i18n.t('chat.today');
  if (diff < 2 * oneDay) return i18n.t('chat.yesterday');
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
}

function MessageBubble({ message, colors }: { message: ChatMessage; colors: any }) {
  const styles = makeStyles();
  const isUser = !message.isAdmin;

  return (
    <View style={[styles.bubbleRow, isUser && styles.bubbleRowUser]}>
      {!isUser && (
        <View style={[styles.avatar, { backgroundColor: brand.accent }]}>
          <MaterialIcons name="support-agent" size={16} color="#fff" />
        </View>
      )}
      <View
        style={[
          styles.bubble,
          isUser
            ? { backgroundColor: brand.accent }
            : { backgroundColor: colors.backgroundCard },
        ]}
      >
        {!isUser && message.authorName && (
          <Text style={[styles.authorName, { color: brand.accent }]}>{message.authorName}</Text>
        )}
        <Text style={[styles.bubbleText, { color: isUser ? '#fff' : colors.text }]}>
          {message.body}
        </Text>
        <Text
          style={[
            styles.bubbleTime,
            { color: isUser ? 'rgba(255,255,255,0.6)' : colors.textTertiary },
          ]}
        >
          {formatTime(message.createdAt)}
        </Text>
      </View>
    </View>
  );
}

function InputBar({ text, setText, onSend, isPending, colors, showDismiss }: {
  text: string;
  setText: (t: string) => void;
  onSend: () => void;
  isPending: boolean;
  colors: any;
  showDismiss?: boolean;
}) {
  const styles = makeStyles();
  return (
    <View style={[styles.inputBar, { backgroundColor: colors.backgroundCard, borderTopColor: colors.borderLight }]}>
      <TextInput
        style={[styles.input, { color: colors.text, backgroundColor: colors.background }]}
        placeholder={i18n.t('chat.placeholder')}
        placeholderTextColor={colors.textTertiary}
        value={text}
        onChangeText={setText}
        multiline
        maxLength={2000}
        returnKeyType="default"
        blurOnSubmit={false}
        inputAccessoryViewID={Platform.OS === 'ios' ? INPUT_ACCESSORY_ID : undefined}
      />
      {showDismiss && (
        <TouchableOpacity
          style={styles.dismissButton}
          onPress={() => Keyboard.dismiss()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <MaterialIcons name="keyboard-hide" size={22} color={colors.textTertiary} />
        </TouchableOpacity>
      )}
      <TouchableOpacity
        style={[styles.sendButton, { opacity: text.trim() ? 1 : 0.4 }]}
        onPress={onSend}
        disabled={!text.trim() || isPending}
      >
        {isPending ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <MaterialIcons name="send" size={20} color="#fff" />
        )}
      </TouchableOpacity>
    </View>
  );
}

export default function ChatScreen() {
  const styles = makeStyles();
  const colorScheme = useColorScheme();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data: messages, isLoading } = useChatMessages();
  const initialLoading = isLoading;
  const sendMessage = useSendChatMessage();
  const [text, setText] = useState('');
  const [coveredArea, setCoveredArea] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const contentHeightRef = useRef(0);
  const listHeightRef = useRef(0);
  const bottomBarHeight = 56 + insets.bottom;

  const messageList = Array.isArray(messages) ? messages : [];
  const sortedMessages = messageList.slice().sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  useEffect(() => {
    if (sortedMessages.length > 0) {
      setTimeout(() => {
        if (coveredArea > 0) {
          const visibleHeight = listHeightRef.current - coveredArea;
          const targetOffset = Math.max(0, contentHeightRef.current - visibleHeight);
          flatListRef.current?.scrollToOffset({ offset: targetOffset, animated: true });
        } else {
          flatListRef.current?.scrollToEnd({ animated: true });
        }
      }, 100);
    }
  }, [sortedMessages.length, coveredArea]);

  // iOS uniquement : adjustResize gère tout sur Android
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const subShow = Keyboard.addListener('keyboardWillShow', (e) => {
      const covered = e.endCoordinates.height - bottomBarHeight;
      setCoveredArea(covered);
      const visibleHeight = listHeightRef.current - covered;
      const targetOffset = Math.max(0, contentHeightRef.current - visibleHeight);
      setTimeout(() => {
        flatListRef.current?.scrollToOffset({ offset: targetOffset, animated: true });
      }, 50);
    });
    const subHide = Keyboard.addListener('keyboardWillHide', () => {
      setCoveredArea(0);
    });
    return () => { subShow.remove(); subHide.remove(); };
  }, [bottomBarHeight]);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || sendMessage.isPending) return;
    sendMessage.mutate({ body: trimmed });
    setText('');
  };

  const renderItem = ({ item, index }: { item: ChatMessage; index: number }) => {
    const prev = index > 0 ? sortedMessages[index - 1] : null;
    const currentDate = new Date(item.createdAt).toDateString();
    const prevDate = prev ? new Date(prev.createdAt).toDateString() : null;
    const showSeparator = currentDate !== prevDate;

    return (
      <>
        {showSeparator && (
          <View style={styles.dateSeparator}>
            <Text style={[styles.dateSeparatorText, { color: colors.textTertiary }]}>
              {formatDateSeparator(item.createdAt)}
            </Text>
          </View>
        )}
        <MessageBubble message={item} colors={colors} />
      </>
    );
  };

  return (
    <Pressable style={[styles.container, { backgroundColor: colors.background }]} onPress={() => Keyboard.dismiss()}>
      {initialLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={brand.accent} />
        </View>
      ) : sortedMessages.length === 0 ? (
        <View style={styles.centered}>
          <MaterialIcons name="chat-bubble-outline" size={48} color={colors.textTertiary} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            {i18n.t('chat.emptyTitle')}
          </Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            {i18n.t('chat.emptySubtitle')}
          </Text>
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={sortedMessages}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={[styles.listContent, coveredArea > 0 && { paddingBottom: coveredArea }]}
          onLayout={(e) => { listHeightRef.current = e.nativeEvent.layout.height; }}
          onContentSizeChange={(_w, h) => { contentHeightRef.current = h; }}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
        />
      )}

      {/* Input bar at bottom with safe area padding */}
      <View style={{ paddingBottom: insets.bottom, backgroundColor: colors.backgroundCard }}>
        <InputBar
          text={text}
          setText={setText}
          onSend={handleSend}
          isPending={sendMessage.isPending}
          colors={colors}
        />
      </View>

      {/* iOS: InputAccessoryView docks the bar above the keyboard */}
      {Platform.OS === 'ios' && (
        <InputAccessoryView nativeID={INPUT_ACCESSORY_ID}>
          <InputBar
            text={text}
            setText={setText}
            onSend={handleSend}
            isPending={sendMessage.isPending}
            colors={colors}
            showDismiss
          />
        </InputAccessoryView>
      )}
    </Pressable>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl },

  emptyTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginTop: spacing.lg },
  emptySubtitle: { fontSize: fontSize.sm, textAlign: 'center', marginTop: spacing.sm, lineHeight: 20 },

  listContent: { padding: spacing.md, paddingBottom: spacing.sm },

  // Date separator
  dateSeparator: { alignItems: 'center', marginVertical: spacing.md },
  dateSeparatorText: { fontSize: fontSize.xs, fontWeight: fontWeight.medium },

  // Bubble
  bubbleRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.sm, maxWidth: '85%' },
  bubbleRowUser: { alignSelf: 'flex-end', flexDirection: 'row-reverse' },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.xs,
  },
  bubble: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    maxWidth: '100%',
  },
  authorName: { fontSize: fontSize.xs, fontWeight: fontWeight.semibold, marginBottom: 2 },
  bubbleText: { fontSize: fontSize.md, lineHeight: 22 },
  bubbleTime: { fontSize: 10, marginTop: 4, alignSelf: 'flex-end' },

  // Input
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: spacing.sm,
    borderTopWidth: 1,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: fontSize.md,
  },
  dismissButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: brand.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
