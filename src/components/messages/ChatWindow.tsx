import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Loader2, ChevronLeft, MoreHorizontal, Clock, Bot, MessageSquare } from 'lucide-react';

import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { cn, getAvatarColor } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { 
  getMessagesForProject, 
  sendMessage, 
  markMessagesAsRead, 
  subscribeToMessages,
  type ProjectWithMessages,
  type Message 
} from '@/lib/messaging-service';
import { formatDistanceToNow } from 'date-fns';

interface ChatWindowProps {
  project: ProjectWithMessages;
  onBack: () => void;
  onProjectUpdate?: (project: ProjectWithMessages) => void;
}

export function ChatWindow({ project, onBack, onProjectUpdate }: ChatWindowProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);

  const scrollToBottom = useCallback(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollElement) {
        scrollElement.scrollTo({ top: scrollElement.scrollHeight, behavior: 'smooth' });
      }
    }
  }, []);

  const fetchMessages = useCallback(async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const projectMessages = await getMessagesForProject(project.id);
      setMessages(projectMessages);
      
      // Mark messages as read
      await markMessagesAsRead(project.id, user.id);
      
      // Update project with zero unread count
      if (onProjectUpdate) {
        onProjectUpdate({
          ...project,
          unread_count: 0,
        });
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
      toast({
        variant: 'destructive',
        title: 'Error loading messages',
        description: 'Failed to load conversation messages.',
      });
    } finally {
      setLoading(false);
    }
  }, [project.id, user, onProjectUpdate, project, toast]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  useEffect(() => {
    if (!loading) {
      scrollToBottom();
    }
  }, [messages, loading, scrollToBottom]);

  // Set up realtime subscription
  useEffect(() => {
    if (!user) return;

    const channel = subscribeToMessages(
      project.id,
      (newMessage: Message) => {
        setMessages(prev => [...prev, newMessage]);
        
        // Mark as read if not from current user
        if (newMessage.sender_id !== user.id) {
          markMessagesAsRead(project.id, user.id);
        }
        
        // Update project last message info
        if (onProjectUpdate) {
          onProjectUpdate({
            ...project,
            last_message_at: newMessage.created_at,
            last_message_snippet: newMessage.content,
            unread_count: 0,
          });
        }
      },
      (updatedMessage: Message) => {
        setMessages(prev => 
          prev.map(msg => 
            msg.id === updatedMessage.id ? updatedMessage : msg
          )
        );
      }
    );

    return () => {
      channel?.unsubscribe();
    };
  }, [project.id, user, onProjectUpdate, project]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || sending) return;

    const messageContent = newMessage.trim();
    setNewMessage('');
    setSending(true);

    // Optimistic update
    const optimisticMessage: Message = {
      id: `temp-${Date.now()}`,
      project_id: project.id,
      sender_id: user.id,
      content: messageContent,
      message_type: 'text',
      attachment_url: undefined,
      is_read: false,
      created_at: new Date(),
      sender: {
        id: user.id,
        name: user.name || 'You',
        email: user.email || '',
        role: user.role || 'client',
      },
    };

    setMessages(prev => [...prev, optimisticMessage]);
    scrollToBottom();

    try {
      const sentMessage = await sendMessage(project.id, user.id, messageContent);
      
      if (sentMessage) {
        // Replace optimistic message with real one
        setMessages(prev => 
          prev.map(msg => 
            msg.id === optimisticMessage.id ? sentMessage : msg
          )
        );
        
        // Update project last message info
        if (onProjectUpdate) {
          onProjectUpdate({
            ...project,
            last_message_at: sentMessage.created_at,
            last_message_snippet: sentMessage.content,
          });
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        variant: 'destructive',
        title: 'Failed to send message',
        description: 'Your message could not be sent. Please try again.',
      });
      
      // Remove optimistic message on error
      setMessages(prev => prev.filter(msg => msg.id !== optimisticMessage.id));
    } finally {
      setSending(false);
    }
  };

  const handleTyping = () => {
    setIsTyping(true);
    
    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    // Set new timeout
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
    }, 1000);
  };

  const isOwnMessage = (message: Message) => message.sender_id === user?.id;

  const handleBackToProjects = useCallback(() => {
    // This function is intentionally empty as it's handled by the parent component
  }, []);

  // Add error boundary for CORB issues
  if (!project) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="text-red-500 text-lg">Project not found</div>
          <Button onClick={onBack} variant="outline">
            <ChevronLeft className="h-4 w-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Card className="h-full bg-background/80 backdrop-blur-sm border-muted/50 shadow-xl flex flex-col">
      {/* Header - Only show on desktop since mobile has its own header */}
      {!isMobile && (
        <CardContent className="p-0">
          <div className="flex items-center justify-between p-4 lg:p-6 border-b border-muted/50 bg-gradient-to-r from-background to-muted/20">
            <div className="flex items-center gap-3 lg:gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={onBack}
                className="lg:hidden hover:bg-muted/50"
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>
              
              <div className="flex items-center gap-3">
                <Avatar className={cn(
                  "ring-2 ring-primary/20",
                  isMobile ? "h-8 w-8" : "h-10 w-10"
                )}>
                  <AvatarFallback className={cn(
                    "bg-gradient-to-br font-semibold text-xs lg:text-sm",
                    getAvatarColor(project.client_name)
                  )}>
                    {project.client_name.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                
                <div>
                  <h2 className={cn(
                    "font-semibold",
                    isMobile ? "text-base" : "text-lg"
                  )}>{project.name}</h2>
                  <div className="flex items-center gap-2 text-xs lg:text-sm text-muted-foreground">
                    <span>{project.client_name}</span>
                    <Badge 
                      variant="outline" 
                      className={cn(
                        "text-xs px-1.5 py-0 lg:px-2 lg:py-0.5"
                      )}
                    >
                      {project.status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
            
            <Button variant="ghost" size="icon" className="hover:bg-muted/50">
              <MoreHorizontal className="h-5 w-5" />
            </Button>
          </div>
        </CardContent>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-hidden">
        <ScrollArea ref={scrollAreaRef} className="h-full">
          <div className={cn(
            "space-y-4",
            isMobile ? "p-3" : "p-6"
          )}>
            {loading ? (
              // Loading skeleton
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="flex gap-3">
                    <div className={cn(
                      "bg-muted rounded-full animate-pulse",
                      isMobile ? "w-6 h-6" : "w-8 h-8"
                    )} />
                    <div className="flex-1 space-y-2">
                      <div className={cn(
                        "bg-muted rounded animate-pulse",
                        isMobile ? "h-3 w-20" : "h-4 w-24"
                      )} />
                      <div className={cn(
                        "bg-muted rounded animate-pulse",
                        isMobile ? "h-12 w-3/4" : "h-16 w-3/4"
                      )} />
                    </div>
                  </div>
                ))}
              </div>
            ) : messages.length === 0 ? (
              // Empty state
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                className="text-center py-8 lg:py-12"
              >
                <div className={cn(
                  "bg-muted/30 rounded-full mx-auto mb-4 flex items-center justify-center",
                  isMobile ? "p-4 w-16 h-16" : "p-6 w-20 h-20"
                )}>
                  <MessageSquare className={cn(
                    "text-muted-foreground",
                    isMobile ? "h-8 w-8" : "h-10 w-10"
                  )} />
                </div>
                <h3 className={cn(
                  "font-semibold mb-2",
                  isMobile ? "text-base" : "text-lg"
                )}>Start the conversation</h3>
                <p className={cn(
                  "text-muted-foreground",
                  isMobile ? "text-sm" : "text-sm"
                )}>
                  Send your first message to begin chatting about this project
                </p>
              </motion.div>
            ) : (
              // Messages
              <AnimatePresence>
                {messages.map((message, index) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ 
                      duration: 0.3, 
                      delay: index * 0.05,
                      type: 'spring',
                      stiffness: 100
                    }}
                    className={cn(
                      'flex gap-3',
                      isOwnMessage(message) ? 'justify-end' : 'justify-start'
                    )}
                  >
                    {!isOwnMessage(message) && (
                      <Avatar className={cn(
                        "flex-shrink-0",
                        isMobile ? "h-6 w-6" : "h-8 w-8"
                      )}>
                        <AvatarFallback className={cn(
                          "bg-gradient-to-br text-xs font-semibold",
                          getAvatarColor(message.sender?.name || 'User')
                        )}>
                          {message.sender?.name?.substring(0, 2).toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    
                    <div
                      className={cn(
                        'max-w-md px-3 lg:px-4 py-2 lg:py-3 rounded-2xl shadow-sm relative group',
                        isMobile ? 'max-w-[85%]' : 'max-w-md',
                        isOwnMessage(message)
                          ? 'bg-gradient-to-r from-primary to-primary/90 text-primary-foreground ml-auto'
                          : 'bg-muted/50 text-foreground'
                      )}
                    >
                      {/* Message content */}
                      <p className={cn(
                        "leading-relaxed",
                        isMobile ? "text-sm" : "text-sm"
                      )}>{message.content}</p>
                      
                      {/* Message metadata */}
                      <div className={cn(
                        'flex items-center gap-2 mt-2 text-xs',
                        isOwnMessage(message) 
                          ? 'text-primary-foreground/70' 
                          : 'text-muted-foreground'
                      )}>
                        <Clock className="h-3 w-3" />
                        <span>
                          {formatDistanceToNow(new Date(message.created_at), { 
                            addSuffix: true,
                            includeSeconds: !isMobile 
                          })}
                        </span>
                        
                        {message.is_read && isOwnMessage(message) && (
                          <span className="flex items-center gap-1">
                            <div className="w-2 h-2 bg-primary-foreground/50 rounded-full" />
                            <span className="hidden sm:inline">Read</span>
                          </span>
                        )}
                      </div>
                      
                      {/* Hover effect */}
                      <div className={cn(
                        'absolute inset-0 rounded-2xl transition-opacity duration-200',
                        isOwnMessage(message)
                          ? 'bg-primary/10 opacity-0 group-hover:opacity-100'
                          : 'bg-muted/20 opacity-0 group-hover:opacity-100'
                      )} />
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
            
            {/* Typing indicator */}
            {isTyping && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex gap-3"
              >
                <Avatar className={cn(
                  "flex-shrink-0",
                  isMobile ? "h-6 w-6" : "h-8 w-8"
                )}>
                  <AvatarFallback className="bg-muted text-muted-foreground">
                    <Bot className={cn(
                      "text-muted-foreground",
                      isMobile ? "h-3 w-3" : "h-4 w-4"
                    )} />
                  </AvatarFallback>
                </Avatar>
                <div className="bg-muted/50 px-3 lg:px-4 py-2 lg:py-3 rounded-2xl">
                  <div className="flex items-center gap-1">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                    <span className={cn(
                      "text-muted-foreground ml-2",
                      isMobile ? "text-xs" : "text-xs"
                    )}>typing...</span>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Message Input */}
      <div className={cn(
        "border-t border-muted/50 bg-gradient-to-r from-background to-muted/20",
        isMobile ? "p-3" : "p-4 lg:p-6"
      )}>
        <form onSubmit={handleSendMessage} className="flex gap-2 lg:gap-3">
          <Input
            value={newMessage}
            onChange={(e) => {
              setNewMessage(e.target.value);
              handleTyping();
            }}
            placeholder="Type your message..."
            disabled={sending}
            className={cn(
              "bg-background/50 backdrop-blur-sm border-muted/50 focus:border-primary/50 transition-all",
              isMobile ? "h-10 text-sm" : "h-11"
            )}
          />
          <Button 
            type="submit" 
            disabled={!newMessage.trim() || sending}
            className={cn(
              "bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg",
              isMobile ? "px-3 h-10" : "px-4 lg:px-6 h-11"
            )}
          >
            {sending ? (
              <Loader2 className={cn(
                "animate-spin",
                isMobile ? "h-4 w-4" : "h-4 w-4"
              )} />
            ) : (
              <Send className={cn(
                "text-primary-foreground",
                isMobile ? "h-4 w-4" : "h-4 w-4"
              )} />
            )}
          </Button>
        </form>
      </div>
    </Card>
  );
}
