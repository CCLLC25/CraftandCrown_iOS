import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { setupResizeObserverErrorHandler } from './lib/resize-observer-fix';
import { checkForPWAUpdate, refreshPWAIcons } from './lib/pwa-update';

// Initialize ResizeObserver error handler
setupResizeObserverErrorHandler();

// Initialize PWA update checking
checkForPWAUpdate();

// Force icon refresh on load (for new icon)
refreshPWAIcons();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
