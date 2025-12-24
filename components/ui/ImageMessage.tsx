import React, { useCallback, useState } from 'react';
import { View, Image, Pressable, ActivityIndicator, Text } from 'react-native';
import { Message } from '@/models';

interface ImageMessageProps {
  message: Message;
  onLongPress?: () => void;
}

/**
 * Image message renderer with proper aspect ratio and loading state
 * Images are rendered without bubble background (flat design)
 */
export function ImageMessage({
  message,
  onLongPress,
}: ImageMessageProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  const handleLoadStart = useCallback(() => {
    setIsLoading(true);
  }, []);

  const handleLoadEnd = useCallback(() => {
    setIsLoading(false);
  }, []);

  const handleError = useCallback(() => {
    setError(true);
    setIsLoading(false);
  }, []);

  if (error || !message.mediaUrl) {
    return (
      <View className="w-40 h-40 bg-gray-300 rounded-lg items-center justify-center">
        <Text className="text-sm text-gray-600">Failed to load image</Text>
      </View>
    );
  }

  return (
    <Pressable
      onPress={() => {}}
      onLongPress={onLongPress}
      delayLongPress={200}
      accessible={true}
      accessibilityLabel="Image message"
    >
      <View className="relative">
        <Image
          source={{ uri: message.mediaUrl }}
          className="w-40 h-40 rounded-lg"
          resizeMode="cover"
          onLoadStart={handleLoadStart}
          onLoadEnd={handleLoadEnd}
          onError={handleError}
        />

        {/* Loading indicator overlay */}
        {isLoading && (
          <View className="absolute inset-0 items-center justify-center bg-black/20 rounded-lg">
            <ActivityIndicator size="large" color="#fff" />
          </View>
        )}

        {/* Upload progress indicator if available */}
        {message.uploadProgress !== undefined && message.uploadProgress < 100 && (
          <View className="absolute bottom-2 left-2 right-2 h-1 bg-black/30 rounded-full overflow-hidden">
            <View
              className="h-full bg-blue-500"
              style={{ width: `${message.uploadProgress}%` }}
            />
          </View>
        )}
      </View>
    </Pressable>
  );
}
