import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  FlatList,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ScreenLayout } from '@/components';
import { useAuthStore } from '@/lib';
import { useAllUsers, useSearchUsers } from '@/hooks';

interface SelectableUser {
  id: string;
  name: string;
  email: string;
}

export default function SelectUsersScreen() {
  const router = useRouter();
  const { user: currentUser } = useAuthStore();

  const [search, setSearch] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());

  // Use search hook if search query exists, otherwise fetch all users
  const { data: searchData, isLoading: searchLoading } = useSearchUsers(search);
  const { data: allUsersData, isLoading: allUsersLoading } = useAllUsers(50, search.length === 0);

  const users = useMemo(() => {
    if (search.length > 0 && searchData) {
      return searchData.users;
    }
    return allUsersData?.users || [];
  }, [search, searchData, allUsersData]);

  const isLoading = search.length > 0 ? searchLoading : allUsersLoading;

  const handleSelectUser = useCallback((userId: string) => {
    setSelectedUsers((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(userId)) {
        newSet.delete(userId);
      } else {
        newSet.add(userId);
      }
      return newSet;
    });
  }, []);

  const handleNext = useCallback(async () => {
    if (selectedUsers.size === 0) return;

    // Pass selected users to confirmation screen
    const selectedUserIds = Array.from(selectedUsers);
    router.push({
      pathname: '/(app)/conversation/create-confirmation',
      params: { userIds: JSON.stringify(selectedUserIds) },
    });
  }, [selectedUsers, router]);

  const handleCancel = useCallback(() => {
    router.back();
  }, [router]);

  const renderUserItem = useCallback(
    ({ item }: { item: SelectableUser }) => {
      const isSelected = selectedUsers.has(item.id);

      return (
        <Pressable
          onPress={() => handleSelectUser(item.id)}
          className={`flex-row items-center gap-3 px-4 py-3 border-b border-gray-100 ${
            isSelected ? 'bg-blue-50' : 'bg-white active:bg-gray-50'
          }`}
        >
          <View className="relative">
            <View className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 items-center justify-center">
              <Text className="text-white font-bold text-base">
                {item.name.charAt(0).toUpperCase()}
              </Text>
            </View>
            {isSelected && (
              <View className="absolute -bottom-1 -right-1 bg-blue-500 rounded-full w-6 h-6 items-center justify-center border-2 border-white">
                <MaterialCommunityIcons name="check" size={14} color="white" />
              </View>
            )}
          </View>

          <View className="flex-1">
            <Text className="text-base font-semibold text-gray-900">{item.name}</Text>
            <Text className="text-sm text-gray-500">{item.email}</Text>
          </View>
        </Pressable>
      );
    },
    [selectedUsers, handleSelectUser]
  );

  const keyExtractor = useCallback((item: SelectableUser) => item.id, []);

  const header = (
    <View className="px-4 py-4">
      <View className="flex-row items-center justify-between mb-4">
        <View className="flex-1">
          <Text className="text-2xl font-bold text-gray-900">Select Users</Text>
          <Text className="text-sm text-gray-500 mt-1">
            {selectedUsers.size > 0
              ? `${selectedUsers.size} selected`
              : 'Choose who to message'}
          </Text>
        </View>
        <Pressable onPress={handleCancel} className="p-2 rounded-full active:bg-gray-100">
          <MaterialCommunityIcons name="close" size={24} color="#000" />
        </Pressable>
      </View>

      {/* Search Input */}
      <View className="flex-row items-center border-2 border-gray-200 rounded-xl px-4 py-3 bg-gray-50 mb-4">
        <MaterialCommunityIcons name="magnify" size={20} color="#6b7280" />
        <TextInput
          style={{ flex: 1, marginLeft: 12 }}
          value={search}
          onChangeText={setSearch}
          placeholder="Search users..."
          placeholderTextColor="#999"
          className="text-gray-900 text-base"
        />
        {search && (
          <Pressable onPress={() => setSearch('')}>
            <MaterialCommunityIcons name="close-circle" size={18} color="#9ca3af" />
          </Pressable>
        )}
      </View>
    </View>
  );

  return (
    <ScreenLayout header={header}>
      <View style={{ flex: 1 }}>
        {isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#007AFF" />
            <Text className="text-gray-500 mt-4">Loading users...</Text>
          </View>
        ) : users.length === 0 ? (
          <View className="flex-1 items-center justify-center py-12">
            <MaterialCommunityIcons name="account-outline" size={48} color="#d1d5db" />
            <Text className="text-gray-400 mt-4 font-medium">No users found</Text>
            {search && (
              <Text className="text-gray-400 text-sm mt-2">Try a different search term</Text>
            )}
          </View>
        ) : (
          <FlatList
            data={users}
            renderItem={renderUserItem}
            keyExtractor={keyExtractor}
            scrollEnabled={true}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ backgroundColor: '#fff' }}
          />
        )}

        {/* Sticky Footer */}
        <View className="border-t border-gray-200 bg-white px-4 py-4 gap-3">
          <Pressable
            onPress={handleNext}
            disabled={selectedUsers.size === 0}
            className={`rounded-xl py-4 flex-row items-center justify-center ${
              selectedUsers.size > 0
                ? 'bg-blue-500 active:bg-blue-600'
                : 'bg-blue-300'
            }`}
          >
            <Text className="text-white font-bold text-lg">
              Next ({selectedUsers.size})
            </Text>
          </Pressable>

          <Pressable
            onPress={handleCancel}
            className="rounded-xl py-4 flex-row items-center justify-center border-2 border-gray-300"
          >
            <Text className="text-gray-700 font-semibold text-lg">Cancel</Text>
          </Pressable>
        </View>
      </View>
    </ScreenLayout>
  );
}
