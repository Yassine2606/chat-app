import React, { useCallback, useMemo } from 'react';
import {
  View,
  ViewToken,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import type { Message, MessageGroup } from '@/models';
import { useAuthStore, useTheme } from '@/lib';
import { ChatMessageBubble } from './ChatMessageBubble';

interface MessageListProps {
  messages: Message[];
  isLoading: boolean;
  onLoadMore?: () => void;
  onLongPress?: (message: Message) => void;
  onReply?: (message: Message) => void;
  onDismissKeyboard?: () => void;
}

export function MessageList({
  messages,
  isLoading,
  onLoadMore,
  onLongPress,
  onReply,
  onDismissKeyboard,
}: MessageListProps) {
  const currentUserId = useAuthStore((state) => state.user?.id);
  const theme = useTheme();

  /**
   * Group consecutive messages from same sender for visually connected bubbles
   * This is computed once and only updated when messages change
   */
  const groupedMessages = useMemo(() => {
    const groups: MessageGroup[] = [];

    messages.forEach((message, index) => {
      const previousMessage = messages[index - 1];
      const nextMessage = messages[index + 1];

      const isConsecutive = previousMessage && previousMessage.senderId === message.senderId;
      const hasNextConsecutive = nextMessage && nextMessage.senderId === message.senderId;

      groups.push({
        id: message.id,
        senderId: message.senderId,
        senderName: message.senderName,
        senderAvatar: message.senderAvatar,
        timestamp: message.timestamp,
        messages: [message],
        isConsecutive: !!isConsecutive,
        isLastConsecutive: !hasNextConsecutive,
        isFirstConsecutive: !isConsecutive,
      });
    });

    return groups;
  }, [messages]);

  /**
   * Track previous message count to detect new messages for animation
   */
  const prevMessageCountRef = React.useRef(0);
  const [newMessageIds, setNewMessageIds] = React.useState<Set<string>>(new Set());

  React.useEffect(() => {
    if (messages.length > prevMessageCountRef.current) {
      // New messages detected
      const addedCount = messages.length - prevMessageCountRef.current;
      const newIds = new Set(messages.slice(0, addedCount).map(m => m.id));
      setNewMessageIds(newIds);

      // Clear animation state after animation completes (400ms)
      const timer = setTimeout(() => {
        setNewMessageIds(new Set());
      }, 400);

      return () => clearTimeout(timer);
    }

    prevMessageCountRef.current = messages.length;
  }, [messages.length, messages]);

  /**
   * Memoized render function prevents unnecessary re-renders
   * Each message bubble gets its own render to allow proper isolation
   */
  const renderMessage = useCallback(
    ({ item }: { item: MessageGroup }) => {
      // Find the first message sent by the current user (visually last due to inverted list)
      const firstCurrentUserMessageId = groupedMessages
        .find(group => group.senderId === currentUserId)?.id;
      
      // Only show status if this is the first message from current user in the array (last visually)
      const isLastCurrentUserMessage = item.id === firstCurrentUserMessageId;
      const isNew = newMessageIds.has(item.id);

      return (
        <AnimatedMessageBubbleRow
          group={item}
          isLastCurrentUserMessage={isLastCurrentUserMessage}
          onLongPress={onLongPress}
          onReply={onReply}
          isNew={isNew}
        />
      );
    },
    [onLongPress, onReply, groupedMessages, currentUserId, newMessageIds]
  );

  /**
   * Stable key extractor for FlatList performance
   */
  const keyExtractor = useCallback((item: MessageGroup) => item.id, []);

  /**
   * Handle scroll to load more messages (pagination)
   * Triggered when scrolling to top (due to inverted list)
   */
  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: Array<ViewToken<MessageGroup>> }) => {
      if (viewableItems.length > 0 && viewableItems[0]?.index === 0 && !isLoading) {
        onLoadMore?.();
      }
    },
    [onLoadMore, isLoading]
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg.primary }} onTouchStart={onDismissKeyboard}>
      <FlatList
        data={groupedMessages}
        renderItem={renderMessage}
        keyExtractor={keyExtractor}
        inverted
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{
          itemVisiblePercentThreshold: 50,
          minimumViewTime: 100,
        }}
        contentContainerStyle={{
          paddingVertical: 8,
          flexGrow: 1,
          justifyContent: 'flex-start',
        }}
        showsVerticalScrollIndicator={true}
        scrollIndicatorInsets={{ right: 1 }}
        removeClippedSubviews={true}
        maxToRenderPerBatch={10}
        updateCellsBatchingPeriod={50}
        initialNumToRender={20}
        ListFooterComponent={
          isLoading ? (
            <View className="py-4">
              <ActivityIndicator size="small" color={theme.accent} />
            </View>
          ) : null
        }
      />
    </View>
  );
}

/**
 * Wrapper component for each message bubble group with entry animation.
 * Uses shared values initialized based on isNew prop for deterministic animation.
 * Memoized to prevent re-renders when siblings update.
 *
 * Performance optimizations:
 * - Only re-renders when message content or position changes
 * - Custom equality check prevents shallow prop comparison issues
 * - Cached animation values prevent unnecessary spring recalculations
 */
const AnimatedMessageBubbleRow = React.memo(
  ({
    group,
    isLastCurrentUserMessage,
    onLongPress,
    onReply,
    isNew,
  }: {
    group: MessageGroup;
    isLastCurrentUserMessage: boolean;
    onLongPress?: (message: Message) => void;
    onReply?: (message: Message) => void;
    isNew?: boolean;
  }) => {
    // Initialize animation values based on whether message is new
    const opacity = useSharedValue(isNew ? 0 : 1);
    const translateY = useSharedValue(isNew ? 16 : 0);

    // Trigger animation on initial render if message is new
    React.useEffect(() => {
      if (isNew) {
        opacity.value = withSpring(1, {
          damping: 12,
          mass: 1,
          overshootClamping: true,
        });

        translateY.value = withSpring(0, {
          damping: 12,
          mass: 1,
          overshootClamping: true,
        });
      }
    }, [isNew, opacity, translateY]);

    const animatedStyle = useAnimatedStyle(() => ({
      opacity: opacity.value,
      transform: [{ translateY: translateY.value }],
    }));

    return (
      <Animated.View style={animatedStyle}>
        <ChatMessageBubble
          message={group.messages[0]}
          isConsecutive={group.isConsecutive}
          isLastConsecutive={group.isLastConsecutive}
          isFirstConsecutive={group.isFirstConsecutive}
          isLastCurrentUserMessage={isLastCurrentUserMessage}
          onLongPress={() => onLongPress?.(group.messages[0])}
          onReply={onReply}
        />
      </Animated.View>
    );
  },
  (prev, next) => {
    // Custom memoization: only re-render if meaningfully different
    // Returns true if props are equal (skip render), false if different (render)
    return (
      prev.group.id === next.group.id &&
      prev.group.messages[0].status === next.group.messages[0].status &&
      prev.group.messages[0].readBy?.length === next.group.messages[0].readBy?.length &&
      prev.isLastCurrentUserMessage === next.isLastCurrentUserMessage &&
      prev.isNew === next.isNew &&
      prev.onLongPress === next.onLongPress &&
      prev.onReply === next.onReply
    );
  }
);

AnimatedMessageBubbleRow.displayName = 'AnimatedMessageBubbleRow';
