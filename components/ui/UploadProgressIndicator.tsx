import React, { useEffect, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface UploadProgressIndicatorProps {
  progress: number; // 0-100
  status: 'uploading' | 'uploaded' | 'error';
  error?: string;
  onRetry?: () => void;
  onCancel?: () => void;
}

/**
 * File upload progress indicator component
 * Shows progress bar and status with retry/cancel options
 */
export function UploadProgressIndicator({
  progress,
  status,
  error,
  onRetry,
  onCancel,
}: UploadProgressIndicatorProps) {
  const [displayProgress, setDisplayProgress] = useState(progress);

  useEffect(() => {
    setDisplayProgress(progress);
  }, [progress]);

  if (status === 'error' && error) {
    return (
      <View className="bg-red-50 border border-red-200 rounded-lg p-3 gap-2">
        <View className="flex-row items-center gap-2">
          <MaterialCommunityIcons name="alert-circle" size={20} color="#dc2626" />
          <Text className="flex-1 text-sm font-medium text-red-700">{error}</Text>
        </View>
        {(onRetry || onCancel) && (
          <View className="flex-row gap-2 justify-end">
            {onRetry && (
              <Pressable
                onPress={onRetry}
                className="px-3 py-1 bg-red-100 rounded active:bg-red-200"
              >
                <Text className="text-sm font-medium text-red-700">Retry</Text>
              </Pressable>
            )}
            {onCancel && (
              <Pressable
                onPress={onCancel}
                className="px-3 py-1 bg-gray-100 rounded active:bg-gray-200"
              >
                <Text className="text-sm font-medium text-gray-700">Cancel</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    );
  }

  if (status === 'uploaded') {
    return (
      <View className="bg-green-50 border border-green-200 rounded-lg p-3 flex-row items-center gap-2">
        <MaterialCommunityIcons name="check-circle" size={20} color="#10b981" />
        <Text className="text-sm font-medium text-green-700">Uploaded</Text>
      </View>
    );
  }

  // Uploading state
  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2 flex-1">
          <MaterialCommunityIcons name="cloud-upload" size={16} color="#6b7280" />
          <Text className="text-sm text-gray-600">Uploading...</Text>
        </View>
        <Text className="text-sm font-semibold text-gray-900">{displayProgress}%</Text>
      </View>

      {/* Progress bar */}
      <View className="h-2 bg-gray-200 rounded-full overflow-hidden">
        <View
          className="h-full bg-blue-500 rounded-full"
          style={{ width: `${displayProgress}%` }}
        />
      </View>

      {onCancel && (
        <Pressable
          onPress={onCancel}
          className="self-end px-2 py-1 active:bg-gray-100 rounded"
        >
          <Text className="text-xs text-blue-600 font-medium">Cancel</Text>
        </Pressable>
      )}
    </View>
  );
}
