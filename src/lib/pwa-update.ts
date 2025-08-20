// Utility to force PWA updates and clear icon cache

export const forcePWAUpdate = () => {
  // Force service worker update
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      registrations.forEach((registration) => {
        registration.update();
      });
    });
  }

  // Clear manifest cache
  if ('caches' in window) {
    caches.keys().then((cacheNames) => {
      cacheNames.forEach((cacheName) => {
        if (cacheName.includes('manifest') || cacheName.includes('workbox')) {
          caches.delete(cacheName);
        }
      });
    });
  }
};

export const checkForPWAUpdate = () => {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // Service worker changed, reload to get new assets
      window.location.reload();
    });
  }
};

// Force icon cache clear by toggling manifest link
export const refreshPWAIcons = () => {
  const manifestLink = document.querySelector('link[rel="manifest"]') as HTMLLinkElement;
  if (manifestLink) {
    const href = manifestLink.href;
    manifestLink.href = '';
    setTimeout(() => {
      manifestLink.href = href.includes('?') 
        ? `${href}&t=${Date.now()}` 
        : `${href}?t=${Date.now()}`;
    }, 100);
  }
};
