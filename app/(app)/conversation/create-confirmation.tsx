import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ScreenLayout } from '@/components';
import { useAuthStore } from '@/lib';
import { useAllUsers } from '@/hooks';
import { useCreateConversationWithUsers } from '@/hooks/useChats';

interface User {
  id: string;
  name: string;
  email: string;
}

export default function CreateConfirmationScreen() {
  const router = useRouter();
  const { userIds } = useLocalSearchParams<{ userIds: string }>();
  const { user: currentUser } = useAuthStore();
  const { data: usersData } = useAllUsers(100);
  const createConversationMutation = useCreateConversationWithUsers();

  const [error, setError] = useState('');

  // Parse selected user IDs and get their details from the fetched users
  const selectedUsers = useMemo(() => {
    if (!userIds || !usersData?.users) return [];
    try {
      const ids = JSON.parse(userIds);
      return usersData.users.filter((u: User) => ids.includes(u.id));
    } catch {
      return [];
    }
  }, [userIds, usersData]);

  const conversationName = useMemo(() => {
    if (selectedUsers.length === 0) return 'New Conversation';
    if (selectedUsers.length === 1) return selectedUsers[0].name;
    return selectedUsers.map((u: User) => u.name.split(' ')[0]).join(', ');
  }, [selectedUsers]);

  const handleCreate = useCallback(async () => {
    if (selectedUsers.length === 0 || !currentUser?.id) return;

    setError('');

    try {
      await createConversationMutation.mutateAsync({
        userIds: selectedUsers.map((u: User) => u.id),
        userId: currentUser.id,
      });

      // Navigate to conversations list to see the new conversation
      router.replace('/(app)');
    } catch (err: any) {
      setError(err.message || 'Failed to create conversation');
    }
  }, [selectedUsers, currentUser?.id, createConversationMutation, router]);

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const header = (
    <View className="px-4 py-4">
      <View className="flex-row items-center justify-between mb-4">
        <View className="flex-1">
          <Text className="text-2xl font-bold text-gray-900">Confirm Conversation</Text>
          <Text className="text-sm text-gray-500 mt-1">Review participants</Text>
        </View>
        <Pressable onPress={handleBack} className="p-2 rounded-full active:bg-gray-100">
          <MaterialCommunityIcons name="close" size={24} color="#000" />
        </Pressable>
      </View>
    </View>
  );

  return (
    <ScreenLayout header={header}>
      <ScrollView
        className="flex-1 bg-white px-4 py-6"
        showsVerticalScrollIndicator={false}
      >
        {/* Error Message */}
        {error && (
          <View className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex-row items-start gap-3">
            <MaterialCommunityIcons name="alert-circle" size={20} color="#dc2626" />
            <Text className="text-red-700 font-medium flex-1">{error}</Text>
          </View>
        )}

        {/* Conversation Preview */}
        <View className="mb-8 bg-gray-50 rounded-xl p-6 items-center">
          <View className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 items-center justify-center mb-4">
            {selectedUsers.length === 1 ? (
              <Text className="text-white font-bold text-2xl">
                {selectedUsers[0].name.charAt(0).toUpperCase()}
              </Text>
            ) : (
              <MaterialCommunityIcons name="account-multiple" size={28} color="white" />
            )}
          </View>
          <Text className="text-xl font-bold text-gray-900 text-center">{conversationName}</Text>
          <Text className="text-sm text-gray-500 mt-2">
            {selectedUsers.length} {selectedUsers.length === 1 ? 'participant' : 'participants'}
          </Text>
        </View>

        {/* Participants List */}
        <View className="mb-8">
          <Text className="text-base font-semibold text-gray-900 mb-4">Participants</Text>

          {/* Current User */}
          <View className="flex-row items-center gap-3 mb-3 pb-3 border-b border-gray-200">
            <View className="w-12 h-12 rounded-full bg-gradient-to-br from-green-400 to-green-600 items-center justify-center">
              <Text className="text-white font-bold text-base">
                {currentUser?.name.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View className="flex-1">
              <Text className="text-base font-semibold text-gray-900">{currentUser?.name}</Text>
              <Text className="text-sm text-gray-500">You</Text>
            </View>
          </View>

          {/* Selected Users */}
          {selectedUsers.map((user: User) => (
            <View key={user.id} className="flex-row items-center gap-3 mb-3 pb-3 border-b border-gray-200 last:border-b-0">
              <View className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 items-center justify-center">
                <Text className="text-white font-bold text-base">
                  {user.name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="text-base font-semibold text-gray-900">{user.name}</Text>
                <Text className="text-sm text-gray-500">{user.email}</Text>
              </View>
            </View>
          ))}
        </View>

        <View className="h-8" />
      </ScrollView>

      {/* Sticky Footer */}
      <View className="border-t border-gray-200 bg-white px-4 py-4 gap-3">
        <Pressable
          onPress={handleCreate}
          disabled={createConversationMutation.isPending || selectedUsers.length === 0}
          className={`rounded-xl py-4 flex-row items-center justify-center ${
            !createConversationMutation.isPending && selectedUsers.length > 0
              ? 'bg-blue-500 active:bg-blue-600'
              : 'bg-blue-300'
          }`}
        >
          {createConversationMutation.isPending ? (
            <>
              <ActivityIndicator size="small" color="white" />
              <Text className="text-white font-bold text-lg ml-2">Creating...</Text>
            </>
          ) : (
            <>
              <MaterialCommunityIcons name="chat-plus" size={20} color="white" />
              <Text className="text-white font-bold text-lg ml-2">Create Conversation</Text>
            </>
          )}
        </Pressable>

        <Pressable
          onPress={handleBack}
          disabled={createConversationMutation.isPending}
          className="rounded-xl py-4 flex-row items-center justify-center border-2 border-gray-300"
        >
          <Text className="text-gray-700 font-semibold text-lg">Back</Text>
        </Pressable>
      </View>
    </ScreenLayout>
  );
}