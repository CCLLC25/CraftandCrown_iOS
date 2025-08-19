import { motion } from 'framer-motion';
import { Share, X, ChevronUp } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';

const IOS_PROMPT_DISMISSED_KEY = 'ios_prompt_dismissed';

export function IosInstallBanner() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const isInStandaloneMode = (window.navigator as any).standalone;
    const isDismissed = sessionStorage.getItem(IOS_PROMPT_DISMISSED_KEY);
    
    // Show banner if: iOS device, not in standalone mode, not dismissed, and using Safari
    const isSafari = /Safari/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent);
    
    if (isIos && !isInStandaloneMode && !isDismissed && isSafari) {
      // Show after 3 seconds
      const timer = setTimeout(() => {
        setIsVisible(true);
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, []);

  const handleDismiss = () => {
    sessionStorage.setItem(IOS_PROMPT_DISMISSED_KEY, 'true');
    setIsVisible(false);
  };

  if (!isVisible) {
    return null;
  }

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[90%] max-w-md z-50"
    >
      <div className="bg-card border rounded-lg shadow-2xl p-4">
        <div className="flex items-start gap-3">
          <div className="bg-primary/10 text-primary p-2 rounded-full mt-1">
            <Share className="h-5 w-5" />
          </div>
          <div className="flex-1 space-y-2">
            <p className="font-semibold text-card-foreground">Add to Home Screen</p>
            <p className="text-sm text-muted-foreground">
              Install Craft & Crown app: tap <Share className="inline h-4 w-4 mx-1" /> then "Add to Home Screen"
            </p>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <span>Tap</span>
              <Share className="h-3 w-3" />
              <span>at the bottom</span>
              <ChevronUp className="h-3 w-3" />
              <span>then scroll and tap "Add to Home Screen"</span>
            </div>
          </div>
          <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={handleDismiss}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
