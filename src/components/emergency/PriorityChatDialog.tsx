import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  AlertTriangle, 
  MessageSquare, 
  MapPin, 
  Phone, 
  Mail, 
  Calendar,
  Clock,
  AlertCircle,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';

interface PriorityChatDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';
type IssueType = 'safety' | 'structural' | 'electrical' | 'plumbing' | 'general' | 'other';

interface PriorityChatData {
  title: string;
  description: string;
  priority: PriorityLevel;
  issueType: IssueType;
  contactPreference: 'chat' | 'call' | 'email';
  immediateResponse: boolean;
}

export function PriorityChatDialog({ open, onOpenChange }: PriorityChatDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [chatData, setChatData] = useState<PriorityChatData>({
    title: '',
    description: '',
    priority: 'medium',
    issueType: 'general',
    contactPreference: 'chat',
    immediateResponse: false,
  });

  const priorityConfig = {
    low: { color: 'bg-blue-500', label: 'Low Priority' },
    medium: { color: 'bg-yellow-500', label: 'Medium Priority' },
    high: { color: 'bg-orange-500', label: 'High Priority' },
    urgent: { color: 'bg-red-500', label: 'URGENT' },
  };

  const issueTypeConfig = {
    safety: { icon: '⚠️', label: 'Safety Concern' },
    structural: { icon: '🏗️', label: 'Structural Issue' },
    electrical: { icon: '⚡', label: 'Electrical Problem' },
    plumbing: { icon: '🚰', label: 'Plumbing Issue' },
    general: { icon: '🔧', label: 'General Problem' },
    other: { icon: '❓', label: 'Other' },
  };

  const handleSubmit = async () => {
    if (!chatData.title.trim() || !chatData.description.trim()) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'Please fill in all required fields.',
      });
      return;
    }

         setLoading(true);
     try {
       // Check if priority_chats table exists first
       const { data: tableCheck, error: tableError } = await supabase
         .from('priority_chats')
         .select('id')
         .limit(1);

       if (tableError && tableError.code === '42P01') {
         // Table doesn't exist
         toast({
           variant: 'destructive',
           title: 'Database Setup Required',
           description: 'Priority chat system is not set up yet. Please contact your administrator to set up the required database tables.',
         });
         setLoading(false);
         return;
       }

       // Create priority chat record
       const { data: chatRecord, error: chatError } = await supabase
         .from('priority_chats')
         .insert({
           user_id: user?.id,
           title: chatData.title,
           description: chatData.description,
           priority: chatData.priority,
           issue_type: chatData.issueType,
           contact_preference: chatData.contactPreference,
           immediate_response: chatData.immediateResponse,
           status: 'pending',
           created_at: new Date().toISOString(),
         })
         .select()
         .single();

       if (chatError) throw chatError;

             // Create notification for admins
       const { error: notificationError } = await supabase
         .from('admin_notifications')
         .insert({
           type: 'priority_chat',
           title: `Priority Chat: ${chatData.title}`,
           message: `New ${chatData.priority} priority chat from ${user?.name || user?.email || 'Unknown User'}`,
           priority: chatData.priority,
           user_id: user?.id,
           chat_id: chatRecord.id,
           is_read: false,
           created_at: new Date().toISOString(),
         });

       if (notificationError) {
         console.error('Admin notification error:', notificationError);
         // Still continue even if notification fails
       } else {
         console.log('Admin notification created successfully');
       }

      // Send push notification (if service worker is available)
      if ('serviceWorker' in navigator && 'PushManager' in window) {
        try {
          const registration = await navigator.serviceWorker.ready;
          await registration.showNotification('Priority Chat Created', {
            body: `Your ${chatData.priority} priority chat has been submitted and flagged for admin attention.`,
            icon: '/icon-192x192.png',
            badge: '/icon-192x192.png',
            tag: 'priority-chat',
            requireInteraction: true,
          });
        } catch (error) {
          console.error('Push notification error:', error);
        }
      }

             console.log('Priority chat created successfully:', chatRecord);
       
       toast({
         title: 'Priority Chat Created Successfully! 🚨',
         description: `Your ${chatData.priority} priority chat has been submitted and flagged for immediate admin attention. Chat ID: ${chatRecord.id}`,
       });

      // Reset form and close dialog
      setChatData({
        title: '',
        description: '',
        priority: 'medium',
        issueType: 'general',
        contactPreference: 'chat',
        immediateResponse: false,
      });
      onOpenChange(false);

    } catch (error) {
      console.error('Error creating priority chat:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to create priority chat. Please try again or contact support directly.',
      });
    } finally {
      setLoading(false);
    }
  };

  const getPriorityColor = (priority: PriorityLevel) => {
    return priorityConfig[priority].color;
  };

  const getPriorityLabel = (priority: PriorityLevel) => {
    return priorityConfig[priority].label;
  };

  const getIssueTypeIcon = (type: IssueType) => {
    switch (type) {
      case 'electrical': return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'plumbing': return <AlertTriangle className="h-4 w-4 text-blue-500" />;
      case 'structural': return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      case 'other': return <AlertTriangle className="h-4 w-4 text-gray-500" />;
      default: return <AlertTriangle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getIssueTypeLabel = (type: IssueType) => {
    switch (type) {
      case 'electrical': return 'Electrical Issue';
      case 'plumbing': return 'Plumbing Issue';
      case 'structural': return 'Structural Issue';
      case 'other': return 'Other Issue';
      default: return 'Unknown Issue';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                 <DialogHeader>
           <DialogTitle className="flex items-center gap-2 text-xl">
             <AlertTriangle className="h-6 w-6 text-red-500" />
             Priority Chat - Emergency Support
           </DialogTitle>
           <DialogDescription className="text-muted-foreground">
             Submit an urgent issue that requires immediate attention from our admin team.
           </DialogDescription>
         </DialogHeader>

        <div className="space-y-6">
          {/* Priority Alert */}
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-4">
                             <div className="flex items-center gap-2 text-red-700">
                 <AlertCircle className="h-5 w-5" />
                 <span className="font-semibold">This chat will be flagged for immediate admin attention</span>
               </div>
              <p className="text-sm text-red-600 mt-1">
                Your message will be prioritized and sent directly to our admin team for quick response.
              </p>
            </CardContent>
          </Card>

          {/* Chat Form */}
          <div className="space-y-4">
            {/* Title */}
            <div>
              <label className="text-sm font-medium mb-2 block">Issue Title *</label>
              <Input
                placeholder="Brief description of the issue..."
                value={chatData.title}
                onChange={(e) => setChatData(prev => ({ ...prev, title: e.target.value }))}
                className="w-full"
              />
            </div>

            {/* Priority Level */}
            <div>
              <label className="text-sm font-medium mb-2 block">Priority Level *</label>
              <Select
                value={chatData.priority}
                onValueChange={(value: PriorityLevel) => 
                  setChatData(prev => ({ ...prev, priority: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(priorityConfig).map(([key, config]) => (
                    <SelectItem key={key} value={key}>
                      <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full ${config.color}`} />
                        <span>{config.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Issue Type */}
            <div>
              <label className="text-sm font-medium mb-2 block">Issue Type *</label>
              <Select
                value={chatData.issueType}
                onValueChange={(value: IssueType) => 
                  setChatData(prev => ({ ...prev, issueType: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(issueTypeConfig).map(([key, config]) => (
                    <SelectItem key={key} value={key}>
                      <div className="flex items-center gap-2">
                        <span>{config.icon}</span>
                        <span>{config.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Description */}
            <div>
              <label className="text-sm font-medium mb-2 block">Detailed Description *</label>
              <Textarea
                placeholder="Please provide a detailed description of the issue, including any immediate safety concerns, location details, and what you've already tried..."
                value={chatData.description}
                onChange={(e) => setChatData(prev => ({ ...prev, description: e.target.value }))}
                className="min-h-[120px]"
              />
            </div>

            {/* Contact Preference */}
            <div>
              <label className="text-sm font-medium mb-2 block">Preferred Contact Method</label>
              <Select
                value={chatData.contactPreference}
                onValueChange={(value: 'chat' | 'call' | 'email') => 
                  setChatData(prev => ({ ...prev, contactPreference: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="chat">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-4 w-4" />
                      <span>Chat (Recommended)</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="call">
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4" />
                      <span>Phone Call</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="email">
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4" />
                      <span>Email</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Immediate Response Toggle */}
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="immediateResponse"
                checked={chatData.immediateResponse}
                onChange={(e) => setChatData(prev => ({ ...prev, immediateResponse: e.target.checked }))}
                className="rounded border-gray-300"
              />
              <label htmlFor="immediateResponse" className="text-sm font-medium">
                Require immediate response (within 15 minutes)
              </label>
            </div>
          </div>

          {/* Priority Summary */}
          <Card className="border-l-4 border-l-red-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-semibold text-red-700">Priority Summary</h4>
                  <p className="text-sm text-muted-foreground">
                    This chat will be flagged as <strong>{getPriorityLabel(chatData.priority)}</strong> and sent to admin team
                  </p>
                </div>
                <Badge 
                  variant="destructive" 
                  className={`${getPriorityColor(chatData.priority)} text-white`}
                >
                  {getPriorityLabel(chatData.priority)}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex items-center justify-between pt-4 border-t">
            <div className="text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                <span>Admin team will be notified immediately</span>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={loading}
              >
                Cancel
              </Button>
              
              <Button
                onClick={handleSubmit}
                disabled={loading || !chatData.title.trim() || !chatData.description.trim()}
                className="bg-red-600 hover:bg-red-700 text-white min-w-[120px]"
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Creating...</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" />
                    <span>Send Priority Chat</span>
                  </div>
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
