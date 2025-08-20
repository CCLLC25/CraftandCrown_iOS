import React, { useState, useEffect } from 'react';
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

export function ProjectEditDialog({ project, open, onOpenChange, onProjectUpdated, users = [] }: ProjectEditDialogProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  // Helper functions - defined first to avoid hoisting issues
  const extractNextMilestone = (description: string): string => {
    const match = description.match(/Next Milestone: (.+?)(?:\n|$)/);
    return match ? match[1] : '';
  };

  const extractProgress = (description: string): string => {
    const match = description.match(/Progress: (\d+)%(?:\n|$)/);
    return match ? match[1] : '0';
  };

  const updateDescriptionWithMilestone = (description: string, milestone: string, progress?: string): string => {
    // Remove existing milestone and progress entries
    let cleanDescription = description
      .replace(/Next Milestone: .+?(?:\n|$)/g, '')
      .replace(/Progress: \d+%(?:\n|$)/g, '')
      .trim();

    // Add new entries at the beginning
    let prefixText = '';
    if (milestone) {
      prefixText += `Next Milestone: ${milestone}\n`;
    }
    if (progress && progress !== '0') {
      prefixText += `Progress: ${progress}%\n`;
    }

    return prefixText + cleanDescription;
  };

  const form = useForm<ProjectEditFormValues>({
    resolver: zodResolver(projectEditSchema),
    defaultValues: {
      name: project?.name || '',
      description: project?.description || '',
      status: project?.status || 'planning',
      client_id: project?.client_id || 'unassigned',
      budget: project?.budget?.toString() || '',
      address: project?.address || '',
      start_date: project?.start_date ? new Date(project.start_date).toISOString().split('T')[0] : '',
      end_date: project?.end_date ? new Date(project.end_date).toISOString().split('T')[0] : '',
      next_milestone: '', // We'll store this in description
      progress_percentage: extractProgress(project?.description || '') || project?.progress_percentage?.toString() || '0',
    },
  });

  // Reset form when project changes
  useEffect(() => {
    if (project) {
      form.reset({
        name: project.name,
        description: project.description || '',
        status: project.status,
        client_id: project.client_id || 'unassigned',
        budget: project.budget?.toString() || '',
        address: project.address || '',
        start_date: project.start_date ? new Date(project.start_date).toISOString().split('T')[0] : '',
        end_date: project.end_date ? new Date(project.end_date).toISOString().split('T')[0] : '',
        next_milestone: extractNextMilestone(project.description || ''),
        progress_percentage: extractProgress(project.description || '') || project.progress_percentage?.toString() || '0',
      });
    }
  }, [project, form]);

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
      const updatedDescription = updateDescriptionWithMilestone(
        data.description || '',
        data.next_milestone || '',
        data.progress_percentage || '0'
      );

      // Prepare and validate update data (excluding progress_percentage since column doesn't exist)
      const updateData = {
        name: data.name,
        description: updatedDescription,
        status: data.status,
        client_id: data.client_id === 'unassigned' ? null : data.client_id,
        budget: data.budget ? parseFloat(data.budget) : null,
        address: data.address || null,
        start_date: data.start_date || null,
        end_date: data.end_date || null,
        updated_at: new Date().toISOString(),
      };

      console.log('Updating project with data:', updateData);
      console.log('Project ID:', project.id);

      const { error } = await supabase
        .from('projects')
        .update(updateData)
        .eq('id', project.id);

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
        if ('message' in error && error.message) {
          errorMessage = error.message;
        } else if ('details' in error && error.details) {
          errorMessage = error.details;
        } else if ('hint' in error && error.hint) {
          errorMessage = error.hint;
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

  if (!project) return null;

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
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Client</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a client" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="unassigned">No Client Assigned</SelectItem>
                      {users.filter(u => u.role === 'client').map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.name} ({user.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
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
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="budget"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Budget</FormLabel>
                    <FormControl>
                      <Input placeholder="0.00" type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="progress_percentage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Progress %</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="0-100"
                        type="number"
                        min="0"
                        max="100"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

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
            </div>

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
                  <FormMessage />
                </FormItem>
              )}
            />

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
}
