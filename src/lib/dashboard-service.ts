import { supabase } from './supabase';

export interface DashboardStats {
  activeProjects: number;
  upcomingTasks: number;
  pendingInvoices: number;
  unreadMessages: number;
}

export interface DashboardActivity {
  id: string;
  action: string;
  project: string;
  time: string;
  priority: 'high' | 'medium' | 'low';
  created_at: Date;
}

export const getDashboardStats = async (userId?: string, isAdmin?: boolean): Promise<DashboardStats> => {
  try {
    // For admins, show all data. For clients, filter by their user ID
    let projectsQuery = supabase
      .from('projects')
      .select('*', { count: 'exact', head: true })
      .in('status', ['planning', 'in_progress']);

    if (!isAdmin && userId) {
      projectsQuery = projectsQuery.eq('client_id', userId);
    }

    const { count: activeProjectsCount } = await projectsQuery;

    let upcomingTasksCount = 0;
    let pendingInvoicesCount = 0;

    if (!isAdmin && userId) {
      // For clients, first get their project IDs
      const { data: userProjects } = await supabase
        .from('projects')
        .select('id')
        .eq('client_id', userId);

      const projectIds = userProjects?.map(p => p.id) || [];

      if (projectIds.length > 0) {
        // Get upcoming tasks count for client's projects
        const { count: taskCount } = await supabase
          .from('tasks')
          .select('*', { count: 'exact', head: true })
          .in('status', ['pending', 'in_progress'])
          .in('project_id', projectIds);

        upcomingTasksCount = taskCount || 0;

        // Get pending invoices count for client's projects
        const { count: invoiceCount } = await supabase
          .from('invoices')
          .select('*', { count: 'exact', head: true })
          .in('status', ['draft', 'sent'])
          .in('project_id', projectIds);

        pendingInvoicesCount = invoiceCount || 0;
      }
    } else {
      // For admins, get all tasks and invoices
      const { count: taskCount } = await supabase
        .from('tasks')
        .select('*', { count: 'exact', head: true })
        .in('status', ['pending', 'in_progress']);

      upcomingTasksCount = taskCount || 0;

      const { count: invoiceCount } = await supabase
        .from('invoices')
        .select('*', { count: 'exact', head: true })
        .in('status', ['draft', 'sent']);

      pendingInvoicesCount = invoiceCount || 0;
    }

    // Get unread messages count
    let messagesQuery = supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('is_read', false);

    if (!isAdmin && userId) {
      // For clients, only show messages sent to them
      messagesQuery = messagesQuery.eq('recipient_id', userId);
    }

    const { count: unreadMessagesCount } = await messagesQuery;

    const stats: DashboardStats = {
      activeProjects: activeProjectsCount || 0,
      upcomingTasks: upcomingTasksCount || 0,
      pendingInvoices: pendingInvoicesCount || 0,
      unreadMessages: unreadMessagesCount || 0,
    };

    return stats;
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    console.error('Error details:', JSON.stringify(error, null, 2));
    return {
      activeProjects: 0,
      upcomingTasks: 0,
      pendingInvoices: 0,
      unreadMessages: 0,
    };
  }
};

export const getDashboardActivity = async (userId?: string, isAdmin?: boolean): Promise<DashboardActivity[]> => {
  try {
    let recentActivities;

    if (!isAdmin && userId) {
      // For clients, first get their project IDs, then filter activities
      const { data: userProjects } = await supabase
        .from('projects')
        .select('id')
        .eq('client_id', userId);

      const projectIds = userProjects?.map(p => p.id) || [];

      if (projectIds.length === 0) {
        return []; // No projects for this user
      }

      const { data: activities } = await supabase
        .from('project_activities')
        .select(`
          id,
          description,
          activity_type,
          created_at,
          project:projects(name)
        `)
        .in('project_id', projectIds)
        .order('created_at', { ascending: false })
        .limit(5);

      recentActivities = activities;
    } else {
      // For admins, show all activities
      const { data: activities } = await supabase
        .from('project_activities')
        .select(`
          id,
          description,
          activity_type,
          created_at,
          project:projects(name)
        `)
        .order('created_at', { ascending: false })
        .limit(5);

      recentActivities = activities;
    }

    if (!recentActivities) return [];

    const activities: DashboardActivity[] = recentActivities.map((activity: any) => {
      const timeAgo = getTimeAgo(new Date(activity.created_at));

      return {
        id: activity.id,
        action: activity.description,
        project: activity.project?.name || 'Unknown Project',
        time: timeAgo,
        priority: getPriorityFromActivityType(activity.activity_type),
        created_at: new Date(activity.created_at),
      };
    });

    return activities;
  } catch (error) {
    console.error('Error fetching dashboard activity:', error);
    console.error('Activity error details:', JSON.stringify(error, null, 2));

    // Fallback to project updates if activity log fails
    try {
      const { data: recentProjects } = await supabase
        .from('projects')
        .select('id, name, updated_at, status')
        .order('updated_at', { ascending: false })
        .limit(3);

      if (!recentProjects) return [];

      return recentProjects.map((project: any) => ({
        id: project.id,
        action: `Project status: ${project.status.replace('_', ' ')}`,
        project: project.name,
        time: getTimeAgo(new Date(project.updated_at)),
        priority: getPriorityFromStatus(project.status),
        created_at: new Date(project.updated_at),
      }));
    } catch (fallbackError) {
      console.error('Fallback activity fetch also failed:', fallbackError);
      return [];
    }
  }
};

export const getDashboardProjects = async (userId?: string, isAdmin?: boolean, limit: number = 6) => {
  try {
    let projectsQuery = supabase
      .from('projects')
      .select('*, client:profiles(full_name)')
      .order('updated_at', { ascending: false })
      .limit(limit);

    // For clients, only show their own projects
    if (!isAdmin && userId) {
      projectsQuery = projectsQuery.eq('client_id', userId);
    }

    const { data: projectData, error } = await projectsQuery;

    if (error) throw error;

    if (!projectData) return [];

    // Map to our Project type
    const projects = projectData.map((p: any) => ({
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
      // Use progress from description, database field, or calculate from status
      progress_percentage: extractProgressFromDescription(p.description || '') || p.progress_percentage || getProgressFromStatus(p.status),
      unpaid_balance: p.budget ? Math.floor(p.budget * 0.2) : 0, // Mock 20% unpaid
    }));

    return projects;
  } catch (error) {
    console.error('Error fetching dashboard projects:', error);
    console.error('Projects error details:', JSON.stringify(error, null, 2));
    console.error('Error message:', error instanceof Error ? error.message : 'Unknown error');
    return [];
  }
};

// Helper functions
function getTimeAgo(date: Date): string {
  const now = new Date();
  const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
  
  if (diffInHours < 1) return 'Just now';
  if (diffInHours < 24) return `${diffInHours} hours ago`;
  
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays === 1) return '1 day ago';
  if (diffInDays < 7) return `${diffInDays} days ago`;
  
  return date.toLocaleDateString();
}

function getPriorityFromStatus(status: string): 'high' | 'medium' | 'low' {
  switch (status) {
    case 'in_progress':
      return 'high';
    case 'planning':
      return 'medium';
    default:
      return 'low';
  }
}

function getPriorityFromActivityType(activityType: string): 'high' | 'medium' | 'low' {
  switch (activityType) {
    case 'payment_received':
    case 'task_completed':
      return 'high';
    case 'status_changed':
    case 'message_sent':
      return 'medium';
    case 'document_uploaded':
    case 'created':
    case 'updated':
    default:
      return 'low';
  }
}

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

function extractProgressFromDescription(description: string): number {
  const match = description?.match(/Progress: (\d+)%(?:\n|$)/);
  return match ? parseInt(match[1]) : 0;
}
