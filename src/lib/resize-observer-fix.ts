// Fix for ResizeObserver loop completed with undelivered notifications
// This is a common issue with Radix UI and Framer Motion components

let resizeObserverLoopErrRe = /^[^(ResizeObserver loop limit exceeded)]/;

const resizeObserverLoopErrHandler = (e: ErrorEvent) => {
  if (resizeObserverLoopErrRe.test(e.message || e.error?.message)) {
    e.stopImmediatePropagation();
    e.stopPropagation();
    e.preventDefault();
  }
};

export const setupResizeObserverErrorHandler = () => {
  window.addEventListener('error', resizeObserverLoopErrHandler);
  
  // Also handle unhandled promise rejections
  window.addEventListener('unhandledrejection', (e) => {
    if (e.reason?.message?.includes('ResizeObserver loop')) {
      e.preventDefault();
    }
  });
};

export const cleanupResizeObserverErrorHandler = () => {
  window.removeEventListener('error', resizeObserverLoopErrHandler);
};
