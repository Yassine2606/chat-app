import React, { ReactNode } from 'react';
import { View, StatusBar, StatusBarStyle, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useTheme } from '@/lib/theme';

interface ScreenLayoutProps {
  children: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  statusBarStyle?: StatusBarStyle;
  statusBarBackground?: string;
  className?: string;
  avoidKeyboard?: boolean;
}

/**
 * Reusable screen layout component with proper safe area and keyboard handling
 * Uses react-native-safe-area-context for platform-aware insets
 * Uses react-native-keyboard-controller's KeyboardAvoidingView for smooth keyboard animations
 * Supports both light and dark themes automatically
 * 
 * For screens with keyboard input (like chat):
 * - Pass avoidKeyboard=true to enable keyboard avoidance
 * - Keyboard behavior (dismiss on MessageList tap) is handled at component level
 *
 * @param avoidKeyboard - Enable KeyboardAvoidingView (set to true for screens with input)
 */
export function ScreenLayout({
  children,
  header,
  footer,
  statusBarStyle,
  statusBarBackground,
  className = '',
  avoidKeyboard = false,
}: ScreenLayoutProps) {
  const theme = useTheme();
  
  // Auto-detect status bar style based on theme if not provided
  const finalStatusBarStyle = statusBarStyle || (theme.bg.primary === '#000000' ? 'light-content' : 'dark-content');
  const finalStatusBarBackground = statusBarBackground || theme.bg.primary;

  const layout = (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.bg.primary }}
      edges={['top', 'left', 'right']}
    >
      <StatusBar
        barStyle={finalStatusBarStyle as StatusBarStyle}
        backgroundColor={finalStatusBarBackground}
      />

      <View style={{ flex: 1, backgroundColor: theme.bg.primary }} className={className}>
        {header && (
          <View
            style={{
              borderBottomColor: theme.border,
              backgroundColor: theme.bg.primary,
              borderBottomWidth: 1,
            }}
          >
            {header}
          </View>
        )}

        <View style={{ flex: 1 }}>
          {children}
        </View>

        {footer && (
          <SafeAreaView
            style={{
              borderTopColor: theme.border,
              backgroundColor: theme.bg.primary,
              borderTopWidth: 1,
            }}
            edges={['bottom', 'left', 'right']}
          >
            {footer}
          </SafeAreaView>
        )}
      </View>
    </SafeAreaView>
  );

  if (avoidKeyboard) {
    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
        style={{ flex: 1 }}
      >
        {layout}
      </KeyboardAvoidingView>
    );
  }

  return layout;
}
