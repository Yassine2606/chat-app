import React, { useCallback, useState } from 'react';
import { View, Pressable, Text, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { Message } from '@/models';
import { formatDuration } from '@/lib/dateTimeUtils';

interface VoiceMessageProps {
  message: Message;
  isSent: boolean;
  textColor: string;
  onLongPress?: () => void;
}

/**
 * Audio/Voice message renderer with inline player
 * Compact design with play button and waveform
 */
export function VoiceMessage({
  message,
  isSent,
  textColor,
  onLongPress,
}: VoiceMessageProps) {
  const [isPlaying, setIsPlaying] = useState(false);

  const handlePlayPress = useCallback(() => {
    setIsPlaying((prev) => !prev);
    // TODO: Implement actual audio playback with react-native-audio-recorder-player or similar
  }, []);

  const duration = message.mediaDuration || 0;
  const durationStr = formatDuration(duration);

  return (
    <Pressable
      onLongPress={onLongPress}
      delayLongPress={200}
      accessible={true}
      accessibilityLabel={`Voice message, duration: ${durationStr}`}
    >
      <View className="flex-row items-center gap-2 w-48 px-2 py-1">
        {/* Play button */}
        <Pressable
          onPress={handlePlayPress}
          className="w-8 h-8 rounded-full items-center justify-center"
          style={{ backgroundColor: 'rgba(255,255,255,0.25)' }}
        >
          <MaterialCommunityIcons
            name={isPlaying ? 'pause' : 'play'}
            size={16}
            color={textColor}
          />
        </Pressable>

        {/* Waveform visualization placeholder */}
        <View className="flex-1 h-5 flex-row items-center gap-0.5">
          {Array.from({ length: 20 }).map((_, i) => (
            <View
              key={i}
              className="flex-1 rounded-full"
              style={{
                height: Math.sin(i * 0.5) * 12 + 6,
                backgroundColor: isSent ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.15)',
              }}
            />
          ))}
        </View>

        {/* Duration */}
        <Text style={{ fontSize: 12, fontFamily: 'monospace', color: textColor, minWidth: 28, textAlign: 'right' }}>
          {durationStr}
        </Text>
      </View>
    </Pressable>
  );
}
