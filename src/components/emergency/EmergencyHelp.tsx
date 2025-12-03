import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { 
  Video, 
  Phone, 
  MessageCircle, 
  Camera, 
  Upload, 
  Mic,
  MicOff,
  VideoOff,
  PhoneOff,
  Share
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { PriorityChatDialog } from './PriorityChatDialog';
import { AdminEmergencyDashboard } from './AdminEmergencyDashboard';

export function EmergencyHelp() {
  const { user } = useAuth();
  const [isInCall, setIsInCall] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [message, setMessage] = useState('');
  const [showPriorityChat, setShowPriorityChat] = useState(false);

  const startEmergencyCall = () => {
    setIsInCall(true);
  };

  const endCall = () => {
    setIsInCall(false);
  };

  if (isInCall) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col">
        {/* Video Call Interface */}
        <div className="flex-1 relative bg-gray-900">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className="w-32 h-32 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                <Video className="h-16 w-16" />
              </div>
              <h2 className="text-xl font-semibold mb-2">Connected to Emergency Support</h2>
              <p className="text-gray-400">Video call in progress...</p>
              <Badge className="mt-2">Recording for quality assurance</Badge>
            </div>
          </div>

          {/* Call Controls */}
          <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2">
            <div className="flex items-center gap-4 bg-black/50 backdrop-blur rounded-full px-6 py-3">
              <Button
                variant={isMuted ? "destructive" : "secondary"}
                size="icon"
                className="rounded-full"
                onClick={() => setIsMuted(!isMuted)}
              >
                {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </Button>

              <Button
                variant={isVideoOff ? "destructive" : "secondary"}
                size="icon"
                className="rounded-full"
                onClick={() => setIsVideoOff(!isVideoOff)}
              >
                {isVideoOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
              </Button>

              <Button
                variant="secondary"
                size="icon"
                className="rounded-full"
              >
                <Share className="h-5 w-5" />
              </Button>

              <Button
                variant="destructive"
                size="icon"
                className="rounded-full w-12 h-12"
                onClick={endCall}
              >
                <PhoneOff className="h-6 w-6" />
              </Button>
            </div>
          </div>
        </div>

        {/* Chat Sidebar (Mobile: Hidden, Desktop: Visible) */}
        <div className="hidden lg:block w-80 bg-card border-l p-4">
          <h3 className="font-semibold mb-4 text-foreground">Live Chat</h3>
          <div className="space-y-2 mb-4 h-40 overflow-y-auto">
            <div className="bg-muted p-2 rounded text-sm text-foreground">
              <strong>Support:</strong> Hi! I can see your screen. What seems to be the issue?
            </div>
          </div>
          <div className="flex gap-2">
            <Textarea
              placeholder="Type a message..."
              className="flex-1 text-foreground"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <Button size="icon">
              <MessageCircle className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Show admin dashboard for admins, regular emergency options for users
  // We'll let the server-side RLS handle this, but show admin dashboard if user has admin role
  if (user?.role === 'admin') {
    return <AdminEmergencyDashboard />;
  }

  return (
    <div className="container mx-auto p-4 sm:p-6 max-w-4xl">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="space-y-6"
      >
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-destructive rounded-full flex items-center justify-center">
              <Video className="h-8 w-8 text-white" />
            </div>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold">Emergency Help</h1>
          <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base">
            Need immediate assistance? Connect with our expert team for instant video support, 
            screen sharing, and real-time problem solving.
          </p>
        </div>

        {/* Emergency Alert */}
        <Alert className="border-destructive">
          <AlertDescription className="text-sm">
            <strong>Available 24/7:</strong> Our emergency support team is ready to help with urgent issues. 
            For life-threatening emergencies, please call 911 immediately.
          </AlertDescription>
        </Alert>

        {/* Quick Actions - Mobile: Stacked, Desktop: Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Card className="cursor-pointer border-destructive/50 hover:border-destructive transition-colors">
              <CardContent className="p-4 sm:p-6 text-center">
                <Video className="h-10 w-10 sm:h-12 sm:w-12 text-destructive mx-auto mb-3 sm:mb-4" />
                <h3 className="font-semibold mb-2 text-sm sm:text-base">Instant Video Call</h3>
                <p className="text-xs sm:text-sm text-muted-foreground mb-3 sm:mb-4">
                  Connect immediately with screen sharing
                </p>
                <Button 
                  variant="destructive" 
                  className="w-full text-sm sm:text-base py-2 sm:py-3"
                  onClick={startEmergencyCall}
                >
                  Start Video Call
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Card className="cursor-pointer hover:border-primary transition-colors">
              <CardContent className="p-4 sm:p-6 text-center">
                <Phone className="h-10 w-10 sm:h-12 sm:w-12 text-primary mx-auto mb-3 sm:mb-4" />
                <h3 className="font-semibold mb-2 text-sm sm:text-base">Emergency Phone</h3>
                <p className="text-xs sm:text-sm text-muted-foreground mb-3 sm:mb-4">
                  Call our 24/7 emergency hotline
                </p>
                <Button
                  variant="outline"
                  className="w-full text-sm sm:text-base py-2 sm:py-3"
                  onClick={() => window.location.href = 'tel:704-654-5883'}
                >
                  Call (704) 654-5883
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="sm:col-span-2 lg:col-span-1"
          >
            <Card className="cursor-pointer hover:border-primary transition-colors">
              <CardContent className="p-4 sm:p-6 text-center">
                <MessageCircle className="h-10 w-10 sm:h-12 sm:w-12 text-primary mx-auto mb-3 sm:mb-4" />
                <h3 className="font-semibold mb-2 text-sm sm:text-base">Priority Chat</h3>
                <p className="text-xs sm:text-sm text-muted-foreground mb-3 sm:mb-4">
                  Start an urgent chat session
                </p>
                <Button
                  variant="outline"
                  className="w-full text-sm sm:text-base py-2 sm:py-3"
                  onClick={() => setShowPriorityChat(true)}
                >
                  Start Priority Chat
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Issue Description */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg sm:text-xl">Describe Your Emergency</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder="Please describe the emergency situation in detail. Include any immediate safety concerns..."
              className="min-h-[100px] text-sm sm:text-base"
            />
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <Button
                variant="outline"
                className="flex items-center gap-2 text-sm sm:text-base py-2 sm:py-3"
                onClick={() => {
                  const input = document.createElement('input');
                  input.type = 'file';
                  input.accept = 'image/*';
                  input.capture = 'environment';
                  input.onchange = (e) => {
                    const file = (e.target as HTMLInputElement).files?.[0];
                    if (file) {
                      console.log('Photo captured:', file.name);
                      // TODO: Upload to Supabase Storage
                      alert(`Photo captured: ${file.name}`);
                    }
                  };
                  input.click();
                }}
              >
                <Camera className="h-4 w-4" />
                Take Photo
              </Button>
              <Button
                variant="outline"
                className="flex items-center gap-2 text-sm sm:text-base py-2 sm:py-3"
                onClick={() => {
                  const input = document.createElement('input');
                  input.type = 'file';
                  input.multiple = true;
                  input.accept = 'image/*,video/*,.pdf,.doc,.docx';
                  input.onchange = (e) => {
                    const files = Array.from((e.target as HTMLInputElement).files || []);
                    if (files.length > 0) {
                      console.log('Files selected:', files.map(f => f.name));
                      // TODO: Upload to Supabase Storage
                      alert(`Files selected: ${files.map(f => f.name).join(', ')}`);
                    }
                  };
                  input.click();
                }}
              >
                <Upload className="h-4 w-4" />
                Upload Files
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Recent Emergency Sessions */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg sm:text-xl">Recent Emergency Sessions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                {
                  date: '2024-01-15',
                  issue: 'Water leak in basement',
                  duration: '15 min',
                  status: 'Resolved'
                },
                {
                  date: '2024-01-10', 
                  issue: 'Electrical panel concern',
                  duration: '8 min',
                  status: 'Follow-up scheduled'
                }
              ].map((session, index) => (
                <div key={index} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 border rounded gap-2 sm:gap-0">
                  <div className="flex-1">
                    <p className="font-medium text-sm sm:text-base">{session.issue}</p>
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      {session.date} • {session.duration}
                    </p>
                  </div>
                  <Badge variant={session.status === 'Resolved' ? 'default' : 'secondary'} className="w-fit text-xs">
                    {session.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Priority Chat Dialog */}
      <PriorityChatDialog
        open={showPriorityChat}
        onOpenChange={setShowPriorityChat}
      />
    </div>
  );
}
