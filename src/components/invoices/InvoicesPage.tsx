import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, DollarSign, FileText, Download, Send, Eye, Edit, Trash2, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';
import { format } from 'date-fns';

interface Invoice {
  id: string;
  invoice_number: string;
  project_id?: string;
  client_id?: string;
  amount: number;
  tax_amount?: number;
  total_amount: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  issue_date: string;
  due_date: string;
  description?: string;
  line_items?: InvoiceLineItem[];
  created_at: string;
  project?: { name: string };
  client?: { full_name: string; email: string };
}

interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

const invoiceSchema = z.object({
  project_id: z.string().optional(),
  client_id: z.string().optional(),
  amount: z.string().min(1, "Amount is required"),
  tax_amount: z.string().optional(),
  issue_date: z.string().min(1, "Issue date is required"),
  due_date: z.string().min(1, "Due date is required"),
  description: z.string().optional(),
});

type InvoiceFormValues = z.infer<typeof invoiceSchema>;

const statusColors = {
  draft: 'bg-gray-500',
  sent: 'bg-blue-500',
  paid: 'bg-green-500',
  overdue: 'bg-red-500',
  cancelled: 'bg-gray-400',
};

const statusLabels = {
  draft: 'Draft',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue',
  cancelled: 'Cancelled',
};

export function InvoicesPage() {
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();
  
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [viewingInvoice, setViewingInvoice] = useState<Invoice | null>(null);

  const form = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: {
      project_id: '',
      client_id: '',
      amount: '',
      tax_amount: '',
      issue_date: new Date().toISOString().split('T')[0],
      due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days from now
      description: '',
    },
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      // Since we don't have an invoices table yet, let's create mock data
      // In a real implementation, you'd create an invoices table in Supabase
      let mockInvoices: Invoice[] = [
        {
          id: '1',
          invoice_number: 'INV-2024-001',
          project_id: 'proj1',
          client_id: user?.id,
          amount: 5000,
          tax_amount: 500,
          total_amount: 5500,
          status: 'sent',
          issue_date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days ago
          due_date: new Date(Date.now() + 23 * 24 * 60 * 60 * 1000).toISOString(), // 23 days from now
          description: 'Kitchen renovation - Phase 1',
          created_at: new Date().toISOString(),
          project: { name: 'Kitchen Renovation' },
          client: { full_name: user?.name || 'Client', email: user?.email || '' },
        },
        {
          id: '2',
          invoice_number: 'INV-2024-002',
          project_id: 'proj2',
          client_id: user?.id,
          amount: 3500,
          tax_amount: 350,
          total_amount: 3850,
          status: 'paid',
          issue_date: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(), // 14 days ago
          due_date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
          description: 'Bathroom remodel - Materials and labor',
          created_at: new Date().toISOString(),
          project: { name: 'Bathroom Remodel' },
          client: { full_name: user?.name || 'Client', email: user?.email || '' },
        },
        {
          id: '3',
          invoice_number: 'INV-2024-003',
          project_id: 'proj3',
          client_id: user?.id,
          amount: 2200,
          tax_amount: 220,
          total_amount: 2420,
          status: 'overdue',
          issue_date: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(), // 45 days ago
          due_date: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(), // 15 days from now
          description: 'Consultation and design services',
          created_at: new Date().toISOString(),
          project: { name: 'Living Room Design' },
          client: { full_name: user?.name || 'Client', email: user?.email || '' },
        },
      ];

      // For clients, only show their own invoices
      if (!isAdmin && user?.id) {
        mockInvoices = mockInvoices.filter(invoice => invoice.client_id === user.id);
      }

      setInvoices(mockInvoices);

      // Fetch projects and clients for the form
      let projectsQuery = supabase.from('projects').select('id, name');
      let clientsQuery = supabase.from('profiles').select('id, full_name, email').eq('role', 'client');
      
      // For clients, only show their own projects
      if (!isAdmin && user?.id) {
        projectsQuery = projectsQuery.eq('client_id', user.id);
        clientsQuery = clientsQuery.eq('id', user.id);
      }

      const [projectsRes, clientsRes] = await Promise.all([
        projectsQuery,
        clientsQuery,
      ]);

      setProjects(projectsRes.data || []);
      setClients(clientsRes.data || []);

    } catch (error) {
      console.error('Error fetching invoices:', error);
      toast({
        title: "Error",
        description: "Failed to load invoices",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: InvoiceFormValues) => {
    try {
      const amount = parseFloat(data.amount);
      const taxAmount = data.tax_amount ? parseFloat(data.tax_amount) : 0;
      const totalAmount = amount + taxAmount;

      // Generate invoice number
      const invoiceNumber = `INV-${new Date().getFullYear()}-${String(invoices.length + 1).padStart(3, '0')}`;

      const newInvoice: Invoice = {
        id: Math.random().toString(36).substr(2, 9),
        invoice_number: invoiceNumber,
        project_id: (data.project_id === 'none' || !data.project_id) ? undefined : data.project_id,
        client_id: (data.client_id === 'none' || !data.client_id) ? undefined : data.client_id,
        amount,
        tax_amount: taxAmount,
        total_amount: totalAmount,
        status: 'draft',
        issue_date: data.issue_date,
        due_date: data.due_date,
        description: data.description,
        created_at: new Date().toISOString(),
        project: (data.project_id === 'none' || !data.project_id) ? undefined : projects.find(p => p.id === data.project_id),
        client: (data.client_id === 'none' || !data.client_id) ? undefined : clients.find(c => c.id === data.client_id),
      };

      if (editingInvoice) {
        setInvoices(prev => prev.map(inv => inv.id === editingInvoice.id ? { ...newInvoice, id: editingInvoice.id, invoice_number: editingInvoice.invoice_number } : inv));
        toast({ title: "Invoice updated successfully" });
      } else {
        setInvoices(prev => [...prev, newInvoice]);
        toast({ title: "Invoice created successfully" });
      }

      setIsDialogOpen(false);
      setEditingInvoice(null);
      form.reset();
    } catch (error) {
      console.error('Error saving invoice:', error);
      toast({
        title: "Error",
        description: "Failed to save invoice",
        variant: "destructive",
      });
    }
  };

  const deleteInvoice = async (invoiceId: string) => {
    try {
      const { error } = await supabase
        .from('invoices')
        .delete()
        .eq('id', invoiceId);

      if (error) throw error;

      toast({
        title: "Invoice Deleted",
        description: "Invoice has been permanently deleted.",
      });

      fetchData();
    } catch (error) {
      console.error('Error deleting invoice:', error);
      toast({
        title: "Error",
        description: "Failed to delete invoice.",
        variant: "destructive",
      });
    }
  };

  const downloadInvoicePDF = async (invoice: Invoice) => {
    try {
      // Create a simple PDF-like structure using HTML
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Invoice - ${invoice.invoice_number}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 40px; }
            .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; }
            .company-name { font-size: 24px; font-weight: bold; color: #333; }
            .invoice-title { font-size: 18px; color: #666; margin-top: 10px; }
            .section { margin: 20px 0; }
            .section-title { font-size: 16px; font-weight: bold; color: #333; margin-bottom: 10px; }
            .row { display: flex; justify-content: space-between; margin: 10px 0; }
            .label { font-weight: bold; color: #555; }
            .value { color: #333; }
            .amount { font-size: 18px; font-weight: bold; color: #22c55e; }
            .total { font-size: 20px; font-weight: bold; color: #333; border-top: 2px solid #333; padding-top: 10px; }
            .footer { margin-top: 40px; text-align: center; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="company-name">Craft & Crown LLC</div>
            <div class="invoice-title">INVOICE</div>
          </div>
          
          <div class="section">
            <div class="section-title">Invoice Details</div>
            <div class="row">
              <span class="label">Invoice Number:</span>
              <span class="value">${invoice.invoice_number}</span>
            </div>
            <div class="row">
              <span class="label">Issue Date:</span>
              <span class="value">${format(new Date(invoice.issue_date), 'MMM dd, yyyy')}</span>
            </div>
            <div class="row">
              <span class="label">Due Date:</span>
              <span class="value">${format(new Date(invoice.due_date), 'MMM dd, yyyy')}</span>
            </div>
            <div class="row">
              <span class="label">Status:</span>
              <span class="value">${invoice.status.toUpperCase()}</span>
            </div>
          </div>
          
          <div class="section">
            <div class="section-title">Client Information</div>
            <div class="row">
              <span class="label">Client Name:</span>
              <span class="value">${invoice.client?.full_name || 'No Client'}</span>
            </div>
            <div class="row">
              <span class="label">Client Email:</span>
              <span class="value">${invoice.client?.email || 'No Email'}</span>
            </div>
          </div>
          
          <div class="section">
            <div class="section-title">Project Information</div>
            <div class="row">
              <span class="label">Project Name:</span>
              <span class="value">${invoice.project?.name || 'No Project'}</span>
            </div>
            ${invoice.description ? `
            <div class="row">
              <span class="label">Description:</span>
              <span class="value">${invoice.description}</span>
            </div>
            ` : ''}
          </div>
          
          <div class="section">
            <div class="section-title">Financial Summary</div>
            <div class="row">
              <span class="label">Subtotal:</span>
              <span class="amount">$${invoice.amount.toLocaleString()}</span>
            </div>
            ${invoice.tax_amount ? `
            <div class="row">
              <span class="label">Tax:</span>
              <span class="amount">$${invoice.tax_amount.toLocaleString()}</span>
            </div>
            ` : ''}
            <div class="row">
              <span class="label">Total Amount:</span>
              <span class="total">$${invoice.total_amount.toLocaleString()}</span>
            </div>
          </div>
          
          <div class="footer">
            <p>This invoice was generated by Craft & Crown LLC</p>
            <p>For questions, contact: craftandcrownllc@gmail.com</p>
          </div>
        </body>
        </html>
      `;

      // Create a blob and download
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoice-${invoice.invoice_number}-${new Date(invoice.issue_date).toISOString().split('T')[0]}.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast({
        title: "Invoice Downloaded",
        description: "Invoice has been downloaded successfully.",
      });
    } catch (error) {
      console.error('Error downloading invoice:', error);
      toast({
        title: "Download Failed",
        description: "Failed to download the invoice. Please try again.",
        variant: "destructive",
      });
    }
  };

  const updateInvoiceStatus = async (invoiceId: string, newStatus: Invoice['status']) => {
    try {
      setInvoices(prev => prev.map(inv => 
        inv.id === invoiceId ? { ...inv, status: newStatus } : inv
      ));
      toast({ title: `Invoice marked as ${statusLabels[newStatus].toLowerCase()}` });
    } catch (error) {
      console.error('Error updating invoice status:', error);
      toast({
        title: "Error",
        description: "Failed to update invoice status",
        variant: "destructive",
      });
    }
  };

  const openEditDialog = (invoice: Invoice) => {
    setEditingInvoice(invoice);
    form.reset({
      project_id: invoice.project_id || '',
      client_id: invoice.client_id || '',
      amount: invoice.amount.toString(),
      tax_amount: invoice.tax_amount?.toString() || '',
      issue_date: invoice.issue_date.split('T')[0],
      due_date: invoice.due_date.split('T')[0],
      description: invoice.description || '',
    });
    setIsDialogOpen(true);
  };

  const filteredInvoices = invoices.filter(invoice => {
    const matchesSearch = invoice.invoice_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         invoice.client?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         invoice.project?.name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || invoice.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Calculate summary stats
  const totalRevenue = invoices.filter(inv => inv.status === 'paid').reduce((sum, inv) => sum + inv.total_amount, 0);
  const pendingAmount = invoices.filter(inv => inv.status === 'sent').reduce((sum, inv) => sum + inv.total_amount, 0);
  const overdueAmount = invoices.filter(inv => inv.status === 'overdue').reduce((sum, inv) => sum + inv.total_amount, 0);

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
    <div className="container mx-auto p-4 sm:p-6 space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {isAdmin ? 'Invoices' : 'My Invoices'}
            </h1>
            <p className="text-muted-foreground text-sm sm:text-base">
              {isAdmin 
                ? 'Manage project invoices and track payments'
                : 'View your project invoices and payment status'
              }
            </p>
          </div>
          {isAdmin && (
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => {
                  setEditingInvoice(null);
                  form.reset();
                }} className="w-full sm:w-auto text-sm sm:text-base py-2 sm:py-3">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Invoice
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto p-4 sm:p-6">
                <DialogHeader>
                  <DialogTitle className="text-lg sm:text-xl">{editingInvoice ? 'Edit Invoice' : 'Create New Invoice'}</DialogTitle>
                  <DialogDescription className="text-sm">
                    {editingInvoice ? 'Update invoice details' : 'Create a new invoice for your project'}
                  </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <FormField
                        control={form.control}
                        name="project_id"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm">Project (Optional)</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger className="text-sm">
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
                            <FormLabel className="text-sm">Client (Optional)</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger className="text-sm">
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

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <FormField
                        control={form.control}
                        name="amount"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm">Amount</FormLabel>
                            <FormControl>
                              <Input placeholder="0.00" type="number" step="0.01" {...field} className="text-sm" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="tax_amount"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm">Tax Amount (Optional)</FormLabel>
                            <FormControl>
                              <Input placeholder="0.00" type="number" step="0.01" {...field} className="text-sm" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <FormField
                        control={form.control}
                        name="issue_date"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm">Issue Date</FormLabel>
                            <FormControl>
                              <Input type="date" {...field} className="text-sm" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="due_date"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm">Due Date</FormLabel>
                            <FormControl>
                              <Input type="date" {...field} className="text-sm" />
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
                          <FormLabel className="text-sm">Description (Optional)</FormLabel>
                          <FormControl>
                            <Textarea placeholder="Invoice description or notes" {...field} className="text-sm" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <DialogFooter className="flex flex-col sm:flex-row gap-2 sm:gap-0">
                      <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} className="w-full sm:w-auto text-sm">
                        Cancel
                      </Button>
                      <Button type="submit" className="w-full sm:w-auto text-sm">
                        {editingInvoice ? 'Update Invoice' : 'Create Invoice'}
                      </Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </motion.div>

      {/* Payment Integration Section - Moved to top */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >
        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 border-2 border-dashed border-blue-300 dark:border-blue-600 shadow-lg">
          <CardHeader className="text-center pb-3">
            <CardTitle className="flex items-center justify-center gap-3 text-blue-700 dark:text-blue-300 text-xl">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center shadow-lg">
                <DollarSign className="h-6 w-6 text-white" />
              </div>
              Secure Payment Integration
            </CardTitle>
            <p className="text-sm text-blue-600 dark:text-blue-400 font-medium">
              🚀 Coming Soon - Pay invoices securely online!
            </p>
          </CardHeader>
          <CardContent className="text-center space-y-3">
            <div className="flex items-center justify-center gap-6 text-sm text-blue-600 dark:text-blue-400">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                Secure SSL Encryption
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                Mobile Optimized
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                Instant Confirmation
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 max-w-sm mx-auto border border-blue-200 dark:border-blue-700">
              <h4 className="font-semibold text-gray-800 dark:text-gray-200 mb-2">Recommended Integration:</h4>
              <div className="flex items-center justify-center gap-3">
                <div className="w-10 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded flex items-center justify-center">
                  <span className="text-white font-bold text-sm">S</span>
                </div>
                <div className="text-left">
                  <p className="font-medium text-gray-800 dark:text-gray-200">Stripe</p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">Secure payment processing</p>
                </div>
              </div>
            </div>

            <div className="text-xs text-blue-500 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30 px-3 py-2 rounded-full">
              💡 Credit cards, ACH transfers, and digital wallets
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Summary Cards - Mobile: Stacked, Desktop: Grid */}
      {isAdmin && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium">Total Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold text-green-600">${totalRevenue.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">Paid invoices</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium">Pending</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold text-blue-600">${pendingAmount.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">Awaiting payment</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium">Overdue</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold text-red-600">${overdueAmount.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">Past due date</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium">Total Invoices</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold">{invoices.length}</div>
              <p className="text-xs text-muted-foreground">All time</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters - Mobile: Stacked, Desktop: Row */}
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search invoices..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 text-sm"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-48 text-sm">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="sent">Sent</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="overdue">Overdue</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Invoices Table - Mobile: Cards, Desktop: Table */}
      <Card>
        <CardContent className="p-0">
          {/* Desktop Table */}
          <div className="hidden lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-sm">Invoice #</TableHead>
                  <TableHead className="text-sm">Client</TableHead>
                  <TableHead className="text-sm">Project</TableHead>
                  <TableHead className="text-sm">Amount</TableHead>
                  <TableHead className="text-sm">Status</TableHead>
                  <TableHead className="text-sm">Due Date</TableHead>
                  <TableHead className="text-sm">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInvoices.map((invoice) => (
                  <TableRow key={invoice.id}>
                    <TableCell className="font-medium text-sm">{invoice.invoice_number}</TableCell>
                    <TableCell className="text-sm">{invoice.client?.full_name || 'No client'}</TableCell>
                    <TableCell className="text-sm">{invoice.project?.name || 'No project'}</TableCell>
                    <TableCell className="text-sm">${invoice.total_amount.toLocaleString()}</TableCell>
                    <TableCell>
                      <Badge className={`${statusColors[invoice.status]} text-white text-xs`}>
                        {statusLabels[invoice.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{format(new Date(invoice.due_date), 'MMM dd, yyyy')}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setViewingInvoice(invoice)}
                          className="text-xs"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {!isAdmin && invoice.status === 'sent' && (
                          <Button
                            size="sm"
                            className="text-xs bg-green-600 hover:bg-green-700 text-white"
                          >
                            <DollarSign className="h-4 w-4 mr-1" />
                            Pay
                          </Button>
                        )}
                        {isAdmin && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEditDialog(invoice)}
                              className="text-xs"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            {invoice.status === 'draft' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateInvoiceStatus(invoice.id, 'sent')}
                                className="text-xs"
                              >
                                <Send className="h-4 w-4" />
                              </Button>
                            )}
                            {invoice.status === 'sent' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateInvoiceStatus(invoice.id, 'paid')}
                                className="text-xs"
                              >
                                Mark Paid
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => downloadInvoicePDF(invoice)}
                              className="text-xs"
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => deleteInvoice(invoice.id)}
                              className="text-xs"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Cards */}
          <div className="lg:hidden">
            <div className="p-4 space-y-4">
              {filteredInvoices.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold">No invoices found</h3>
                  <p className="text-muted-foreground text-sm">
                    {searchTerm || statusFilter !== 'all' 
                      ? 'Try adjusting your search or filters' 
                      : 'Create your first invoice to get started'
                    }
                  </p>
                </div>
              ) : (
                filteredInvoices.map((invoice) => (
                  <Card key={invoice.id} className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-sm">{invoice.invoice_number}</h3>
                          <p className="text-xs text-muted-foreground">
                            {invoice.client?.full_name || 'No client'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {invoice.project?.name || 'No project'}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-sm">${invoice.total_amount.toLocaleString()}</p>
                          <Badge className={`${statusColors[invoice.status]} text-white text-xs mt-1`}>
                            {statusLabels[invoice.status]}
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="text-xs text-muted-foreground">
                        Due: {format(new Date(invoice.due_date), 'MMM dd, yyyy')}
                      </div>
                      
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setViewingInvoice(invoice)}
                          className="text-xs flex-1"
                        >
                          <Eye className="h-3 w-3 mr-1" />
                          View
                        </Button>
                        {!isAdmin && invoice.status === 'sent' && (
                          <Button
                            size="sm"
                            className="text-xs flex-1 bg-green-600 hover:bg-green-700 text-white"
                          >
                            <DollarSign className="h-3 w-3 mr-1" />
                            Pay
                          </Button>
                        )}
                        {isAdmin && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEditDialog(invoice)}
                              className="text-xs flex-1"
                            >
                              <Edit className="h-3 w-3 mr-1" />
                              Edit
                            </Button>
                            {invoice.status === 'draft' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateInvoiceStatus(invoice.id, 'sent')}
                                className="text-xs flex-1"
                              >
                                <Send className="h-3 w-3 mr-1" />
                                Send
                              </Button>
                            )}
                            {invoice.status === 'sent' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateInvoiceStatus(invoice.id, 'paid')}
                                className="text-xs flex-1"
                              >
                                Mark Paid
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => downloadInvoicePDF(invoice)}
                              className="text-xs flex-1"
                            >
                              <Download className="h-3 w-3 mr-1" />
                              Download
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => deleteInvoice(invoice.id)}
                              className="text-xs flex-1"
                            >
                              <Trash2 className="h-3 w-3 mr-1" />
                              Delete
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Invoice Preview Dialog */}
      {viewingInvoice && (
        <Dialog open={!!viewingInvoice} onOpenChange={() => setViewingInvoice(null)}>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto p-4 sm:p-6">
            <DialogHeader>
              <DialogTitle className="text-lg sm:text-xl">Invoice Preview</DialogTitle>
              <DialogDescription className="text-sm">
                {viewingInvoice.invoice_number}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <h4 className="font-semibold text-sm sm:text-base">Bill To:</h4>
                  <p className="text-sm">{viewingInvoice.client?.full_name || 'No client'}</p>
                  <p className="text-xs sm:text-sm text-muted-foreground">{viewingInvoice.client?.email}</p>
                </div>
                <div className="text-left sm:text-right">
                  <h4 className="font-semibold text-sm sm:text-base">Invoice Details:</h4>
                  <p className="text-sm">Issue Date: {format(new Date(viewingInvoice.issue_date), 'MMM dd, yyyy')}</p>
                  <p className="text-sm">Due Date: {format(new Date(viewingInvoice.due_date), 'MMM dd, yyyy')}</p>
                </div>
              </div>
              
              {viewingInvoice.project && (
                <div>
                  <h4 className="font-semibold text-sm sm:text-base">Project:</h4>
                  <p className="text-sm">{viewingInvoice.project.name}</p>
                </div>
              )}
              
              {viewingInvoice.description && (
                <div>
                  <h4 className="font-semibold text-sm sm:text-base">Description:</h4>
                  <p className="text-sm">{viewingInvoice.description}</p>
                </div>
              )}
              
              <div className="border-t pt-4 space-y-2">
                <div className="flex justify-between items-center text-sm">
                  <span>Subtotal:</span>
                  <span>${viewingInvoice.amount.toLocaleString()}</span>
                </div>
                {viewingInvoice.tax_amount && (
                  <div className="flex justify-between items-center text-sm">
                    <span>Tax:</span>
                    <span>${viewingInvoice.tax_amount.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between items-center font-bold text-base sm:text-lg border-t pt-2">
                  <span>Total:</span>
                  <span>${viewingInvoice.total_amount.toLocaleString()}</span>
                </div>
              </div>
            </div>
            <DialogFooter className="flex flex-col sm:flex-row gap-2 sm:gap-0">
              <Button variant="outline" onClick={() => setViewingInvoice(null)} className="w-full sm:w-auto text-sm">
                Close
              </Button>
              {!isAdmin && viewingInvoice.status === 'sent' && (
                <Button className="w-full sm:w-auto text-sm bg-green-600 hover:bg-green-700">
                  <DollarSign className="h-4 w-4 mr-2" />
                  Pay Invoice
                </Button>
              )}
              <Button className="w-full sm:w-auto text-sm" onClick={() => downloadInvoicePDF(viewingInvoice)}>
                <Download className="h-4 w-4 mr-2" />
                Download PDF
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
