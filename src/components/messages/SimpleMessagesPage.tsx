import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Send, ArrowLeft, MessageSquare, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';

interface SimpleProject {
  id: string;
  name: string;
  client_name: string;
  messageCount: number;
}

interface SimpleMessage {
  id: string;
  content: string;
  sender_name: string;
  is_from_contractor: boolean;
  created_at: string;
}

export function SimpleMessagesPage() {
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();
  
  const [projects, setProjects] = useState<SimpleProject[]>([]);
  const [selectedProject, setSelectedProject] = useState<SimpleProject | null>(null);
  const [messages, setMessages] = useState<SimpleMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showNewChatDialog, setShowNewChatDialog] = useState(false);

  // Fetch projects with message counts
  useEffect(() => {
    const fetchProjects = async () => {
      setLoading(true);
      try {
        let projectsQuery = supabase
          .from('projects')
          .select(`
            id,
            name,
            client_id,
            client:profiles(full_name)
          `);

        // For clients, only show their own projects
        if (!isAdmin && user?.id) {
          projectsQuery = projectsQuery.eq('client_id', user.id);
        }

        const { data: projectData, error } = await projectsQuery;

        if (error) throw error;

        if (projectData) {
          const projectsWithCounts = await Promise.all(
            projectData.map(async (project: any) => {
              const { count } = await supabase
                .from('messages')
                .select('*', { count: 'exact', head: true })
                .eq('project_id', project.id);

              return {
                id: project.id,
                name: project.name,
                client_name: project.client?.full_name || 'No Client Assigned',
                messageCount: count || 0,
              };
            })
          );

          setProjects(projectsWithCounts);
        }
      } catch (error) {
        console.error('Error fetching projects:', error);
        toast({
          variant: 'destructive',
          title: 'Error loading projects',
          description: 'Failed to load your projects.',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, [toast, user, isAdmin]);

  // Fetch messages for selected project
  useEffect(() => {
    const fetchMessages = async () => {
      if (!selectedProject) return;

      try {
        const { data: messageData, error } = await supabase
          .from('messages')
          .select(`
            id,
            content,
            created_at,
            sender_id,
            sender:profiles(full_name)
          `)
          .eq('project_id', selectedProject.id)
          .order('created_at', { ascending: true });

        if (error) throw error;

        if (messageData) {
          const formattedMessages: SimpleMessage[] = messageData.map((msg: any) => ({
            id: msg.id,
            content: msg.content,
            sender_name: msg.sender?.full_name || 'Craft & Crown',
            is_from_contractor: !!msg.sender_id, // If has sender_id, it's from contractor
            created_at: msg.created_at,
          }));

          setMessages(formattedMessages);
        }
      } catch (error) {
        console.error('Error fetching messages:', error);
        toast({
          variant: 'destructive',
          title: 'Error loading messages',
          description: 'Failed to load conversation messages.',
        });
      }
    };

    fetchMessages();
  }, [selectedProject, toast]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedProject || !user || sending) return;

    setSending(true);
    try {
      const { data: sentMessage, error } = await supabase
        .from('messages')
        .insert({
          project_id: selectedProject.id,
          sender_id: isAdmin ? user.id : null,
          content: newMessage.trim(),
          message_type: 'text',
          is_read: false,
        })
        .select(`
          id,
          content,
          created_at,
          sender_id,
          sender:profiles(full_name)
        `)
        .single();

      if (error) throw error;

      // Add to messages list
      const newMsg: SimpleMessage = {
        id: sentMessage.id,
        content: sentMessage.content,
        sender_name: user.name,
        is_from_contractor: isAdmin,
        created_at: sentMessage.created_at,
      };

      setMessages(prev => [...prev, newMsg]);
      setNewMessage('');

      // Update project message count
      setProjects(prev =>
        prev.map(p =>
          p.id === selectedProject.id
            ? { ...p, messageCount: p.messageCount + 1 }
            : p
        )
      );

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
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Mobile view when project is selected
  if (selectedProject && window.innerWidth < 1024) {
    return (
      <div className="h-[calc(100vh-4rem)] flex flex-col">
        {/* Mobile Header */}
        <div className="border-b p-4 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSelectedProject(null)}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h3 className="font-semibold">{selectedProject.name}</h3>
            <p className="text-sm text-muted-foreground">{selectedProject.client_name}</p>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-4">
            {messages.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No messages yet.</p>
                <p className="text-sm text-muted-foreground mt-1">Start the conversation!</p>
              </div>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    'flex gap-3',
                    message.is_from_contractor ? 'justify-start' : 'justify-end'
                  )}
                >
                  {message.is_from_contractor && (
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={`https://avatar.vercel.sh/${message.sender_name}.png`} />
                      <AvatarFallback>CC</AvatarFallback>
                    </Avatar>
                  )}
                  
                  <div
                    className={cn(
                      'max-w-xs px-3 py-2 rounded-lg',
                      message.is_from_contractor
                        ? 'bg-muted'
                        : 'bg-primary text-primary-foreground'
                    )}
                  >
                    <p className="text-sm">{message.content}</p>
                    <p className={cn(
                      'text-xs mt-1',
                      message.is_from_contractor ? 'text-muted-foreground' : 'text-primary-foreground/70'
                    )}>
                      {format(new Date(message.created_at), 'MMM d, h:mm a')}
                    </p>
                  </div>
                </div>
              ))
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

  return (
    <>
      {/* Top Banner - Start Conversation */}
      <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-background border-b">
        <div className="container mx-auto p-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Messages & Conversations</h1>
              <p className="text-muted-foreground">Stay connected with your project teams</p>
            </div>
            <Button 
              onClick={() => setShowNewChatDialog(true)} 
              size="lg"
              className="bg-primary hover:bg-primary/90 shadow-lg"
            >
              <MessageSquare className="h-5 w-5 mr-2" />
              Start New Conversation
            </Button>
          </div>
        </div>
      </div>

      <div className="h-[calc(100vh-200px)] flex">
      {/* Project List */}
      <div className={cn(
        'w-full lg:w-80 border-r',
        selectedProject ? 'hidden lg:block' : 'block'
      )}>
        <div className="p-4 border-b">
          <h2 className="text-xl font-semibold">Project Conversations</h2>
        </div>
        <ScrollArea className="h-full">
          <div className="p-2">
            {projects.length === 0 ? (
              <div className="text-center py-8">
                <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No projects available</p>
              </div>
            ) : (
              projects.map((project) => (
                <Card
                  key={project.id}
                  className={cn(
                    'mb-2 cursor-pointer transition-colors hover:bg-muted/50',
                    selectedProject?.id === project.id && 'bg-muted'
                  )}
                  onClick={() => setSelectedProject(project)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium">{project.name}</h4>
                        <p className="text-sm text-muted-foreground">{project.client_name}</p>
                      </div>
                      {project.messageCount > 0 && (
                        <Badge variant="secondary">{project.messageCount}</Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedProject ? (
          <>
            {/* Chat Header */}
            <div className="border-b p-4">
              <h3 className="font-semibold">{selectedProject.name}</h3>
              <p className="text-sm text-muted-foreground">{selectedProject.client_name}</p>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {messages.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No messages yet.</p>
                    <p className="text-sm text-muted-foreground mt-1">Start the conversation!</p>
                  </div>
                ) : (
                  messages.map((message) => (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={cn(
                        'flex gap-3',
                        message.is_from_contractor ? 'justify-start' : 'justify-end'
                      )}
                    >
                      {message.is_from_contractor && (
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={`https://avatar.vercel.sh/${message.sender_name}.png`} />
                          <AvatarFallback>CC</AvatarFallback>
                        </Avatar>
                      )}
                      
                      <div
                        className={cn(
                          'max-w-md px-3 py-2 rounded-lg',
                          message.is_from_contractor
                            ? 'bg-muted'
                            : 'bg-primary text-primary-foreground'
                        )}
                      >
                        <p className="text-sm">{message.content}</p>
                        <p className={cn(
                          'text-xs mt-1',
                          message.is_from_contractor ? 'text-muted-foreground' : 'text-primary-foreground/70'
                        )}>
                          {format(new Date(message.created_at), 'MMM d, h:mm a')}
                        </p>
                      </div>
                    </motion.div>
                  ))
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
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Select a Project</h3>
              <p className="text-muted-foreground">Choose a project to view its conversation</p>
            </div>
          </div>
        )}
      </div>
    </div>

    {/* Simple New Chat Dialog */}
    {showNewChatDialog && (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-background rounded-lg max-w-md w-full p-6">
          <h2 className="text-xl font-semibold mb-4">Start New Conversation</h2>
          <p className="text-muted-foreground mb-6">
            Select a project to start a new conversation or create a new project.
          </p>
          <div className="space-y-3">
            {projects.map((project) => (
              <Button
                key={project.id}
                variant="outline"
                className="w-full justify-start"
                onClick={() => {
                  setSelectedProject(project);
                  setShowNewChatDialog(false);
                }}
              >
                <MessageSquare className="h-4 w-4 mr-2" />
                {project.name} - {project.client_name}
              </Button>
            ))}
          </div>
          <div className="flex gap-2 mt-6">
            <Button variant="outline" onClick={() => setShowNewChatDialog(false)} className="flex-1">
              Cancel
            </Button>
            <Button onClick={() => setShowNewChatDialog(false)} className="flex-1">
              Create New Project
            </Button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
