import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Send, Loader2, ChevronLeft } from 'lucide-react';

import { Project, Message, User } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { faker } from '@faker-js/faker';

interface ChatWindowProps {
  project: Project;
  onBack: () => void;
}

// MOCK DATA GENERATION
const generateMockMessages = (projectId: string, currentUser: User): Message[] => {
  const otherUser = { id: faker.string.uuid(), name: faker.person.fullName() };
  return Array.from({ length: 15 }, () => {
    const author = faker.datatype.boolean() ? { id: currentUser.id, name: currentUser.name } : otherUser;
    return {
      id: faker.number.int(),
      project_id: projectId,
      user_id: author.id,
      content: faker.lorem.sentence(),
      created_at: faker.date.recent({ days: 1 }).toISOString(),
      author: {
        name: author.name,
        avatar: `https://avatar.vercel.sh/${author.name}.png`
      }
    };
  }).sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
};

export function ChatWindow({ project, onBack }: ChatWindowProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTo({ top: scrollAreaRef.current.scrollHeight, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    if (!project || !user) return;

    setLoading(true);
    // For now, we use mock messages.
    setMessages(generateMockMessages(project.id, user));
    setLoading(false);
    
    // In a real app, you would fetch real messages here.
    // const fetchMessages = async () => { ... };
    // fetchMessages();
    
    scrollToBottom();

    // Subscribe to real-time messages
    const channel = supabase
      .channel(`project-messages-${project.id}`)
      .on<Message>(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `project_id=eq.${project.id}` },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as Message]);
          scrollToBottom();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [project, user, toast]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user) return;

    const content = newMessage.trim();
    setNewMessage('');

    // Optimistically update UI
    const optimisticMessage: Message = {
      id: Date.now(),
      project_id: project.id,
      user_id: user.id,
      content,
      created_at: new Date().toISOString(),
      author: { name: user.name, avatar: user.avatar }
    };
    setMessages(prev => [...prev, optimisticMessage]);

    // Send to Supabase
    const { error } = await supabase.from('messages').insert({
      project_id: project.id,
      user_id: user.id,
      content,
    });

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Error sending message',
        description: error.message,
      });
      // Revert optimistic update
      setMessages(prev => prev.filter(m => m.id !== optimisticMessage.id));
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full">
      {/* Header */}
      <header className="p-4 border-b flex items-center gap-2">
        <Button 
          variant="ghost" 
          size="icon" 
          className="lg:hidden"
          onClick={onBack}
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <Avatar>
          <AvatarImage src={`https://avatar.vercel.sh/${project.client_name}.png`} />
          <AvatarFallback>{project.client_name.substring(0, 2)}</AvatarFallback>
        </Avatar>
        <div>
          <h2 className="font-semibold">{project.name}</h2>
          <p className="text-sm text-muted-foreground">with {project.client_name}</p>
        </div>
      </header>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        <div className="space-y-6">
          {messages.map((message) => {
            const isCurrentUser = message.user_id === user?.id;
            return (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className={cn('flex items-end gap-3', isCurrentUser && 'flex-row-reverse')}
              >
                <Avatar className="h-8 w-8">
                  <AvatarImage src={message.author?.avatar} />
                  <AvatarFallback>{message.author?.name?.substring(0, 2)}</AvatarFallback>
                </Avatar>
                <div
                  className={cn(
                    'max-w-md p-3 rounded-xl',
                    isCurrentUser
                      ? 'bg-primary text-primary-foreground rounded-br-none'
                      : 'bg-muted rounded-bl-none'
                  )}
                >
                  <p className="text-sm">{message.content}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </ScrollArea>

      {/* Input Form */}
      <footer className="p-4 border-t">
        <form onSubmit={handleSendMessage} className="flex items-center gap-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            autoComplete="off"
          />
          <Button type="submit" size="icon" disabled={!newMessage.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </footer>
    </div>
  );
}
