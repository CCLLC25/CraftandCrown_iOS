import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar, DollarSign, MapPin, User, FileText, TrendingUp, Clock, Edit, Sparkles, Target, Zap, X } from 'lucide-react';
import { Project } from '@/types';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';

interface ProjectDetailsDialogProps {
  project: Project | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit?: () => void;
}

const statusConfig = {
  planning: { 
    label: 'Planning', 
    color: 'from-blue-500 to-cyan-500',
    bgColor: 'from-blue-50 to-cyan-50',
    icon: Target,
    accent: 'text-blue-600'
  },
  in_progress: { 
    label: 'In Progress', 
    color: 'from-emerald-500 to-green-500',
    bgColor: 'from-emerald-50 to-green-50',
    icon: Zap,
    accent: 'text-emerald-600'
  },
  on_hold: { 
    label: 'On Hold', 
    color: 'from-amber-500 to-orange-500',
    bgColor: 'from-amber-50 to-orange-50',
    icon: Clock,
    accent: 'text-amber-600'
  },
  completed: { 
    label: 'Completed', 
    color: 'from-slate-500 to-gray-500',
    bgColor: 'from-slate-50 to-gray-50',
    icon: Sparkles,
    accent: 'text-slate-600'
  },
  cancelled: { 
    label: 'Cancelled', 
    color: 'from-red-500 to-pink-500',
    bgColor: 'from-red-50 to-pink-50',
    icon: Target,
    accent: 'text-red-600'
  },
};

export function ProjectDetailsDialog({ project, open, onOpenChange, onEdit }: ProjectDetailsDialogProps) {
  const { isAdmin } = useAuth();
   
  if (!project) return null;

  const statusInfo = statusConfig[project.status];
  const StatusIcon = statusInfo.icon;

  // Extract next milestone from project description (for display only)
  const extractNextMilestone = (description: string): string => {
    const match = description?.match(/Next Milestone: (.+?)(?:\n|$)/);
    return match ? match[1] : 'No milestone set';
  };
  
  const nextMilestone = extractNextMilestone(project.description || '');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="fixed left-[50%] top-[50%] z-[9999] w-full max-w-[700px] max-h-[95vh] translate-x-[-50%] translate-y-[-50%] p-0 overflow-hidden border-0 shadow-2xl bg-white rounded-lg">
        {/* Close button - positioned absolutely for better visibility */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onOpenChange(false)}
          className="absolute top-4 right-4 z-[10000] h-8 w-8 bg-white/20 hover:bg-white/30 text-white border border-white/30 rounded-full shadow-lg backdrop-blur-sm"
        >
          <X className="h-4 w-4" />
        </Button>
        
        {/* Hero Header with animated gradient */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 animate-pulse"></div>
          <div className="absolute inset-0 bg-gradient-to-r from-slate-900 to-slate-800"></div>
          
          {/* Floating particles effect */}
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-4 left-4 w-2 h-2 bg-white rounded-full animate-bounce"></div>
            <div className="absolute top-8 right-8 w-1 h-1 bg-blue-400 rounded-full animate-ping"></div>
            <div className="absolute bottom-8 left-8 w-1.5 h-1.5 bg-purple-400 rounded-full animate-pulse"></div>
          </div>

          <div className="relative p-8 pb-6 text-white">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-white/10 rounded-lg backdrop-blur-sm">
                    <StatusIcon className="h-6 w-6 text-white" />
                  </div>
                  <Badge 
                    variant="outline" 
                    className={cn(
                      'border-white/30 text-white bg-white/10 backdrop-blur-sm',
                      'animate-pulse'
                    )}
                  >
                    {statusInfo.label}
                  </Badge>
                </div>
                
                <DialogTitle className="text-2xl sm:text-3xl font-bold mb-2 bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">
                  {project.name}
                </DialogTitle>
                
                <DialogDescription className="text-slate-300 text-base flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-yellow-400 animate-pulse" />
                  Project Overview & Details
                </DialogDescription>
              </div>
              
              {onEdit && isAdmin && (
                <Button 
                  size="lg"
                  onClick={onEdit}
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 border-0"
                >
                  <Edit className="h-5 w-5 mr-2" />
                  Edit Project
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Content with enhanced styling */}
        <div className="p-8 space-y-6 max-h-[calc(95vh-200px)] overflow-y-auto bg-gradient-to-b from-slate-50 to-white">
          {/* Progress & Milestone Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Progress Card */}
            <Card className="group border-0 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 to-purple-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <CardContent className="relative p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg">
                    <TrendingUp className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-blue-900 uppercase tracking-wider">Progress</p>
                    <p className="text-xs text-blue-600">Current Status</p>
                  </div>
                </div>
                <div className="text-4xl font-bold text-blue-900 mb-3">{project.progress_percentage}%</div>
                <Progress 
                  value={project.progress_percentage} 
                  className="h-3 bg-blue-200 shadow-inner" 
                />
                <div className="mt-3 text-xs text-blue-600 font-medium">
                  {project.progress_percentage < 25 && "Getting Started"}
                  {project.progress_percentage >= 25 && project.progress_percentage < 50 && "Making Progress"}
                  {project.progress_percentage >= 50 && project.progress_percentage < 75 && "Halfway There"}
                  {project.progress_percentage >= 75 && project.progress_percentage < 100 && "Almost Done"}
                  {project.progress_percentage === 100 && "Completed!"}
                </div>
              </CardContent>
            </Card>

            {/* Milestone Card */}
            {nextMilestone !== 'No milestone set' && (
              <Card className="group border-0 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 bg-gradient-to-br from-amber-50 via-orange-50 to-red-50 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-amber-600/5 to-orange-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <CardContent className="relative p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-3 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl shadow-lg">
                      <Target className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-amber-900 uppercase tracking-wider">Next Milestone</p>
                      <p className="text-xs text-amber-600">Target Goal</p>
                    </div>
                  </div>
                  <div className="text-lg font-bold text-amber-900 mb-2">{nextMilestone}</div>
                  <div className="text-xs text-amber-600 font-medium">
                    🎯 Focus on this key deliverable
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Project Details Grid */}
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-xl flex items-center gap-3 text-slate-800">
                <div className="p-2 bg-gradient-to-br from-slate-600 to-slate-700 rounded-lg">
                  <FileText className="h-5 w-5 text-white" />
                </div>
                Project Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Client */}
                <div className="group p-4 bg-gradient-to-r from-slate-50 to-blue-50 rounded-xl border border-slate-200 hover:border-blue-300 transition-all duration-200 hover:shadow-md">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg shadow-md">
                      <User className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Client</p>
                      <p className="text-sm font-bold text-slate-800">{project.client_name}</p>
                    </div>
                  </div>
                </div>

                {/* Budget */}
                <div className="group p-4 bg-gradient-to-r from-slate-50 to-green-50 rounded-xl border border-slate-200 hover:border-green-300 transition-all duration-200 hover:shadow-md">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg shadow-md">
                      <DollarSign className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Budget</p>
                      <p className="text-sm font-bold text-slate-800">
                        ${project.budget?.toLocaleString() || 'Not specified'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Start Date */}
                <div className="group p-4 bg-gradient-to-r from-slate-50 to-purple-50 rounded-xl border border-slate-200 hover:border-purple-300 transition-all duration-200 hover:shadow-md">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg shadow-md">
                      <Calendar className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Start Date</p>
                      <p className="text-sm font-bold text-slate-800">
                        {project.start_date ? format(new Date(project.start_date), 'MMM dd, yyyy') : 'Not set'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* End Date */}
                <div className="group p-4 bg-gradient-to-r from-slate-50 to-orange-50 rounded-xl border border-slate-200 hover:border-orange-300 transition-all duration-200 hover:shadow-md">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-gradient-to-br from-orange-500 to-red-600 rounded-lg shadow-md">
                      <Clock className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">End Date</p>
                      <p className="text-sm font-bold text-slate-800">
                        {project.end_date ? format(new Date(project.end_date), 'MMM dd, yyyy') : 'Not set'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Address */}
              {project.address && (
                <div className="mt-4 p-4 bg-gradient-to-r from-slate-50 to-indigo-50 rounded-xl border border-slate-200">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg shadow-md">
                      <MapPin className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Address</p>
                      <p className="text-sm font-medium text-slate-800">{project.address}</p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Description */}
          {project.description && (
            <Card className="border-0 shadow-lg bg-gradient-to-br from-slate-50 to-blue-50">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl flex items-center gap-3 text-slate-800">
                  <div className="p-2 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-lg">
                    <FileText className="h-5 w-5 text-white" />
                  </div>
                  Description
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-700 leading-relaxed break-words">
                  {project.description || 'No description provided'}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Timeline */}
          <Card className="border-0 shadow-lg bg-gradient-to-br from-slate-50 to-purple-50">
            <CardHeader className="pb-4">
              <CardTitle className="text-xl flex items-center gap-3 text-slate-800">
                <div className="p-2 bg-gradient-to-br from-purple-600 to-pink-700 rounded-lg">
                  <Clock className="h-5 w-5 text-white" />
                </div>
                Project Timeline
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-white/60 rounded-lg border border-purple-200">
                  <span className="text-sm text-slate-600 font-medium">Created</span>
                  <span className="text-sm font-bold text-slate-800">{format(new Date(project.created_at), 'MMM dd, yyyy')}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-white/60 rounded-lg border border-purple-200">
                  <span className="text-sm text-slate-600 font-medium">Last Updated</span>
                  <span className="text-sm font-bold text-slate-800">{format(new Date(project.updated_at), 'MMM dd, yyyy')}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Footer */}
        <div className="border-t border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100 p-6 flex justify-end">
          <Button 
            variant="outline" 
            onClick={() => onOpenChange(false)}
            className="px-8 py-2 border-slate-300 hover:border-slate-400 hover:bg-slate-100 transition-all duration-200"
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
