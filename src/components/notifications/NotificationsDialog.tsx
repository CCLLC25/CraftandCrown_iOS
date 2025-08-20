import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Bell, CheckCircle, AlertCircle, Info, Calendar, DollarSign, MessageSquare, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  is_read: boolean;
  created_at: string;
  related_project?: string;
  action_url?: string;
}

interface NotificationsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  notificationCount: number;
  onNotificationCountChange: (count: number) => void;
}

const notificationIcons = {
  info: Info,
  success: CheckCircle,
  warning: AlertCircle,
  error: AlertCircle,
};

const notificationColors = {
  info: 'text-blue-600',
  success: 'text-green-600',
  warning: 'text-yellow-600',
  error: 'text-red-600',
};

export function NotificationsDialog({ open, onOpenChange, notificationCount, onNotificationCountChange }: NotificationsDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      // For now, we'll create some mock notifications since we don't have a notifications table yet
      // In a real app, you'd fetch from a notifications table
      const mockNotifications: Notification[] = [
        {
          id: '1',
          title: 'Project Status Update',
          message: 'Kitchen Renovation project status changed to In Progress',
          type: 'info',
          is_read: false,
          created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
          related_project: 'Kitchen Renovation',
          action_url: '/projects'
        },
        {
          id: '2',
          title: 'Payment Received',
          message: 'Payment of $5,000 received for Bathroom Remodel project',
          type: 'success',
          is_read: false,
          created_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
          related_project: 'Bathroom Remodel',
          action_url: '/invoices'
        },
        {
          id: '3',
          title: 'Upcoming Meeting',
          message: 'Site visit scheduled for tomorrow at 10:00 AM',
          type: 'warning',
          is_read: false,
          created_at: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), // 6 hours ago
          action_url: '/meetings'
        },
        {
          id: '4',
          title: 'New Message',
          message: 'Client sent a new message about project timeline',
          type: 'info',
          is_read: true,
          created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
          action_url: '/messages'
        }
      ];

      setNotifications(mockNotifications);
      
      // Update notification count
      const unreadCount = mockNotifications.filter(n => !n.is_read).length;
      onNotificationCountChange(unreadCount);
      
    } catch (error) {
      console.error('Error fetching notifications:', error);
      toast({
        title: "Error",
        description: "Failed to load notifications",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      // Update local state
      setNotifications(prev => 
        prev.map(n => 
          n.id === notificationId ? { ...n, is_read: true } : n
        )
      );
      
      // Update notification count
      const unreadCount = notifications.filter(n => !n.is_read && n.id !== notificationId).length;
      onNotificationCountChange(unreadCount);
      
      // In a real app, you'd update the database here
      // await supabase.from('notifications').update({ is_read: true }).eq('id', notificationId);
      
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      onNotificationCountChange(0);
      
      toast({
        title: "All notifications marked as read",
        description: "Your notification list has been cleared",
      });
      
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };

  const deleteNotification = async (notificationId: string) => {
    try {
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      
      // Update notification count if it was unread
      const notification = notifications.find(n => n.id === notificationId);
      if (notification && !notification.is_read) {
        onNotificationCountChange(Math.max(0, notificationCount - 1));
      }
      
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  };

  useEffect(() => {
    if (open) {
      fetchNotifications();
    }
  }, [open, user]);

  const unreadNotifications = notifications.filter(n => !n.is_read);
  const readNotifications = notifications.filter(n => n.is_read);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-hidden">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <DialogTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Notifications
              </DialogTitle>
              {notificationCount > 0 && (
                <Badge variant="destructive" className="text-xs">
                  {notificationCount}
                </Badge>
              )}
            </div>
            {notifications.length > 0 && (
              <Button variant="outline" size="sm" onClick={markAllAsRead}>
                Mark all read
              </Button>
            )}
          </div>
          <DialogDescription>
            Stay updated with your project activities and important updates
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 max-h-[60vh] overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-8">
              <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold">No notifications</h3>
              <p className="text-muted-foreground">You're all caught up!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Unread Notifications */}
              {unreadNotifications.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-muted-foreground mb-2">New</h4>
                  {unreadNotifications.map((notification) => {
                    const Icon = notificationIcons[notification.type];
                    return (
                      <Card key={notification.id} className="border-l-4 border-l-primary bg-primary/5">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex items-start gap-3 flex-1">
                              <Icon className={`h-5 w-5 mt-0.5 ${notificationColors[notification.type]}`} />
                              <div className="flex-1 min-w-0">
                                <h5 className="font-medium text-sm">{notification.title}</h5>
                                <p className="text-sm text-muted-foreground mt-1">{notification.message}</p>
                                <div className="flex items-center gap-4 mt-2">
                                  <span className="text-xs text-muted-foreground">
                                    {format(new Date(notification.created_at), 'MMM dd, h:mm a')}
                                  </span>
                                  {notification.related_project && (
                                    <span className="text-xs bg-muted px-2 py-1 rounded">
                                      {notification.related_project}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 ml-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => markAsRead(notification.id)}
                                className="h-8 w-8 p-0"
                                title="Mark as read"
                              >
                                <CheckCircle className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => deleteNotification(notification.id)}
                                className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}

              {/* Read Notifications */}
              {readNotifications.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-muted-foreground mb-2">Earlier</h4>
                  {readNotifications.map((notification) => {
                    const Icon = notificationIcons[notification.type];
                    return (
                      <Card key={notification.id} className="opacity-60">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex items-start gap-3 flex-1">
                              <Icon className={`h-5 w-5 mt-0.5 ${notificationColors[notification.type]}`} />
                              <div className="flex-1 min-w-0">
                                <h5 className="font-medium text-sm">{notification.title}</h5>
                                <p className="text-sm text-muted-foreground mt-1">{notification.message}</p>
                                <div className="flex items-center gap-4 mt-2">
                                  <span className="text-xs text-muted-foreground">
                                    {format(new Date(notification.created_at), 'MMM dd, h:mm a')}
                                  </span>
                                  {notification.related_project && (
                                    <span className="text-xs bg-muted px-2 py-1 rounded">
                                      {notification.related_project}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteNotification(notification.id)}
                              className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
