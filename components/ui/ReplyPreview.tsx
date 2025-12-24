import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface ReplyPreviewProps {
  senderName: string;
  text?: string;
  onCancel: () => void;
}

export function ReplyPreview({ senderName, text, onCancel }: ReplyPreviewProps) {
  return (
    <View className="bg-gray-50 border-l-4 border-blue-500 mx-3 my-2 pl-3 pr-3 py-2 rounded-r flex-row items-center justify-between">
      <View className="flex-1">
        <Text className="font-semibold text-sm text-gray-800">{senderName}</Text>
        <Text className="text-xs text-gray-600 mt-1" numberOfLines={1}>
          {text}
        </Text>
      </View>
      <Pressable onPress={onCancel} className="p-2">
        <MaterialCommunityIcons name="close" size={18} color="#666" />
      </Pressable>
    </View>
  );
}
