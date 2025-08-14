import { motion } from 'framer-motion';
import { Plus, Calendar, MessageSquare, DollarSign, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ProjectCard } from './ProjectCard';
import { Project } from '@/types';
import { faker } from '@faker-js/faker';

interface DashboardProps {
  onNavigate: (path: string) => void;
}

// --- MOCK API / CMS DATA ---
// In a real application, this data would be fetched from a Headless CMS.
const getDashboardData = () => ({
  stats: [
    { id: 'activeProjects', label: 'Active Projects', value: '4', icon: Calendar, color: 'primary' },
    { id: 'upcomingTasks', label: 'Upcoming Tasks', value: '5', icon: AlertTriangle, color: 'blue' },
    { id: 'pendingInvoices', label: 'Pending Invoices', value: '2', icon: DollarSign, color: 'yellow' },
    { id: 'unreadMessages', label: 'Messages', value: '8', icon: MessageSquare, color: 'green' },
  ],
  activity: [
    { id: 1, action: 'New message from John Thompson', project: 'Kitchen Renovation', time: '2 hours ago', priority: 'high' },
    { id: 2, action: 'Task completed: Electrical Rough-in', project: 'Bathroom Remodel', time: '4 hours ago', priority: 'medium' },
    { id: 3, action: 'Invoice #2024-001 payment received', project: 'Deck Construction', time: '1 day ago', priority: 'low' },
  ],
});

const generateMockProjects = (): Project[] => {
  return Array.from({ length: 6 }, () => ({
    id: faker.string.uuid(),
    name: faker.company.name() + ' Renovation',
    description: faker.lorem.paragraph(),
    status: faker.helpers.arrayElement(['planning', 'in_progress', 'on_hold', 'completed'] as const),
    client_id: faker.string.uuid(),
    client_name: faker.person.fullName(),
    start_date: faker.date.past(),
    end_date: faker.date.future(),
    budget: faker.number.int({ min: 50000, max: 500000 }),
    unpaid_balance: faker.number.int({ min: 0, max: 50000 }),
    progress_percentage: faker.number.int({ min: 0, max: 100 }),
    address: faker.location.streetAddress(),
    created_at: faker.date.past(),
    updated_at: faker.date.recent(),
  }));
};

const iconColorClasses: Record<string, string> = {
  primary: 'bg-primary/10 text-primary',
  blue: 'bg-blue-500/10 text-blue-600',
  yellow: 'bg-yellow-500/10 text-yellow-600',
  green: 'bg-green-500/10 text-green-600',
};

export function Dashboard({ onNavigate }: DashboardProps) {
  const projects = generateMockProjects();
  const dashboardData = getDashboardData();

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
            <h1 className="text-3xl font-bold tracking-tight">Welcome back!</h1>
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

      {/* Quick Stats - Now driven by data */}
      <motion.div
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >
        {dashboardData.stats.map(stat => (
          <Card key={stat.id}>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="flex-1">
                  <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                </div>
                <div className={`h-12 w-12 rounded-lg flex items-center justify-center ${iconColorClasses[stat.color]}`}>
                  <stat.icon className="h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </motion.div>

      {/* Recent Activity - Now driven by data */}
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
            <div className="space-y-4">
              {dashboardData.activity.map((activity) => (
                <div key={activity.id} className="flex items-center justify-between py-2 border-b last:border-b-0">
                  <div className="space-y-1">
                    <p className="text-sm font-medium">{activity.action}</p>
                    <p className="text-xs text-muted-foreground">{activity.project}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge 
                      variant={activity.priority === 'high' ? 'destructive' : 
                              activity.priority === 'medium' ? 'default' : 'secondary'}
                      className="text-xs"
                    >
                      {activity.priority}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{activity.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Active Projects */}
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
        
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {projects.slice(0, 6).map((project) => (
            <ProjectCard 
              key={project.id} 
              project={project} 
              onNavigate={onNavigate}
            />
          ))}
        </div>
      </motion.div>
    </div>
  );
}
