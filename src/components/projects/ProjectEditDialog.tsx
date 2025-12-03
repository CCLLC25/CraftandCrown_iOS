import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';
import { Project, User } from '@/types';
import { Plus, Users } from 'lucide-react';
import React from 'react'; // Added missing import

const projectEditSchema = z.object({
  name: z.string().min(3, "Project name must be at least 3 characters."),
  description: z.string().optional(),
  status: z.enum(['planning', 'in_progress', 'on_hold', 'completed', 'cancelled']),
  client_id: z.string().optional(),
  budget: z.string().optional(),
  address: z.string().optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  next_milestone: z.string().optional(),
  progress_percentage: z.string().optional().refine((val) => {
    if (!val) return true;
    const num = parseInt(val);
    return !isNaN(num) && num >= 0 && num <= 100;
  }, "Progress must be a number between 0 and 100"),
});

type ProjectEditFormValues = z.infer<typeof projectEditSchema>;

interface ProjectEditDialogProps {
  project: Project | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProjectUpdated: () => void;
  users?: User[];
}

// Helper function to get project phase based on progress
const getProjectPhase = (progress: number): string => {
  if (progress >= 0 && progress <= 15) return '🎯 Planning';
  if (progress >= 16 && progress <= 74) return '🚀 In Progress';
  if (progress >= 75 && progress <= 85) return '🔧 Finalizing Project';
  if (progress >= 86 && progress <= 99) return '✅ Final Inspection';
  if (progress === 100) return '🎉 Completed';
  return '❓ Unknown';
};

export function ProjectEditDialog({ project, open, onOpenChange, onProjectUpdated, users = [] }: ProjectEditDialogProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formReady, setFormReady] = useState(false);
  const [clientValue, setClientValue] = useState<string>('none');
  const hasHadUsers = React.useRef(false);

  // Validate users prop
  const validUsers = React.useMemo(() => {
    console.log('ProjectEditDialog: Raw users prop:', users);
    console.log('ProjectEditDialog: Users type:', typeof users);
    console.log('ProjectEditDialog: Users is array:', Array.isArray(users));
    console.log('ProjectEditDialog: Users length:', users?.length);
    
    if (!Array.isArray(users)) {
      console.warn('ProjectEditDialog: users prop is not an array:', users);
      return [];
    }
    
    const filtered = users.filter(user => 
      user && 
      typeof user === 'object' && 
      user.id && 
      user.name && 
      user.email && 
      user.role
    );
    
    console.log('ProjectEditDialog: Filtered valid users:', filtered);
    
    // Track if we've ever had valid users
    if (filtered.length > 0) {
      hasHadUsers.current = true;
    }
    
    return filtered;
  }, [users]);

  console.log('ProjectEditDialog: users prop:', users);
  console.log('ProjectEditDialog: validUsers:', validUsers);
  console.log('ProjectEditDialog: hasHadUsers.current:', hasHadUsers.current);

  // Helper functions - defined first to avoid hoisting issues
  const extractNextMilestone = (description: string): string => {
    if (!description) return '';
    
    const match = description.match(/Next Milestone:\s*(.+?)(?:\n|$)/i);
    return match ? match[1].trim() : '';
  };

  const updateDescriptionWithMilestone = (description: string, milestone: string): string => {
    // If no milestone is provided, just return the original description
    if (!milestone || !milestone.trim()) {
      return description;
    }

    // Remove any existing milestone entries to avoid duplication
    let cleanDescription = description
      .replace(/Next Milestone: .+?(?:\n|$)/g, '')
      .trim();

    // Only add milestone if it's different from what's already in the description
    const existingMilestone = extractNextMilestone(description);
    if (existingMilestone === milestone.trim()) {
      return description; // No change needed
    }

    // Add new milestone at the beginning
    return `Next Milestone: ${milestone.trim()}\n${cleanDescription}`;
  };

  const form = useForm<ProjectEditFormValues>({
    resolver: zodResolver(projectEditSchema),
    defaultValues: {
      name: project?.name || '',
      description: project?.description || '',
      status: project?.status || 'planning',
      client_id: project?.client_id || 'none',
      budget: project?.budget?.toString() || '',
      address: project?.address || '',
      start_date: project?.start_date ? new Date(project.start_date).toISOString().split('T')[0] : '',
      end_date: project?.end_date ? new Date(project.end_date).toISOString().split('T')[0] : '',
      next_milestone: extractNextMilestone(project?.description || ''),
      progress_percentage: project?.progress_percentage?.toString() || '0',
    },
  });

  // Mark form as ready after initialization
  useEffect(() => {
    if (form && project && (users?.length > 0 || hasHadUsers.current)) {
      console.log('ProjectEditDialog: Setting formReady to true');
      console.log('ProjectEditDialog: users available:', users?.length);
      console.log('ProjectEditDialog: hasHadUsers:', hasHadUsers.current);
      setFormReady(true);
    } else {
      console.log('ProjectEditDialog: Form not ready yet');
      console.log('ProjectEditDialog: form:', !!form);
      console.log('ProjectEditDialog: project:', !!project);
      console.log('ProjectEditDialog: users:', users);
      console.log('ProjectEditDialog: users.length:', users?.length);
      console.log('ProjectEditDialog: hasHadUsers:', hasHadUsers.current);
    }
  }, [form, project, users]);

  // Reset form when project changes
  useEffect(() => {
    if (project) {
      const clientId = project.client_id && typeof project.client_id === 'string' ? project.client_id : '';
      
      // Update controlled state
      setClientValue(clientId || 'none');
      
      form.reset({
        name: project.name || '',
        description: project.description || '',
        status: project.status || 'planning',
        client_id: clientId,
        budget: project.budget?.toString() || '',
        address: project.address || '',
        start_date: project.start_date ? new Date(project.start_date).toISOString().split('T')[0] : '',
        end_date: project.end_date ? new Date(project.end_date).toISOString().split('T')[0] : '',
        next_milestone: extractNextMilestone(project.description || ''),
        progress_percentage: project.progress_percentage?.toString() || '0',
      });
    }
  }, [project, form]);

  // Don't render if no project - AFTER all hooks are called
  if (!project) {
    return null;
  }

  // Additional safety check - ensure project has required fields
  if (!project.id || !project.name) {
    console.error('Project missing required fields:', project);
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Error</DialogTitle>
            <DialogDescription>
              Invalid project data. Please try again.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-destructive">Project data is incomplete or corrupted.</p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  // Don't render form until it's ready
  if (!formReady) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Edit Project</DialogTitle>
            <DialogDescription>
              Loading project data...
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Debug: Check if users prop is being passed
  console.log('ProjectEditDialog: About to render form');
  console.log('ProjectEditDialog: users prop received:', users);
  console.log('ProjectEditDialog: users.length:', users?.length);
  console.log('ProjectEditDialog: validUsers.length:', validUsers.length);

  const onSubmit = async (data: ProjectEditFormValues) => {
    if (!project || !project.id) {
      toast({
        title: "Error",
        description: "Invalid project data. Please try again.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const finalDescription = updateDescriptionWithMilestone(
        data.description || '',
        data.next_milestone || ''
      );

      // Prepare and validate update data
      const updateData = {
        name: data.name,
        description: finalDescription,
        status: data.status,
        client_id: data.client_id === '' ? null : data.client_id,
        budget: data.budget ? parseFloat(data.budget) : null,
        address: data.address || null,
        start_date: data.start_date || null,
        end_date: data.end_date || null,
        progress_percentage: data.progress_percentage ? parseInt(data.progress_percentage) : 0,
        updated_at: new Date().toISOString(),
      };

      console.log('Updating project with data:', updateData);
      console.log('Project ID:', project.id);

      const { error } = await supabase
        .from('projects')
        .update({
          name: data.name,
          description: finalDescription,
          status: data.status,
          client_id: data.client_id === 'none' ? null : data.client_id,
          budget: data.budget ? parseFloat(data.budget) : null,
          address: data.address || null,
          start_date: data.start_date || null,
          end_date: data.end_date || null,
          progress_percentage: data.progress_percentage ? parseInt(data.progress_percentage) : 0,
          updated_at: new Date().toISOString(),
        })
        .match({ id: project.id });

      if (error) throw error;

      // Log the activity (don't fail the update if this fails)
      try {
        await supabase
          .from('project_activities')
          .insert({
            project_id: project.id,
            activity_type: 'updated',
            description: `Project details updated`,
          });
      } catch (activityError) {
        console.warn('Failed to log activity:', activityError);
        // Don't throw here - the project update was successful
      }

      toast({
        title: "Project Updated",
        description: "Project details have been successfully updated.",
      });

      onProjectUpdated();
      onOpenChange(false);
    } catch (error) {
      console.error('Error updating project:', error);
      console.error('Error details:', JSON.stringify(error, null, 2));

      // Extract meaningful error message
      let errorMessage = "Failed to update project details.";
      if (error && typeof error === 'object') {
        const errorObj = error as any;
        if (errorObj.message) {
          errorMessage = String(errorObj.message);
        } else if (errorObj.details) {
          errorMessage = String(errorObj.details);
        } else if (errorObj.hint) {
          errorMessage = String(errorObj.hint);
        }
      }

      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  try {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Project</DialogTitle>
            <DialogDescription>
              Make changes to the project details. Click save when you're done.
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Project Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Project name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="planning">Planning</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="on_hold">On Hold</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="client_id"
                render={({ field }) => {
                  try {
                    // Show all users from profiles, not just clients
                    const allUsers = validUsers;
                    console.log('=== CLIENT FIELD DEBUG ===');
                    console.log('validUsers:', validUsers);
                    console.log('allUsers:', allUsers);
                    console.log('allUsers.length:', allUsers.length);
                    console.log('field.value:', field.value);
                    console.log('clientValue:', clientValue);
                    console.log('=== END CLIENT FIELD DEBUG ===');
                    
                    return (
                      <FormItem>
                        <FormLabel>Client</FormLabel>
                        <Select 
                          onValueChange={(value) => {
                            setClientValue(value);
                            field.onChange(value === 'none' ? '' : value);
                          }} 
                          value={clientValue}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a client" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="none">No Client Assigned</SelectItem>
                            {allUsers.length > 0 ? (
                              allUsers.map((user) => (
                                <SelectItem key={user.id} value={user.id}>
                                  {user.name} ({user.email}) - {user.role}
                                </SelectItem>
                              ))
                            ) : (
                              <SelectItem value="no-users" disabled>
                                No users available
                              </SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    );
                  } catch (error) {
                    console.error('Error rendering client_id field:', error);
                    return (
                      <FormItem>
                        <FormLabel>Client</FormLabel>
                        <div className="text-destructive text-sm">Error loading client selection</div>
                      </FormItem>
                    );
                  }
                }}
              />

              <FormField
                control={form.control}
                name="next_milestone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Next Milestone</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., Foundation Complete, Framing Done, Electrical Rough-in"
                        {...field}
                      />
                    </FormControl>
                    <div className="text-xs text-muted-foreground">
                      This milestone will be automatically added to the project description for client visibility.
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="budget"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Budget ($)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="e.g., 50000" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

              </div>

              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl>
                      <Input placeholder="Project address" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="start_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="end_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="progress_percentage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Progress (%)</FormLabel>
                    <FormControl>
                      <div className="space-y-2">
                        <Input 
                          type="number" 
                          min="0"
                          max="100"
                          placeholder="0-100" 
                          {...field} 
                        />
                        {field.value && (
                          <div className="text-sm text-muted-foreground bg-muted p-2 rounded-md">
                            <span className="font-medium">Current Phase:</span> {getProjectPhase(parseInt(field.value) || 0)}
                          </div>
                        )}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Project description and notes" 
                        className="min-h-[100px]"
                        {...field} 
                      />
                    </FormControl>
                    <div className="text-xs text-muted-foreground">
                      The Next Milestone will be automatically added to the beginning of this description for client visibility.
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Add Task Button */}
              <div className="pt-4 border-t border-border/50">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    // TODO: Implement add task functionality
                    toast({
                      title: "Add Task",
                      description: "Task creation will be implemented in the next update.",
                    });
                  }}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Task to This Project
                </Button>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? 'Saving...' : 'Save Changes'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    );
  } catch (error) {
    console.error('Error rendering ProjectEditDialog:', error);
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Error</DialogTitle>
            <DialogDescription>
              There was an error loading the project edit form. Please try again.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-destructive">Failed to load project edit form. Please refresh the page and try again.</p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }
}
