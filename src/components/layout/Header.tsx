import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Bell, Menu, Moon, Sun, MessageSquare, Video, LogOut, Globe } from 'lucide-react';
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
import { supabase } from '@/lib/supabase';

interface HeaderProps {
  onMenuClick: () => void;
  title: string;
  onNavigate?: (path: string) => void;
}

export function Header({ onMenuClick, title, onNavigate }: HeaderProps) {
  const { user, signOut, isAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [notifications, setNotifications] = useState(0);
  const [messageCount, setMessageCount] = useState(0);
  const [notificationsDialogOpen, setNotificationsDialogOpen] = useState(false);

  // Fetch notification and message counts
  useEffect(() => {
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

    fetchCounts();
  }, [user?.id, isAdmin]);

  const handleEmergencyHelp = () => {
    onNavigate?.('/emergency');
  };

  const handleMessages = () => {
    onNavigate?.('/messages');
  };

  const handleNotifications = () => {
    setNotificationsDialogOpen(true);
  };

  return (
    <motion.header 
      className="sticky top-0 z-20 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60"
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="container flex h-16 items-center justify-between px-4">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={onMenuClick}
            className="lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </Button>
          
          <div className="flex items-center gap-3">
            <motion.div
              whileHover={{
                scale: 1.08,
                rotate: 2,
                y: -2,
              }}
              transition={{
                type: 'spring',
                stiffness: 260,
                damping: 20
              }}
              className="flex-shrink-0"
            >
              <img src="https://i.imgur.com/r1102ya.png" alt="Craft & Crown Logo" className="h-10 w-auto max-w-[120px] sm:max-w-[140px]" />
            </motion.div>
            <div className="flex-1 min-w-0">
              <h1 className="text-base sm:text-lg font-semibold whitespace-nowrap">Craft & Crown</h1>
              <p className="text-xs sm:text-sm text-muted-foreground whitespace-nowrap hidden sm:block">{title}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Website & Emergency Help Buttons */}
          <Button
            variant="outline"
            size="sm"
            className="hidden md:flex items-center gap-2"
            onClick={() => window.open('https://craftandcrownllc.com', '_blank')}
          >
            <Globe className="h-4 w-4" />
            Visit Website
          </Button>

          <Button
            variant="destructive"
            size="sm"
            className="hidden sm:flex items-center gap-2"
            onClick={handleEmergencyHelp}
          >
            <Video className="h-4 w-4" />
            Emergency Help
          </Button>

          {/* Quick Actions */}
          <Button
            variant="ghost"
            size="icon"
            className="relative"
            onClick={handleMessages}
            title="View Messages"
          >
            <MessageSquare className="h-5 w-5" />
            {messageCount > 0 && (
              <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 text-xs">
                {messageCount}
              </Badge>
            )}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="relative"
            onClick={handleNotifications}
            title="View Notifications"
          >
            <Bell className="h-5 w-5" />
            {notifications > 0 && (
              <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 text-xs">
                {notifications}
              </Badge>
            )}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {theme === 'light' ? (
              <Moon className="h-5 w-5" />
            ) : (
              <Sun className="h-5 w-5" />
            )}
          </Button>

          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={user?.avatar} alt={user?.name} />
                  <AvatarFallback>
                    {user?.name?.split(' ').map(n => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{user?.name}</p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {user?.email}
                  </p>
                  <Badge variant="secondary" className="w-fit text-xs">
                    {isAdmin ? 'ADMIN' : 'Client'}
                  </Badge>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={signOut}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Notifications Dialog */}
      <NotificationsDialog
        open={notificationsDialogOpen}
        onOpenChange={setNotificationsDialogOpen}
        notificationCount={notifications}
        onNotificationCountChange={setNotifications}
      />
    </motion.header>
  );
}
