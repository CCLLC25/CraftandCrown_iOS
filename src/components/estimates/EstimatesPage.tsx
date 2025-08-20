import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Download, MoreHorizontal, ExternalLink, Plus, Save, X } from 'lucide-react';
import { faker } from '@faker-js/faker';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Estimate, User } from '@/types';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';

// Form schema for manual entry
const estimateFormSchema = z.object({
  simplywise_number: z.string().min(1, 'SimplyWise estimate number is required'),
  client_id: z.string().optional(),
  client_name: z.string().min(1, 'Client name is required'),
  project_name: z.string().min(1, 'Project name is required'),
  amount: z.string().min(1, 'Amount is required'),
  status: z.enum(['draft', 'sent', 'approved', 'rejected']),
  description: z.string().optional(),
  simplywise_url: z.string().url().optional().or(z.literal('')),
});

type EstimateFormValues = z.infer<typeof estimateFormSchema>;

// MOCK DATA GENERATION
const generateMockEstimates = (): Estimate[] => {
  return Array.from({ length: 8 }, (_, i) => ({
    id: faker.string.uuid(),
    estimate_number: `EST-${202500 + i}`,
    project_name: faker.commerce.productName() + ' Build',
    client_name: faker.person.fullName(),
    amount: parseFloat(faker.finance.amount({ min: 5000, max: 150000, dec: 2 })),
    status: faker.helpers.arrayElement(['draft', 'sent', 'approved', 'rejected'] as const),
    created_at: faker.date.recent({ days: 90 }),
  }));
};

const statusConfig = {
  draft: { label: 'Draft', color: 'bg-gray-500/20 text-gray-400 border-gray-500/30' },
  sent: { label: 'Sent', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
  approved: { label: 'Approved', color: 'bg-green-500/20 text-green-400 border-green-500/30' },
  rejected: { label: 'Rejected', color: 'bg-red-500/20 text-red-400 border-red-500/30' },
};

const SIMPLYWISE_URL = 'https://craftcrown.simplywise.com';

export function EstimatesPage() {
  const { toast } = useToast();
  const [estimates, setEstimates] = useState<Estimate[]>([]);
  const [clients, setClients] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showQuickEntry, setShowQuickEntry] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editingEstimate, setEditingEstimate] = useState<Estimate | null>(null);

  const form = useForm<EstimateFormValues>({
    resolver: zodResolver(estimateFormSchema),
    defaultValues: {
      simplywise_number: '',
      client_id: '',
      client_name: '',
      project_name: '',
      amount: '',
      status: 'draft',
      description: '',
      simplywise_url: '',
    },
  });

  // Load estimates and clients on component mount
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);

        // Load estimates from Supabase
        const { data: estimatesData, error: estimatesError } = await supabase
          .from('estimates')
          .select(`
            *,
            client:profiles(id, full_name, email)
          `)
          .order('created_at', { ascending: false });

        if (estimatesError) {
          console.error('Error loading estimates:', estimatesError);
          // If estimates table doesn't exist, show mock data with warning
          setEstimates(generateMockEstimates());
          toast({
            title: "Using Demo Data",
            description: "Estimates table not found. Contact admin to enable data persistence.",
            variant: "destructive",
          });
        } else {
          setEstimates(estimatesData || []);
        }

        // Load clients
        const { data: users, error: usersError } = await supabase
          .from('profiles')
          .select('*')
          .eq('role', 'client');

        if (usersError) {
          console.error('Error loading clients:', usersError);
        } else {
          setClients(users || []);
        }
      } catch (error) {
        console.error('Error loading data:', error);
        // Fallback to mock data
        setEstimates(generateMockEstimates());
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const openSimplywise = () => {
    window.open(SIMPLYWISE_URL, '_blank', 'noopener,noreferrer');
  };

  const onSubmit = async (data: EstimateFormValues) => {
    try {
      const selectedClient = clients.find(c => c.id === data.client_id);

      const estimateData = {
        title: `${data.simplywise_number} - ${data.project_name}`,
        description: data.description || `Project: ${data.project_name}\nClient: ${selectedClient ? selectedClient.name : data.client_name}\nSimplyWise URL: ${data.simplywise_url || 'N/A'}`,
        client_id: data.client_id === 'new' || !data.client_id ? null : data.client_id,
        total_amount: parseFloat(data.amount),
        status: data.status,
        notes: data.simplywise_url || null,
      };

      if (editingEstimate) {
        // Update existing estimate
        const { data: updatedEstimate, error } = await supabase
          .from('estimates')
          .update(estimateData)
          .eq('id', editingEstimate.id)
          .select()
          .single();

        if (error) throw error;

        setEstimates(prev => prev.map(est =>
          est.id === editingEstimate.id ? updatedEstimate : est
        ));
        toast({ title: "Estimate updated successfully" });
      } else {
        // Insert new estimate
        const { data: newEstimate, error } = await supabase
          .from('estimates')
          .insert([estimateData])
          .select()
          .single();

        if (error) throw error;

        setEstimates(prev => [newEstimate, ...prev]);
        toast({ title: "Estimate saved to database successfully" });
      }

      form.reset();
      setShowQuickEntry(false);
      setShowEditDialog(false);
      setEditingEstimate(null);
    } catch (error) {
      console.error('Error saving estimate:', error);
      toast({
        title: "Error",
        description: "Failed to save estimate to database",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (estimate: any) => {
    setEditingEstimate(estimate);

    // Parse the title to extract estimate number and project name
    const titleParts = estimate.title?.split(' - ') || ['', ''];
    const estimateNumber = titleParts[0] || estimate.title || '';
    const projectName = titleParts[1] || 'Unknown Project';

    // Extract client name from linked client or description
    const clientName = estimate.client?.full_name || 'Unknown Client';

    form.reset({
      simplywise_number: estimateNumber,
      client_id: estimate.client_id || '',
      client_name: clientName,
      project_name: projectName,
      amount: estimate.total_amount?.toString() || '0',
      status: estimate.status || 'draft',
      description: estimate.description || '',
      simplywise_url: estimate.notes || '',
    });
    setShowEditDialog(true);
  };

  const handleCancel = () => {
    form.reset();
    setShowQuickEntry(false);
    setShowEditDialog(false);
    setEditingEstimate(null);
  };

  const updateEstimateStatus = async (estimateId: string, newStatus: 'draft' | 'sent' | 'approved' | 'rejected') => {
    try {
      const { error } = await supabase
        .from('estimates')
        .update({ status: newStatus })
        .eq('id', estimateId);

      if (error) throw error;

      setEstimates(prev => prev.map(est =>
        est.id === estimateId ? { ...est, status: newStatus } : est
      ));
      toast({ title: `Estimate status updated to ${newStatus}` });
    } catch (error) {
      console.error('Error updating estimate status:', error);
      toast({
        title: "Error",
        description: "Failed to update estimate status",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Estimates</h1>
            <p className="text-muted-foreground">
              Create estimates with SimplyWise, then log them here for tracking.
            </p>
          </div>
          <Button
            onClick={() => setShowQuickEntry(!showQuickEntry)}
            className={showQuickEntry ? 'variant-outline' : ''}
          >
            {showQuickEntry ? <X className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
            {showQuickEntry ? 'Cancel' : 'Log Estimate'}
          </Button>
        </div>
      </motion.div>

      {/* --- QUICK ENTRY FORM --- */}
      {showQuickEntry && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Card className="border-primary/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                {editingEstimate ? 'Edit Estimate' : 'Log SimplyWise Estimate'}
              </CardTitle>
              <CardDescription>
                Quickly log an estimate you created in SimplyWise for tracking in your portal.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="simplywise_number"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>SimplyWise Estimate #</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., EST-2025001" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Estimate Amount</FormLabel>
                          <FormControl>
                            <Input type="number" step="0.01" placeholder="e.g., 15000.00" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="client_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Select Registered Client</FormLabel>
                          <Select
                            onValueChange={(value) => {
                              field.onChange(value);
                              const selectedClient = clients.find(c => c.id === value);
                              if (selectedClient) {
                                form.setValue('client_name', selectedClient.name);
                              }
                            }}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Choose a client" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="new">+ Add New Client</SelectItem>
                              {clients.map((client) => (
                                <SelectItem key={client.id} value={client.id}>
                                  {client.name} ({client.email})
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
                      name="client_name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            {form.watch('client_id') === 'new' || !form.watch('client_id')
                              ? 'Client Name'
                              : 'Client Name (Auto-filled)'
                            }
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Client or company name"
                              {...field}
                              disabled={form.watch('client_id') && form.watch('client_id') !== 'new'}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="project_name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Project Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Brief project description" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Status</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select status" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="draft">Draft</SelectItem>
                              <SelectItem value="sent">Sent to Client</SelectItem>
                              <SelectItem value="approved">Approved</SelectItem>
                              <SelectItem value="rejected">Rejected</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="simplywise_url"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>SimplyWise URL (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="Direct link to estimate in SimplyWise" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Notes (Optional)</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Additional notes about this estimate..."
                            className="min-h-[80px]"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex gap-2 pt-4">
                    <Button type="submit" className="flex-1">
                      <Save className="h-4 w-4 mr-2" />
                      {editingEstimate ? 'Update Estimate' : 'Log Estimate'}
                    </Button>
                    <Button type="button" variant="outline" onClick={handleCancel}>
                      <X className="h-4 w-4 mr-2" />
                      Cancel
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* --- NEW LAUNCHPAD CARD --- */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >
        <Card className="bg-secondary/50 border-primary/20">
          <CardHeader>
            <CardTitle>Create Estimates with Simplywise</CardTitle>
            <CardDescription>
              We use Simplywise, our trusted partner, for creating detailed and accurate estimates.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center text-center gap-4">
            <p className="text-muted-foreground max-w-md">
              Click the button below to open the Simplywise editor in a new tab. You'll be able to build your estimate using their powerful tools.
            </p>
            <Button size="lg" onClick={openSimplywise}>
              <ExternalLink className="mr-2 h-4 w-4" />
              Launch Simplywise Editor
            </Button>
          </CardContent>
          <CardFooter className="justify-center">
            <p className="text-xs text-muted-foreground">
              After creating your estimate in SimplyWise, use the "Log Estimate" button above to track it here.
            </p>
          </CardFooter>
        </Card>
      </motion.div>

      {/* --- EXISTING ESTIMATES TABLE --- */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Recent Estimates</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : estimates.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No estimates found. Create your first estimate!</p>
              </div>
            ) : (
              <>
                {/* Desktop Table View */}
                <div className="hidden lg:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Estimate #</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {estimates.map((estimate) => (
                    <TableRow key={estimate.id}>
                      <TableCell className="font-medium">{estimate.title?.split(' - ')[0] || estimate.title || 'N/A'}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {estimate.client?.full_name || 'No Client Assigned'}
                          {estimate.client_id && (
                            <Badge variant="secondary" className="text-xs">
                              Registered
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{estimate.title?.includes(' - ') ? estimate.title.split(' - ').slice(1).join(' - ') : estimate.title || 'Unknown Project'}</TableCell>
                      <TableCell className="text-right">${(estimate.total_amount || 0).toLocaleString()}</TableCell>
                      <TableCell className="text-center">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Badge
                              variant="outline"
                              className={cn('border cursor-pointer hover:bg-muted/50', statusConfig[estimate.status].color)}
                            >
                              {statusConfig[estimate.status].label}
                            </Badge>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="center">
                            <DropdownMenuItem onClick={() => updateEstimateStatus(estimate.id, 'draft')}>
                              Draft
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => updateEstimateStatus(estimate.id, 'sent')}>
                              Sent to Client
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => updateEstimateStatus(estimate.id, 'approved')}>
                              Approved
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => updateEstimateStatus(estimate.id, 'rejected')}>
                              Rejected
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                      <TableCell>{new Date(estimate.created_at).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleEdit(estimate)}>
                              <Plus className="mr-2 h-4 w-4" />
                              Edit Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={estimate.simplywise_url ? () => window.open(estimate.simplywise_url, '_blank') : openSimplywise}>
                              <ExternalLink className="mr-2 h-4 w-4" />
                              View in SimplyWise
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Download className="mr-2 h-4 w-4" />
                              Download PDF
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Card View */}
            <div className="lg:hidden space-y-4">
              {estimates.map((estimate) => (
                <Card key={estimate.id} className="border-l-4 border-l-primary/50">
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      {/* Header with Estimate # and Amount */}
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-sm text-muted-foreground">ESTIMATE</p>
                          <p className="font-bold text-lg">{estimate.title?.split(' - ')[0] || estimate.title || 'N/A'}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-muted-foreground">AMOUNT</p>
                          <p className="font-bold text-lg text-green-600">${(estimate.total_amount || 0).toLocaleString()}</p>
                        </div>
                      </div>

                      {/* Client and Project */}
                      <div className="space-y-2">
                        <div>
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Client</p>
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{estimate.client?.full_name || 'No Client Assigned'}</p>
                            {estimate.client_id && (
                              <Badge variant="secondary" className="text-xs">
                                Registered
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Project</p>
                          <p className="text-sm text-muted-foreground">{estimate.title?.includes(' - ') ? estimate.title.split(' - ').slice(1).join(' - ') : estimate.title || 'Unknown Project'}</p>
                        </div>
                      </div>

                      {/* Status and Date */}
                      <div className="flex items-center justify-between pt-2 border-t">
                        <div className="flex items-center gap-3">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Badge
                                variant="outline"
                                className={cn('border cursor-pointer hover:bg-muted/50', statusConfig[estimate.status].color)}
                              >
                                {statusConfig[estimate.status].label}
                              </Badge>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start">
                              <DropdownMenuItem onClick={() => updateEstimateStatus(estimate.id, 'draft')}>
                                Draft
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => updateEstimateStatus(estimate.id, 'sent')}>
                                Sent to Client
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => updateEstimateStatus(estimate.id, 'approved')}>
                                Approved
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => updateEstimateStatus(estimate.id, 'rejected')}>
                                Rejected
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                          <span className="text-xs text-muted-foreground">
                            {new Date(estimate.created_at).toLocaleDateString()}
                          </span>
                        </div>

                        {/* Actions */}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleEdit(estimate)}>
                              <Plus className="mr-2 h-4 w-4" />
                              Edit Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={estimate.simplywise_url ? () => window.open(estimate.simplywise_url, '_blank') : openSimplywise}>
                              <ExternalLink className="mr-2 h-4 w-4" />
                              View in SimplyWise
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Download className="mr-2 h-4 w-4" />
                              Download PDF
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Edit Estimate Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="sm:max-w-[600px] max-w-[95vw] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Edit Estimate
            </DialogTitle>
            <DialogDescription>
              Update the details for this estimate.
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="simplywise_number"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>SimplyWise Estimate #</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., EST-2025001" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Estimate Amount</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" placeholder="e.g., 15000.00" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="client_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Select Registered Client</FormLabel>
                      <Select
                        onValueChange={(value) => {
                          field.onChange(value);
                          const selectedClient = clients.find(c => c.id === value);
                          if (selectedClient) {
                            form.setValue('client_name', selectedClient.name);
                          }
                        }}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Choose a client" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="new">+ Add New Client</SelectItem>
                          {clients.map((client) => (
                            <SelectItem key={client.id} value={client.id}>
                              {client.name} ({client.email})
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
                  name="client_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {form.watch('client_id') === 'new' || !form.watch('client_id')
                          ? 'Client Name'
                          : 'Client Name (Auto-filled)'
                        }
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Client or company name"
                          {...field}
                          disabled={form.watch('client_id') && form.watch('client_id') !== 'new'}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="project_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Project Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Brief project description" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="sent">Sent to Client</SelectItem>
                          <SelectItem value="approved">Approved</SelectItem>
                          <SelectItem value="rejected">Rejected</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="simplywise_url"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>SimplyWise URL (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="Direct link to estimate in SimplyWise" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Additional notes about this estimate..."
                        className="min-h-[80px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-2 pt-4">
                <Button type="submit" className="flex-1">
                  <Save className="h-4 w-4 mr-2" />
                  Update Estimate
                </Button>
                <Button type="button" variant="outline" onClick={handleCancel}>
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
