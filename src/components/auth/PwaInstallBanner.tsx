import { motion } from 'framer-motion';
import { Download, X } from 'lucide-react';
import { usePwaInstall } from '@/hooks/use-pwa-install';
import { Button } from '@/components/ui/button';

export function PwaInstallBanner() {
  const { isPromptVisible, handleInstall, handleDismiss } = usePwaInstall();

  if (!isPromptVisible) {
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
      <div className="bg-card border rounded-lg shadow-2xl p-4 flex items-center gap-4">
        <div className="bg-primary/10 text-primary p-3 rounded-full">
          <Download className="h-6 w-6" />
        </div>
        <div className="flex-1">
          <p className="font-semibold text-card-foreground">Get the Full Experience</p>
          <p className="text-sm text-muted-foreground">Add Craft & Crown to your home screen.</p>
        </div>
        <Button size="sm" onClick={handleInstall}>
          Install
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleDismiss}>
          <X className="h-4 w-4" />
        </Button>
      </div>
    </motion.div>
  );
}
