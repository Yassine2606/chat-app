import { useState, useCallback, useRef } from 'react';

/**
 * Custom hook for managing the chat input composer state.
 * Handles expanded/collapsed state, input text, and loading state.
 * 
 * CRITICAL: Separates text state from submission state to prevent
 * TextInput unmount/blur during message send.
 */
export function useComposerState() {
  const [isExpanded, setIsExpanded] = useState(true);
  const [text, setText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // Track pending text to clear AFTER sending completes
  const pendingClearRef = useRef(false);

  const expand = useCallback(() => {
    setIsExpanded(false);
  }, []);

  const collapse = useCallback(() => {
    setIsExpanded(true);
  }, []);

  const toggleExpanded = useCallback(() => {
    setIsExpanded((prev) => !prev);
  }, []);

  const clearText = useCallback(() => {
    setText('');
  }, []);

  const canSend = text.trim().length > 0 && !isLoading;

  return {
    isExpanded,
    text,
    isLoading,
    expand,
    collapse,
    toggleExpanded,
    setText,
    clearText,
    setIsLoading,
    canSend,
    pendingClearRef,
  };
}
