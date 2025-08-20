import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Calendar, MessageSquare, DollarSign, AlertTriangle, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ProjectCard } from './ProjectCard';
import { Project, User } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { getDashboardStats, getDashboardActivity, getDashboardProjects, type DashboardStats, type DashboardActivity } from '@/lib/dashboard-service';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';

interface DashboardProps {
  onNavigate: (path: string) => void;
}

const iconColorClasses: Record<string, string> = {
  primary: 'bg-primary/10 text-primary',
  blue: 'bg-blue-500/10 text-blue-600',
  yellow: 'bg-yellow-500/10 text-yellow-600',
  green: 'bg-green-500/10 text-green-600',
};

export function Dashboard({ onNavigate }: DashboardProps) {
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();
  
  const [stats, setStats] = useState<DashboardStats>({
    activeProjects: 0,
    upcomingTasks: 0,
    pendingInvoices: 0,
    unreadMessages: 0,
  });
  const [activity, setActivity] = useState<DashboardActivity[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      
      try {
        // Fetch all dashboard data in parallel
        const [statsData, activityData, projectsData, usersData] = await Promise.all([
          getDashboardStats(user?.id, isAdmin),
          getDashboardActivity(user?.id, isAdmin),
          getDashboardProjects(user?.id, isAdmin, 6),
          supabase.from('profiles').select('*'),
        ]);

        setStats(statsData);
        setActivity(activityData);
        setProjects(projectsData);

        // Map users data
        const mappedUsers: User[] = (usersData.data || []).map(p => ({
          id: p.id,
          name: p.full_name || 'Unnamed User',
          email: p.email || '',
          role: (p.role as any) || 'client',
          avatar: p.avatar_url || undefined,
        }));
        setUsers(mappedUsers);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        toast({
          variant: 'destructive',
          title: 'Error loading dashboard',
          description: 'Failed to load dashboard data. Please try refreshing.',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user?.id, isAdmin, toast]);

  // Define stats display configuration with navigation paths
  const statsConfig = [
    {
      id: 'activeProjects',
      label: 'Active Projects',
      value: stats.activeProjects.toString(),
      icon: Calendar,
      color: 'primary',
      onClick: () => onNavigate('/projects')
    },
    {
      id: 'upcomingTasks',
      label: 'Upcoming Tasks',
      value: stats.upcomingTasks.toString(),
      icon: AlertTriangle,
      color: 'blue',
      onClick: () => onNavigate('/projects')
    },
    {
      id: 'pendingInvoices',
      label: 'Pending Invoices',
      value: stats.pendingInvoices.toString(),
      icon: DollarSign,
      color: 'yellow',
      onClick: () => onNavigate('/invoices')
    },
    {
      id: 'unreadMessages',
      label: 'Messages',
      value: stats.unreadMessages.toString(),
      icon: MessageSquare,
      color: 'green',
      onClick: () => onNavigate('/messages')
    },
  ];

  if (loading) {
    return (
      <div className="container mx-auto p-6 flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Welcome Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Welcome back, {user?.name?.split(' ')[0]}!</h1>
            <p className="text-muted-foreground">
              Here's what's happening with your projects today.
            </p>
          </div>
          <Button onClick={() => onNavigate('/estimates')} className="w-fit">
            <Plus className="h-4 w-4 mr-2" />
            Request Estimate
          </Button>
        </div>
      </motion.div>

      {/* Quick Stats - Now with real data */}
      <motion.div
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >
        {statsConfig.map(stat => (
          <Card
            key={stat.id}
            className="cursor-pointer transition-all duration-200 hover:shadow-lg hover:scale-105 hover:border-primary/20"
            onClick={stat.onClick}
          >
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="flex-1">
                  <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                </div>
                <div className={`h-12 w-12 rounded-lg flex items-center justify-center ${iconColorClasses[stat.color]} transition-all duration-200 group-hover:scale-110`}>
                  <stat.icon className="h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </motion.div>

      {/* Recent Activity - Now with real data */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {activity.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No recent activity to show.</p>
                <p className="text-sm text-muted-foreground mt-1">Create a project to get started!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {activity.map((activityItem) => (
                  <div key={activityItem.id} className="flex items-center justify-between py-2 border-b last:border-b-0">
                    <div className="space-y-1">
                      <p className="text-sm font-medium">{activityItem.action}</p>
                      <p className="text-xs text-muted-foreground">{activityItem.project}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge 
                        variant={activityItem.priority === 'high' ? 'destructive' : 
                                activityItem.priority === 'medium' ? 'default' : 'secondary'}
                        className="text-xs"
                      >
                        {activityItem.priority}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{activityItem.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Active Projects - Now with real data */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-semibold tracking-tight">Your Projects</h2>
          <Button variant="outline" onClick={() => onNavigate('/projects')}>
            View All Projects
          </Button>
        </div>
        
        {projects.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <div className="space-y-4">
                <div className="mx-auto w-12 h-12 bg-muted rounded-lg flex items-center justify-center">
                  <Calendar className="h-6 w-6 text-muted-foreground" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">No projects yet</h3>
                  <p className="text-muted-foreground">Get started by requesting an estimate for your first project.</p>
                </div>
                <Button onClick={() => onNavigate('/estimates')}>
                  <Plus className="h-4 w-4 mr-2" />
                  Request Estimate
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onNavigate={onNavigate}
                users={users}
                onProjectUpdated={() => {
                  // Refresh dashboard data when project is updated
                  const fetchDashboardData = async () => {
                    try {
                      const [statsData, activityData, projectsData] = await Promise.all([
                        getDashboardStats(user?.id, isAdmin),
                        getDashboardActivity(user?.id, isAdmin),
                        getDashboardProjects(user?.id, isAdmin, 6),
                      ]);
                      setStats(statsData);
                      setActivity(activityData);
                      setProjects(projectsData);
                    } catch (error) {
                      console.error('Error refreshing dashboard:', error);
                    }
                  };
                  fetchDashboardData();
                }}
              />
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
