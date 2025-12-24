import React, { useRef, useCallback, useMemo } from 'react';
import {
  View,
  TextInput,
  Pressable,
  Text,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated';
import type { Message } from '@/models';
import { useComposerState } from '@/hooks/useComposerState';

interface ChatInputProps {
  onSendMessage: (text: string) => Promise<void>;
  onSendImage: (imageUri: string) => Promise<void>;
  onSendAudio?: (audioUri: string, duration: number) => Promise<void>;
  replyTo?: Message;
  onCancelReply?: () => void;
}

export function ChatInput({
  onSendMessage,
  onSendImage,
  onSendAudio,
  replyTo,
  onCancelReply,
}: ChatInputProps) {
  const textInputRef = useRef<TextInput>(null);
  const { isExpanded, text, isLoading, expand, collapse, setText, clearText, setIsLoading, canSend } = useComposerState();

  /**
   * Animated styles for the left section
   * Shows chevron when collapsed, fades to media buttons when expanded
   * Uses pixel values for proper animation with Reanimated
   */
  const leftSectionAnimatedStyle = useAnimatedStyle(() => ({
    opacity: withTiming(1, {
      duration: 200,
      easing: Easing.ease,
    }),
    width: withTiming(isExpanded ? 110 : 40, {
      duration: 200,
      easing: Easing.ease,
    }),
  }));

  /**
   * Send text message - keyboard stays open
   * CRITICAL FIX: 
   * - Do NOT clear text until AFTER send completes
   * - Do NOT disable input during send (prevents blur)
   * - Keep focus throughout the entire operation
   */
  const handleSendMessage = useCallback(async () => {
    if (!canSend) return;

    const messageText = text.trim();
    setIsLoading(true);

    try {
      // Send message WITHOUT clearing text first
      // This prevents TextInput re-render that causes blur
      await onSendMessage(messageText);
      
      // Only after successful send, clear the text
      clearText();
    } catch (error) {
      // On error, text remains (user can retry or edit)
      console.error('Failed to send message:', error);
    } finally {
      setIsLoading(false);
      // Re-focus after state settles
      // Use setImmediate to ensure state updates complete first
      setImmediate(() => {
        textInputRef.current?.focus();
      });
    }
  }, [canSend, onSendMessage, text, clearText, setIsLoading]);

  /**
   * Pick image from library
   */
  const handlePickImage = useCallback(async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]) {
        setIsLoading(true);
        try {
          await onSendImage(result.assets[0].uri);
        } finally {
          setIsLoading(false);
        }
      }
    } catch (error) {
      console.error('Failed to pick image:', error);
    }
  }, [onSendImage, setIsLoading]);

  /**
   * Take photo with camera
   */
  const handleTakePhoto = useCallback(async () => {
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]) {
        setIsLoading(true);
        try {
          await onSendImage(result.assets[0].uri);
        } finally {
          setIsLoading(false);
        }
      }
    } catch (error) {
      console.error('Failed to take photo:', error);
    }
  }, [onSendImage, setIsLoading]);

  /**
   * Handle TextInput focus - expand composer
   */
  const handleTextInputFocus = useCallback(() => {
    expand();
  }, [expand]);

  /**
   * Handle collapse button press
   */
  const handleCollapsePress = useCallback(() => {
    collapse();
    // Dismiss keyboard when collapsing
    textInputRef.current?.blur();
  }, [collapse]);

  return (
    <>
      {/* Reply Preview Section */}
      {replyTo && (
        <ReplyPreviewSection message={replyTo} onCancel={onCancelReply} />
      )}

      {/* Input Composer Section - No padding, SafeAreaView handles bottom inset */}
      <View
        className="bg-white border-t border-gray-200 px-3 py-2"
        style={{ minHeight: 56 }}
      >
        {/* Composer Row: Left Section | Center Section | Right Section */}
        <View className="flex-row items-flex-end gap-2">
          {/* LEFT SECTION: Chevron (collapsed) or Media Buttons (expanded) */}
          <Animated.View style={[leftSectionAnimatedStyle, { overflow: 'hidden' }]}>
            {!isExpanded ? (
              // Chevron button - shown when composer is collapsed
              <IconButton
                icon="chevron-right"
                disabled={isLoading}
                onPress={handleCollapsePress}
                accessibilityLabel="Expand composer"
              />
            ) : (
              // Media buttons - shown when composer is expanded
              <View className="flex-row gap-1">
                {/* Camera Button */}
                <IconButton
                  icon="camera"
                  disabled={isLoading}
                  onPress={handleTakePhoto}
                  accessibilityLabel="Take photo"
                />

                {/* Gallery Button */}
                <IconButton
                  icon="image"
                  disabled={isLoading}
                  onPress={handlePickImage}
                  accessibilityLabel="Pick image"
                />

                {/* Voice Button */}
                <IconButton
                  icon="microphone"
                  disabled={isLoading}
                  onPress={() => {}}
                  accessibilityLabel="Send voice message"
                />
              </View>
            )}
          </Animated.View>

          {/* CENTER SECTION: Text Input - Expands to fill available space */}
          <View className="flex-1 bg-gray-100 rounded-3xl px-4 py-2.5">
            <TextInput
              ref={textInputRef}
              value={text}
              onChangeText={setText}
              onFocus={handleTextInputFocus}
              placeholder="Your message..."
              placeholderTextColor="#999"
              multiline
              maxLength={1000}
              autoFocus={false}
              editable={true}
              className="text-base leading-5"
            />
          </View>

          {/* RIGHT SECTION: Send Button or Loading Indicator */}
          {isLoading ? (
            <View className="p-2">
              <ActivityIndicator size="small" color="#007AFF" />
            </View>
          ) : (
            <IconButton
              icon="send"
              disabled={!canSend}
              onPress={handleSendMessage}
              accessibilityLabel={canSend ? 'Send message' : 'Send button disabled'}
            />
          )}
        </View>
      </View>
    </>
  );
}

const IconButton = React.memo(
  ({
    icon,
    disabled,
    onPress,
    accessibilityLabel,
  }: {
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    disabled?: boolean;
    onPress: () => void;
    accessibilityLabel?: string;
  }) => (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className={`rounded-lg p-2 ${disabled ? 'opacity-40' : 'opacity-100'}`}
      accessible={true}
      accessibilityLabel={accessibilityLabel || String(icon)}
      accessibilityRole="button"
    >
      <MaterialCommunityIcons
        name={icon}
        size={24}
        color="#007AFF"
      />
    </Pressable>
  )
);

/**
 * Reply preview section
 */
function ReplyPreviewSection({
  message,
  onCancel,
}: {
  message: Message;
  onCancel?: () => void;
}) {
  const replyPreview = message.replyTo
    ? `${message.replyTo.senderName}: ${message.replyTo.type === 'image' ? '[Image]' : message.replyTo.text || '[Message]'}`
    : `${message.senderName}: ${message.type === 'image' ? '[Image]' : message.text || '[Message]'}`;

  return (
    <View className="bg-gray-50 border-t border-b border-gray-200 px-4 py-2 flex-row items-center justify-between">
      <View className="flex-1">
        <Text className="text-xs font-semibold text-gray-600">Replying to</Text>
        <Text className="text-sm text-gray-700 mt-1" numberOfLines={2}>
          {replyPreview}
        </Text>
      </View>
      {onCancel && (
        <Pressable
          onPress={onCancel}
          className="p-2"
          accessible={true}
          accessibilityLabel="Cancel reply"
          accessibilityRole="button"
        >
          <MaterialCommunityIcons name="close" size={20} color="#666" />
        </Pressable>
      )}
    </View>
  );
}
