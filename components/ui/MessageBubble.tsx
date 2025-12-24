import React from 'react';
import { View, Text, ViewProps } from 'react-native';
import { useTheme } from '@/lib/theme';

interface MessageBubbleProps extends ViewProps {
  text: string;
  isSent: boolean;
  timestamp?: string;
}

export default function MessageBubble({
  text,
  isSent,
  timestamp,
  style,
  ...props
}: MessageBubbleProps) {
  const theme = useTheme();

  return (
    <View className={`mb-2 flex-row ${isSent ? 'justify-end' : 'justify-start'}`} {...props}>
      <View
        className={`max-w-xs rounded-2xl px-4 py-2 ${
          isSent ? 'rounded-br-none bg-blue-500' : 'rounded-bl-none'
        }`}
        style={
          !isSent ? { backgroundColor: theme.bg.tertiary } : { backgroundColor: theme.accent }
        }>
        <Text className="text-base" style={{ color: isSent ? '#FFFFFF' : theme.text.primary }}>
          {text}
        </Text>
        {timestamp && (
          <Text
            className="mt-1 text-xs"
            style={{
              color: isSent ? '#FFFFFF' : theme.text.tertiary,
              opacity: 0.7,
            }}>
            {timestamp}
          </Text>
        )}
      </View>
    </View>
  );
}
