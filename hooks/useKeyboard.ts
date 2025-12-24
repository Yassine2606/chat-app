import { useEffect, useRef } from 'react';
import { Keyboard } from 'react-native';
import { useKeyboardHandler } from 'react-native-keyboard-controller';

/**
 * Hook to handle keyboard events with react-native-keyboard-controller
 * Provides smooth keyboard handling and animation coordination
 */
export function useKeyboardAnimation() {
  const heightRef = useRef(0);

  useKeyboardHandler(
    {
      onStart: (e) => {
        heightRef.current = e.height;
      },
      onMove: (e) => {
        heightRef.current = e.height;
      },
      onEnd: (e) => {
        heightRef.current = e.height;
      },
    },
    [heightRef]
  );

  return heightRef;
}

/**
 * Hook to dismiss keyboard when component unmounts
 * Use this for screens where you want keyboard dismissed on exit
 * Do NOT use on chat/input screens where keyboard should persist
 */
export function useDismissKeyboardOnUnmount() {
  useEffect(() => {
    return () => {
      Keyboard.dismiss();
    };
  }, []);
}

/**
 * Hook to dismiss keyboard when navigating away from screen
 * This dismisses keyboard on unmount (screen blur)
 * Do NOT use on chat/input screens where keyboard should persist during session
 */
export function useKeyboardDismissOnBack() {
  useEffect(() => {
    return () => {
      Keyboard.dismiss();
    };
  }, []);
}
