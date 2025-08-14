import { useState, useEffect } from 'react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

const PWA_PROMPT_DISMISSED_KEY = 'pwa_prompt_dismissed';

export function usePwaInstall() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isPromptVisible, setIsPromptVisible] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      const dismissed = sessionStorage.getItem(PWA_PROMPT_DISMISSED_KEY);
      if (!dismissed) {
        setInstallPrompt(event as BeforeInstallPromptEvent);
        setIsPromptVisible(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    
    if (outcome === 'accepted') {
      console.log('User accepted the PWA installation');
    } else {
      console.log('User dismissed the PWA installation');
    }
    
    setIsPromptVisible(false);
    setInstallPrompt(null);
  };

  const handleDismiss = () => {
    sessionStorage.setItem(PWA_PROMPT_DISMISSED_KEY, 'true');
    setIsPromptVisible(false);
  };

  return { isPromptVisible, handleInstall, handleDismiss };
}
