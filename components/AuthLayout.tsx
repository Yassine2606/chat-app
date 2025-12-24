import React, { ReactNode } from 'react';
import { View, ScrollView, StatusBar, StatusBarStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

interface AuthLayoutProps {
  children: ReactNode;
  statusBarStyle?: StatusBarStyle;
  statusBarBackground?: string;
}

/**
 * Auth screen layout component with proper keyboard and safe area handling
 * Optimized for login/register screens with forms
 * Uses KeyboardAvoidingView for smooth keyboard animations
 * Uses SafeAreaView for proper insets on notched devices
 */
export function AuthLayout({
  children,
  statusBarStyle = 'dark-content',
  statusBarBackground = '#fff',
}: AuthLayoutProps) {
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={0} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <StatusBar barStyle={statusBarStyle} backgroundColor={statusBarBackground} />

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
          scrollEnabled={true}
          showsVerticalScrollIndicator={false}
          keyboardDismissMode="interactive"
        >
          <View style={{ flex: 1 }} className="bg-white">
            {children}
          </View>
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}
