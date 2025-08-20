import { useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, DollarSign, MessageSquare, MoreHorizontal, Edit } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Project, User } from '@/types';
import { cn } from '@/lib/utils';
import { ProjectEditDialog } from '@/components/projects/ProjectEditDialog';
import { useAuth } from '@/contexts/AuthContext';

interface ProjectCardProps {
  project: Project;
  onNavigate: (path: string) => void;
  onProjectUpdated?: () => void;
  users?: User[];
}

const statusColors = {
  planning: 'bg-blue-500',
  in_progress: 'bg-green-500',
  on_hold: 'bg-yellow-500',
  completed: 'bg-gray-500',
  cancelled: 'bg-red-500',
};

const statusLabels = {
  planning: 'Planning',
  in_progress: 'In Progress',
  on_hold: 'On Hold',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export function ProjectCard({ project, onNavigate, onProjectUpdated, users = [] }: ProjectCardProps) {
  const { isAdmin } = useAuth();
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  // Extract next milestone from project description
  const extractNextMilestone = (description: string): string => {
    const match = description?.match(/Next Milestone: (.+?)(?:\n|$)/);
    if (match) return match[1];

    // Fallback to status-based milestone
    switch (project.status) {
      case 'planning':
        return 'Start Construction';
      case 'in_progress':
        return 'Foundation Complete';
      case 'on_hold':
        return 'Resume Work';
      case 'completed':
        return 'Project Complete';
      default:
        return 'TBD';
    }
  };

  const nextMilestone = extractNextMilestone(project.description || '');
  
  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="h-full cursor-pointer shadow-sm hover:shadow-md transition-shadow">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <h3 className="font-semibold text-lg leading-none tracking-tight">
                {project.name}
              </h3>
              <p className="text-sm text-muted-foreground">
                {project.client_name}
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <Badge 
                variant="secondary"
                className={cn('text-white', statusColors[project.status])}
              >
                {statusLabels[project.status]}
              </Badge>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onNavigate(`/projects/${project.id}`)}>
                    View Project
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onNavigate(`/projects/${project.id}/tasks`)}>
                    View Tasks
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onNavigate(`/messages?project=${project.id}`)}>
                    Send Message
                  </DropdownMenuItem>
                  {isAdmin && (
                    <DropdownMenuItem onClick={() => setEditDialogOpen(true)}>
                      <Edit className="h-4 w-4 mr-2" />
                      Edit Project
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {/* Progress */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Progress</span>
              <span className="font-medium">{project.progress_percentage}%</span>
            </div>
            <Progress value={project.progress_percentage} className="h-2" />
          </div>

          {/* Next Milestone */}
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">Next: {nextMilestone}</span>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-2 gap-4 pt-2 border-t">
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Unpaid</p>
                <p className="text-sm font-medium">
                  ${project.unpaid_balance?.toLocaleString() || '0'}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Messages</p>
                <p className="text-sm font-medium">3 new</p>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex gap-2 pt-2">
            <Button 
              size="sm" 
              variant="outline" 
              className="flex-1"
              onClick={() => onNavigate(`/projects/${project.id}`)}
            >
              View Details
            </Button>
            <Button 
              size="sm" 
              className="flex-1"
              onClick={() => onNavigate(`/messages?project=${project.id}`)}
            >
              <MessageSquare className="h-4 w-4 mr-1" />
              Message
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      {isAdmin && (
        <ProjectEditDialog
          project={project}
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          users={users}
          onProjectUpdated={() => {
            onProjectUpdated?.();
            setEditDialogOpen(false);
          }}
        />
      )}
    </motion.div>
  );
}
