import React from 'react';
import { View, Text, Pressable, Image, Platform } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Chat } from '@/models';
import { useTheme } from '@/lib/theme';
import { formatRelativeTime } from '@/lib/dateTimeUtils';
import { UnreadBadge } from './ui/UnreadBadge';

interface ChatListItemProps {
  item: Chat;
  onPress: (chatId: string) => void;
  currentUserId?: string;
}

/**
 * Avatar component with fallback to icon
 * - Displays user image if available
 * - Falls back to person icon if image missing
 * - Consistent sizing and theme support
 */
function ChatAvatar({ avatar, name, isUnread }: { avatar?: string; name: string; isUnread: boolean }) {
  const theme = useTheme();
  const initial = name?.charAt(0).toUpperCase() || '?';

  if (avatar) {
    return (
      <View
        className={`h-14 w-14 rounded-full overflow-hidden flex-shrink-0`}
        style={{
          borderWidth: isUnread ? 2 : 0,
          borderColor: theme.accent,
        }}
      >
        <Image source={{ uri: avatar }} className="h-full w-full" />
      </View>
    );
  }

  return (
    <View
      className="h-14 w-14 rounded-full flex-shrink-0 items-center justify-center"
      style={{
        backgroundColor: theme.accent,
        borderWidth: isUnread ? 2 : 0,
        borderColor: theme.accent,
      }}
    >
      <MaterialCommunityIcons name="account" size={24} color={theme.bg.primary} />
    </View>
  );
}

/**
 * Chat List Item Component
 * 
 * Displays:
 * - User avatar (image or fallback icon)
 * - User name
 * - Last message preview
 * - Timestamp
 * - Unread indicator (badge or visual styling)
 * - Read/unread visual state
 * 
 * Theme-aware and optimized for performance
 */
export const ChatListItem = React.memo(
  ({ item, onPress, currentUserId }: ChatListItemProps) => {
    const theme = useTheme();
    const isUnread = item.unreadCount > 0;
    const hasContent = !!item.lastMessage;

    return (
      <Pressable
        onPress={() => onPress(item.id)}
        className="flex-row items-center gap-3 px-4 py-3 active:opacity-70"
        style={{
          backgroundColor: isUnread ? theme.bg.secondary : theme.bg.primary,
          borderBottomColor: theme.border,
          borderBottomWidth: 1,
        }}
      >
        {/* Avatar with optional ring for unread */}
        <ChatAvatar avatar={item.participantAvatar} name={item.participantName} isUnread={isUnread} />

        {/* Content: Name, Message Preview, Timestamp */}
        <View style={{ flex: 1, minWidth: 0 }}>
          {/* Header: Name + Timestamp */}
          <View className="flex-row items-center justify-between gap-2 mb-1">
            <Text
              className={`flex-shrink text-base ${isUnread ? 'font-bold' : 'font-semibold'}`}
              numberOfLines={1}
              style={{ color: theme.text.primary }}
            >
              {item.participantName}
            </Text>
            <Text
              className="flex-shrink-0 text-xs"
              numberOfLines={1}
              style={{ color: isUnread ? theme.accent : theme.text.tertiary }}
            >
              {formatRelativeTime(item.lastMessageTimestamp)}
            </Text>
          </View>

          {/* Message Preview */}
          <Text
            className="text-sm"
            numberOfLines={1}
            style={{
              color: isUnread ? theme.text.primary : theme.text.secondary,
              fontWeight: isUnread ? '500' : '400',
            }}
          >
            {hasContent ? item.lastMessage : 'No messages yet'}
          </Text>
        </View>

        {/* Unread Badge */}
        {isUnread && (
          <View className="flex-shrink-0 ml-2">
            <UnreadBadge count={item.unreadCount} size="medium" />
          </View>
        )}
      </Pressable>
    );
  },
  (prev, next) => {
    // Custom equality check - re-render only if relevant data changed
    return (
      prev.item.id === next.item.id &&
      prev.item.lastMessage === next.item.lastMessage &&
      prev.item.lastMessageTimestamp === next.item.lastMessageTimestamp &&
      prev.item.unreadCount === next.item.unreadCount &&
      prev.item.participantName === next.item.participantName &&
      prev.item.participantAvatar === next.item.participantAvatar &&
      prev.currentUserId === next.currentUserId
    );
  }
);

ChatListItem.displayName = 'ChatListItem';
