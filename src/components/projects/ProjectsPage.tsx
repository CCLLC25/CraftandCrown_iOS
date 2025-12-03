import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, UserPlus, Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { Project, User } from '@/types';
import { columns } from './columns';
import { DataTable } from './data-table';
import { ProjectForm } from './ProjectForm';
import { ProjectEditDialog } from './ProjectEditDialog';
import { ProjectDetailsDialog } from './ProjectDetailsDialog';
import { ProjectMobileCard } from './ProjectMobileCard';
import { UserForm } from '@/components/users/UserForm';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/hooks/use-toast';

// Helper function to get progress from status
function getProgressFromStatus(status: string): number {
  switch (status) {
    case 'planning':
      return 10;
    case 'in_progress':
      return 50;
    case 'on_hold':
      return 35;
    case 'completed':
      return 100;
    case 'cancelled':
      return 0;
    default:
      return 0;
  }
}

// Helper function to extract progress from description
function extractProgressFromDescription(description: string): number {
  const match = description?.match(/Progress: (\d+)%(?:\n|$)/);
  return match ? parseInt(match[1]) : 0;
}

export function ProjectsPage() {
  const { isAdmin, user } = useAuth();
  const { toast } = useToast();
  
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(true);

  const [isProjectSheetOpen, setIsProjectSheetOpen] = useState(false);
  const [isUserSheetOpen, setIsUserSheetOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | undefined>(undefined);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [viewingProject, setViewingProject] = useState<Project | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);

  const fetchUsersAndProjects = async () => {
    setLoading(true);
    setUsersLoading(true);
    
    // Fetch users first - get all profiles for better selection
    const { data: profiles, error: userError } = await supabase
      .from('profiles')
      .select('*')
      .order('full_name', { ascending: true });
      
    if (userError) {
      toast({ variant: 'destructive', title: 'Error fetching users', description: userError.message });
      setUsers([]);
    } else {
      const mappedUsers: User[] = profiles.map(p => ({
        id: p.id,
        name: p.full_name || 'Unnamed User',
        email: p.email || '',
        role: (p.role as any) || 'client',
        avatar: p.avatar_url || undefined,
      }));
      setUsers(mappedUsers);
    }
    setUsersLoading(false);

    // Fetch projects with real-time data
    let projectsQuery = supabase
      .from('projects')
      .select('*, client:profiles(full_name), assigned_to:profiles(full_name)');
    
    // CRITICAL SECURITY FIX: Clients only see their own projects
    if (!isAdmin && user?.id) {
      projectsQuery = projectsQuery.eq('client_id', user.id);
    }
      
    const { data: projectData, error: projectError } = await projectsQuery;
      
    if (projectError) {
      toast({ variant: 'destructive', title: 'Error fetching projects', description: projectError.message });
      setProjects([]);
    } else {
      const mappedProjects: Project[] = projectData.map((p: any) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        status: p.status,
        client_id: p.client_id,
        client_name: p.client?.full_name || (p.client_id ? 'Unknown Client' : 'No Client Assigned'),
        assigned_to: p.assigned_to,
        start_date: p.start_date ? new Date(p.start_date) : undefined,
        end_date: p.end_date ? new Date(p.end_date) : undefined,
        budget: p.budget,
        address: p.address,
        created_at: new Date(p.created_at),
        updated_at: new Date(p.updated_at),
        // Calculate progress from description, database field, or status
        progress_percentage: extractProgressFromDescription(p.description || '') || p.progress_percentage || getProgressFromStatus(p.status),
        unpaid_balance: p.unpaid_balance || 0,
      }));
      setProjects(mappedProjects);
    }
    
    setLoading(false);
  };

  useEffect(() => {
    fetchUsersAndProjects();

    // Set up real-time subscription for projects
    const projectsSubscription = supabase
      .channel('projects_changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'projects' }, 
        () => {
          // Refresh projects when changes occur
          fetchUsersAndProjects();
        }
      )
      .subscribe();

    // Set up real-time subscription for profiles (users)
    const profilesSubscription = supabase
      .channel('profiles_changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'profiles' }, 
        () => {
          // Refresh users when changes occur
          fetchUsersAndProjects();
        }
      )
      .subscribe();

    return () => {
      projectsSubscription.unsubscribe();
      profilesSubscription.unsubscribe();
    };
  }, []);

  const handleCreateNewProject = () => {
    setSelectedProject(undefined);
    setIsProjectSheetOpen(true);
  };

  const handleCreateNewUser = () => {
    setIsUserSheetOpen(true);
  };

  const handleEdit = (project: Project) => {
    // Only admins can edit projects
    if (!isAdmin) {
      toast({ 
        variant: 'destructive', 
        title: 'Access Denied', 
        description: 'Only administrators can edit projects. Please contact support if you need changes.' 
      });
      return;
    }

    if (users.length === 0) {
      toast({ 
        variant: 'destructive', 
        title: 'Loading...', 
        description: 'Please wait for user data to load before editing.' 
      });
      return;
    }
    setEditingProject(project);
    setEditDialogOpen(true);
  };

  const handleViewDetails = (project: Project) => {
    setViewingProject(project);
    setDetailsDialogOpen(true);
  };

  const handleDelete = async (projectId: string) => {
    const { error } = await supabase.from('projects').delete().match({ id: projectId });
    if (error) {
      toast({ variant: 'destructive', title: 'Error deleting project', description: error.message });
    } else {
      toast({ title: "Project Deleted", description: "The project has been removed." });
      await fetchUsersAndProjects(); // Refresh data
    }
  };

  const handleProjectFormSubmit = async (data: any) => {
    const projectPayload = {
      ...data,
      client_id: data.client_id || null, // Convert empty string to null for database
      updated_at: new Date().toISOString(),
    };

    if (selectedProject) {
      // Update existing project
      const { error } = await supabase.from('projects').update(projectPayload).match({ id: selectedProject.id });
      if (error) {
        toast({ variant: 'destructive', title: 'Error updating project', description: error.message });
      } else {
        toast({ title: "Project Updated", description: "The project details have been saved." });
      }
    } else {
      // Create new project
      const { error } = await supabase.from('projects').insert(projectPayload);
      if (error) {
        toast({ variant: 'destructive', title: 'Error creating project', description: error.message });
      } else {
        toast({ title: "Project Created", description: "The new project has been added." });
      }
    }
    setIsProjectSheetOpen(false);
    await fetchUsersAndProjects(); // Refresh data
  };
  
  const handleUserFormSubmit = async () => {
    setIsUserSheetOpen(false);
    await fetchUsersAndProjects(); // Refresh the user list
  };

  return (
    <div className="container mx-auto p-4 sm:p-6 space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {isAdmin ? 'Projects' : 'My Projects'}
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base">
            {isAdmin 
              ? 'Manage all client projects and track progress'
              : `Welcome back, ${user?.name || 'Client'}! Here are your active projects and their current status.`
            }
          </p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {/* Create Project Button - Admin Only */}
            {isAdmin && (
              <div className="flex justify-center mb-6">
                <Button 
                  onClick={handleCreateNewProject} 
                  className="w-full max-w-md bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 border-0 py-6 text-lg font-semibold"
                >
                  <Plus className="h-5 w-5 mr-3" />
                  Create New Project
                </Button>
              </div>
            )}
            
            {/* Desktop Table View */}
            <div className="hidden md:block">
              <DataTable
                columns={columns({ 
                  onDelete: isAdmin ? handleDelete : undefined, 
                  onViewDetails: handleViewDetails, 
                  isAdmin 
                })}
                data={projects}
              />
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden space-y-4">
              {projects.length === 0 ? (
                <div className="text-center py-12">
                  <h3 className="text-lg font-semibold">No projects yet</h3>
                  <p className="text-muted-foreground">Create your first project to get started.</p>
                </div>
              ) : (
                projects.map((project) => (
                  <ProjectMobileCard
                    key={project.id}
                    project={project}
                    onDelete={isAdmin ? handleDelete : undefined}
                    onViewDetails={handleViewDetails}
                    onProjectUpdated={fetchUsersAndProjects}
                  />
                ))
              )}
            </div>
          </>
        )}
      </motion.div>

      {/* Project Form Dialog - Admin Only */}
      {isAdmin && (
        <Dialog open={isProjectSheetOpen} onOpenChange={setIsProjectSheetOpen}>
          <DialogContent className="sm:max-w-4xl w-full max-h-[95vh] overflow-hidden p-0">
            <ProjectForm
              project={selectedProject}
              users={users}
              onSubmit={handleProjectFormSubmit}
              onCancel={() => setIsProjectSheetOpen(false)}
            />
          </DialogContent>
        </Dialog>
      )}

      {/* User Form Sheet - Admin Only */}
      {isAdmin && (
        <Sheet open={isUserSheetOpen} onOpenChange={setIsUserSheetOpen}>
          <SheetContent className="sm:max-w-md w-full">
            <SheetHeader>
              <SheetTitle>Create New Client</SheetTitle>
              <SheetDescription>
                Add a new client profile to the system. This client can then be assigned to projects.
              </SheetDescription>
            </SheetHeader>
            <UserForm
              onSubmitSuccess={handleUserFormSubmit}
              onCancel={() => setIsUserSheetOpen(false)}
            />
          </SheetContent>
        </Sheet>
      )}

      {/* Project Edit Dialog - Admin Only */}
      {isAdmin && (
        <ProjectEditDialog
          project={editingProject}
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          users={users}
          onProjectUpdated={() => {
            fetchUsersAndProjects();
            setEditingProject(null);
          }}
        />
      )}

      {/* Project Details Dialog */}
      <ProjectDetailsDialog
        project={viewingProject}
        open={detailsDialogOpen}
        onOpenChange={setDetailsDialogOpen}
        onEdit={isAdmin ? () => {
          if (viewingProject) {
            setEditingProject(viewingProject);
            setEditDialogOpen(true);
            setDetailsDialogOpen(false);
          }
        } : undefined}
      />
    </div>
  );
}
