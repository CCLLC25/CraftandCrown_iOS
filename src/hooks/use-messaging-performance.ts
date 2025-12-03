import { useCallback, useRef, useEffect, useState } from 'react';

// Debounced search hook for better performance
export function useDebouncedSearch<T>(
  searchFunction: (query: string, items: T[]) => T[],
  delay: number = 300
) {
  const timeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
  
  const debouncedSearch = useCallback((query: string, items: T[]) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    return new Promise<T[]>((resolve) => {
      timeoutRef.current = setTimeout(() => {
        const results = searchFunction(query, items);
        resolve(results);
      }, delay);
    });
  }, [searchFunction, delay]);
  
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);
  
  return debouncedSearch;
}

// Virtual scrolling hook for large message lists
export function useVirtualScroll<T>(
  items: T[],
  itemHeight: number = 80,
  containerHeight: number = 600
) {
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 20 });
  const containerRef = useRef<HTMLDivElement>(null);
  
  const handleScroll = useCallback(() => {
    if (!containerRef.current) return;
    
    const scrollTop = containerRef.current.scrollTop;
    const start = Math.floor(scrollTop / itemHeight);
    const end = Math.min(start + Math.ceil(containerHeight / itemHeight) + 5, items.length);
    
    setVisibleRange({ start, end });
  }, [itemHeight, containerHeight, items.length]);
  
  const visibleItems = items.slice(visibleRange.start, visibleRange.end);
  const totalHeight = items.length * itemHeight;
  const offsetY = visibleRange.start * itemHeight;
  
  return {
    visibleItems,
    totalHeight,
    offsetY,
    containerRef,
    handleScroll,
  };
}

// Memory management hook for messages
export function useMessageMemory(projectId: string, maxMessages: number = 100) {
  const messagesRef = useRef<Map<string, any[]>>(new Map());
  
  const addMessages = useCallback((messages: any[]) => {
    const currentMessages = messagesRef.current.get(projectId) || [];
    const newMessages = [...currentMessages, ...messages];
    
    // Keep only the latest messages to prevent memory bloat
    if (newMessages.length > maxMessages) {
      newMessages.splice(0, newMessages.length - maxMessages);
    }
    
    messagesRef.current.set(projectId, newMessages);
  }, [projectId, maxMessages]);
  
  const getMessages = useCallback(() => {
    return messagesRef.current.get(projectId) || [];
  }, [projectId]);
  
  const clearMessages = useCallback(() => {
    messagesRef.current.delete(projectId);
  }, [projectId]);
  
  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearMessages();
    };
  }, [clearMessages]);
  
  return {
    addMessages,
    getMessages,
    clearMessages,
  };
}

// Typing indicator hook with performance optimization
export function useTypingIndicator(delay: number = 1000) {
  const [isTyping, setIsTyping] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
  
  const startTyping = useCallback(() => {
    setIsTyping(true);
    
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    timeoutRef.current = setTimeout(() => {
      setIsTyping(false);
    }, delay);
  }, [delay]);
  
  const stopTyping = useCallback(() => {
    setIsTyping(false);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  }, []);
  
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);
  
  return {
    isTyping,
    startTyping,
    stopTyping,
  };
}

// Message caching hook for better performance
export function useMessageCache() {
  const cacheRef = useRef<Map<string, { data: any; timestamp: number }>>(new Map());
  const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
  
  const getCachedMessage = useCallback((messageId: string) => {
    const cached = cacheRef.current.get(messageId);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }
    return null;
  }, []);
  
  const setCachedMessage = useCallback((messageId: string, data: any) => {
    cacheRef.current.set(messageId, {
      data,
      timestamp: Date.now(),
    });
  }, []);
  
  const clearExpiredCache = useCallback(() => {
    const now = Date.now();
    for (const [key, value] of cacheRef.current.entries()) {
      if (now - value.timestamp > CACHE_DURATION) {
        cacheRef.current.delete(key);
      }
    }
  }, []);
  
  // Cleanup expired cache every minute
  useEffect(() => {
    const interval = setInterval(clearExpiredCache, 60 * 1000);
    return () => clearInterval(interval);
  }, [clearExpiredCache]);
  
  return {
    getCachedMessage,
    setCachedMessage,
    clearExpiredCache,
  };
}
