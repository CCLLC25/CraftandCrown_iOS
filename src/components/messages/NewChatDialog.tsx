import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MessageSquare, Search, Calendar, MapPin, Building, User, Clock, DollarSign, AlertTriangle, CheckCircle, FolderOpen, Users, Sparkles, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ProjectWithMessages } from '@/lib/messaging-service';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

interface NewChatDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: ProjectWithMessages[];
  onStartChat: (projectId: string) => void;
  isAdmin: boolean;
}

export function NewChatDialog({ 
  open, 
  onOpenChange, 
  projects, 
  onStartChat, 
  isAdmin 
}: NewChatDialogProps) {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredProjects, setFilteredProjects] = useState<ProjectWithMessages[]>([]);
  const [selectedProject, setSelectedProject] = useState<ProjectWithMessages | null>(null);

  // Filter projects based on search
  useEffect(() => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const filtered = projects.filter(project => 
        project.name.toLowerCase().includes(query) ||
        project.client_name.toLowerCase().includes(query) ||
        project.description?.toLowerCase().includes(query)
      );
      setFilteredProjects(filtered);
    } else {
      setFilteredProjects(projects);
    }
  }, [searchQuery, projects]);

  const handleStartChat = () => {
    if (selectedProject) {
      onStartChat(selectedProject.id);
    }
  };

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

  const getStatusLabel = (status: string) => {
    return status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const getPriorityBadge = (project: ProjectWithMessages) => {
    if (project.status === 'in_progress') {
      return <Badge variant="default" className="bg-green-500 hover:bg-green-600">Active</Badge>;
    } else if (project.status === 'planning') {
      return <Badge variant="secondary">Planning</Badge>;
    } else if (project.status === 'on_hold') {
      return <Badge variant="outline" className="border-yellow-500 text-yellow-600">On Hold</Badge>;
    }
    return null;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden bg-background/95 backdrop-blur-sm border-muted/50">
        <DialogHeader className="pb-6">
          <DialogTitle className="flex items-center gap-3 text-2xl">
            <div className="p-2 rounded-full bg-gradient-to-br from-primary/20 to-primary/10">
              <MessageSquare className="h-6 w-6 text-primary" />
            </div>
            Start New Chat
          </DialogTitle>
          <DialogDescription className="text-lg text-muted-foreground">
            Select a project to start a new conversation or create a new project. 
            <span className="text-primary font-medium"> Real-time messaging awaits!</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Search projects, clients, or descriptions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 h-12 bg-background/50 backdrop-blur-sm border-muted/50 focus:border-primary/50 text-lg transition-all"
            />
            {searchQuery && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="absolute right-3 top-1/2 transform -translate-y-1/2"
              >
                <Badge variant="secondary" className="text-xs">
                  {filteredProjects.length} found
                </Badge>
              </motion.div>
            )}
          </div>

          {/* Project List */}
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {filteredProjects.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-12 text-muted-foreground"
              >
                <div className="p-6 bg-muted/30 rounded-full w-24 h-24 mx-auto mb-4 flex items-center justify-center">
                  <FolderOpen className="h-12 w-12 opacity-50" />
                </div>
                <p className="text-lg font-medium mb-2">No projects found</p>
                <p className="text-sm">Try adjusting your search or contact support</p>
              </motion.div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredProjects.map((project, index) => (
                  <motion.div
                    key={project.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ 
                      duration: 0.4, 
                      delay: index * 0.05,
                      type: 'spring',
                      stiffness: 100
                    }}
                    whileHover={{ 
                      scale: 1.02,
                      y: -2,
                      transition: { duration: 0.2 }
                    }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Card 
                      className={cn(
                        "cursor-pointer transition-all duration-200 group relative overflow-hidden border-2",
                        selectedProject?.id === project.id 
                          ? "ring-2 ring-primary border-primary shadow-xl shadow-primary/20" 
                          : "hover:border-primary/30 hover:shadow-lg border-muted/200"
                      )}
                      onClick={() => setSelectedProject(project)}
                    >
                      <CardContent className="p-6">
                        {/* Header */}
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-lg text-foreground group-hover:text-primary transition-colors truncate mb-2">
                              {project.name}
                            </h3>
                            {getPriorityBadge(project)}
                          </div>
                          
                          {selectedProject?.id === project.id && (
                            <motion.div
                              layoutId="selectedProjectIndicator"
                              className="w-3 h-3 bg-primary rounded-full"
                              initial={false}
                              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                            />
                          )}
                        </div>
                        
                        {/* Client Info */}
                        <div className="flex items-center gap-3 mb-4 p-3 bg-muted/30 rounded-lg">
                          <div className="w-8 h-8 bg-primary/20 rounded-full flex items-center justify-center">
                            <Users className="h-4 w-4 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium text-sm">{project.client_name}</p>
                            <p className="text-xs text-muted-foreground">Client</p>
                          </div>
                        </div>
                        
                        {/* Description */}
                        {project.description && (
                          <p className="text-sm text-muted-foreground line-clamp-2 mb-4 leading-relaxed">
                            {project.description}
                          </p>
                        )}
                        
                        {/* Project Details */}
                        <div className="grid grid-cols-2 gap-4 text-xs text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <Clock className="h-3 w-3" />
                            <span>
                              {project.start_date 
                                ? new Date(project.start_date).toLocaleDateString()
                                : 'TBD'
                              }
                            </span>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <div className={cn(
                              "w-2 h-2 rounded-full",
                              getStatusColor(project.status)
                            )} />
                            <span>{getStatusLabel(project.status)}</span>
                          </div>
                        </div>
                        
                        {/* Unread Messages */}
                        {project.unread_count && project.unread_count > 0 && (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                            className="absolute top-4 right-4"
                          >
                            <Badge variant="destructive" className="h-6 min-w-6 text-xs px-2 font-bold animate-pulse">
                              {project.unread_count > 99 ? '99+' : project.unread_count}
                            </Badge>
                          </motion.div>
                        )}
                        
                        {/* Hover Effect */}
                        <div className="absolute inset-0 bg-gradient-to-r from-primary/0 via-primary/0 to-primary/0 group-hover:from-primary/5 group-hover:via-primary/2 group-hover:to-primary/0 transition-all duration-300 rounded-lg" />
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-6 border-t border-muted/50">
            <div className="text-sm text-muted-foreground">
              {selectedProject ? (
                <span className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Selected: <strong className="text-foreground">{selectedProject.name}</strong>
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-muted-foreground" />
                  Select a project to start chatting
                </span>
              )}
            </div>
            
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="px-6 py-2 bg-background/50 backdrop-blur-sm border-muted/200 hover:bg-muted/50"
              >
                Cancel
              </Button>
              
              <Button
                onClick={handleStartChat}
                disabled={!selectedProject}
                className="px-8 py-2 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <MessageSquare className="h-4 w-4 mr-2" />
                Start Chat
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
