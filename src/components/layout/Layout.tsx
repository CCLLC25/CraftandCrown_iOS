import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { useIsMobile } from '@/hooks/use-mobile';

interface LayoutProps {
  children: React.ReactNode;
  title: string;
  currentPath: string;
  onNavigate: (path: string) => void;
}

export function Layout({ children, title, currentPath, onNavigate }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isMobile = useIsMobile();

    const sidebarX = sidebarOpen ? 0 : (isMobile ? -280 : 0);
  const sidebarWidth = isMobile ? '280px' : '256px';

  // Close sidebar when the route actually changes (mobile only)
  useEffect(() => {
    if (isMobile) {
      setSidebarOpen(false);
    }
  }, [currentPath, isMobile]);

  // Reset scroll position when route changes
  useEffect(() => {
    // Reset scroll to top on route change
    window.scrollTo(0, 0);
    document.body.scrollTop = 0;
    document.documentElement.scrollTop = 0;
    
    // Force a repaint to ensure scroll reset takes effect
    window.requestAnimationFrame(() => {
      window.scrollTo(0, 0);
    });
  }, [currentPath]);

  // Removed click outside handler - sidebar now only closes on navigation or close button

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile Overlay - REMOVED to prevent screen darkening */}
      {/* <AnimatePresence>
        {sidebarOpen && isMobile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-30 lg:hidden"
            // Removed onClick handler that was closing sidebar immediately
          />
        )}
      </AnimatePresence> */}

      {/* Sidebar */}
      {isMobile ? (
        // Simple mobile sidebar without animation
        <div
          className="fixed left-0 top-0 z-50 h-full w-[280px] bg-white/5 dark:bg-gray-900/5 backdrop-blur-sm border-r-2 border-white/30 dark:border-white/20 shadow-xl shadow-black/25 rounded-r-2xl"
          style={{
            left: sidebarOpen ? '0px' : '-280px',
            transition: 'left 0.3s ease-in-out'
          }}
        >
          <Sidebar
            onClose={() => setSidebarOpen(false)}
            currentPath={currentPath}
            onNavigate={onNavigate}
          />
        </div>
      ) : (
        // Desktop sidebar with animation
        <motion.aside
          className="fixed left-0 top-0 z-50 h-full w-[280px] bg-white/5 dark:bg-gray-900/5 backdrop-blur-sm border-r-2 border-white/30 dark:border-white/20 shadow-xl shadow-black/25 rounded-r-2xl"
          initial={{ x: -280 }}
          animate={{ x: sidebarOpen ? 0 : -280 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        >
          <Sidebar
            onClose={() => setSidebarOpen(false)}
            currentPath={currentPath}
            onNavigate={onNavigate}
          />
        </motion.aside>
      )}
      
      {/* Main Content */}
      <motion.div
        initial={false}
        animate={{ 
          paddingLeft: isMobile ? 0 : '256px'
        }}
        transition={{ 
          type: "spring", 
          stiffness: 300, 
          damping: 30 
        }}
        className="min-h-screen"
        style={{
          transform: 'translateZ(0)' // Force hardware acceleration on mobile
        }}
      >
        <Header
          title={title}
          onNavigate={onNavigate}
          onMenuClick={() => setSidebarOpen(true)}
        />
        
        <main className="flex-1">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {children}
          </motion.div>
        </main>
      </motion.div>
    </div>
  );
}
