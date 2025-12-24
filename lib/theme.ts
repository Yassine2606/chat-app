import { useColorScheme } from 'nativewind';
import { useThemeStore } from './themeStore';

export const colors = {
  light: {
    bg: {
      primary: '#FFFFFF',
      secondary: '#F5F5F5',
      tertiary: '#E8E8E8',
    },
    text: {
      primary: '#000000',
      secondary: '#666666',
      tertiary: '#999999',
    },
    border: '#E0E0E0',
    accent: '#007AFF',
    success: '#34C759',
    error: '#FF3B30',
    warning: '#FF9500',
  },
  dark: {
    bg: {
      primary: '#000000',
      secondary: '#1A1A1A',
      tertiary: '#2A2A2A',
    },
    text: {
      primary: '#FFFFFF',
      secondary: '#B0B0B0',
      tertiary: '#808080',
    },
    border: '#333333',
    accent: '#0A84FF',
    success: '#32D74B',
    error: '#FF453A',
    warning: '#FF9500',
  },
};

export const useTheme = () => {
  const isDark = useThemeStore((state) => state.isDark);
  const { colorScheme } = useColorScheme();

  // Use Zustand store if set, otherwise fall back to system
  const shouldBeDark = isDark !== undefined ? isDark : colorScheme === 'dark';
  return shouldBeDark ? colors.dark : colors.light;
};
