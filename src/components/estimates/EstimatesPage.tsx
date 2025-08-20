import { useState } from 'react';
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
import { Estimate } from '@/types';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

// Form schema for manual entry
const estimateFormSchema = z.object({
  simplywise_number: z.string().min(1, 'SimplyWise estimate number is required'),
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
  const [estimates, setEstimates] = useState(() => generateMockEstimates());
  const [showQuickEntry, setShowQuickEntry] = useState(false);
  const [editingEstimate, setEditingEstimate] = useState<Estimate | null>(null);

  const form = useForm<EstimateFormValues>({
    resolver: zodResolver(estimateFormSchema),
    defaultValues: {
      simplywise_number: '',
      client_name: '',
      project_name: '',
      amount: '',
      status: 'draft',
      description: '',
      simplywise_url: '',
    },
  });

  const openSimplywise = () => {
    window.open(SIMPLYWISE_URL, '_blank', 'noopener,noreferrer');
  };

  const onSubmit = async (data: EstimateFormValues) => {
    try {
      const newEstimate: Estimate = {
        id: Math.random().toString(36).substr(2, 9),
        estimate_number: data.simplywise_number,
        project_name: data.project_name,
        client_name: data.client_name,
        amount: parseFloat(data.amount),
        status: data.status,
        created_at: new Date(),
        description: data.description,
        simplywise_url: data.simplywise_url || undefined,
      };

      if (editingEstimate) {
        setEstimates(prev => prev.map(est =>
          est.id === editingEstimate.id ? { ...newEstimate, id: editingEstimate.id } : est
        ));
        toast({ title: "Estimate updated successfully" });
      } else {
        setEstimates(prev => [newEstimate, ...prev]);
        toast({ title: "Estimate logged successfully" });
      }

      form.reset();
      setShowQuickEntry(false);
      setEditingEstimate(null);
    } catch (error) {
      console.error('Error saving estimate:', error);
      toast({
        title: "Error",
        description: "Failed to save estimate",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (estimate: Estimate) => {
    setEditingEstimate(estimate);
    form.reset({
      simplywise_number: estimate.estimate_number,
      client_name: estimate.client_name,
      project_name: estimate.project_name,
      amount: estimate.amount.toString(),
      status: estimate.status,
      description: estimate.description || '',
      simplywise_url: estimate.simplywise_url || '',
    });
    setShowQuickEntry(true);
  };

  const handleCancel = () => {
    form.reset();
    setShowQuickEntry(false);
    setEditingEstimate(null);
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
              Once complete, you can download the estimate as a PDF from Simplywise.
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
                    <TableCell className="font-medium">{estimate.estimate_number}</TableCell>
                    <TableCell>{estimate.client_name}</TableCell>
                    <TableCell>{estimate.project_name}</TableCell>
                    <TableCell className="text-right">${estimate.amount.toLocaleString()}</TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant="outline"
                        className={cn('border', statusConfig[estimate.status].color)}
                      >
                        {statusConfig[estimate.status].label}
                      </Badge>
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
                          <DropdownMenuItem onClick={openSimplywise}>
                            <ExternalLink className="mr-2 h-4 w-4" />
                            View in Simplywise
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
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
