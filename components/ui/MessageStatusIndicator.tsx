import React from 'react';
import { View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface MessageStatusIndicatorProps {
  status: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
  size?: number;
}

/**
 * Message status indicator component
 * Shows different icons based on message delivery and read status
 */
export function MessageStatusIndicator({ status, size = 16 }: MessageStatusIndicatorProps) {
  const getIcon = () => {
    switch (status) {
      case 'sending':
        return { name: 'clock-outline', color: '#9ca3af' };
      case 'sent':
        return { name: 'check', color: '#9ca3af' };
      case 'delivered':
        return { name: 'check-all', color: '#9ca3af' };
      case 'read':
        return { name: 'check-all', color: '#3b82f6' };
      case 'failed':
        return { name: 'alert-circle', color: '#ef4444' };
      default:
        return { name: 'help-circle', color: '#9ca3af' };
    }
  };

  const icon = getIcon();

  return (
    <View className="items-center justify-center">
      <MaterialCommunityIcons name={icon.name as any} size={size} color={icon.color} />
    </View>
  );
}
