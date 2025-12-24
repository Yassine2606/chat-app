import React, { useMemo, useCallback, useState } from 'react';
import { View, Text, ActivityIndicator, Pressable } from 'react-native';
import type { Message } from '@/models';
import { useAuthStore, useTheme } from '@/lib';
import { formatTimestamp } from '@/lib/dateTimeUtils';
import { TextMessage } from './TextMessage';
import { ImageMessage } from './ImageMessage';
import { VoiceMessage } from './VoiceMessage';
import { MessageSwipeHandler } from './MessageSwipeHandler';

interface ChatMessageBubbleProps {
  message: Message;
  isConsecutive: boolean;
  isLastConsecutive?: boolean;
  isFirstConsecutive?: boolean;
  isLastCurrentUserMessage?: boolean;
  onLongPress?: () => void;
  onReply?: (message: Message) => void;
}

function ChatMessageBubbleImpl({
  message,
  isConsecutive,
  isLastConsecutive,
  isFirstConsecutive,
  isLastCurrentUserMessage,
  onLongPress,
  onReply,
}: ChatMessageBubbleProps) {
  const currentUserId = useAuthStore((state) => state.user?.id);
  const theme = useTheme();
  const isSent = message.senderId === currentUserId;
  const [expanded, setExpanded] = useState(false);

  // Memoized border radius calculation
  const borderRadiusStyle = useMemo(
    () => calculateBorderRadius(isSent, isConsecutive, isLastConsecutive),
    [isSent, isConsecutive, isLastConsecutive]
  );

  const handleReply = useCallback(() => {
    onReply?.(message);
  }, [message, onReply]);

  const handleBubblePress = useCallback(() => {
    setExpanded((prev) => !prev);
  }, []);

  // Theme-aware colors
  const bgColor = isSent ? theme.accent : theme.bg.tertiary;
  const textColor = isSent ? '#FFFFFF' : theme.text.primary;
  const timestampColor = isSent ? 'rgba(255,255,255,0.7)' : theme.text.secondary;

  // For images, no bubble background
  if (message.type === 'image' && message.mediaUrl) {
    return (
      <View className={`mb-1 px-3 flex-col ${isSent ? 'items-end' : 'items-start'}`}>
        <MessageSwipeHandler isSent={isSent} onReply={handleReply}>
          <ImageMessage message={message} onLongPress={onLongPress} />
        </MessageSwipeHandler>
        {isSent && isLastCurrentUserMessage && (
          <View className="mt-1">
            <StatusBadge message={message} currentUserId={currentUserId} theme={theme} />
          </View>
        )}
      </View>
    );
  }

  return (
    <View className={`mb-1 px-3 flex-col ${isSent ? 'items-end' : 'items-start'}`}>
      <MessageSwipeHandler isSent={isSent} onReply={handleReply}>
        <Pressable
          onPress={handleBubblePress}
          android_ripple={{ color: 'rgba(0,0,0,0.1)' }}
          style={{
            ...borderRadiusStyle,
            backgroundColor: bgColor,
            paddingHorizontal: 12,
            paddingVertical: 8,
          }}
        >
          {({ pressed }) => (
            <>
              {/* Reply context preview */}
              {message.replyTo && <ReplyPreviewBubble message={message} isSent={isSent} theme={theme} />}

              {/* Message content based on type */}
              {message.type === 'text' && message.text && (
                <TextMessage
                  message={message}
                  isSent={isSent}
                  textColor={textColor}
                  onLongPress={onLongPress}
                />
              )}

              {message.type === 'text' && !message.text && (
                <Text style={{ color: textColor, opacity: 0.5 }} className="text-base italic">
                  [Empty message]
                </Text>
              )}

              {message.type === 'audio' && (
                <VoiceMessage
                  message={message}
                  isSent={isSent}
                  textColor={textColor}
                  onLongPress={onLongPress}
                />
              )}

              {/* Expanded metadata inside bubble - show timestamp for all messages */}
              {expanded && (
                <View className="mt-2 pt-2" style={{ borderTopColor: isSent ? 'rgba(255,255,255,0.2)' : theme.border, borderTopWidth: 1 }}>
                  <Text style={{ fontSize: 11, color: timestampColor }}>
                    {formatTimestamp(message.timestamp)}
                  </Text>
                </View>
              )}
            </>
          )}
        </Pressable>
      </MessageSwipeHandler>

      {/* Status below bubble for last sent message only */}
      {isSent && isLastCurrentUserMessage && (
        <View className="mt-1">
          <StatusBadge message={message} currentUserId={currentUserId} theme={theme} />
        </View>
      )}
    </View>
  );
}

/**
 * Memoized chat message bubble component
 * Only re-renders if message data or position in group changes
 */
export const ChatMessageBubble = React.memo(
  ChatMessageBubbleImpl,
  (prev, next) => {
    // Custom comparison for deep equality
    return (
      prev.message.id === next.message.id &&
      prev.message.status === next.message.status &&
      prev.message.text === next.message.text &&
      prev.message.mediaUrl === next.message.mediaUrl &&
      prev.message.timestamp === next.message.timestamp &&
      prev.message.readBy?.length === next.message.readBy?.length &&
      prev.isConsecutive === next.isConsecutive &&
      prev.isLastConsecutive === next.isLastConsecutive &&
      prev.isFirstConsecutive === next.isFirstConsecutive &&
      prev.isLastCurrentUserMessage === next.isLastCurrentUserMessage
    );
  }
);

ChatMessageBubble.displayName = 'ChatMessageBubble';

/**
 * Calculate border radius based on message position in consecutive sequence
 * Note: FlatList is inverted, so chronological "first" appears visually "last"
 */
function calculateBorderRadius(
  isSent: boolean,
  isConsecutive: boolean,
  isLastConsecutive?: boolean
): Record<string, number> {
  const baseRadius = 16;

  if (isSent) {
    // Sent messages (right side)
    // With inverted list: chronological-first = visual-last, chronological-last = visual-first
    if (!isConsecutive && isLastConsecutive) {
      // Only message in group
      return { borderRadius: baseRadius };
    } else if (!isConsecutive && !isLastConsecutive) {
      // Chronological first (visually last) - sharp top right, rounded bottom right
      return {
        borderTopLeftRadius: baseRadius,
        borderBottomLeftRadius: baseRadius,
        borderTopRightRadius: 0,
        borderBottomRightRadius: baseRadius,
      };
    } else if (isConsecutive && !isLastConsecutive) {
      // Middle message - all left rounded, right sharp
      return {
        borderTopLeftRadius: baseRadius,
        borderBottomLeftRadius: baseRadius,
        borderTopRightRadius: 0,
        borderBottomRightRadius: 0,
      };
    } else {
      // Chronological last (visually first) - rounded top right, sharp bottom right
      return {
        borderTopLeftRadius: baseRadius,
        borderBottomLeftRadius: baseRadius,
        borderTopRightRadius: baseRadius,
        borderBottomRightRadius: 0,
      };
    }
  } else {
    // Received messages (left side)
    // Mirror of sent messages
    if (!isConsecutive && isLastConsecutive) {
      // Only message in group
      return { borderRadius: baseRadius };
    } else if (!isConsecutive && !isLastConsecutive) {
      // Chronological first (visually last) - sharp top left, rounded bottom left
      return {
        borderTopLeftRadius: 0,
        borderBottomLeftRadius: baseRadius,
        borderTopRightRadius: baseRadius,
        borderBottomRightRadius: baseRadius,
      };
    } else if (isConsecutive && !isLastConsecutive) {
      // Middle message - all right rounded, left sharp
      return {
        borderTopLeftRadius: 0,
        borderBottomLeftRadius: 0,
        borderTopRightRadius: baseRadius,
        borderBottomRightRadius: baseRadius,
      };
    } else {
      // Chronological last (visually first) - rounded top left, sharp bottom left
      return {
        borderTopLeftRadius: baseRadius,
        borderBottomLeftRadius: 0,
        borderTopRightRadius: baseRadius,
        borderBottomRightRadius: baseRadius,
      };
    }
  }
}

/**
 * Status badge component for message delivery status
 * Only shows "read" if another user has actually read the message
 * Returns inline text for use in metadata row
 */
function StatusBadge({
  message,
  currentUserId,
  theme,
}: {
  message: Message;
  currentUserId?: string;
  theme: ReturnType<typeof useTheme>;
}) {
  const { status, readBy } = message;

  if (status === 'sending') {
    return <ActivityIndicator size="small" color={theme.accent} />;
  }

  // Only show "read" if another user has read it (not just the sender)
  const hasOtherUserRead =
    readBy && readBy.length > 0 && readBy.some((receipt) => receipt.userId !== currentUserId);

  // Show 'read' if another user read it, otherwise show the message status
  let displayStatus = hasOtherUserRead ? 'read' : status;

  const statusTexts: Record<string, string> = {
    sent: 'sent',
    delivered: 'delivered',
    read: 'read',
    failed: 'failed',
  };

  const color = displayStatus === 'read' && hasOtherUserRead ? theme.accent : theme.text.tertiary;
  return (
    <Text style={{ fontSize: 10, color }}>
      {statusTexts[displayStatus] || ''}
    </Text>
  );
}

/**
 * Reply preview component
 */
function ReplyPreviewBubble({ 
  message, 
  isSent,
  theme,
}: { 
  message: Message;
  isSent: boolean;
  theme: ReturnType<typeof useTheme>;
}) {
  if (!message.replyTo) return null;

  // Reply preview colors: inverted opacity for contrast
  const borderColor = isSent ? 'rgba(255,255,255,0.3)' : theme.border;
  const senderNameColor = isSent ? 'rgba(255,255,255,0.8)' : theme.text.primary;
  const previewTextColor = isSent ? 'rgba(255,255,255,0.6)' : theme.text.secondary;

  return (
    <View className="mb-1.5 pb-1.5 pl-2" style={{ borderLeftColor: borderColor, borderLeftWidth: 2 }}>
      <Text className="text-xs font-medium" style={{ color: senderNameColor }}>
        {message.replyTo.senderName}
      </Text>
      <Text
        className="text-xs"
        numberOfLines={1}
        style={{ color: previewTextColor }}
      >
        {message.replyTo.type === 'image' ? '[Image]' : message.replyTo.text || '[Message]'}
      </Text>
    </View>
  );
}
