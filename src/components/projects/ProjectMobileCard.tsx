import { useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Eye, Edit, MessageSquare, Trash, Calendar, DollarSign, MapPin } from 'lucide-react';
import { Project } from '@/types';
import { cn } from '@/lib/utils';
import { ProjectEditDialog } from './ProjectEditDialog';
import { useAuth } from '@/contexts/AuthContext';

interface ProjectMobileCardProps {
  project: Project;
  onEdit: (project: Project) => void;
  onDelete: (projectId: string) => void;
  onViewDetails: (project: Project) => void;
  onProjectUpdated: () => void;
}

const statusConfig = {
  planning: { label: 'Planning', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
  in_progress: { label: 'In Progress', color: 'bg-green-500/20 text-green-400 border-green-500/30' },
  on_hold: { label: 'On Hold', color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' },
  completed: { label: 'Completed', color: 'bg-gray-500/20 text-gray-400 border-gray-500/30' },
  cancelled: { label: 'Cancelled', color: 'bg-red-500/20 text-red-400 border-red-500/30' },
};

export function ProjectMobileCard({ project, onEdit, onDelete, onViewDetails, onProjectUpdated }: ProjectMobileCardProps) {
  const { isAdmin } = useAuth();
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  const statusInfo = statusConfig[project.status];

  // Extract next milestone from project description
  const extractNextMilestone = (description: string): string => {
    const match = description?.match(/Next Milestone: (.+?)(?:\n|$)/);
    return match ? match[1] : 'TBD';
  };

  // Extract progress from project description
  const extractProgress = (description: string): number => {
    const match = description?.match(/Progress: (\d+)%(?:\n|$)/);
    return match ? parseInt(match[1]) : project.progress_percentage;
  };

  const nextMilestone = extractNextMilestone(project.description || '');
  const actualProgress = extractProgress(project.description || '');

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Card className="w-full">
          <CardContent className="p-4">
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-lg truncate">{project.name}</h3>
                <p className="text-sm text-muted-foreground truncate">{project.client_name}</p>
              </div>
              <div className="flex items-center gap-2 ml-2">
                <Badge variant="outline" className={cn('border text-xs', statusInfo.color)}>
                  {statusInfo.label}
                </Badge>
                {isAdmin && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem onClick={() => onViewDetails(project)}>
                        <Eye className="h-4 w-4 mr-2" />
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setEditDialogOpen(true)}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Project
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => console.log('Navigate to messages')}>
                        <MessageSquare className="h-4 w-4 mr-2" />
                        Send Message
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive"
                        onClick={() => onDelete(project.id)}
                      >
                        <Trash className="h-4 w-4 mr-2" />
                        Delete Project
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            </div>

            {/* Progress */}
            <div className="mb-3">
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm text-muted-foreground">Progress</span>
                <span className="text-sm font-medium">{actualProgress}%</span>
              </div>
              <Progress value={actualProgress} className="h-2" />
            </div>

            {/* Next Milestone */}
            {nextMilestone !== 'TBD' && (
              <div className="flex items-center gap-2 mb-3">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">Next: {nextMilestone}</span>
              </div>
            )}

            {/* Details Grid */}
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-muted-foreground">Budget</p>
                  <p className="font-medium">
                    ${project.budget?.toLocaleString() || '0'}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-muted-foreground">End Date</p>
                  <p className="font-medium">
                    {project.end_date ? new Date(project.end_date).toLocaleDateString() : 'Not set'}
                  </p>
                </div>
              </div>
            </div>

            {/* Address */}
            {project.address && (
              <div className="flex items-start gap-2 mt-3 pt-3 border-t">
                <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-muted-foreground text-xs">Address</p>
                  <p className="text-sm break-words">{project.address}</p>
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div className="flex gap-2 mt-4 pt-3 border-t">
              <Button 
                size="sm" 
                variant="outline" 
                className="flex-1"
                onClick={() => onViewDetails(project)}
              >
                <Eye className="h-4 w-4 mr-1" />
                View
              </Button>
              {isAdmin && (
                <Button 
                  size="sm" 
                  className="flex-1"
                  onClick={() => setEditDialogOpen(true)}
                >
                  <Edit className="h-4 w-4 mr-1" />
                  Edit
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Edit Dialog */}
      {isAdmin && (
        <ProjectEditDialog
          project={project}
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          onProjectUpdated={() => {
            onProjectUpdated();
            setEditDialogOpen(false);
          }}
        />
      )}
    </>
  );
}
