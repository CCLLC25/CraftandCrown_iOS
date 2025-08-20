import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Send, Loader2, ChevronLeft } from 'lucide-react';

import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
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
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollElement) {
        scrollElement.scrollTo({ top: scrollElement.scrollHeight, behavior: 'smooth' });
      }
    }
  };

  useEffect(() => {
    const fetchMessages = async () => {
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
    };

    fetchMessages();
  }, [project.id, user, toast, onProjectUpdate, project]);

  useEffect(() => {
    if (!loading) {
      scrollToBottom();
    }
  }, [messages, loading]);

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
            unread_count: newMessage.sender_id === user.id ? 0 : (project.unread_count || 0) + 1,
          });
        }
      },
      (updatedMessage: Message) => {
        setMessages(prev => 
          prev.map(msg => msg.id === updatedMessage.id ? updatedMessage : msg)
        );
      }
    );

    return () => {
      channel.unsubscribe();
    };
  }, [project.id, user, onProjectUpdate, project]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || sending) return;

    setSending(true);
    try {
      const sentMessage = await sendMessage(project.id, user.id, newMessage.trim());
      
      if (sentMessage) {
        setMessages(prev => [...prev, sentMessage]);
        setNewMessage('');
        
        // Update project last message info
        if (onProjectUpdate) {
          onProjectUpdate({
            ...project,
            last_message_at: sentMessage.created_at,
            last_message_snippet: sentMessage.content,
          });
        }
      } else {
        throw new Error('Failed to send message');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        variant: 'destructive',
        title: 'Failed to send message',
        description: 'Your message could not be sent. Please try again.',
      });
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      {/* Header */}
      <div className="border-b p-4 flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack}
          className="lg:hidden"
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <Avatar>
          <AvatarImage src={`https://avatar.vercel.sh/${project.client_name}.png`} />
          <AvatarFallback>{project.client_name.substring(0, 2)}</AvatarFallback>
        </Avatar>
        <div>
          <h3 className="font-semibold">{project.name}</h3>
          <p className="text-sm text-muted-foreground">{project.client_name}</p>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        <div className="space-y-4">
          {messages.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No messages yet.</p>
              <p className="text-sm text-muted-foreground mt-1">Start the conversation below!</p>
            </div>
          ) : (
            messages.map((message, index) => {
              const isFromCurrentUser = message.sender_id === user?.id;
              const showAvatar = index === 0 || messages[index - 1]?.sender_id !== message.sender_id;
              const isSystemMessage = message.message_type === 'system';

              if (isSystemMessage) {
                return (
                  <div key={message.id} className="flex justify-center">
                    <div className="bg-muted px-3 py-1 rounded-full text-xs text-muted-foreground">
                      {message.content}
                    </div>
                  </div>
                );
              }

              return (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    'flex gap-3',
                    isFromCurrentUser ? 'justify-end' : 'justify-start'
                  )}
                >
                  {!isFromCurrentUser && showAvatar && (
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={`https://avatar.vercel.sh/${message.sender?.name}.png`} />
                      <AvatarFallback>
                        {message.sender?.name?.substring(0, 2) || 'CC'}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  {!isFromCurrentUser && !showAvatar && <div className="w-8" />}
                  
                  <div
                    className={cn(
                      'max-w-xs lg:max-w-md px-3 py-2 rounded-lg',
                      isFromCurrentUser
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    )}
                  >
                    <p className="text-sm">{message.content}</p>
                    <p className={cn(
                      'text-xs mt-1',
                      isFromCurrentUser ? 'text-primary-foreground/70' : 'text-muted-foreground'
                    )}>
                      {formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}
                    </p>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </ScrollArea>

      {/* Message Input */}
      <div className="border-t p-4">
        <form onSubmit={handleSendMessage} className="flex gap-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type your message..."
            disabled={sending}
            className="flex-1"
          />
          <Button type="submit" disabled={!newMessage.trim() || sending}>
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
