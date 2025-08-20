import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Calendar, Clock, MapPin, User, Video, Phone, Trash2, Edit, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';
import { format, addDays, startOfWeek, endOfWeek, isSameDay, parseISO } from 'date-fns';

interface Meeting {
  id: string;
  title: string;
  description?: string;
  start_time: string;
  end_time: string;
  location?: string;
  meeting_type: 'site_visit' | 'consultation' | 'follow_up' | 'planning' | 'other';
  project_id?: string;
  client_id?: string;
  status: 'scheduled' | 'completed' | 'cancelled' | 'no_show';
  created_at: string;
  project?: { name: string };
  client?: { full_name: string };
}

const meetingSchema = z.object({
  title: z.string().min(3, "Meeting title must be at least 3 characters"),
  description: z.string().optional(),
  start_time: z.string().min(1, "Start time is required"),
  end_time: z.string().min(1, "End time is required"),
  location: z.string().optional(),
  meeting_type: z.enum(['site_visit', 'consultation', 'follow_up', 'planning', 'other']),
  project_id: z.string().optional(),
  client_id: z.string().optional(),
});

type MeetingFormValues = z.infer<typeof meetingSchema>;

const meetingTypeLabels = {
  site_visit: 'Site Visit',
  consultation: 'Consultation',
  follow_up: 'Follow-up',
  planning: 'Planning Meeting',
  other: 'Other',
};

const meetingTypeColors = {
  site_visit: 'bg-blue-500',
  consultation: 'bg-green-500',
  follow_up: 'bg-yellow-500',
  planning: 'bg-purple-500',
  other: 'bg-gray-500',
};

export function MeetingsPage() {
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();
  
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null);

  const form = useForm<MeetingFormValues>({
    resolver: zodResolver(meetingSchema),
    defaultValues: {
      title: '',
      description: '',
      start_time: '',
      end_time: '',
      location: '',
      meeting_type: 'consultation',
      project_id: '',
      client_id: '',
    },
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      // Since we don't have a meetings table yet, let's create mock data
      // In a real implementation, you'd create a meetings table in Supabase
      const mockMeetings: Meeting[] = [
        {
          id: '1',
          title: 'Kitchen Design Consultation',
          description: 'Initial consultation for kitchen renovation project',
          start_time: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // Tomorrow
          end_time: new Date(Date.now() + 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000).toISOString(), // Tomorrow + 2h
          location: '123 Main St, Client Home',
          meeting_type: 'consultation',
          status: 'scheduled',
          created_at: new Date().toISOString(),
          project: { name: 'Kitchen Renovation' },
          client: { full_name: 'John Smith' },
        },
        {
          id: '2',
          title: 'Site Visit - Bathroom Project',
          description: 'Pre-construction site assessment',
          start_time: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(), // Day after tomorrow
          end_time: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000).toISOString(), // +1h
          location: '456 Oak Ave, Client Home',
          meeting_type: 'site_visit',
          status: 'scheduled',
          created_at: new Date().toISOString(),
          project: { name: 'Bathroom Remodel' },
          client: { full_name: 'Jane Doe' },
        },
      ];

      setMeetings(mockMeetings);

      // Fetch projects and clients for the form
      const [projectsRes, clientsRes] = await Promise.all([
        supabase.from('projects').select('id, name'),
        supabase.from('profiles').select('id, full_name').eq('role', 'client'),
      ]);

      setProjects(projectsRes.data || []);
      setClients(clientsRes.data || []);

    } catch (error) {
      console.error('Error fetching meetings:', error);
      toast({
        title: "Error",
        description: "Failed to load meetings",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: MeetingFormValues) => {
    try {
      // In a real app, you'd save to Supabase meetings table
      const newMeeting: Meeting = {
        id: Math.random().toString(36).substr(2, 9),
        ...data,
        project_id: data.project_id === 'none' ? undefined : data.project_id,
        client_id: data.client_id === 'none' ? undefined : data.client_id,
        status: 'scheduled',
        created_at: new Date().toISOString(),
        project: data.project_id === 'none' ? undefined : projects.find(p => p.id === data.project_id),
        client: data.client_id === 'none' ? undefined : clients.find(c => c.id === data.client_id),
      };

      if (editingMeeting) {
        setMeetings(prev => prev.map(m => m.id === editingMeeting.id ? { ...newMeeting, id: editingMeeting.id } : m));
        toast({ title: "Meeting updated successfully" });
      } else {
        setMeetings(prev => [...prev, newMeeting]);
        toast({ title: "Meeting scheduled successfully" });
      }

      setIsDialogOpen(false);
      setEditingMeeting(null);
      form.reset();
    } catch (error) {
      console.error('Error saving meeting:', error);
      toast({
        title: "Error",
        description: "Failed to save meeting",
        variant: "destructive",
      });
    }
  };

  const deleteMeeting = async (meetingId: string) => {
    try {
      setMeetings(prev => prev.filter(m => m.id !== meetingId));
      toast({ title: "Meeting deleted successfully" });
    } catch (error) {
      console.error('Error deleting meeting:', error);
      toast({
        title: "Error",
        description: "Failed to delete meeting",
        variant: "destructive",
      });
    }
  };

  const openEditDialog = (meeting: Meeting) => {
    setEditingMeeting(meeting);
    form.reset({
      title: meeting.title,
      description: meeting.description || '',
      start_time: meeting.start_time.slice(0, 16), // Format for datetime-local input
      end_time: meeting.end_time.slice(0, 16),
      location: meeting.location || '',
      meeting_type: meeting.meeting_type,
      project_id: meeting.project_id || '',
      client_id: meeting.client_id || '',
    });
    setIsDialogOpen(true);
  };

  const weekStart = startOfWeek(currentWeek);
  const weekEnd = endOfWeek(currentWeek);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const getMeetingsForDay = (date: Date) => {
    return meetings.filter(meeting => 
      isSameDay(new Date(meeting.start_time), date)
    );
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="container mx-auto p-6 flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Meetings & Schedule</h1>
            <p className="text-muted-foreground">
              Manage client meetings, site visits, and consultations
            </p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => {
                setEditingMeeting(null);
                form.reset();
              }}>
                <Plus className="h-4 w-4 mr-2" />
                Schedule Meeting
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingMeeting ? 'Edit Meeting' : 'Schedule New Meeting'}</DialogTitle>
                <DialogDescription>
                  {editingMeeting ? 'Update meeting details' : 'Schedule a meeting with your client'}
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Meeting Title</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Kitchen Design Consultation" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="start_time"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Start Time</FormLabel>
                          <FormControl>
                            <Input type="datetime-local" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="end_time"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>End Time</FormLabel>
                          <FormControl>
                            <Input type="datetime-local" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="meeting_type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Meeting Type</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select meeting type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {Object.entries(meetingTypeLabels).map(([value, label]) => (
                              <SelectItem key={value} value={value}>{label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="project_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Project (Optional)</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select project" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="none">No project</SelectItem>
                              {projects.map((project) => (
                                <SelectItem key={project.id} value={project.id}>
                                  {project.name}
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
                      name="client_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Client (Optional)</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select client" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="none">No client</SelectItem>
                              {clients.map((client) => (
                                <SelectItem key={client.id} value={client.id}>
                                  {client.full_name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Location</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Client home, Office, Site address" {...field} />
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
                        <FormLabel>Description (Optional)</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Meeting details and agenda" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit">
                      {editingMeeting ? 'Update Meeting' : 'Schedule Meeting'}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </motion.div>

      {/* Week Navigation */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">
          Week of {format(weekStart, 'MMM dd')} - {format(weekEnd, 'MMM dd, yyyy')}
        </h2>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setCurrentWeek(prev => addDays(prev, -7))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setCurrentWeek(new Date())}
          >
            Today
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setCurrentWeek(prev => addDays(prev, 7))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
        {weekDays.map((day) => {
          const dayMeetings = getMeetingsForDay(day);
          const isToday = isSameDay(day, new Date());
          
          return (
            <Card key={day.toISOString()} className={isToday ? 'border-primary' : ''}>
              <CardHeader className="pb-2">
                <CardTitle className={`text-sm ${isToday ? 'text-primary' : ''}`}>
                  {format(day, 'EEE dd')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {dayMeetings.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No meetings</p>
                ) : (
                  dayMeetings.map((meeting) => (
                    <Card key={meeting.id} className="border-l-4 border-l-primary">
                      <CardContent className="p-3">
                        <div className="space-y-2">
                          <div className="flex items-start justify-between">
                            <h4 className="text-xs font-medium line-clamp-2">{meeting.title}</h4>
                            <div className="flex gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 w-6 p-0"
                                onClick={() => openEditDialog(meeting)}
                              >
                                <Edit className="h-3 w-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 w-6 p-0 text-red-500"
                                onClick={() => deleteMeeting(meeting.id)}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                          <div className="space-y-1">
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {format(new Date(meeting.start_time), 'h:mm a')} - {format(new Date(meeting.end_time), 'h:mm a')}
                            </p>
                            {meeting.location && (
                              <p className="text-xs text-muted-foreground flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {meeting.location}
                              </p>
                            )}
                            {meeting.client && (
                              <p className="text-xs text-muted-foreground flex items-center gap-1">
                                <User className="h-3 w-3" />
                                {meeting.client.full_name}
                              </p>
                            )}
                          </div>
                          <Badge 
                            className={`text-xs ${meetingTypeColors[meeting.meeting_type]} text-white`}
                          >
                            {meetingTypeLabels[meeting.meeting_type]}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
