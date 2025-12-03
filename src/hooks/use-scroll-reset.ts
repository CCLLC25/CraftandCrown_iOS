import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export function useScrollReset() {
  const location = useLocation();

  useEffect(() => {
    // Reset scroll position to top on route change
    window.scrollTo(0, 0);
    
    // Also reset any scrollable containers
    const scrollableElements = document.querySelectorAll('.overflow-y-auto, .overflow-y-scroll');
    scrollableElements.forEach(element => {
      if (element instanceof HTMLElement) {
        element.scrollTop = 0;
      }
    });

    // For mobile PWA, ensure body scroll is reset
    if (document.body) {
      document.body.scrollTop = 0;
      document.documentElement.scrollTop = 0;
    }

    // Force a repaint to ensure scroll reset takes effect
    window.requestAnimationFrame(() => {
      window.scrollTo(0, 0);
    });
  }, [location.pathname]);

  // Additional function to manually reset scroll
  const resetScroll = () => {
    window.scrollTo(0, 0);
    document.body.scrollTop = 0;
    document.documentElement.scrollTop = 0;
  };

  return { resetScroll };
}

