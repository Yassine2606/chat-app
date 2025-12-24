import { useRef, useEffect } from 'react';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  Easing,
} from 'react-native-reanimated';

/**
 * Custom hook for animating messages entering the list.
 * Uses a subtle spring animation for smooth entry.
 */
export function useMessageAnimation() {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(20);
  const scale = useSharedValue(0.95);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const triggerAnimation = () => {
    opacity.value = withSpring(1, {
      damping: 12,
      mass: 1,
      overshootClamping: true,
    });

    translateY.value = withSpring(0, {
      damping: 12,
      mass: 1,
      overshootClamping: true,
    });

    scale.value = withSpring(1, {
      damping: 12,
      mass: 1,
      overshootClamping: true,
    });
  };

  return {
    animatedStyle,
    triggerAnimation,
  };
}
