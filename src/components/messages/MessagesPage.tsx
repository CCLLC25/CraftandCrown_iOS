import { useState, useEffect } from 'react';
import { 
  MessageSquare, 
  Plus, 
  Search, 
  Filter,
  ArrowLeft,
  Send,
  User,
  Clock,
  RefreshCw,
  Paperclip,
  X,
  Bell
} from 'lucide-react';

import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { 
  getProjectsWithMessages, 
  getMessagesForProject,
  sendMessage,
  markMessagesAsRead,
  subscribeToMessages,
  type ProjectWithMessages,
  type Message
} from '@/lib/messaging-service';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useIsMobile } from '@/hooks/use-mobile';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { supabase } from '@/lib/supabase';

export function MessagesPage() {
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  
  const [projects, setProjects] = useState<ProjectWithMessages[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState<ProjectWithMessages | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [newMessage, setNewMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [showNewChatDialog, setShowNewChatDialog] = useState(false);
  const [selectedProjectForNewChat, setSelectedProjectForNewChat] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [messageSearchQuery, setMessageSearchQuery] = useState('');
  const [showMessageSearch, setShowMessageSearch] = useState(false);

  // Check and request notification permissions
  useEffect(() => {
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        setNotificationsEnabled(true);
      } else if (Notification.permission === 'default') {
        // Request permission
        Notification.requestPermission().then((permission) => {
          setNotificationsEnabled(permission === 'granted');
        });
      }
    }
  }, []);

  // Fetch projects on component mount
  useEffect(() => {
    if (user) {
      fetchProjects();
    }
  }, [user, isAdmin]);

  // Fetch messages when project is selected
  useEffect(() => {
    if (selectedProject) {
      fetchMessages(selectedProject.id);
    }
  }, [selectedProject]);

  // Mark messages as read when viewing them
  useEffect(() => {
    if (messages.length > 0 && selectedProject && user) {
      markMessagesAsRead(selectedProject.id, user.id).then(() => {
        // Refresh projects to update notification badges
        fetchProjects();
      });
    }
  }, [messages, selectedProject, user]);

  // Set up real-time subscription for messages
  useEffect(() => {
    if (selectedProject) {
      const subscription = subscribeToMessages(
        selectedProject.id,
        (newMessage) => {
          // Check if message already exists to prevent duplicates
          setMessages(prev => {
            const messageExists = prev.some(msg => msg.id === newMessage.id);
            if (messageExists) {
              return prev; // Don't add duplicate
            }
            return [...prev, newMessage];
          });
          
          // Refresh projects to update last message info
          fetchProjects();
          
          // Show notification if message is from someone else and app is not focused
          if (newMessage.sender_id !== user?.id && document.hidden) {
            showNotification(
              `New message from ${newMessage.sender?.name || 'someone'}`,
              {
                body: newMessage.content.substring(0, 100),
                icon: '/icon-192.png',
                tag: `message-${newMessage.id}`,
                requireInteraction: false,
              }
            );
          }
        },
        (updatedMessage) => {
          // Update existing message
          setMessages(prev => prev.map(msg => 
            msg.id === updatedMessage.id ? updatedMessage : msg
          ));
        }
      );

      return () => {
        subscription.unsubscribe();
      };
    }
  }, [selectedProject, user?.id]);

  const fetchProjects = async () => {
      if (!user) return;
    
      setLoading(true);
    try {
      const projectsData = await getProjectsWithMessages(user.id, isAdmin);
      setProjects(projectsData);
      } catch (error) {
        console.error('Error fetching projects:', error);
        toast({
          variant: 'destructive',
        title: 'Error',
        description: 'Failed to load projects. Please try again.',
        });
      } finally {
        setLoading(false);
      }
    };

  const fetchMessages = async (projectId: string) => {
    setLoadingMessages(true);
    try {
      const messagesData = await getMessagesForProject(projectId);
      setMessages(messagesData);
    } catch (error) {
      console.error('Error fetching messages:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to load messages. Please try again.',
      });
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleBackToProjects = () => {
    setSelectedProject(null);
    setMessages([]);
    setNewMessage('');
  };

  const handleProjectSelect = (project: ProjectWithMessages) => {
    setSelectedProject(project);
  };

  const openNewChatDialog = () => {
    if (projects.length === 0) {
      toast({
        title: 'No projects available',
        description: 'You need to have projects assigned before starting a new chat.',
      });
      return;
    }
    setShowNewChatDialog(true);
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Check file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast({
          variant: 'destructive',
          title: 'File too large',
          description: 'Please select a file smaller than 10MB.',
        });
        return;
      }

      setSelectedFile(file);
      
      // Create preview for images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => setFilePreview(e.target?.result as string);
        reader.readAsDataURL(file);
      }
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    setFilePreview(null);
  };

  const showNotification = (title: string, options?: NotificationOptions) => {
    if (notificationsEnabled && document.hidden) {
      new Notification(title, options);
    }
  };

  const handleSendMessage = async () => {
    if ((!newMessage.trim() && !selectedFile) || !selectedProject || !user) return;
    
    setSendingMessage(true);
    try {
      let attachmentUrl: string | undefined;
      
      // Upload file if selected
      if (selectedFile) {
        const fileName = `${Date.now()}-${selectedFile.name}`;
        const { error: uploadError } = await supabase.storage
          .from('message-attachments')
          .upload(fileName, selectedFile);
        
        if (uploadError) throw uploadError;
        
        const { data: { publicUrl } } = supabase.storage
          .from('message-attachments')
          .getPublicUrl(fileName);
        
        attachmentUrl = publicUrl;
      }

      const messageType = selectedFile ? 
        (selectedFile.type.startsWith('image/') ? 'image' : 'file') : 
        'text';

      const sentMessage = await sendMessage(
        selectedProject.id,
        user.id,
        newMessage.trim() || (selectedFile ? `Sent ${selectedFile.name}` : ''),
        messageType,
        attachmentUrl
      );
      
      if (sentMessage) {
        // Don't manually add to messages - let real-time subscription handle it
        // This prevents duplicate messages
        setNewMessage('');
        setSelectedFile(null);
        setFilePreview(null);
        
        // Update the project's last message info
        setProjects(prev => prev.map(p => 
          p.id === selectedProject.id 
            ? { ...p, last_message_at: new Date(), last_message_snippet: sentMessage.content }
            : p
        ));
        
        toast({
          title: 'Message sent',
          description: 'Your message has been sent successfully.',
        });
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to send message. Please try again.',
      });
    } finally {
      setSendingMessage(false);
    }
  };

  const handleNewChat = async () => {
    if (!user || !selectedProjectForNewChat) return;
    
    try {
      // Create a new system message to start the conversation
      const welcomeMessage = await sendMessage(
        selectedProjectForNewChat,
        user.id,
        'Hello! I\'d like to start a new conversation about this project.',
        'system'
      );
      
      if (welcomeMessage) {
        toast({
          title: 'New chat started',
          description: 'Your conversation has been initiated successfully.',
        });
        
        // Close the dialog and refresh the projects
        setShowNewChatDialog(false);
        setSelectedProjectForNewChat('');
        fetchProjects();
      }
    } catch (error) {
      console.error('Error starting new chat:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to start new chat. Please try again.',
      });
    }
  };

  const getMessageBubbleStyle = (isOwnMessage: boolean, senderRole?: string) => {
    if (isOwnMessage) {
      // User's own messages - blue like iMessage
      return "bg-blue-500 text-white";
    } else {
      // Other people's messages - different colors based on role
      // Check for both lowercase and uppercase variations
      if (senderRole === 'admin' || senderRole === 'ADMIN') {
        // Admin messages - purple/indigo
        return "bg-indigo-600 text-white";
      } else if (senderRole === 'client' || senderRole === 'USER') {
        // Client messages - gray like iMessage
        return "bg-gray-200 text-gray-900";
      } else {
        // Fallback for unknown roles - use a neutral color
        return "bg-slate-200 text-slate-900";
      }
    }
  };

  const getMessageAlignment = (isOwnMessage: boolean) => {
    return isOwnMessage ? "flex-row-reverse" : "flex-row";
  };

  const getMessageContentAlignment = (isOwnMessage: boolean) => {
    return isOwnMessage ? "text-right" : "text-left";
  };

  const filteredMessages = messages.filter(message => {
    if (!messageSearchQuery.trim()) return true;
    return message.content.toLowerCase().includes(messageSearchQuery.toLowerCase()) ||
           message.sender?.name?.toLowerCase().includes(messageSearchQuery.toLowerCase());
  });

  const filteredProjects = projects.filter(project => {
    const matchesSearch = project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         project.client_name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'all' || project.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'planning': return 'bg-blue-500';
      case 'in_progress': return 'bg-green-500';
      case 'on_hold': return 'bg-yellow-500';
      case 'completed': return 'bg-gray-500';
      case 'cancelled': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const formatMessageTime = (date: Date) => {
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${Math.floor(diffInHours)}h ago`;
    if (diffInHours < 48) return 'Yesterday';
    return date.toLocaleDateString();
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-4xl mx-auto space-y-6">
          <Skeleton className="h-8 w-64" />
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Chat view
  if (selectedProject) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        {/* Header */}
        <div className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b shadow-sm">
          <div className="flex items-center justify-between p-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBackToProjects}
              className="flex items-center gap-2 hover:bg-muted/50"
            >
              <ArrowLeft className="h-4 w-4" />
              {isMobile ? 'Back' : 'Back to Projects'}
            </Button>
            
            <div className="flex-1 text-center px-4 min-w-0">
              <h1 className="font-semibold truncate text-lg">{selectedProject.name}</h1>
              <p className="text-sm text-muted-foreground truncate">{selectedProject.client_name}</p>
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowMessageSearch(!showMessageSearch)}
                className="hover:bg-muted/50"
              >
                <Search className="h-4 w-4" />
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  if (notificationsEnabled) {
                    setNotificationsEnabled(false);
                  } else {
                    Notification.requestPermission().then((permission) => {
                      setNotificationsEnabled(permission === 'granted');
                    });
                  }
                }}
                className={cn(
                  "hover:bg-muted/50",
                  notificationsEnabled && "text-blue-500"
                )}
              >
                <Bell className="h-4 w-4" />
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={() => fetchMessages(selectedProject.id)}
                disabled={loadingMessages}
                className="hover:bg-muted/50"
              >
                <RefreshCw className={cn("h-4 w-4", loadingMessages && "animate-spin")} />
              </Button>
            </div>
          </div>
        </div>

        {/* Message Search */}
        {showMessageSearch && (
          <div className="border-b bg-muted/30 px-4 py-3">
            <div className="max-w-4xl mx-auto">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search messages..."
                  value={messageSearchQuery}
                  onChange={(e) => setMessageSearchQuery(e.target.value)}
                  className="pl-10"
                />
                {messageSearchQuery && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setMessageSearchQuery('')}
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                )}
              </div>
              {messageSearchQuery && (
                <p className="text-xs text-muted-foreground mt-2">
                  Found {filteredMessages.length} message{filteredMessages.length !== 1 ? 's' : ''}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Chat Messages */}
        <div className="flex-1 overflow-hidden">
          <div className="max-w-4xl mx-auto p-4 h-full">
            {loadingMessages ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="flex gap-3">
                    <Skeleton className="h-8 w-8 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-16 w-3/4" />
                    </div>
                  </div>
                ))}
          </div>
            ) : (
              <div className="space-y-4 pb-4">
                {filteredMessages.length === 0 ? (
                  <div className="text-center py-8">
                    {messageSearchQuery ? (
                      <>
                        <Search className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                        <h3 className="text-lg font-semibold mb-2">No messages found</h3>
                        <p className="text-muted-foreground">
                          No messages match "{messageSearchQuery}"
                        </p>
                      </>
                    ) : (
                      <>
                        <MessageSquare className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                        <h3 className="text-lg font-semibold mb-2">No messages yet</h3>
                        <p className="text-muted-foreground">Start the conversation by sending the first message!</p>
                      </>
                    )}
                  </div>
                ) : (
                  filteredMessages.map((message) => {
                    const isOwnMessage = message.sender_id === user?.id;
                    
                    // Get the actual role to use for styling
                    const messageSenderRole = message.sender?.role || 'unknown';
                    
                    return (
                      <div
                        key={message.id}
                        className={cn(
                          "flex gap-3",
                          getMessageAlignment(isOwnMessage)
                        )}
                      >
                        <Avatar className="h-8 w-8 flex-shrink-0">
                          <AvatarFallback className="text-xs">
                            {message.sender?.name?.substring(0, 2).toUpperCase() || 'U'}
                          </AvatarFallback>
                        </Avatar>
                        
                        <div className={cn(
                          "flex-1 max-w-[80%]",
                          getMessageContentAlignment(isOwnMessage)
                        )}>
                          <div className={cn(
                            "inline-block p-3 rounded-2xl shadow-sm",
                            getMessageBubbleStyle(isOwnMessage, messageSenderRole)
                          )}>
                            <p className="text-sm leading-relaxed">{message.content}</p>
                          </div>
                          
                          <div className={cn(
                            "mt-2 text-xs text-muted-foreground",
                            getMessageContentAlignment(isOwnMessage)
                          )}>
                            {message.sender?.name && !isOwnMessage && (
                              <span className="mr-2 font-medium">{message.sender.name}</span>
                            )}
                            {formatMessageTime(message.created_at)}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>

        {/* Message Input */}
        <div className="border-t bg-background p-4">
          <div className="max-w-4xl mx-auto">
            {/* File Preview */}
            {filePreview && (
              <div className="mb-3 p-3 bg-muted rounded-lg relative">
                <img 
                  src={filePreview} 
                  alt="File preview" 
                  className="max-h-32 rounded object-cover"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={removeFile}
                  className="absolute top-2 right-2 h-6 w-6 p-0 bg-background/80 hover:bg-background"
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            )}
            
            {selectedFile && !filePreview && (
              <div className="mb-3 p-3 bg-muted rounded-lg relative">
                <div className="flex items-center gap-2">
                  <Paperclip className="h-4 w-4" />
                  <span className="text-sm">{selectedFile.name}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={removeFile}
                    className="ml-auto h-6 w-6 p-0"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            )}
            
            <div className="flex gap-2">
              <Input
                placeholder="Type your message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                className="flex-1"
                disabled={sendingMessage}
              />
              
              <input
                type="file"
                id="file-input"
                className="hidden"
                onChange={handleFileSelect}
                accept="image/*,.pdf,.doc,.docx,.txt"
              />
              
              <Button
                variant="outline"
                size="icon"
                onClick={() => document.getElementById('file-input')?.click()}
                disabled={sendingMessage}
                className="flex-shrink-0"
              >
                <Paperclip className="h-4 w-4" />
              </Button>
              
              <Button 
                onClick={handleSendMessage} 
                disabled={(!newMessage.trim() && !selectedFile) || sendingMessage}
                size="icon"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Projects list view
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b shadow-sm">
        <div className="max-w-4xl mx-auto p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold">Messages</h1>
              <p className="text-sm text-muted-foreground">
                {filteredProjects.length} of {projects.length} projects
              </p>
            </div>
            
            <Button onClick={openNewChatDialog} className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              New Chat
            </Button>
          </div>

          {/* Search and Filters */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search projects..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
        />
      </div>
            
            <div className="flex items-center gap-3">
              <Filter className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="planning">Planning</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="on_hold">On Hold</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      {/* Projects List */}
      <div className="max-w-4xl mx-auto p-4">
        {filteredProjects.length === 0 ? (
          <Card className="p-12 text-center">
            <MessageSquare className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">No projects found</h3>
            <p className="text-muted-foreground">
              {searchQuery || filterStatus !== 'all' 
                ? 'Try adjusting your search or filters'
                : 'No projects have been assigned yet'
              }
            </p>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredProjects.map((project) => (
              <Card 
                key={project.id}
                className="cursor-pointer hover:shadow-md transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                onClick={() => handleProjectSelect(project)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold truncate text-lg">{project.name}</h3>
                        <Badge 
                          variant="secondary" 
                          className="text-xs px-2 py-1"
                          style={{ backgroundColor: getStatusColor(project.status) + '20', color: getStatusColor(project.status) }}
                        >
                          {project.status.replace('_', ' ')}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center gap-4 text-sm text-muted-foreground mb-2">
                        <div className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          <span className="truncate">{project.client_name}</span>
                        </div>
                        
                        {project.last_message_at && (
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span>{formatMessageTime(project.last_message_at)}</span>
                          </div>
                        )}
                      </div>
                      
                      {project.last_message_snippet && (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {project.last_message_snippet}
                        </p>
                      )}
                    </div>
                    
                    <div className="flex-shrink-0 ml-4 flex items-center gap-2">
                      {project.unread_count && project.unread_count > 0 && (
                        <Badge variant="destructive" className="text-xs px-2 py-1">
                          {project.unread_count}
                        </Badge>
                      )}
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                        <MessageSquare className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* New Chat Dialog */}
      {showNewChatDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-md">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-4">Start New Chat</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Select a project to start a new conversation:
              </p>
              
              <div className="space-y-2 mb-6 max-h-60 overflow-y-auto">
                {projects.map((project) => (
                  <div
                    key={project.id}
        className={cn(
                      "p-3 rounded-lg border cursor-pointer transition-colors",
                      selectedProjectForNewChat === project.id
                        ? "border-primary bg-primary/5"
                        : "border-muted hover:border-primary/50 hover:bg-muted/50"
                    )}
                    onClick={() => setSelectedProjectForNewChat(project.id)}
                  >
                    <div className="font-medium text-sm">{project.name}</div>
                    <div className="text-xs text-muted-foreground">{project.client_name}</div>
                  </div>
                ))}
              </div>
              
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowNewChatDialog(false);
                    setSelectedProjectForNewChat('');
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleNewChat}
                  disabled={!selectedProjectForNewChat}
                  className="flex-1"
                >
                  Start Chat
                </Button>
              </div>
            </CardContent>
          </Card>
          </div>
        )}
    </div>
  );
}
