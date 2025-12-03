import { Bell, Menu, Moon, Sun, MessageSquare, Video, Globe, LogOut, Upload } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { NotificationsDialog } from '@/components/notifications/NotificationsDialog';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { getSafeAvatarSrc, getUserInitials } from '@/lib/utils';

import { supabase } from '@/lib/supabase';

interface HeaderProps {
  title: string;
  onNavigate?: (path: string) => void;
  onMenuClick?: () => void;
}

export function Header({ title, onNavigate, onMenuClick }: HeaderProps) {
  const { user, isAdmin, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [notificationsDialogOpen, setNotificationsDialogOpen] = useState(false);
  const [notifications, setNotifications] = useState(0);
  const [messageCount, setMessageCount] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [userImage, setUserImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      const h = document.querySelector('header');
      if (h) {
        if (window.scrollY > 2) {
          // APPLY USER'S PREFERRED GLASS EFFECT WITH ENHANCED BOTTOM EDGES
          h.classList.remove('bg-[#5fc0f6]/40','dark:bg-[#5fc0f6]/40','backdrop-blur-0','shadow-lg','shadow-black/25','rounded-b-2xl','border-b-2','border-black/10');
          h.classList.add(
            'bg-gradient-to-r', 'from-white/10', 'via-[#5fc0f6]/5', 'to-white/10',  // Gradient background
            'backdrop-blur-[2px]',                                                  // 2px blur for glass effect
            'border-t', 'border-white/30', 'border-b', 'border-black/10',            // Top and bottom borders
            'shadow-lg', 'shadow-black/25',                                          // Enhanced shadow
            'shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)]',                      // Inset white highlight
            'rounded-b-2xl',                                                        // Rounded bottom edges
            'border-b-2'                                                            // Slightly thicker bottom border
          );
        } else {
          // Reset to enhanced default styling (not the original basic styling)
          h.classList.remove(
            'bg-gradient-to-r', 'from-white/10', 'via-[#5fc0f6]/5', 'to-white/10',
            'backdrop-blur-[2px]',
            'border-t', 'border-white/30', 'border-b', 'border-black/10',
            'shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)]'
          );
          h.classList.add('bg-[#5fc0f6]/40','dark:bg-[#5fc0f6]/40','backdrop-blur-0','shadow-lg','shadow-black/25','rounded-b-2xl','border-b-2','border-black/10');
        }
      }
      setScrolled(window.scrollY > 2);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Load user image from localStorage on mount
  useEffect(() => {
    const savedImage = localStorage.getItem('userProfileImage');
    if (savedImage) {
      setUserImage(savedImage);
    }
  }, []);

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const reader = new FileReader();
      reader.onload = (e) => {
        const imageData = e.target?.result as string;
        setUserImage(imageData);
        localStorage.setItem('userProfileImage', imageData);
        
        // Dispatch custom event to notify other components
        window.dispatchEvent(new CustomEvent('userImageUpdated', { detail: imageData }));
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error('Error uploading image:', error);
      // Assuming toast is available globally or imported elsewhere
      // If not, you'll need to import it or remove this line.
      // For now, commenting out as it's not defined in the original file.
      // toast({
      //   title: "Upload Failed",
      //   description: "Failed to upload image. Please try again.",
      //   variant: "destructive",
      // });
    }
  };

  const triggerImageUpload = () => {
    fileInputRef.current?.click();
  };

  // Fetch notification and message counts
  const fetchCounts = async () => {
    if (!user?.id) return;

    try {
      let unreadMessagesCount = 0;
      let notificationsCount = 0;

      if (isAdmin) {
        // For admins, show all unread messages and notifications
        const { count: messageCount } = await supabase
          .from('messages')
          .select('*', { count: 'exact', head: true })
          .eq('is_read', false);

        unreadMessagesCount = messageCount || 0;
        notificationsCount = 3; // Keep hardcoded for now as there's no notifications table
      } else {
        // For clients, only show messages from their projects
        const { data: userProjects } = await supabase
          .from('projects')
          .select('id')
          .eq('client_id', user.id);

        const projectIds = userProjects?.map(p => p.id) || [];

        if (projectIds.length > 0) {
          const { count: messageCount } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('is_read', false)
            .in('project_id', projectIds);

          unreadMessagesCount = messageCount || 0;
        }

        notificationsCount = 0; // Clients see no notifications for now
      }

      setMessageCount(unreadMessagesCount);
      setNotifications(notificationsCount);
    } catch (error) {
      console.error('Error fetching header counts:', error);
      setMessageCount(0);
      setNotifications(0);
    }
  };

  useEffect(() => {
    fetchCounts();

    // Set up real-time subscription for message updates
    let messagesSubscription: any;
    
    if (user?.id) {
      if (isAdmin) {
        // Admin subscription - listen to all message changes
        messagesSubscription = supabase
          .channel('header-messages')
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'messages'
            },
            () => {
              // Refresh counts when any message changes
              fetchCounts();
            }
          )
          .subscribe();
      } else {
        // Client subscription - listen to messages from their projects
        const setupClientSubscription = async () => {
          const { data: userProjects } = await supabase
            .from('projects')
            .select('id')
            .eq('client_id', user.id);

          const projectIds = userProjects?.map(p => p.id) || [];

          if (projectIds.length > 0) {
            messagesSubscription = supabase
              .channel('header-messages')
              .on(
                'postgres_changes',
                {
                  event: '*',
                  schema: 'public',
                  table: 'messages',
                  filter: `project_id=in.(${projectIds.join(',')})`
                },
                () => {
                  // Refresh counts when messages from their projects change
                  fetchCounts();
                }
              )
              .subscribe();
          }
        };

        setupClientSubscription();
      }
    }

    // Cleanup subscription
    return () => {
      if (messagesSubscription) {
        messagesSubscription.unsubscribe();
      }
    };
  }, [user?.id, isAdmin]);

  const handleEmergencyHelp = () => {
    onNavigate?.('/emergency');
  };

  const handleMessages = () => {
    // Refresh message count before navigating
    fetchCounts();
    onNavigate?.('/messages');
  };

  // Function to manually refresh counts (can be called from other components)
  const refreshCounts = () => {
    fetchCounts();
  };

  // Expose refresh function globally for other components to use
  useEffect(() => {
    (window as any).refreshHeaderCounts = refreshCounts;
    return () => {
      delete (window as any).refreshHeaderCounts;
    };
  }, []);

  const handleNotifications = () => {
    setNotificationsDialogOpen(true);
  };

  return (
    <>
      <motion.header
        className="sticky top-0 z-50 w-full transition-all duration-300 bg-[#5fc0f6]/40 dark:bg-[#5fc0f6]/40 border-b-2 border-black/10 backdrop-blur-0 shadow-lg shadow-black/25 rounded-b-2xl"
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="container mx-auto px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between">
            {/* Left side - Logo and Menu */}
            <div className="flex items-center gap-4">
              {/* Mobile Menu Button */}
              <button 
                className="md:hidden h-13 w-13 rounded-2xl hover:bg-[#5fc0f6] transition-all duration-200 hover:shadow-md flex items-center justify-center"
                onClick={onMenuClick}
              >
                <Menu className="h-9 w-9 text-[#dfbb5a]" />
              </button>

              {/* Logo and Brand */}
              <div className="flex items-center justify-center flex-1 px-4">
                <div className="flex items-center justify-center">
                  <img 
                    src="https://i.imgur.com/ssoL3JB.png" 
                    alt="Craft & Crown" 
                    style={{ 
                      maxWidth: '120%', 
                      height: 'auto',
                      backgroundColor: 'transparent' 
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Center - Page Title (hidden on mobile) */}
            <div className="hidden md:block">
              <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                {title}
              </h2>
            </div>

            {/* Right side - Actions and User */}
            <div className="flex items-center gap-3">
              {/* Website & Emergency Help Buttons */}
              <div className="hidden md:flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm border-gray-200 dark:border-gray-700 hover:bg-white dark:hover:bg-gray-800 transition-all duration-200"
                  onClick={() => window.open('https://craftandcrownllc.com', '_blank')}
                >
                  <Globe className="h-4 w-4 mr-2" />
                  Visit Website
                </Button>

                <Button
                  variant="destructive"
                  size="sm"
                  className="shadow-lg hover:shadow-xl transition-all duration-200"
                  onClick={handleEmergencyHelp}
                >
                  <Video className="h-4 w-4 mr-2" />
                  Emergency Help
                </Button>
              </div>

              {/* Quick Actions */}
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="relative h-10 w-10 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-all duration-200"
                  onClick={handleMessages}
                  title="View Messages"
                >
                  <MessageSquare className="h-5 w-5" />
                  {messageCount > 0 && (
                    <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 text-xs bg-red-500 hover:bg-red-600">
                      {messageCount}
                    </Badge>
                  )}
                </Button>

                <Button
                  variant="ghost"
                  size="icon"
                  className="relative h-10 w-10 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-all duration-200"
                  onClick={handleNotifications}
                  title="View Notifications"
                >
                  <Bell className="h-5 w-5" />
                  {notifications > 0 && (
                    <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 text-xs bg-blue-500 hover:bg-blue-600">
                      {notifications}
                    </Badge>
                  )}
                </Button>

                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-all duration-200"
                  onClick={toggleTheme}
                  title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
                >
                  {theme === 'light' ? (
                    <Moon className="h-5 w-5" />
                  ) : (
                    <Sun className="h-5 w-5" />
                  )}
                </Button>
              </div>

                          {/* User Menu */}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button 
                                variant="ghost" 
                                className="relative h-10 w-10 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-all duration-200"
                                onClick={triggerImageUpload}
                              >
                                <Avatar className="h-10 w-10 ring-2 ring-gray-200 dark:ring-gray-700">
                                  <AvatarImage src={getSafeAvatarSrc(userImage)} alt={user?.name} />
                                  <AvatarFallback className="bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center overflow-hidden text-white font-semibold">
                                    {getUserInitials(user?.name || '')}
                                  </AvatarFallback>
                                </Avatar>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="w-64 p-3" align="end" forceMount>
                              <DropdownMenuLabel className="font-normal p-0">
                                <div className="flex flex-col space-y-2">
                                  <div className="flex items-center gap-3">
                                    <Avatar className="h-12 w-12">
                                      <AvatarImage src={getSafeAvatarSrc(userImage)} alt={user?.name} />
                                      <AvatarFallback className="bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center overflow-hidden text-white font-semibold">
                                        {getUserInitials(user?.name || '')}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-semibold leading-none truncate">{user?.name}</p>
                                      <p className="text-xs leading-none text-muted-foreground truncate">
                                        {user?.email}
                                      </p>
                                    </div>
                                  </div>
                                  <Badge variant="secondary" className="w-fit text-xs px-2 py-1">
                                    {isAdmin ? 'ADMIN' : 'Client'}
                                  </Badge>
                                </div>
                              </DropdownMenuLabel>
                              <DropdownMenuSeparator className="my-2" />
                              <DropdownMenuItem
                                onClick={triggerImageUpload}
                                className="cursor-pointer rounded-lg px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                              >
                                <Upload className="mr-3 h-4 w-4" />
                                <span>Change Photo</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={signOut}
                                className="cursor-pointer rounded-lg px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                              >
                                <LogOut className="mr-3 h-4 w-4" />
                                <span>Log out</span>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>

                          {/* Hidden file input for image upload */}
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleImageUpload}
                            className="hidden"
                          />
            </div>
          </div>
        </div>
      </motion.header>

      {/* Notifications Dialog */}
      <NotificationsDialog
        open={notificationsDialogOpen}
        onOpenChange={setNotificationsDialogOpen}
        notificationCount={notifications}
        onNotificationCountChange={setNotifications}
      />
    </>
  );
}
