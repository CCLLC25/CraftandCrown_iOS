import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar, DollarSign, MapPin, User, FileText, TrendingUp, Clock } from 'lucide-react';
import { Project } from '@/types';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface ProjectDetailsDialogProps {
  project: Project | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit?: () => void;
}

const statusConfig = {
  planning: { label: 'Planning', color: 'bg-blue-500/20 text-blue-600 border-blue-500/30' },
  in_progress: { label: 'In Progress', color: 'bg-green-500/20 text-green-600 border-green-500/30' },
  on_hold: { label: 'On Hold', color: 'bg-yellow-500/20 text-yellow-600 border-yellow-500/30' },
  completed: { label: 'Completed', color: 'bg-gray-500/20 text-gray-600 border-gray-500/30' },
  cancelled: { label: 'Cancelled', color: 'bg-red-500/20 text-red-600 border-red-500/30' },
};

export function ProjectDetailsDialog({ project, open, onOpenChange, onEdit }: ProjectDetailsDialogProps) {
  if (!project) return null;

  const statusInfo = statusConfig[project.status];
  
  // Extract next milestone from project description
  const extractNextMilestone = (description: string): string => {
    const match = description?.match(/Next Milestone: (.+?)(?:\n|$)/);
    return match ? match[1] : 'No milestone set';
  };
  
  const nextMilestone = extractNextMilestone(project.description || '');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-2xl">{project.name}</DialogTitle>
              <DialogDescription className="text-base mt-1">
                Project details and status overview
              </DialogDescription>
            </div>
            <Badge variant="outline" className={cn('border', statusInfo.color)}>
              {statusInfo.label}
            </Badge>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Progress Section */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <TrendingUp className="h-5 w-5" />
                Project Progress
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Overall Progress</span>
                  <span className="text-lg font-semibold">{project.progress_percentage}%</span>
                </div>
                <Progress value={project.progress_percentage} className="h-3" />
                
                {nextMilestone !== 'No milestone set' && (
                  <div className="flex items-center gap-2 mt-4 p-3 bg-muted rounded-lg">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Next Milestone</p>
                      <p className="text-sm text-muted-foreground">{nextMilestone}</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Project Information */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <FileText className="h-5 w-5" />
                Project Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-start gap-3">
                  <User className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Client</p>
                    <p className="text-sm text-muted-foreground">{project.client_name}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <DollarSign className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Budget</p>
                    <p className="text-sm text-muted-foreground">
                      ${project.budget?.toLocaleString() || 'Not specified'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Start Date</p>
                    <p className="text-sm text-muted-foreground">
                      {project.start_date ? format(new Date(project.start_date), 'MMM dd, yyyy') : 'Not set'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">End Date</p>
                    <p className="text-sm text-muted-foreground">
                      {project.end_date ? format(new Date(project.end_date), 'MMM dd, yyyy') : 'Not set'}
                    </p>
                  </div>
                </div>
              </div>

              {project.address && (
                <div className="flex items-start gap-3 mt-4 pt-4 border-t">
                  <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Address</p>
                    <p className="text-sm text-muted-foreground">{project.address}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Description */}
          {project.description && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Description</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm whitespace-pre-wrap text-muted-foreground">
                  {project.description.replace(/Next Milestone: .+?\n?/, '').trim() || 'No description provided'}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Dates & Timeline */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2 border-b">
                  <span className="text-sm text-muted-foreground">Created</span>
                  <span className="text-sm font-medium">
                    {format(new Date(project.created_at), 'MMM dd, yyyy')}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-sm text-muted-foreground">Last Updated</span>
                  <span className="text-sm font-medium">
                    {format(new Date(project.updated_at), 'MMM dd, yyyy')}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-between pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          {onEdit && (
            <Button onClick={onEdit}>
              Edit Project
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
