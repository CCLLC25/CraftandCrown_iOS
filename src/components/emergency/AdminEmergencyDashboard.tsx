import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  MessageSquare,
  Clock,
  Users,
  Search,
  Eye,
  CheckCircle,
  XCircle,
  TrendingUp,
  Activity,
  Shield,
  Calendar,
  MapPin,
  AlertCircle,
  Play,
  RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';

interface PriorityChat {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  issue_type: string;
  contact_preference: string;
  immediate_response: boolean;
  status: string;
  created_at: string;
  user_id: string;
  user_name?: string;
  user_email?: string;
}

interface EmergencyStats {
  totalChats: number;
  pendingChats: number;
  workingChats: number;
  urgentChats: number;
  resolvedChats: number;
  averageResponseTime: number;
}

export function AdminEmergencyDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [priorityChats, setPriorityChats] = useState<PriorityChat[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [stats, setStats] = useState<EmergencyStats>({
    totalChats: 0,
    pendingChats: 0,
    workingChats: 0,
    urgentChats: 0,
    resolvedChats: 0,
    averageResponseTime: 0,
  });
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [selectedChat, setSelectedChat] = useState<PriorityChat | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showChatModal, setShowChatModal] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [chatMessages, setChatMessages] = useState<any[]>([]);

  useEffect(() => {
    fetchPriorityChats();
    fetchUnreadNotifications();
  }, []);

  // Filter chats based on selected filter
  useEffect(() => {
    if (selectedFilter !== 'all') {
      setStatusFilter(selectedFilter);
    }
  }, [selectedFilter]);

  const fetchPriorityChats = async () => {
    try {
      setLoading(true);
      
      // Simple direct fetch - admins should see all chats
      const { data: chats, error } = await supabase
        .from('priority_chats')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (chats && chats.length > 0) {
        // Try to get user info, but don't fail if profiles are incomplete
        try {
          const userIds = [...new Set(chats.map(chat => chat.user_id).filter(Boolean))];
          
          if (userIds.length > 0) {
            const { data: userProfiles, error: userError } = await supabase
              .from('profiles')
              .select('id, full_name, email')
              .in('id', userIds);

            // Create a map for quick lookup
            const userMap = new Map(userProfiles?.map(user => [user.id, user]) || []);

            // Merge user info with chats - use fallbacks for missing data
            const chatsWithUserInfo = chats.map(chat => ({
              ...chat,
              user_name: userMap.get(chat.user_id)?.full_name || 'No Name',
              user_email: userMap.get(chat.user_id)?.email || 'No Email',
            }));

            setPriorityChats(chatsWithUserInfo);
            calculateStats(chatsWithUserInfo);
            return;
          }
        } catch (userError) {
          console.warn('Could not fetch user profiles, showing chats without user info:', userError);
        }
        
        // If we get here, we have chats but couldn't get user profiles
        // Show chats with fallback user info
        const chatsWithUserInfo = chats.map(chat => ({
          ...chat,
          user_name: 'No Name',
          user_email: 'No Email',
        }));

        setPriorityChats(chatsWithUserInfo);
        calculateStats(chatsWithUserInfo);
      } else {
        setPriorityChats([]);
        calculateStats([]);
      }
    } catch (error) {
      console.error('Error fetching priority chats:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to fetch priority chats.',
      });
      setPriorityChats([]);
      calculateStats([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchUnreadNotifications = async () => {
    try {
      const { count, error } = await supabase
        .from('admin_notifications')
        .select('*', { count: 'exact', head: true })
        .eq('is_read', false);

      if (error) throw error;
      setUnreadNotifications(count || 0);
    } catch (error) {
      console.error('Error fetching unread notifications:', error);
    }
  };

  const calculateStats = (chats: PriorityChat[]) => {
    const total = chats.length;
    const unread = chats.filter(c => c.status === 'unread').length;
    const pending = chats.filter(c => c.status === 'pending').length;
    const working = chats.filter(c => c.status === 'working').length;
    const urgent = chats.filter(c => c.priority === 'urgent').length;
    const resolved = chats.filter(c => c.status === 'resolved').length;
    
    // Calculate average response time (simplified)
    const responseTimes = chats
      .filter(c => c.status === 'resolved')
      .map(c => {
        const created = new Date(c.created_at).getTime();
        const resolved = new Date().getTime(); // This would be actual resolved time
        return Math.round((resolved - created) / (1000 * 60 * 60)); // Hours
      });
    
    const avgResponseTime = responseTimes.length > 0 
      ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
      : 0;

    setStats({
      totalChats: total,
      pendingChats: pending + unread, // Combine unread and pending for display
      workingChats: working,
      urgentChats: urgent,
      resolvedChats: resolved,
      averageResponseTime: avgResponseTime,
    });
  };

  const updateChatStatus = async (chatId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('priority_chats')
        .update({ 
          status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', chatId);

      if (error) throw error;

      toast({
        title: 'Status Updated',
        description: `Chat status updated to ${newStatus.replace('_', ' ')}`,
      });

      // Refresh the data
      fetchPriorityChats();
    } catch (error) {
      console.error('Error updating chat status:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to update chat status.',
      });
    }
  };

  const viewChatDetails = (chat: PriorityChat) => {
    setSelectedChat(chat);
    setShowDetailsModal(true);
  };

  const closeModals = () => {
    setShowDetailsModal(false);
    setShowChatModal(false);
    setSelectedChat(null);
    setNewMessage('');
    setChatMessages([]);
  };

  const openChat = async (chat: PriorityChat) => {
    setSelectedChat(chat);
    setShowChatModal(true);
    await fetchChatMessages(chat.id);
  };

  const fetchChatMessages = async (chatId: string) => {
    try {
      const { data: messages, error } = await supabase
        .from('priority_chat_messages')
        .select('*')
        .eq('chat_id', chatId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setChatMessages(messages || []);
    } catch (error) {
      console.error('Error fetching chat messages:', error);
      setChatMessages([]);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedChat) return;

    try {
      const { error } = await supabase
        .from('priority_chat_messages')
        .insert({
          chat_id: selectedChat.id,
          user_id: user?.id,
          message: newMessage.trim(),
          is_admin: true,
          created_at: new Date().toISOString()
        });

      if (error) throw error;

      setNewMessage('');
      await fetchChatMessages(selectedChat.id);
      
      toast({
        title: 'Message Sent',
        description: 'Your message has been sent to the user.',
      });
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to send message.',
      });
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-500 text-white';
      case 'high': return 'bg-orange-500 text-white';
      case 'medium': return 'bg-yellow-500 text-white';
      case 'low': return 'bg-blue-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'unread': return 'bg-red-100 text-red-800 border-red-200';
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'working': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'in_progress': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'resolved': return 'bg-green-100 text-green-800 border-green-200';
      case 'closed': return 'bg-gray-100 text-gray-800 border-gray-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const filteredChats = priorityChats.filter(chat => {
    const matchesSearch = chat.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         chat.user_name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || chat.status === statusFilter;
    const matchesPriority = priorityFilter === 'all' || chat.priority === priorityFilter;
    
    return matchesSearch && matchesStatus && matchesPriority;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center space-y-4">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-muted-foreground">Loading emergency dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-red-700 flex flex-col sm:flex-row sm:items-center gap-2">
            <Shield className="h-6 w-6 sm:h-8 sm:w-8" />
            Emergency Response Dashboard
            {unreadNotifications > 0 && (
              <Badge variant="destructive" className="ml-0 sm:ml-2 text-xs sm:text-sm w-fit">
                {unreadNotifications} New
              </Badge>
            )}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            Monitor and manage all emergency requests and priority chats
          </p>
        </div>
        <Button onClick={fetchPriorityChats} variant="outline" className="w-full sm:w-auto text-sm">
          <Activity className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Stats Cards - Mobile: Stacked, Desktop: Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <Card 
          className="cursor-pointer hover:shadow-md transition-all duration-200 hover:scale-[1.02]"
          onClick={() => setSelectedFilter('all')}
        >
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Total Issues</p>
                <p className="text-xl sm:text-2xl font-bold">{stats.totalChats}</p>
              </div>
              <AlertTriangle className="h-6 w-6 sm:h-8 sm:w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card 
          className="cursor-pointer hover:shadow-md transition-all duration-200 hover:scale-[1.02]"
          onClick={() => setSelectedFilter('pending')}
        >
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Unread/Pending</p>
                <p className="text-xl sm:text-2xl font-bold text-yellow-600">{stats.pendingChats}</p>
              </div>
              <Clock className="h-6 w-6 sm:h-8 sm:w-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>

        <Card 
          className="cursor-pointer hover:shadow-md transition-all duration-200 hover:scale-[1.02]"
          onClick={() => setSelectedFilter('working')}
        >
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Working</p>
                <p className="text-xl sm:text-2xl font-bold text-blue-600">{stats.workingChats || 0}</p>
              </div>
              <Play className="h-6 w-6 sm:h-8 sm:w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card 
          className="cursor-pointer hover:shadow-md transition-all duration-200 hover:scale-[1.02]"
          onClick={() => setSelectedFilter('urgent')}
        >
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Urgent</p>
                <p className="text-xl sm:text-2xl font-bold text-red-600">{stats.urgentChats}</p>
              </div>
              <AlertCircle className="h-6 w-6 sm:h-8 sm:w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>

        <Card 
          className="cursor-pointer hover:shadow-md transition-all duration-200 hover:scale-[1.02] sm:col-span-2 lg:col-span-1"
          onClick={() => setSelectedFilter('resolved')}
        >
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Resolved</p>
                <p className="text-xl sm:text-2xl font-bold text-green-600">{stats.resolvedChats}</p>
              </div>
              <CheckCircle className="h-6 w-6 sm:h-8 sm:w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="sm:col-span-2 lg:col-span-1">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Avg Response</p>
                <p className="text-xl sm:text-2xl font-bold">{stats.averageResponseTime}h</p>
              </div>
              <TrendingUp className="h-6 w-6 sm:h-8 sm:w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search - Mobile: Stacked, Desktop: Row */}
      <Card>
        <CardContent className="p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by title or user name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 text-sm"
                />
              </div>
            </div>
            
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-40 text-sm">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="unread">Unread</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="working">Working</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>

            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-full sm:w-40 text-sm">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priority</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Priority Chats List */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
            <MessageSquare className="h-5 w-5" />
            Priority Chats ({filteredChats.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredChats.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <AlertTriangle className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No priority chats found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredChats.map((chat) => (
                <motion.div
                  key={chat.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="border rounded-lg p-3 sm:p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3 sm:gap-4">
                    <div className="flex-1 space-y-2">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                        <h3 className="font-semibold text-base sm:text-lg">{chat.title}</h3>
                        <div className="flex flex-wrap gap-2">
                          <Badge className={`${getPriorityColor(chat.priority)} text-xs`}>
                            {chat.priority.toUpperCase()}
                          </Badge>
                          <Badge variant="outline" className={`${getStatusColor(chat.status)} text-xs`}>
                            {chat.status.replace('_', ' ')}
                          </Badge>
                          {chat.immediate_response && (
                            <Badge variant="destructive" className="text-xs">IMMEDIATE</Badge>
                          )}
                        </div>
                      </div>
                      
                      <p className="text-muted-foreground text-sm">{chat.description}</p>
                      
                      <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          <span>{chat.user_name}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          <span>{new Date(chat.created_at).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          <span>{new Date(chat.created_at).toLocaleTimeString()}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          <span>{chat.issue_type}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex flex-col gap-2 lg:ml-4 lg:min-w-fit">
                      {/* View Details Button */}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => viewChatDetails(chat)}
                        className="w-full lg:w-auto text-xs"
                      >
                        <Eye className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                        View
                      </Button>
                      
                      {/* Chat Button */}
                      <Button
                        size="sm"
                        onClick={() => openChat(chat)}
                        className="w-full lg:w-auto bg-green-600 hover:bg-green-700 text-xs"
                      >
                        <MessageSquare className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                        Chat
                      </Button>
                      
                      {/* Status Update Buttons - Mobile: Stacked, Desktop: Column */}
                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground font-medium">Change Status:</p>
                        
                        {/* Show all possible status transitions */}
                        {chat.status !== 'pending' && (
                          <Button
                            size="sm"
                            onClick={() => updateChatStatus(chat.id, 'pending')}
                            className="bg-yellow-600 hover:bg-yellow-700 w-full text-xs py-1"
                          >
                            <Clock className="h-3 w-3 mr-1" />
                            To Pending
                          </Button>
                        )}
                        
                        {chat.status !== 'working' && (
                          <Button
                            size="sm"
                            onClick={() => updateChatStatus(chat.id, 'working')}
                            className="bg-blue-600 hover:bg-blue-700 w-full text-xs py-1"
                          >
                            <Play className="h-3 w-3 mr-1" />
                            To Working
                          </Button>
                        )}
                        
                        {chat.status !== 'resolved' && (
                          <Button
                            size="sm"
                            onClick={() => updateChatStatus(chat.id, 'resolved')}
                            className="bg-green-600 hover:bg-green-700 w-full text-xs py-1"
                          >
                            <CheckCircle className="h-3 w-3 mr-1" />
                            To Resolved
                          </Button>
                        )}
                        
                        {chat.status !== 'closed' && (
                          <Button
                            size="sm"
                            onClick={() => updateChatStatus(chat.id, 'closed')}
                            className="bg-gray-600 hover:bg-gray-700 w-full text-xs py-1"
                          >
                            <XCircle className="h-3 w-3 mr-1" />
                            To Closed
                          </Button>
                        )}
                        
                        {/* Special case for resolved/closed to go back to pending */}
                        {(chat.status === 'resolved' || chat.status === 'closed') && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateChatStatus(chat.id, 'pending')}
                            className="w-full text-xs py-1"
                          >
                            <RefreshCw className="h-3 w-3 mr-1" />
                            Reopen
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Chat Details Modal */}
      {showDetailsModal && selectedChat && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-4 sm:p-6 border-b">
              <div className="flex items-center justify-between">
                <h2 className="text-xl sm:text-2xl font-bold">Priority Chat Details</h2>
                <Button variant="ghost" size="icon" onClick={closeModals}>
                  <XCircle className="h-5 w-5" />
                </Button>
              </div>
            </div>
            
            <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
              {/* Header Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <h3 className="text-base sm:text-lg font-semibold">{selectedChat.title}</h3>
                  <p className="text-muted-foreground text-sm">{selectedChat.description}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge className={getPriorityColor(selectedChat.priority)}>
                    {selectedChat.priority.toUpperCase()}
                  </Badge>
                  <Badge variant="outline" className={getStatusColor(selectedChat.status)}>
                    {selectedChat.status.replace('_', ' ')}
                  </Badge>
                  {selectedChat.immediate_response && (
                    <Badge variant="destructive">IMMEDIATE</Badge>
                  )}
                </div>
              </div>

              {/* User Info */}
              <div className="bg-muted/50 rounded-lg p-3 sm:p-4">
                <h4 className="font-semibold mb-2 text-sm sm:text-base">User Information</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 text-xs sm:text-sm">
                  <div>
                    <span className="text-muted-foreground">Name:</span>
                    <p className="font-medium">{selectedChat.user_name || 'No Name'}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Email:</span>
                    <p className="font-medium">{selectedChat.user_email || 'No Email'}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">User ID:</span>
                    <p className="font-mono text-xs">{selectedChat.user_id}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Chat ID:</span>
                    <p className="font-mono text-xs">{selectedChat.id}</p>
                  </div>
                </div>
              </div>

              {/* Chat Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Issue Type:</span>
                  <p className="font-medium">{selectedChat.issue_type}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Contact Preference:</span>
                  <p className="font-medium">{selectedChat.contact_preference}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Created:</span>
                  <p className="font-medium">{new Date(selectedChat.created_at).toLocaleString()}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Last Updated:</span>
                  <p className="font-medium">{new Date(selectedChat.created_at).toLocaleString()}</p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4 border-t">
                <Button variant="outline" onClick={closeModals} className="flex-1 text-sm">
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Chat Modal */}
      {showChatModal && selectedChat && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col">
            <div className="p-4 sm:p-6 border-b">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold">Priority Chat: {selectedChat.title}</h2>
                  <p className="text-muted-foreground text-sm">Chat with {selectedChat.user_name || 'User'}</p>
                </div>
                <Button variant="ghost" size="icon" onClick={closeModals}>
                  <XCircle className="h-5 w-5" />
                </Button>
              </div>
            </div>
            
            {/* Messages Area */}
            <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-3 sm:space-y-4">
              {chatMessages.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <MessageSquare className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No messages yet. Start the conversation!</p>
                </div>
              ) : (
                chatMessages.map((message, index) => (
                  <div
                    key={index}
                    className={`flex ${message.is_admin ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-xs lg:max-w-md px-3 sm:px-4 py-2 rounded-lg text-sm ${
                        message.is_admin
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-foreground'
                      }`}
                    >
                      <p className="text-sm">{message.message}</p>
                      <p className="text-xs opacity-70 mt-1">
                        {new Date(message.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
            
            {/* Message Input */}
            <div className="p-4 sm:p-6 border-t">
              <div className="flex gap-2">
                <Input
                  placeholder="Type your message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  className="flex-1 text-sm"
                />
                <Button onClick={sendMessage} disabled={!newMessage.trim()} className="text-sm">
                  Send
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
