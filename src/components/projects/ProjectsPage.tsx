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
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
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
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const [isProjectSheetOpen, setIsProjectSheetOpen] = useState(false);
  const [isUserSheetOpen, setIsUserSheetOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | undefined>(undefined);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [viewingProject, setViewingProject] = useState<Project | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);

  const fetchUsersAndProjects = async () => {
    setLoading(true);
    
    // Fetch users first
    const { data: profiles, error: userError } = await supabase.from('profiles').select('*');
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

    // Fetch projects
    const { data: projectData, error: projectError } = await supabase.from('projects').select('*, client:profiles(full_name)');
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
  }, []);

  const handleCreateNewProject = () => {
    setSelectedProject(undefined);
    setIsProjectSheetOpen(true);
  };

  const handleCreateNewUser = () => {
    setIsUserSheetOpen(true);
  };

  const handleEdit = (project: Project) => {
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
    <div className="container mx-auto p-6 space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
            <p className="text-muted-foreground">
              View, create, and manage all client projects.
            </p>
          </div>
          {isAdmin && (
            <div className="flex gap-2">
              <Button onClick={handleCreateNewUser} variant="outline">
                <UserPlus className="h-4 w-4 mr-2" />
                Create Client
              </Button>
              <Button onClick={handleCreateNewProject}>
                <Plus className="h-4 w-4 mr-2" />
                Create Project
              </Button>
            </div>
          )}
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
            {/* Desktop Table View */}
            <div className="hidden md:block">
              <DataTable
                columns={columns({ onEdit: handleEdit, onDelete: handleDelete, onViewDetails: handleViewDetails, isAdmin })}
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
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    onViewDetails={handleViewDetails}
                    onProjectUpdated={fetchUsersAndProjects}
                  />
                ))
              )}
            </div>
          </>
        )}
      </motion.div>

      <Sheet open={isProjectSheetOpen} onOpenChange={setIsProjectSheetOpen}>
        <SheetContent className="sm:max-w-2xl w-full">
          <SheetHeader>
            <SheetTitle>{selectedProject ? 'Edit Project' : 'Create New Project'}</SheetTitle>
          </SheetHeader>
          <ProjectForm
            project={selectedProject}
            users={users}
            onSubmit={handleProjectFormSubmit}
            onCancel={() => setIsProjectSheetOpen(false)}
          />
        </SheetContent>
      </Sheet>

      <Sheet open={isUserSheetOpen} onOpenChange={setIsUserSheetOpen}>
        <SheetContent className="sm:max-w-md w-full">
          <SheetHeader>
            <SheetTitle>Create New Client</SheetTitle>
          </SheetHeader>
          <UserForm
            onSubmitSuccess={handleUserFormSubmit}
            onCancel={() => setIsUserSheetOpen(false)}
          />
        </SheetContent>
      </Sheet>

      {/* Project Edit Dialog */}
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

      {/* Project Details Dialog */}
      <ProjectDetailsDialog
        project={viewingProject}
        open={detailsDialogOpen}
        onOpenChange={setDetailsDialogOpen}
        onEdit={() => {
          if (viewingProject) {
            setEditingProject(viewingProject);
            setEditDialogOpen(true);
            setDetailsDialogOpen(false);
          }
        }}
      />
    </div>
  );
}
