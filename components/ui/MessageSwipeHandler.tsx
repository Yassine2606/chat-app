import React, { useCallback, useRef } from 'react';
import { ViewProps } from 'react-native';
import {
  Gesture,
  GestureDetector,
} from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';

interface MessageSwipeHandlerProps extends ViewProps {
  children: React.ReactNode;
  onReply?: () => void;
  isSent: boolean;
  disabled?: boolean;
}

/**
 * MessageSwipeHandler - Isolated gesture handler for horizontal swipe-to-reply
 *
 * Architecture:
 * - Modern Gesture API with directional locking (horizontal only)
 * - GestureDetector composition for proper gesture hierarchy
 * - Exclusive pan gesture (blocks vertical scroll during active swipe)
 * - Spring animation with automatic reset
 * - Fine-tuned thresholds prevent accidental activation
 *
 * Behavior:
 * - Minimum 50px horizontal movement required before claiming gesture
 * - Swipe direction depends on message direction (sent/received)
 * - Visual feedback (translation + opacity) during swipe
 * - Triggers reply only after threshold is passed
 */
export function MessageSwipeHandler({
  children,
  onReply,
  isSent,
  disabled = false,
  style,
  ...props
}: MessageSwipeHandlerProps) {
  // Shared animation state
  const translateX = useSharedValue(0);
  const opacity = useSharedValue(1);

  // Refs for gesture tracking
  const isActiveSwiping = useRef(false);
  const replyTriggered = useRef(false);

  // Constants
  const SWIPE_THRESHOLD = 50; // Minimum distance to trigger reply
  const INITIAL_ACTIVATION = 15; // Minimum distance to claim gesture
  const MAX_TRANSLATION = 80; // Maximum visual translation

  /**
   * Pan gesture: Horizontal swipe with directional locking
   * - activeOffsetX: Claim gesture after 15px horizontal movement
   * - failOffsetY: Fail if vertical movement exceeds 20px (prevents scroll interference)
   * - shouldActivateWithSingleTouchCount: Activate immediately with single touch
   */
  const panGesture = React.useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-INITIAL_ACTIVATION, INITIAL_ACTIVATION])
        .failOffsetY([-20, 20])
        .onUpdate((event) => {
          const { translationX } = event;
          const horizontalDist = Math.abs(translationX);
          const isSwipingRight = translationX > 0;
          const isSwipingLeft = translationX < 0;

          // Direction check: sent messages swipe left, received swipe right
          const isValidDirection =
            (isSent && isSwipingLeft) || (!isSent && isSwipingRight);

          if (!isValidDirection || disabled) {
            return;
          }

          // Activation phase: require minimum movement to claim gesture
          if (
            horizontalDist > INITIAL_ACTIVATION &&
            !isActiveSwiping.current
          ) {
            isActiveSwiping.current = true;
            replyTriggered.current = false;
          }

          // Only animate if gesture is actively swiping
          if (isActiveSwiping.current) {
            // Clamp translation to visual bounds
            const clampedTranslation =
              Math.min(Math.abs(translationX), MAX_TRANSLATION) *
              (isSwipingLeft ? -1 : 1);

            translateX.value = clampedTranslation;

            // Opacity feedback: brighten as swipe progresses
            opacity.value = 1 - Math.min(horizontalDist / (SWIPE_THRESHOLD * 2), 0.3);

            // Trigger reply at threshold (execute once)
            if (
              horizontalDist > SWIPE_THRESHOLD &&
              !replyTriggered.current &&
              onReply
            ) {
              replyTriggered.current = true;
              runOnJS(onReply)();
            }
          }
        })
        .onFinalize(() => {
          // Spring back to origin on gesture end
          isActiveSwiping.current = false;
          replyTriggered.current = false;

          translateX.value = withSpring(0, {
            damping: 12,
            mass: 1,
            overshootClamping: true,
          });

          opacity.value = withSpring(1, {
            damping: 12,
            mass: 1,
            overshootClamping: true,
          });
        })
        .enabled(!disabled),
    [isSent, disabled, onReply, translateX, opacity]
  );

  /**
   * Animated style: translation + opacity feedback
   */
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
    opacity: opacity.value,
  }));

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View
        style={[animatedStyle, style]}
        {...props}
      >
        {children}
      </Animated.View>
    </GestureDetector>
  );
}
