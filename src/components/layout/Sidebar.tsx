import { motion } from 'framer-motion';
import { useMemo, useState, useEffect } from 'react';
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
  ChevronRight,
  User,
  Shield,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { useIsMobile } from '@/hooks/use-mobile';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  currentPath: string;
  onNavigate: (path: string) => void;
}

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: Home, description: 'Overview & analytics' },
  { name: 'Projects', href: '/projects', icon: FolderOpen, description: 'Manage your projects' },
  { name: 'Messages', href: '/messages', icon: MessageSquare, description: 'Project communications' },
  { name: 'Schedule', href: '/meetings', icon: Calendar, description: 'Meetings & appointments' },
  { name: 'Estimates', href: '/estimates', icon: FileText, description: 'Project estimates' },
  { name: 'Invoices', href: '/invoices', icon: DollarSign, description: 'Payment tracking' },
];

const adminNavigation = [
  { name: 'Admin Panel', href: '/admin', icon: Settings, description: 'System administration' },
];

export function Sidebar({ onClose, currentPath, onNavigate }: Omit<SidebarProps, 'isOpen'>) {
  const { user, isAdmin, loading } = useAuth();
  const isMobile = useIsMobile();
  const [userImage, setUserImage] = useState<string | null>(null);

  // Load user image from localStorage on mount (same as header)
  useEffect(() => {
    const savedImage = localStorage.getItem('userProfileImage');
    if (savedImage) {
      setUserImage(savedImage);
    }

    // Listen for image updates from Header
    const handleImageUpdate = (event: CustomEvent) => {
      setUserImage(event.detail);
    };

    window.addEventListener('userImageUpdated', handleImageUpdate as EventListener);

    return () => {
      window.removeEventListener('userImageUpdated', handleImageUpdate as EventListener);
    };
  }, []);


  const allNavigation = useMemo(() => 
    [...navigation, ...(isAdmin ? adminNavigation : [])], 
    [isAdmin]
  );

  return (
    <aside
      id="sidebar"
      className="h-full w-full bg-black/4 backdrop-blur-sm border-r-2 border-white/30 dark:border-white/20 shadow-xl shadow-black/25 rounded-r-2xl"
      style={{
        touchAction: 'pan-y', // Allow vertical scrolling but prevent horizontal pan
        WebkitTouchCallout: 'none', // Disable callout on iOS
        WebkitUserSelect: 'none', // Disable text selection on iOS
        userSelect: 'none'
      }}
    >
      <div className="flex h-full flex-col overflow-hidden rounded-r-2xl bg-black/3 backdrop-blur-sm">
        {/* Header */}
        <div className="flex-shrink-0 flex h-16 items-center justify-between px-6 border-b border-white/30 dark:border-white/20 rounded-tr-2xl bg-black/5 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <motion.div
              whileHover={{ 
                scale: 1.05,
                y: -3,
              }}
              transition={{
                type: 'spring',
                stiffness: 260,
                damping: 20
              }}
              className="flex-shrink-0"
            >
              <img 
                src="https://i.imgur.com/LmARmyL.png" 
                alt="Craft & Crown Logo" 
                className="h-12 w-auto max-w-[140px] object-contain" 
                style={{ backgroundColor: 'transparent' }}
              />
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

        {/* Navigation - Scrollable */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden p-2 space-y-0 sidebar-scrollbar bg-black/5 backdrop-blur-sm">
          {allNavigation.map((item, index) => {
            const isActive = currentPath.startsWith(item.href);
            return (
              <motion.div
                key={item.name}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.98 }}
              >
                <Button
                  variant="ghost"
                  className={cn(
                    'w-full justify-start gap-3 h-[43px] touch-manipulation group',
                    isActive && 'bg-[#5fc0f6] text-white shadow-sm'
                  )}
                  onClick={() => {
                    onNavigate(item.href);
                    if (isMobile) onClose();
                  }}
                  onTouchStart={(e) => e.stopPropagation()}
                  style={{ touchAction: 'manipulation' }}
                >
                  <div className={cn(
                    "p-1.5 rounded-md transition-all duration-200 group-hover:scale-110",
                    isActive 
                      ? "bg-white/20 text-white shadow-md" 
                      : "bg-gray-100/50 text-gray-600 group-hover:bg-gray-200/70 group-hover:text-gray-800 shadow-sm"
                  )}>
                    <item.icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <div className="font-medium">{item.name}</div>
                    {!isMobile && (
                      <div className="text-xs opacity-70 truncate">{item.description}</div>
                    )}
                  </div>
                  {isActive && (
                    <ChevronRight className="h-4 w-4 ml-auto" />
                  )}
                </Button>
              </motion.div>
            );
          })}
        </nav>

        {/* Footer Section - Fixed at bottom */}
        <div className="flex-shrink-0 p-3 border-t border-white/30 dark:border-white/20 space-y-3 rounded-br-2xl bg-black/5 backdrop-blur-sm">
          {/* Support Section */}
          <div className="p-3 rounded-lg bg-gradient-to-br from-white/5 to-white/3 backdrop-blur-sm border border-white/20 shadow-sm space-y-0.5">
            <h4 className="px-2 text-xs font-bold text-black uppercase tracking-wider">Support & Contact</h4>
            <motion.a 
              href="tel:704-654-5883" 
              className="flex items-center gap-3 p-1.5 rounded-lg text-sm hover:bg-white/10 transition-all duration-200 hover:scale-[1.02] group"
              whileHover={{ x: 4 }}
              whileTap={{ scale: 0.98 }}
            >
              <div className="p-1 rounded-md bg-blue-500/20 group-hover:bg-blue-500/30 transition-all duration-200 group-hover:scale-110 shadow-sm group-hover:shadow-md">
                <Phone className="h-4 w-4 text-blue-500" />
              </div>
              <span className="text-black group-hover:text-black/80 transition-colors">704-654-5883</span>
            </motion.a>
            <motion.a 
              href="mailto:craftandcrownllc@gmail.com" 
              className="flex items-center gap-3 p-1.5 rounded-lg text-sm hover:bg-white/10 transition-all duration-200 hover:scale-[1.02] group"
              whileHover={{ x: 4 }}
              whileTap={{ scale: 0.98 }}
            >
              <div className="p-1 rounded-md bg-green-500/20 group-hover:bg-green-500/30 transition-all duration-200 group-hover:scale-110 shadow-sm group-hover:shadow-md">
                <Mail className="h-4 w-4 text-green-500" />
              </div>
              <span className="text-black group-hover:text-black/80 transition-colors">craftandcrownllc@gmail.com</span>
            </motion.a>
            <motion.a 
              href="https://craftandcrownllc.com" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="flex items-center gap-3 p-1.5 rounded-lg text-sm hover:bg-white/10 transition-all duration-200 hover:scale-[1.02] group"
              whileHover={{ x: 4 }}
              whileTap={{ scale: 0.98 }}
            >
              <div className="p-1 rounded-md bg-purple-500/20 group-hover:bg-purple-500/30 transition-all duration-200 group-hover:scale-110 shadow-sm group-hover:shadow-md">
                <Globe className="h-4 w-4 text-purple-500" />
              </div>
              <span className="text-black group-hover:text-black/80 transition-colors">craftandcrownllc.com</span>
            </motion.a>
          </div>

          <Separator />

          {/* Premium Client Section */}
          {user && (
            <motion.div 
              className="p-4 rounded-xl bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-sm border border-white/20 shadow-lg"
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.98 }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 300, damping: 25 }}
            >
              <div className="flex items-center gap-3 mb-3">
                <Avatar className="h-12 w-12 ring-2 ring-white/30 shadow-lg">
                  <AvatarImage src={userImage || "https://i.imgur.com/OSTbBeP.png"} alt={user.name} />
                  <AvatarFallback className="bg-gradient-to-br from-[#5fc0f6] to-[#3b82f6] text-white font-semibold text-lg">
                    {userImage ? (
                      <img 
                        src={userImage} 
                        alt={user.name} 
                        className="w-12 h-12 object-cover rounded-full"
                      />
                    ) : (
                      user.name ? user.name.split(' ').map(n => n[0]).join('') : 'U'
                    )}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-black truncate leading-tight">
                    {user.name || user.email || 'User'}
                  </p>
                  <p className="text-xs text-black/70 truncate">
                    {user.email || 'Premium Member'}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center justify-between">
                <Badge 
                  variant="secondary" 
                  className="text-xs font-medium bg-white/20 text-black border border-white/30 hover:bg-white/30 transition-colors"
                >
                  {isAdmin ? (
                    <>
                      <Shield className="h-3 w-3 mr-1.5 text-yellow-400" />
                      Admin Access
                    </>
                  ) : (
                    <>
                      <User className="h-3 w-3 mr-1.5 text-blue-400" />
                      Premium Client
                    </>
                  )}
                </Badge>
                
                <motion.div
                  className="w-2 h-2 rounded-full bg-green-400 shadow-lg"
                  animate={{ 
                    scale: [1, 1.2, 1],
                    opacity: [0.7, 1, 0.7]
                  }}
                  transition={{ 
                    duration: 2, 
                    repeat: Infinity, 
                    ease: "easeInOut" 
                  }}
                />
              </div>
            </motion.div>
          )}

          {/* Emergency Dashboard Button - Admin Only */}
          {!loading && isAdmin && (
            <motion.div 
              whileHover={{ scale: 1.02 }} 
              whileTap={{ scale: 0.98 }}
              className="relative"
            >
              <Button
                variant="destructive"
                className="w-full justify-start gap-3 h-12"
                onClick={() => {
                  onNavigate('/emergency');
                  if (isMobile) {
                    // Small delay to ensure button is visible before closing
                    setTimeout(() => onClose(), 100);
                  }
                }}
              >
                <Video className="h-5 w-5" />
                Emergency Dashboard
              </Button>
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse" />
            </motion.div>
          )}

          {/* Mobile-only close button */}
          {isMobile && (
            <Button
              variant="outline"
              className="w-full"
              onClick={onClose}
            >
              Close Menu
            </Button>
          )}
        </div>
      </div>
    </aside>
  );
}
