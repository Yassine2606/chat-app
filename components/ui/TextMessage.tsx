import React from 'react';
import { Text, Pressable } from 'react-native';
import type { Message } from '@/models';

interface TextMessageProps {
  message: Message;
  isSent: boolean;
  textColor: string;
  onLongPress?: () => void;
}

/**
 * Text message renderer - simple text display only
 * Color is provided as direct style prop for theme compatibility
 */
export function TextMessage({
  message,
  isSent,
  textColor,
  onLongPress,
}: TextMessageProps) {
  return (
    <Pressable
      onPress={onLongPress}
      delayLongPress={200}
      accessible={true}
      accessibilityLabel={`Message: ${message.text}`}
    >
      <Text
        style={{ fontSize: 16, lineHeight: 24, color: textColor }}
        numberOfLines={0}
        ellipsizeMode="tail"
      >
        {message.text}
      </Text>
    </Pressable>
  );
}
