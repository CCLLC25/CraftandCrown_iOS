import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Calendar, 
  Clock, 
  TrendingUp, 
  DollarSign, 
  MessageSquare, 
  AlertTriangle,
  FolderOpen,
  FileText,
  Send,
  CheckCircle,
  Circle,
  X
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ProjectCard } from './ProjectCard';
import { DashboardCharts } from './DashboardCharts';
import { DashboardSkeleton } from './DashboardSkeleton';
import { getDashboardStats, getDashboardActivity, getDashboardProjects, type DashboardStats, type DashboardActivity } from '@/lib/dashboard-service';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Project } from '@/types';
import { supabase } from '@/lib/supabase';
import { format } from 'date-fns';

interface Task {
  id: string;
  title: string;
  description?: string;
  due_date?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'todo' | 'in_progress' | 'review' | 'completed';
  project_name: string;
  assigned_to?: string;
}

const iconColorClasses: Record<string, string> = {
  primary: 'bg-primary/10 text-primary',
  blue: 'bg-blue-500/10 text-blue-600',
  yellow: 'bg-yellow-500/10 text-yellow-600',
  green: 'bg-green-500/10 text-green-600',
};

export function Dashboard() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats>({
    activeProjects: 0,
    upcomingTasks: 0,
    pendingInvoices: 0,
    unreadMessages: 0,
  });
  const [activity, setActivity] = useState<DashboardActivity[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedTab, setSelectedTab] = useState('overview');
  const [tasksExpanded, setTasksExpanded] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [statsData, activityData, projectsData] = await Promise.all([
          getDashboardStats(user?.id, isAdmin),
          getDashboardActivity(user?.id, isAdmin),
          getDashboardProjects(user?.id, isAdmin, 6),
        ]);
        setStats(statsData);
        setActivity(activityData);
        setProjects(projectsData);
        
        // Fetch tasks immediately to get accurate stats
        await fetchTasks();
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchDashboardData();
    }
  }, [user, isAdmin]);

  const onNavigate = (path: string) => {
    navigate(path);
  };

  const fetchTasks = async () => {
    try {
      setTasksLoading(true);
      
      let query = supabase
        .from('tasks')
        .select(`
          *,
          project:projects(name)
        `)
        .order('due_date', { ascending: true });

      // If not admin, only show tasks for user's projects
      if (!isAdmin && user?.id) {
        query = query.eq('assigned_to', user.id);
      }

      const { data, error } = await query;

      if (error) throw error;

      const formattedTasks: Task[] = (data || []).map(task => ({
        id: task.id,
        title: task.title,
        description: task.description,
        due_date: task.due_date || '',
        priority: task.priority || 'medium',
        status: task.status || 'todo',
        project_name: task.project?.name || 'Unknown Project',
        assigned_to: task.assigned_to
      }));

      setTasks(formattedTasks);
      
      // Update stats with accurate task count
      setStats(prev => ({
        ...prev,
        upcomingTasks: formattedTasks.length
      }));
    } catch (error) {
      console.error('Error fetching tasks:', error);
    } finally {
      setTasksLoading(false);
    }
  };

  const toggleTasks = async () => {
    if (!tasksExpanded && tasks.length === 0) {
      await fetchTasks();
    }
    setTasksExpanded(!tasksExpanded);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'text-red-800 bg-red-100';
      case 'high': return 'text-red-600 bg-red-50';
      case 'medium': return 'text-yellow-600 bg-yellow-50';
      case 'low': return 'text-green-600 bg-green-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'in_progress': return <Clock className="h-4 w-4 text-blue-600" />;
      case 'review': return <Clock className="h-4 w-4 text-yellow-600" />;
      default: return <Circle className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed': return 'Completed';
      case 'in_progress': return 'In Progress';
      case 'review': return 'In Review';
      default: return 'Todo';
    }
  };

  const isOverdue = (dueDate: string) => {
    if (!dueDate) return false;
    return new Date(dueDate) < new Date();
  };

  const statsConfig = [
    {
      id: 'activeProjects',
      label: 'Active Projects',
      value: stats.activeProjects.toString(),
      icon: Calendar,
      color: 'primary',
      onClick: () => onNavigate('/projects'),
      trend: '+2 this week',
      trendUp: true
    },
    {
      id: 'upcomingTasks',
      label: 'Upcoming Tasks',
      value: tasks.length > 0 ? tasks.length.toString() : stats.upcomingTasks.toString(),
      icon: AlertTriangle,
      color: 'blue',
      onClick: toggleTasks,
      trend: tasks.length > 0 ? `${tasks.filter(t => t.due_date && isOverdue(t.due_date)).length} overdue` : '5 due today',
      trendUp: false
    },
    {
      id: 'pendingInvoices',
      label: 'Pending Invoices',
      value: stats.pendingInvoices.toString(),
      icon: DollarSign,
      color: 'yellow',
      onClick: () => onNavigate('/projects'),
      trend: '$12.5k outstanding',
      trendUp: false
    },
    {
      id: 'unreadMessages',
      label: 'Messages',
      value: stats.unreadMessages.toString(),
      icon: MessageSquare,
      color: 'green',
      onClick: () => onNavigate('/messages'),
      trend: '3 new today',
      trendUp: true
    },
  ];

  // Task Detail Modal State
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  const openTaskDetail = (task: Task) => {
    setSelectedTask(task);
    setTaskModalOpen(true);
  };

  const closeTaskDetail = () => {
    setTaskModalOpen(false);
    setSelectedTask(null);
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="container mx-auto p-4 lg:p-6 space-y-6">
      {/* Welcome Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight">
              {(() => {
                const hour = new Date().getHours();
                let timeGreeting = 'Good morning';
                if (hour >= 12 && hour < 17) {
                  timeGreeting = 'Good afternoon';
                } else if (hour >= 17) {
                  timeGreeting = 'Good evening';
                }
                return `${timeGreeting}, ${user?.name ? user.name.split(' ')[0] : 'User'}!`;
              })()}
            </h1>
            <p className="text-muted-foreground">
              Stay updated on every aspect of your project today.
            </p>
          </div>
          {!isAdmin && (
            <Button onClick={() => onNavigate('/estimates')} className="w-fit">
              <Plus className="h-4 w-4 mr-2" />
              Request Estimate
            </Button>
          )}
        </div>
      </motion.div>

      {/* Quick Stats - Enhanced with 2x2 mobile grid and expandable tasks */}
      <motion.div
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >
        {statsConfig.map(stat => (
          <Card
            key={stat.id}
            className={`cursor-pointer transition-all duration-200 hover:shadow-lg hover:scale-105 hover:border-primary/20 group ${
              stat.id === 'upcomingTasks' && tasksExpanded ? 'ring-2 ring-primary/50 bg-primary/5' : ''
            }`}
            onClick={stat.onClick}
          >
            <CardContent className="p-4 lg:p-6">
              <div className="flex items-center">
                <div className="flex-1">
                  <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                  <p className="text-xl lg:text-2xl font-bold">{stat.value}</p>
                  <p className={`text-xs ${stat.trendUp ? 'text-green-600' : 'text-amber-600'} flex items-center gap-1 mt-1`}>
                    {stat.trendUp ? <TrendingUp className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                    {stat.trend}
                  </p>
                </div>
                <div className={`h-12 w-12 rounded-lg flex items-center justify-center ${iconColorClasses[stat.color]} transition-all duration-200 group-hover:scale-110`}>
                  <stat.icon className="h-6 w-6" />
                </div>
              </div>
              
              {/* Expandable Tasks Content - Only for Upcoming Tasks card */}
              {stat.id === 'upcomingTasks' && tasksExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: 'easeInOut' }}
                  className="overflow-hidden mt-4 pt-4 border-t border-border/50"
                >
                  <div className="space-y-3">
                    {tasksLoading ? (
                      <div className="flex flex-col items-center justify-center py-3">
                        <div className="w-6 h-6 border-2 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                        <p className="text-muted-foreground mt-2 text-xs">Loading...</p>
                      </div>
                    ) : tasks.length === 0 ? (
                      <div className="text-center py-3">
                        <div className="mx-auto w-8 h-8 bg-gradient-to-br from-primary/10 to-primary/20 rounded-full flex items-center justify-center mb-2">
                          <CheckCircle className="h-4 w-4 text-primary" />
                        </div>
                        <h4 className="text-xs font-medium text-foreground">All caught up!</h4>
                        <p className="text-xs text-muted-foreground">
                          {isAdmin ? 'No pending tasks' : 'You\'re all set!'}
                        </p>
                      </div>
                    ) : (
                      <>
                        {/* Header with close button */}
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-primary rounded-full"></div>
                            <h4 className="text-sm font-semibold text-foreground">Tasks</h4>
                            <Badge variant="secondary" className="text-xs px-2 py-0.5">
                              {tasks.length}
                            </Badge>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={toggleTasks}
                            className="h-6 w-6 p-0 hover:bg-muted/50"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>

                        {/* Compact Task List */}
                        <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                          {tasks.slice(0, 4).map((task) => (
                            <div 
                              key={task.id} 
                              className="group p-2.5 bg-muted/40 rounded-lg border border-border/30 hover:bg-muted/60 hover:border-primary/30 transition-all duration-200 cursor-pointer"
                              onClick={() => openTaskDetail(task)} // Open task detail modal instead of navigating
                            >
                              {/* Task Header Row */}
                              <div className="flex items-start justify-between gap-2 mb-1.5">
                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                  {getStatusIcon(task.status)}
                                  <h5 className="text-sm font-medium text-foreground truncate leading-tight">
                                    {task.title}
                                  </h5>
                                </div>
                                <Badge 
                                  variant="outline" 
                                  className={`px-1.5 py-0.5 text-xs font-medium shrink-0 ${getPriorityColor(task.priority)}`}
                                >
                                  {task.priority.charAt(0).toUpperCase()}
                                </Badge>
                              </div>

                              {/* Task Details Row */}
                              <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                                  <FolderOpen className="h-3 w-3 shrink-0" />
                                  <span className="truncate">{task.project_name}</span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <Calendar className="h-3 w-3" />
                                  {task.due_date ? (
                                    <span className={`font-medium ${isOverdue(task.due_date) ? 'text-red-600' : 'text-foreground'}`}>
                                      {format(new Date(task.due_date), 'MMM dd')}
                                    </span>
                                  ) : (
                                    <span>No due date</span>
                                  )}
                                </div>
                              </div>

                              {/* Status Badge */}
                              <div className="mt-2 flex justify-end">
                                <Badge 
                                  variant="secondary" 
                                  className="px-2 py-0.5 text-xs bg-background/80"
                                >
                                  {getStatusText(task.status)}
                                </Badge>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* View More Button */}
                        {tasks.length > 4 && (
                          <div className="pt-2 border-t border-border/30">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="w-full text-xs text-primary hover:text-primary/80 hover:bg-primary/5"
                              onClick={() => onNavigate('/projects')}
                            >
                              View all {tasks.length} tasks
                            </Button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </motion.div>
              )}
            </CardContent>
          </Card>
        ))}
      </motion.div>

      {/* Main Content Tabs */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="projects">Projects</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Recent Activity - Enhanced */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                {activity.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="mx-auto w-12 h-12 bg-muted rounded-lg flex items-center justify-center mb-4">
                      <Clock className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <p className="text-muted-foreground">No recent activity to show.</p>
                    <p className="text-sm text-muted-foreground mt-1">Create a project to get started!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {activity.map((activityItem, index) => (
                      <motion.div
                        key={activityItem.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.1 }}
                        className="flex items-center justify-between py-3 px-4 rounded-lg hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-2 h-2 rounded-full ${
                            activityItem.priority === 'high' ? 'bg-red-500' : 
                            activityItem.priority === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                          }`} />
                          <div>
                            <p className="font-medium">{activityItem.action}</p>
                            <p className="text-sm text-muted-foreground">
                              {new Date(activityItem.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {activityItem.project}
                        </Badge>
                      </motion.div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Quick Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Send className="h-5 w-5" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Button variant="outline" className="h-auto p-4 flex flex-col gap-2" onClick={() => onNavigate('/estimates')}>
                    <FileText className="h-6 w-6" />
                    <span>Request Estimate</span>
                  </Button>
                  <Button variant="outline" className="h-auto p-4 flex flex-col gap-2" onClick={() => onNavigate('/emergency')}>
                    <AlertTriangle className="h-6 w-6" />
                    <span>Emergency Help</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>

        <TabsContent value="projects" className="space-y-6">
          {/* Active Projects - Enhanced */}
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
                {projects.map((project, index) => (
                  <motion.div
                    key={project.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.1 }}
                  >
                    <ProjectCard
                      project={project}
                      onNavigate={onNavigate}
                      users={[]} // Removed users state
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
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          {/* Analytics Charts */}
          <DashboardCharts projects={projects} stats={stats} />
        </TabsContent>
      </Tabs>

      {/* Task Detail Modal */}
      <AnimatePresence>
        {taskModalOpen && selectedTask && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
            onClick={closeTaskDetail}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="bg-background rounded-xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-hidden border border-border/50 backdrop-blur-sm"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-4 sm:p-6 border-b bg-gradient-to-r from-background to-muted/30">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <AlertTriangle className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold text-foreground">Task Details</h2>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-1">Manage task information</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={closeTaskDetail}
                  className="h-8 w-8 hover:bg-muted/50"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Modal Content */}
              <div className="p-4 sm:p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
                <div className="space-y-4 sm:space-y-6">
                  {/* Task Title */}
                  <div>
                    <label className="text-sm font-medium text-muted-foreground mb-2 block">Task Title</label>
                    <input
                      type="text"
                      value={selectedTask.title}
                      onChange={(e) => setSelectedTask({ ...selectedTask, title: e.target.value })}
                      className="w-full p-3 border border-border rounded-lg bg-background text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                      placeholder="Enter task title"
                    />
                  </div>

                  {/* Task Description */}
                  <div>
                    <label className="text-sm font-medium text-muted-foreground mb-2 block">Description</label>
                    <textarea
                      value={selectedTask.description || ''}
                      onChange={(e) => setSelectedTask({ ...selectedTask, description: e.target.value })}
                      className="w-full p-3 border border-border rounded-lg bg-background text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors resize-none"
                      rows={3}
                      placeholder="Enter task description"
                    />
                  </div>

                  {/* Project Name */}
                  <div>
                    <label className="text-sm font-medium text-muted-foreground mb-2 block">Project</label>
                    <input
                      type="text"
                      value={selectedTask.project_name}
                      onChange={(e) => setSelectedTask({ ...selectedTask, project_name: e.target.value })}
                      className="w-full p-3 border border-border rounded-lg bg-background text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                      placeholder="Enter project name"
                    />
                  </div>

                  {/* Priority and Status Row */}
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <label className="text-sm font-medium text-muted-foreground mb-2 block">Priority</label>
                      <select
                        value={selectedTask.priority}
                        onChange={(e) => setSelectedTask({ ...selectedTask, priority: e.target.value as Task['priority'] })}
                        className="w-full p-3 border border-border rounded-lg bg-background text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground mb-2 block">Status</label>
                      <select
                        value={selectedTask.status}
                        onChange={(e) => setSelectedTask({ ...selectedTask, status: e.target.value as Task['status'] })}
                        className="w-full p-3 border border-border rounded-lg bg-background text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                      >
                        <option value="todo">Todo</option>
                        <option value="in_progress">In Progress</option>
                        <option value="review">In Review</option>
                        <option value="completed">Completed</option>
                      </select>
                    </div>
                  </div>

                  {/* Due Date */}
                  <div>
                    <label className="text-sm font-medium text-muted-foreground mb-2 block">Due Date</label>
                    <input
                      type="date"
                      value={selectedTask.due_date || ''}
                      onChange={(e) => setSelectedTask({ ...selectedTask, due_date: e.target.value })}
                      className="w-full p-3 border border-border rounded-lg bg-background text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                    />
                  </div>

                  {/* Assigned To */}
                  <div>
                    <label className="text-sm font-medium text-muted-foreground mb-2 block">Assigned To</label>
                    <input
                      type="text"
                      value={selectedTask.assigned_to || ''}
                      onChange={(e) => setSelectedTask({ ...selectedTask, assigned_to: e.target.value })}
                      className="w-full p-3 border border-border rounded-lg bg-background text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                      placeholder="Enter assignee name"
                    />
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-3 p-4 sm:p-6 border-t bg-muted/30">
                <Button variant="outline" onClick={closeTaskDetail} className="flex-1 sm:flex-none">
                  Cancel
                </Button>
                <Button 
                  onClick={async () => {
                    try {
                      // Update task in Supabase
                      const { error } = await supabase
                        .from('tasks')
                        .update({
                          title: selectedTask.title,
                          description: selectedTask.description,
                          priority: selectedTask.priority,
                          status: selectedTask.status,
                          due_date: selectedTask.due_date || null,
                          assigned_to: selectedTask.assigned_to || null,
                        })
                        .eq('id', selectedTask.id);

                      if (error) throw error;

                      // Refresh tasks
                      await fetchTasks();
                      closeTaskDetail();
                    } catch (error) {
                      console.error('Error updating task:', error);
                    }
                  }}
                  className="flex-1 sm:flex-none"
                >
                  Save Changes
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
