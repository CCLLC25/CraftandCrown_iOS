import { motion } from 'framer-motion';
import { 
  Home, 
  FolderOpen, 
  Calendar, 
  MessageSquare, 
  Video,
  FileText,
  DollarSign,
  Settings,
  X,
  Phone,
  Mail,
  Globe,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  currentPath: string;
  onNavigate: (path: string) => void;
}

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: Home },
  { name: 'Projects', href: '/projects', icon: FolderOpen },
  { name: 'Messages', href: '/messages', icon: MessageSquare },
  { name: 'Schedule', href: '/meetings', icon: Calendar },
  { name: 'Estimates', href: '/estimates', icon: FileText },
  { name: 'Invoices', href: '/invoices', icon: DollarSign },
];

const adminNavigation = [
  { name: 'Admin Panel', href: '/admin', icon: Settings },
];

export function Sidebar({ isOpen, onClose, currentPath, onNavigate }: SidebarProps) {
  const { user, isAdmin } = useAuth();

  const allNavigation = [...navigation, ...(isAdmin ? adminNavigation : [])];

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchEnd={onClose}
          style={{ touchAction: 'none' }}
        />
      )}

      {/* Sidebar */}
      <motion.aside
        className={cn(
          'fixed top-0 left-0 z-50 h-full w-64 bg-card border-r lg:translate-x-0 lg:static lg:inset-0',
          'lg:transform-none' // Prevent transform conflicts on desktop
        )}
        initial={false} // Disable initial animation to prevent conflicts
        animate={{
          x: isOpen ? 0 : -256,
          transition: { duration: 0.3, ease: 'easeInOut' }
        }}
        style={{
          touchAction: 'pan-y', // Allow vertical scrolling but prevent horizontal pan
          WebkitTouchCallout: 'none', // Disable callout on iOS
          WebkitUserSelect: 'none', // Disable text selection on iOS
          userSelect: 'none'
        }}
        onTouchStart={(e) => e.stopPropagation()}
      >
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="flex h-16 items-center justify-between px-6 border-b">
            <div className="flex items-center gap-3">
              <motion.div
                whileHover={{
                  scale: 1.1,
                  rotate: 3,
                  y: -3,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 260,
                  damping: 20
                }}
                className="flex-shrink-0"
              >
                <img src="https://i.imgur.com/r1102ya.png" alt="Craft & Crown Logo" className="h-12 w-auto max-w-[140px]" />
              </motion.div>
              <div className="flex-1 min-w-0">
                <h2 className="text-base sm:text-lg font-semibold whitespace-nowrap">Craft & Crown</h2>
                <p className="text-xs text-muted-foreground whitespace-nowrap">Premium Contracting</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="lg:hidden touch-manipulation"
              style={{ touchAction: 'manipulation' }}
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 p-4">
            {allNavigation.map((item) => {
              const isActive = currentPath.startsWith(item.href);
              return (
                <motion.div
                  key={item.name}
                  whileHover={{ x: 4 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Button
                    variant={isActive ? 'default' : 'ghost'}
                    className={cn(
                      'w-full justify-start gap-3 h-12 touch-manipulation',
                      isActive && 'bg-primary text-primary-foreground shadow-sm'
                    )}
                    onClick={() => {
                      onNavigate(item.href);
                      onClose();
                    }}
                    onTouchStart={(e) => e.stopPropagation()}
                    style={{ touchAction: 'manipulation' }}
                  >
                    <item.icon className="h-5 w-5" />
                    {item.name}
                  </Button>
                </motion.div>
              );
            })}
          </nav>

          {/* Footer Section */}
          <div className="p-4 border-t mt-auto space-y-4">
            {/* Support Section */}
            <div className="space-y-1">
              <h4 className="px-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Support</h4>
              <a href="tel:704-654-5883" className="flex items-center gap-3 p-2 rounded-md text-sm hover:bg-muted transition-colors">
                <Phone className="h-4 w-4" />
                <span>704-654-5883</span>
              </a>
              <a href="mailto:craftandcrownllc@gmail.com" className="flex items-center gap-3 p-2 rounded-md text-sm hover:bg-muted transition-colors">
                <Mail className="h-4 w-4" />
                <span>craftandcrownllc@gmail.com</span>
              </a>
              <a href="https://craftandcrownllc.com" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-2 rounded-md text-sm hover:bg-muted transition-colors">
                <Globe className="h-4 w-4" />
                <span>craftandcrownllc.com</span>
              </a>
            </div>

            <Separator />

            {/* Premium Client Section */}
            {user && (
              <div className="p-3 rounded-lg bg-muted flex items-center gap-3">
                <Avatar className="h-9 w-9">
                  <AvatarImage src={user.avatar} alt={user.name} />
                  <AvatarFallback>{user.name?.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-semibold">{user.name}</p>
                  <p className="text-xs text-muted-foreground">Premium Client</p>
                </div>
              </div>
            )}

            {/* Emergency Help Button */}
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button
                variant="destructive"
                className="w-full justify-start gap-3 h-12"
                onClick={() => {
                  onNavigate('/emergency');
                  onClose();
                }}
              >
                <Video className="h-5 w-5" />
                Emergency Help
              </Button>
            </motion.div>
          </div>
        </div>
      </motion.aside>
    </>
  );
}
