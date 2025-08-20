import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar, ExternalLink, Settings, Users, Clock, MapPin, Phone, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

// Calendly widget component
const CalendlyWidget = ({ url }: { url: string }) => {
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://assets.calendly.com/assets/external/widget.js';
    script.async = true;
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  return (
    <div
      className="calendly-inline-widget"
      data-url={url}
      style={{ minWidth: '320px', height: '700px' }}
    />
  );
};

// Calendly popup button component
const CalendlyPopupButton = ({ url, text, className }: { url: string; text: string; className?: string }) => {
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://assets.calendly.com/assets/external/widget.js';
    script.async = true;
    document.body.appendChild(script);

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  const openCalendly = () => {
    // @ts-ignore - Calendly is loaded via script
    if (window.Calendly) {
      // @ts-ignore
      window.Calendly.initPopupWidget({ url });
    }
  };

  return (
    <Button onClick={openCalendly} className={className}>
      {text}
    </Button>
  );
};

export function CalendlyMeetingsPage() {
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();
  const [calendlyUrl, setCalendlyUrl] = useState('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Default Calendly URLs - replace with your actual Calendly username
  const defaultUrls = {
    consultation: 'https://calendly.com/your-username/consultation',
    siteVisit: 'https://calendly.com/your-username/site-visit',
    followUp: 'https://calendly.com/your-username/follow-up',
    planning: 'https://calendly.com/your-username/planning-meeting',
  };

  // Meeting types with descriptions
  const meetingTypes = [
    {
      id: 'consultation',
      title: 'Initial Consultation',
      description: 'Discuss your project ideas and get a free estimate',
      duration: '60 minutes',
      price: 'Free',
      icon: Users,
      color: 'bg-blue-500',
      url: defaultUrls.consultation,
    },
    {
      id: 'siteVisit',
      title: 'Site Visit',
      description: 'On-site assessment and measurements',
      duration: '90 minutes',
      price: '$150',
      icon: MapPin,
      color: 'bg-green-500',
      url: defaultUrls.siteVisit,
    },
    {
      id: 'followUp',
      title: 'Follow-up Meeting',
      description: 'Project updates and next steps discussion',
      duration: '30 minutes',
      price: 'Free',
      icon: Phone,
      color: 'bg-yellow-500',
      url: defaultUrls.followUp,
    },
    {
      id: 'planning',
      title: 'Planning Session',
      description: 'Detailed project planning and timeline review',
      duration: '45 minutes',
      price: '$100',
      icon: Calendar,
      color: 'bg-purple-500',
      url: defaultUrls.planning,
    },
  ];

  const saveCalendlySettings = () => {
    // In a real app, you'd save this to your user preferences
    localStorage.setItem('calendlyUrl', calendlyUrl);
    toast({
      title: "Settings Saved",
      description: "Your Calendly URL has been updated",
    });
    setIsSettingsOpen(false);
  };

  useEffect(() => {
    // Load saved Calendly URL
    const savedUrl = localStorage.getItem('calendlyUrl');
    if (savedUrl) {
      setCalendlyUrl(savedUrl);
    }
  }, []);

  return (
    <div className="container mx-auto p-6 space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Schedule a Meeting</h1>
            <p className="text-muted-foreground">
              Book a consultation or site visit with our team
            </p>
          </div>
          <div className="flex gap-2">
            {isAdmin && (
              <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline">
                    <Settings className="h-4 w-4 mr-2" />
                    Calendly Settings
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Calendly Integration Settings</DialogTitle>
                    <DialogDescription>
                      Configure your Calendly URL for meeting scheduling
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="calendlyUrl">Your Calendly URL</Label>
                      <Input
                        id="calendlyUrl"
                        value={calendlyUrl}
                        onChange={(e) => setCalendlyUrl(e.target.value)}
                        placeholder="https://calendly.com/your-username"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Enter your main Calendly scheduling URL
                      </p>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" onClick={() => setIsSettingsOpen(false)}>
                        Cancel
                      </Button>
                      <Button onClick={saveCalendlySettings}>
                        Save Settings
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            )}
            <Button onClick={() => window.open('https://calendly.com', '_blank')}>
              <ExternalLink className="h-4 w-4 mr-2" />
              Open Calendly
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Meeting Types Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {meetingTypes.map((meetingType) => {
          const Icon = meetingType.icon;
          return (
            <motion.div
              key={meetingType.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <Card className="h-full hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className={`p-3 rounded-lg ${meetingType.color} text-white`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{meetingType.title}</CardTitle>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="secondary" className="text-xs">
                          <Clock className="h-3 w-3 mr-1" />
                          {meetingType.duration}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {meetingType.price}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground text-sm mb-4">
                    {meetingType.description}
                  </p>
                  <CalendlyPopupButton
                    url={meetingType.url}
                    text="Schedule Now"
                    className="w-full"
                  />
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Main Calendly Widget */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Schedule Your Meeting
            </CardTitle>
            <p className="text-muted-foreground">
              Choose a time that works best for you. We'll send you a confirmation email with all the details.
            </p>
          </CardHeader>
          <CardContent>
            {calendlyUrl ? (
              <CalendlyWidget url={calendlyUrl} />
            ) : (
              <div className="text-center py-12 space-y-4">
                <Calendar className="h-16 w-16 text-muted-foreground mx-auto" />
                <div>
                  <h3 className="text-lg font-semibold">Calendly Integration Ready</h3>
                  <p className="text-muted-foreground">
                    {isAdmin 
                      ? 'Configure your Calendly URL in settings to enable scheduling'
                      : 'Contact us to schedule your meeting'
                    }
                  </p>
                </div>
                {isAdmin && (
                  <Button onClick={() => setIsSettingsOpen(true)}>
                    <Settings className="h-4 w-4 mr-2" />
                    Configure Calendly
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Benefits Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <Card className="bg-muted/50">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4 text-center">Why Schedule with Us?</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center">
                <div className="bg-blue-500 text-white p-3 rounded-lg w-fit mx-auto mb-2">
                  <Users className="h-6 w-6" />
                </div>
                <h4 className="font-medium">Expert Consultation</h4>
                <p className="text-sm text-muted-foreground">Get professional advice tailored to your project</p>
              </div>
              <div className="text-center">
                <div className="bg-green-500 text-white p-3 rounded-lg w-fit mx-auto mb-2">
                  <MapPin className="h-6 w-6" />
                </div>
                <h4 className="font-medium">On-Site Assessment</h4>
                <p className="text-sm text-muted-foreground">Accurate measurements and feasibility analysis</p>
              </div>
              <div className="text-center">
                <div className="bg-purple-500 text-white p-3 rounded-lg w-fit mx-auto mb-2">
                  <Calendar className="h-6 w-6" />
                </div>
                <h4 className="font-medium">Flexible Scheduling</h4>
                <p className="text-sm text-muted-foreground">Book at your convenience, cancel if needed</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Instructions for Setup */}
      {isAdmin && !calendlyUrl && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <Card className="border-blue-200 bg-blue-50">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-blue-800 mb-4">🚀 Setup Instructions</h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-2">
                  <Badge className="bg-blue-500 text-white">1</Badge>
                  <p>Create a free <a href="https://calendly.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">Calendly account</a></p>
                </div>
                <div className="flex items-start gap-2">
                  <Badge className="bg-blue-500 text-white">2</Badge>
                  <p>Set up your meeting types (consultation, site visit, etc.)</p>
                </div>
                <div className="flex items-start gap-2">
                  <Badge className="bg-blue-500 text-white">3</Badge>
                  <p>Copy your Calendly URL and paste it in the settings above</p>
                </div>
                <div className="flex items-start gap-2">
                  <Badge className="bg-blue-500 text-white">4</Badge>
                  <p>Customize the meeting types in this page to match your Calendly events</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
