import React, { useMemo } from 'react';
import { View, Text, Image, ScrollView, Pressable } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface ReadReceiptUser {
  userId: string;
  userName: string;
  userAvatar?: string;
  readAt: number;
}

interface ReadReceiptsBottomSheetProps {
  readBy: ReadReceiptUser[];
  onClose: () => void;
}

/**
 * Bottom sheet showing who has read a message
 */
export function ReadReceiptsBottomSheet({ readBy, onClose }: ReadReceiptsBottomSheetProps) {
  const sortedReadBy = useMemo(() => {
    return [...readBy].sort((a, b) => b.readAt - a.readAt);
  }, [readBy]);

  return (
    <View className="bg-white rounded-t-2xl">
      {/* Header */}
      <View className="px-4 py-3 border-b border-gray-200 flex-row items-center justify-between">
        <Text className="text-lg font-semibold">
          Read by {readBy.length} {readBy.length === 1 ? 'person' : 'people'}
        </Text>
        <Pressable onPress={onClose} className="p-2">
          <MaterialCommunityIcons name="close" size={24} color="black" />
        </Pressable>
      </View>

      {/* List */}
      <ScrollView className="max-h-80">
        {sortedReadBy.map((receipt) => (
          <View
            key={receipt.userId}
            className="px-4 py-3 border-b border-gray-100 flex-row items-center justify-between"
          >
            <View className="flex-row items-center flex-1 gap-3">
              {receipt.userAvatar ? (
                <Image
                  source={{ uri: receipt.userAvatar }}
                  className="w-10 h-10 rounded-full bg-gray-300"
                />
              ) : (
                <View className="w-10 h-10 rounded-full bg-gray-300 items-center justify-center">
                  <MaterialCommunityIcons name="account" size={20} color="gray" />
                </View>
              )}
              <View className="flex-1">
                <Text className="font-medium text-gray-900">{receipt.userName}</Text>
                <Text className="text-xs text-gray-500">
                  Read at {new Date(receipt.readAt).toLocaleTimeString()}
                </Text>
              </View>
            </View>
            <MaterialCommunityIcons name="check-circle" size={20} color="#10b981" />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
