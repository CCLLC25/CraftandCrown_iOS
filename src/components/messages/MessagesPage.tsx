import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Loader2, MessageSquare } from 'lucide-react';

import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { ProjectChatList } from './ProjectChatList';
import { ChatWindow } from './ChatWindow';
import { cn } from '@/lib/utils';
import { getProjectsWithMessages, type ProjectWithMessages } from '@/lib/messaging-service';

export function MessagesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [projects, setProjects] = useState<ProjectWithMessages[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState<ProjectWithMessages | null>(null);

  useEffect(() => {
    const fetchUserProjects = async () => {
      if (!user) return;
      setLoading(true);

      try {
        const projectsWithMessages = await getProjectsWithMessages(user.id);
        setProjects(projectsWithMessages);
        
        // On desktop, select the first project by default. On mobile, let the user choose.
        if (window.innerWidth >= 1024 && projectsWithMessages.length > 0) {
          setSelectedProject(projectsWithMessages[0]);
        }
      } catch (error) {
        console.error('Error fetching projects:', error);
        toast({
          variant: 'destructive',
          title: 'Error loading conversations',
          description: 'Failed to load your project conversations.',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchUserProjects();
  }, [user, toast]);

  const handleProjectUpdate = (updatedProject: ProjectWithMessages) => {
    setProjects(prev => 
      prev.map(p => p.id === updatedProject.id ? updatedProject : p)
        .sort((a, b) => {
          const aTime = a.last_message_at?.getTime() || 0;
          const bTime = b.last_message_at?.getTime() || 0;
          return bTime - aTime;
        })
    );
    
    // Update selected project if it's the same one
    if (selectedProject?.id === updatedProject.id) {
      setSelectedProject(updatedProject);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, type: 'spring' }}
          className="flex flex-col items-center gap-4 text-center p-4"
        >
          <div className="p-4 bg-secondary rounded-full">
            <MessageSquare className="h-12 w-12 text-secondary-foreground" />
          </div>
          <h2 className="text-xl font-semibold">No conversations yet</h2>
          <p className="max-w-xs text-muted-foreground">
            You don't have any project conversations. Once you have projects, you can communicate with your contractor here.
          </p>
        </motion.div>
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
            onProjectUpdate={handleProjectUpdate}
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
