import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Calendar, CalendarDays, DollarSign, Users, Settings, Trash2, Edit, Plus, FileText, MessageSquare, CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Project, User } from '@/types';
import { format } from 'date-fns';
import { ProjectEditDialog } from '@/components/projects/ProjectEditDialog';
import { MeetingTypesManager } from './MeetingTypesManager';

interface AdminStats {
  totalProjects: number;
  activeProjects: number;
  totalUsers: number;
  pendingInvoices: number;
  totalRevenue: number;
  overdueProjects: number;
}

interface QuickAction {
  id: string;
  action: string;
  project: string;
  client: string;
  priority: 'high' | 'medium' | 'low';
  created_at: Date;
}

export function AdminPanel() {
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<AdminStats>({
    totalProjects: 0,
    activeProjects: 0,
    totalUsers: 0,
    pendingInvoices: 0,
    totalRevenue: 0,
    overdueProjects: 0,
  });
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [quickActions, setQuickActions] = useState<QuickAction[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [newStatus, setNewStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  // Redirect if not admin
  if (!isAdmin) {
    return (
      <div className="p-6">
        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle className="text-center text-red-600">Access Denied</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-center text-muted-foreground">
              You need admin permissions to access this panel.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const fetchAdminData = async () => {
    try {
      setLoading(true);

      // Fetch projects with client info
      const { data: projectsData } = await supabase
        .from('projects')
        .select(`
          *,
          client:profiles(id, full_name, email)
        `)
        .order('updated_at', { ascending: false });

      // Fetch users
      const { data: usersData } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      // Fetch stats
      const { count: totalProjectsCount } = await supabase
        .from('projects')
        .select('*', { count: 'exact', head: true });

      const { count: activeProjectsCount } = await supabase
        .from('projects')
        .select('*', { count: 'exact', head: true })
        .in('status', ['planning', 'in_progress']);

      const { count: usersCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      const { count: pendingInvoicesCount } = await supabase
        .from('invoices')
        .select('*', { count: 'exact', head: true })
        .in('status', ['draft', 'sent']);

      // Calculate total revenue from completed projects
      const { data: completedProjects } = await supabase
        .from('projects')
        .select('budget')
        .eq('status', 'completed');

      const totalRevenue = completedProjects?.reduce((sum, p) => sum + (p.budget || 0), 0) || 0;

      // Get overdue projects (those past end_date and not completed)
      const today = new Date().toISOString().split('T')[0];
      const { count: overdueCount } = await supabase
        .from('projects')
        .select('*', { count: 'exact', head: true })
        .lt('end_date', today)
        .neq('status', 'completed');

      // Fetch recent activities for quick actions
      const { data: activities } = await supabase
        .from('project_activities')
        .select(`
          id,
          description,
          activity_type,
          created_at,
          project:projects(name),
          user:profiles(full_name)
        `)
        .order('created_at', { ascending: false })
        .limit(10);

      setStats({
        totalProjects: totalProjectsCount || 0,
        activeProjects: activeProjectsCount || 0,
        totalUsers: usersCount || 0,
        pendingInvoices: pendingInvoicesCount || 0,
        totalRevenue,
        overdueProjects: overdueCount || 0,
      });

      setProjects(projectsData || []);
      setUsers(usersData || []);

      // Transform activities to quick actions
      const transformedActions: QuickAction[] = (activities || []).map(activity => ({
        id: activity.id,
        action: activity.description,
        project: activity.project?.name || 'Unknown Project',
        client: activity.user?.full_name || 'System',
        priority: activity.activity_type === 'payment_received' ? 'high' : 'medium',
        created_at: new Date(activity.created_at),
      }));

      setQuickActions(transformedActions);
    } catch (error) {
      console.error('Error fetching admin data:', error);
      toast({
        title: "Error",
        description: "Failed to load admin data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const updateProjectStatus = async () => {
    if (!selectedProject || !newStatus) return;

    try {
      const { error } = await supabase
        .from('projects')
        .update({ 
          status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedProject.id);

      if (error) throw error;

      // Log the activity
      await supabase
        .from('project_activities')
        .insert({
          project_id: selectedProject.id,
          user_id: user?.id,
          activity_type: 'status_changed',
          description: `Status changed from ${selectedProject.status.replace('_', ' ')} to ${newStatus.replace('_', ' ')}${statusNote ? ': ' + statusNote : ''}`,
        });

      toast({
        title: "Status Updated",
        description: `Project status changed to ${newStatus.replace('_', ' ')}`,
      });

      // Reset form
      setSelectedProject(null);
      setNewStatus('');
      setStatusNote('');

      // Refresh data
      fetchAdminData();
    } catch (error) {
      console.error('Error updating project status:', error);
      toast({
        title: "Error",
        description: "Failed to update project status",
        variant: "destructive",
      });
    }
  };

  const deleteProject = async (projectId: string) => {
    try {
      const { error } = await supabase
        .from('projects')
        .delete()
        .eq('id', projectId);

      if (error) throw error;

      toast({
        title: "Project Deleted",
        description: "Project has been permanently deleted",
      });

      fetchAdminData();
    } catch (error) {
      console.error('Error deleting project:', error);
      toast({
        title: "Error",
        description: "Failed to delete project",
        variant: "destructive",
      });
    }
  };

  const deleteUser = async (userId: string) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', userId);

      if (error) throw error;

      toast({
        title: "User Deleted",
        description: "User has been permanently deleted",
      });

      fetchAdminData();
    } catch (error) {
      console.error('Error deleting user:', error);
      toast({
        title: "Error",
        description: "Failed to delete user",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'cancelled':
        return <XCircle className="h-4 w-4 text-red-600" />;
      case 'on_hold':
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case 'in_progress':
        return <AlertCircle className="h-4 w-4 text-blue-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'completed':
        return 'default';
      case 'in_progress':
        return 'secondary';
      case 'on_hold':
        return 'outline';
      case 'cancelled':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Admin Panel</h1>
          <p className="text-muted-foreground">Manage projects, users, and business operations</p>
        </div>
        <Button onClick={() => window.location.href = '/projects'}>
          <Plus className="h-4 w-4 mr-2" />
          New Project
        </Button>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Projects</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalProjects}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Projects</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeProjects}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalUsers}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Invoices</CardTitle>
            <CalendarDays className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingInvoices}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats.totalRevenue.toLocaleString()}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue Projects</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.overdueProjects}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="projects" className="space-y-4">
        <TabsList>
          <TabsTrigger value="projects">Projects</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="meetings">Meetings</TabsTrigger>
          <TabsTrigger value="actions">Quick Actions</TabsTrigger>
        </TabsList>

        <TabsContent value="projects" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">Project Management</h2>
            <Button 
              onClick={() => setSelectedProject({} as Project)}
              variant="outline"
            >
              <Edit className="h-4 w-4 mr-2" />
              Bulk Status Update
            </Button>
          </div>

          <div className="grid gap-6">
            {projects.map((project) => (
              <Card key={project.id} className="overflow-hidden">
                <CardHeader className="bg-muted/50">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        {getStatusIcon(project.status)}
                        <CardTitle className="text-xl">{project.name}</CardTitle>
                        <Badge variant={getStatusBadgeVariant(project.status)} className="text-xs">
                          {project.status.replace('_', ' ')}
                        </Badge>
                      </div>
                      <CardDescription className="text-base">
                        <span className="font-medium">Client:</span> {project.client?.full_name || 'No client assigned'}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingProject(project);
                          setEditDialogOpen(true);
                        }}
                        title="Edit Project Details"
                        className="h-9 px-3"
                      >
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedProject(project);
                          setNewStatus(project.status);
                        }}
                        title="Change Status"
                        className="h-9 px-3"
                      >
                        <Settings className="h-4 w-4 mr-1" />
                        Status
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button size="sm" variant="destructive" className="h-9 px-3">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Project</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete "{project.name}"? This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => deleteProject(project.id)}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
                    <div className="space-y-1">
                      <span className="text-sm font-medium text-muted-foreground">Budget</span>
                      <p className="text-lg font-semibold text-green-600">
                        ${project.budget?.toLocaleString() || '0'}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <span className="text-sm font-medium text-muted-foreground">Start Date</span>
                      <p className="text-sm">
                        {project.start_date ? format(new Date(project.start_date), 'MMM dd, yyyy') : 'Not set'}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <span className="text-sm font-medium text-muted-foreground">End Date</span>
                      <p className="text-sm">
                        {project.end_date ? format(new Date(project.end_date), 'MMM dd, yyyy') : 'Not set'}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <span className="text-sm font-medium text-muted-foreground">Last Updated</span>
                      <p className="text-sm">{format(new Date(project.updated_at), 'MMM dd, yyyy')}</p>
                    </div>
                  </div>

                  {project.address && (
                    <div className="mb-4 p-3 bg-muted/30 rounded-lg">
                      <span className="text-sm font-medium text-muted-foreground">Address</span>
                      <p className="text-sm mt-1">{project.address}</p>
                    </div>
                  )}

                  {project.description && (
                    <div className="p-3 bg-muted/30 rounded-lg">
                      <span className="text-sm font-medium text-muted-foreground">Description</span>
                      <p className="text-sm mt-1 whitespace-pre-wrap">{project.description}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">User Management</h2>
            <Button onClick={() => window.location.href = '/signup'}>
              <Plus className="h-4 w-4 mr-2" />
              Add User
            </Button>
          </div>

          <div className="grid gap-4">
            {users.map((user) => (
              <Card key={user.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>{user.full_name}</CardTitle>
                      <CardDescription>{user.email}</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                        {user.role}
                      </Badge>
                      {user.id !== user?.id && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button size="sm" variant="destructive">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete User</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete "{user.full_name}"? This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => deleteUser(user.id)}
                                className="bg-red-600 hover:bg-red-700"
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Phone:</span>
                      <p>{user.phone || 'Not provided'}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Joined:</span>
                      <p>{format(new Date(user.created_at), 'MMM dd, yyyy')}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="meetings" className="space-y-4">
          <MeetingTypesManager />
        </TabsContent>

        <TabsContent value="actions" className="space-y-4">
          <h2 className="text-2xl font-bold">Recent Activities</h2>
          <div className="space-y-4">
            {quickActions.map((action) => (
              <Card key={action.id}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="font-medium">{action.action}</p>
                      <p className="text-sm text-muted-foreground">
                        {action.project} • {action.client}
                      </p>
                    </div>
                    <div className="text-right">
                      <Badge
                        variant={action.priority === 'high' ? 'default' : action.priority === 'medium' ? 'secondary' : 'outline'}
                      >
                        {action.priority}
                      </Badge>
                      <p className="text-xs text-muted-foreground mt-1">
                        {format(action.created_at, 'MMM dd, h:mm a')}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Status Update Dialog */}
      {selectedProject && (
        <AlertDialog open={!!selectedProject} onOpenChange={() => setSelectedProject(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Update Project Status</AlertDialogTitle>
              <AlertDialogDescription>
                Update the status for "{selectedProject.name}"
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="status">New Status</Label>
                <Select value={newStatus} onValueChange={setNewStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="planning">Planning</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="on_hold">On Hold</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="note">Status Note (Optional)</Label>
                <Textarea
                  id="note"
                  placeholder="Add a note about this status change..."
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                />
              </div>
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={updateProjectStatus}>
                Update Status
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {/* Project Edit Dialog */}
      <ProjectEditDialog
        project={editingProject}
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        users={users}
        onProjectUpdated={() => {
          fetchAdminData();
          setEditingProject(null);
        }}
      />
    </div>
  );
}
