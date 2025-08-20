import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Calendar, Users, MapPin, Phone, Edit, Plus, Trash2, DollarSign, Clock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';

export interface MeetingType {
  id: string;
  title: string;
  description: string;
  duration: string;
  price: string;
  calendly_url: string;
  icon_type: 'users' | 'mappin' | 'phone' | 'calendar';
  color: string;
  is_active: boolean;
  sort_order: number;
}

const iconMap = {
  users: Users,
  mappin: MapPin,
  phone: Phone,
  calendar: Calendar,
};

const colorOptions = [
  { value: 'bg-blue-500', label: 'Blue' },
  { value: 'bg-green-500', label: 'Green' },
  { value: 'bg-yellow-500', label: 'Yellow' },
  { value: 'bg-purple-500', label: 'Purple' },
  { value: 'bg-red-500', label: 'Red' },
  { value: 'bg-indigo-500', label: 'Indigo' },
  { value: 'bg-pink-500', label: 'Pink' },
  { value: 'bg-gray-500', label: 'Gray' },
];

export function MeetingTypesManager() {
  const { toast } = useToast();
  const [meetingTypes, setMeetingTypes] = useState<MeetingType[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingType, setEditingType] = useState<MeetingType | null>(null);
  const [loading, setLoading] = useState(true);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    duration: '',
    price: '',
    calendly_url: '',
    icon_type: 'users' as const,
    color: 'bg-blue-500',
    is_active: true,
  });

  const loadMeetingTypes = async () => {
    try {
      setLoading(true);
      
      // Try to load from Supabase first, fallback to localStorage
      const savedTypes = localStorage.getItem('meetingTypes');
      
      if (savedTypes) {
        setMeetingTypes(JSON.parse(savedTypes));
      } else {
        // Create default meeting types
        const defaultTypes: MeetingType[] = [
          {
            id: '1',
            title: 'Initial Consultation',
            description: 'Discuss your project ideas and get a free estimate',
            duration: '60 minutes',
            price: 'Free',
            calendly_url: 'https://calendly.com/your-username/consultation',
            icon_type: 'users',
            color: 'bg-blue-500',
            is_active: true,
            sort_order: 1,
          },
          {
            id: '2',
            title: 'Site Visit',
            description: 'On-site assessment and measurements',
            duration: '90 minutes',
            price: '$150',
            calendly_url: 'https://calendly.com/your-username/site-visit',
            icon_type: 'mappin',
            color: 'bg-green-500',
            is_active: true,
            sort_order: 2,
          },
          {
            id: '3',
            title: 'Follow-up Meeting',
            description: 'Project updates and next steps discussion',
            duration: '30 minutes',
            price: 'Free',
            calendly_url: 'https://calendly.com/your-username/follow-up',
            icon_type: 'phone',
            color: 'bg-yellow-500',
            is_active: true,
            sort_order: 3,
          },
          {
            id: '4',
            title: 'Planning Session',
            description: 'Detailed project planning and timeline review',
            duration: '45 minutes',
            price: '$100',
            calendly_url: 'https://calendly.com/your-username/planning',
            icon_type: 'calendar',
            color: 'bg-purple-500',
            is_active: true,
            sort_order: 4,
          },
        ];
        
        setMeetingTypes(defaultTypes);
        localStorage.setItem('meetingTypes', JSON.stringify(defaultTypes));
      }
    } catch (error) {
      console.error('Error loading meeting types:', error);
      toast({
        title: "Error",
        description: "Failed to load meeting types",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const saveMeetingTypes = async (types: MeetingType[]) => {
    try {
      // Save to localStorage (in a real app, you'd save to Supabase)
      localStorage.setItem('meetingTypes', JSON.stringify(types));
      setMeetingTypes(types);
      
      toast({
        title: "Success",
        description: "Meeting types updated successfully",
      });
    } catch (error) {
      console.error('Error saving meeting types:', error);
      toast({
        title: "Error",
        description: "Failed to save meeting types",
        variant: "destructive",
      });
    }
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.description || !formData.duration || !formData.price) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    const newType: MeetingType = {
      id: editingType ? editingType.id : Date.now().toString(),
      ...formData,
      sort_order: editingType ? editingType.sort_order : meetingTypes.length + 1,
    };

    let updatedTypes;
    if (editingType) {
      updatedTypes = meetingTypes.map(type => 
        type.id === editingType.id ? newType : type
      );
    } else {
      updatedTypes = [...meetingTypes, newType];
    }

    await saveMeetingTypes(updatedTypes);
    resetForm();
    setIsDialogOpen(false);
  };

  const handleEdit = (type: MeetingType) => {
    setEditingType(type);
    setFormData({
      title: type.title,
      description: type.description,
      duration: type.duration,
      price: type.price,
      calendly_url: type.calendly_url,
      icon_type: type.icon_type,
      color: type.color,
      is_active: type.is_active,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (typeId: string) => {
    const updatedTypes = meetingTypes.filter(type => type.id !== typeId);
    await saveMeetingTypes(updatedTypes);
  };

  const toggleActive = async (typeId: string) => {
    const updatedTypes = meetingTypes.map(type =>
      type.id === typeId ? { ...type, is_active: !type.is_active } : type
    );
    await saveMeetingTypes(updatedTypes);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      duration: '',
      price: '',
      calendly_url: '',
      icon_type: 'users',
      color: 'bg-blue-500',
      is_active: true,
    });
    setEditingType(null);
  };

  useEffect(() => {
    loadMeetingTypes();
  }, []);

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1">
            <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
              <Calendar className="h-5 w-5" />
              Meeting Types & Pricing
            </CardTitle>
            <p className="text-muted-foreground text-sm mt-1">
              Configure your meeting types, pricing, and Calendly links
            </p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm} className="w-full sm:w-auto">
                <Plus className="h-4 w-4 mr-2" />
                <span className="sm:inline">Add Meeting Type</span>
                <span className="sm:hidden">Add Type</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px] max-w-[95vw] max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-lg sm:text-xl">
                  {editingType ? 'Edit Meeting Type' : 'Add New Meeting Type'}
                </DialogTitle>
                <DialogDescription className="text-sm">
                  Configure the details for this meeting type
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4 px-1">
                <div>
                  <Label htmlFor="title" className="text-sm font-medium">Meeting Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g., Initial Consultation"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="description" className="text-sm font-medium">Description *</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Brief description of what this meeting includes"
                    className="mt-1 min-h-[80px]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="duration" className="text-sm font-medium">Duration *</Label>
                    <Input
                      id="duration"
                      value={formData.duration}
                      onChange={(e) => setFormData(prev => ({ ...prev, duration: e.target.value }))}
                      placeholder="e.g., 60 minutes"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="price" className="text-sm font-medium">Price *</Label>
                    <Input
                      id="price"
                      value={formData.price}
                      onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                      placeholder="e.g., Free or $150"
                      className="mt-1"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="calendly_url" className="text-sm font-medium">Calendly URL</Label>
                  <Input
                    id="calendly_url"
                    value={formData.calendly_url}
                    onChange={(e) => setFormData(prev => ({ ...prev, calendly_url: e.target.value }))}
                    placeholder="https://calendly.com/your-username/meeting-type"
                    className="mt-1 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="icon" className="text-sm font-medium">Icon</Label>
                    <select
                      value={formData.icon_type}
                      onChange={(e) => setFormData(prev => ({ ...prev, icon_type: e.target.value as any }))}
                      className="w-full p-2 border rounded-md mt-1 text-sm"
                    >
                      <option value="users">Users (👥)</option>
                      <option value="mappin">Map Pin (📍)</option>
                      <option value="phone">Phone (📞)</option>
                      <option value="calendar">Calendar (📅)</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="color" className="text-sm font-medium">Color</Label>
                    <select
                      value={formData.color}
                      onChange={(e) => setFormData(prev => ({ ...prev, color: e.target.value }))}
                      className="w-full p-2 border rounded-md mt-1 text-sm"
                    >
                      {colorOptions.map(color => (
                        <option key={color.value} value={color.value}>
                          {color.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center space-x-2 pt-2">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
                    className="rounded"
                  />
                  <Label htmlFor="is_active" className="text-sm">Active (visible to clients)</Label>
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSubmit}>
                  {editingType ? 'Update' : 'Create'} Meeting Type
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {meetingTypes.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold">No meeting types configured</h3>
              <p className="text-muted-foreground">Add your first meeting type to get started</p>
            </div>
          ) : (
            meetingTypes
              .sort((a, b) => a.sort_order - b.sort_order)
              .map((type) => {
                const Icon = iconMap[type.icon_type];
                return (
                  <Card key={type.id} className={`border-l-4 ${type.is_active ? 'border-l-green-500' : 'border-l-gray-300'}`}>
                    <CardContent className="p-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-4 flex-1">
                          <div className={`p-3 rounded-lg ${type.color} text-white flex-shrink-0`}>
                            <Icon className="h-6 w-6" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-semibold text-sm sm:text-base">{type.title}</h4>
                              {!type.is_active && (
                                <Badge variant="secondary" className="text-xs">Inactive</Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground line-clamp-2">{type.description}</p>
                            <div className="flex items-center gap-2 sm:gap-4 mt-2 flex-wrap">
                              <Badge variant="outline" className="text-xs">
                                <Clock className="h-3 w-3 mr-1" />
                                {type.duration}
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                <DollarSign className="h-3 w-3 mr-1" />
                                {type.price}
                              </Badge>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => toggleActive(type.id)}
                            className="text-xs px-2 py-1"
                          >
                            {type.is_active ? 'Deactivate' : 'Activate'}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEdit(type)}
                            className="px-2 py-1"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDelete(type.id)}
                            className="px-2 py-1"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
          )}
        </div>
      </CardContent>
    </Card>
  );
}
