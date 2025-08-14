import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Loader2, MessageSquare } from 'lucide-react';
import { faker } from '@faker-js/faker';

import { Project, User } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/hooks/use-toast';
import { ProjectChatList } from './ProjectChatList';
import { ChatWindow } from './ChatWindow';
import { cn } from '@/lib/utils';

// MOCK DATA GENERATION
const generateMockProjects = (users: User[]): Project[] =>
  Array.from({ length: 8 }, () => ({
    id: faker.string.uuid(),
    name: faker.commerce.productName() + ' Project',
    client_id: faker.helpers.arrayElement(users)?.id || '',
    client_name: faker.helpers.arrayElement(users)?.name || 'Unknown Client',
    last_message_at: faker.date.recent(),
    last_message_snippet: faker.lorem.sentence(),
    // These fields are not strictly needed for messaging but fill out the type
    description: '',
    status: faker.helpers.arrayElement(['planning', 'in_progress', 'on_hold', 'completed', 'cancelled'] as const),
    start_date: new Date(),
    end_date: new Date(),
    budget: 0,
    unpaid_balance: 0,
    progress_percentage: 50,
    address: '',
    created_at: new Date(),
    updated_at: new Date(),
  })).sort((a, b) => b.last_message_at!.getTime() - a.last_message_at!.getTime());

export function MessagesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  useEffect(() => {
    const fetchUserProjects = async () => {
      if (!user) return;
      setLoading(true);

      // In a real app, you would fetch projects the user is a member of.
      // For now, we'll use mock data.
      const { data: profiles } = await supabase.from('profiles').select('id, full_name');
      const mockUsers: User[] = (profiles || []).map(p => ({
        id: p.id,
        name: p.full_name || 'No Name',
        email: '',
        role: 'client'
      }));
      
      const mockProjects = generateMockProjects(mockUsers);
      setProjects(mockProjects);
      
      // On desktop, select the first project by default. On mobile, let the user choose.
      if (window.innerWidth >= 1024) {
        setSelectedProject(mockProjects[0] || null);
      }
      
      setLoading(false);
    };

    fetchUserProjects();
  }, [user, toast]);

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem)] flex border-t overflow-hidden">
      <div
        className={cn(
          'w-full flex-shrink-0 lg:w-full lg:max-w-xs lg:border-r lg:flex flex-col',
          // On mobile, if a project is selected, this list is hidden.
          selectedProject ? 'hidden lg:flex' : 'flex'
        )}
      >
        <ProjectChatList
          projects={projects}
          selectedProjectId={selectedProject?.id}
          onSelectProject={setSelectedProject}
        />
      </div>
      <main
        className={cn(
          'flex-1 flex flex-col',
          // On mobile, if NO project is selected, this is hidden.
          selectedProject ? 'flex' : 'hidden lg:flex'
        )}
      >
        {selectedProject ? (
          <ChatWindow
            project={selectedProject}
            key={selectedProject.id}
            onBack={() => setSelectedProject(null)}
          />
        ) : (
          <div className="flex-1 flex-col items-center justify-center text-center p-4 hidden lg:flex">
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, type: 'spring' }}
              className="flex flex-col items-center gap-4"
            >
              <div className="p-4 bg-secondary rounded-full">
                <MessageSquare className="h-12 w-12 text-secondary-foreground" />
              </div>
              <h2 className="text-xl font-semibold">Select a conversation</h2>
              <p className="max-w-xs text-muted-foreground">
                Choose a project from the list to view messages or start a new conversation.
              </p>
            </motion.div>
          </div>
        )}
      </main>
    </div>
  );
}
