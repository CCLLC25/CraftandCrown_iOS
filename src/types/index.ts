export type UserRole = 'admin' | 'staff' | 'client' | 'subcontractor';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar?: string;
  phone?: string;
  company?: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  status: 'planning' | 'in_progress' | 'on_hold' | 'completed' | 'cancelled';
  client_id: string;
  client_name: string;
  assigned_to?: string;
  start_date?: Date;
  end_date?: Date;
  budget?: number;
  unpaid_balance?: number;
  progress_percentage: number;
  address?: string;
  created_at: Date;
  updated_at: Date;
  last_message_at?: Date;
  last_message_snippet?: string;
}

export interface Task {
  id: string;
  project_id: string;
  title: string;
  description?: string;
  status: 'todo' | 'in_progress' | 'review' | 'completed';
  assigned_to?: string;
  due_date?: Date;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  created_at: Date;
}

export interface Message {
  id: string;
  project_id: string;
  sender_id: string | null;
  content: string;
  message_type: 'text' | 'image' | 'file' | 'system';
  attachment_url?: string;
  is_read: boolean;
  created_at: Date;
  sender?: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

export interface ProjectFile {
  id: string;
  project_id: string;
  name: string;
  type: 'document' | 'image' | 'video' | 'other';
  url: string;
  size: number;
  uploaded_by: string;
  created_at: Date;
}

export interface ChangeOrder {
  id: string;
  project_id: string;
  title: string;
  description: string;
  amount: number;
  status: 'draft' | 'pending' | 'approved' | 'rejected';
  created_by: string;
  created_at: Date;
}

export interface Estimate {
  id: string;
  estimate_number: string;
  project_name: string;
  client_name: string;
  client_id?: string; // Link to registered client
  amount: number;
  status: 'draft' | 'sent' | 'approved' | 'rejected';
  created_at: Date;
  description?: string;
  simplywise_url?: string;
}

export interface Invoice {
  id: string;
  project_id: string;
  invoice_number: string;
  amount: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue';
  due_date: Date;
  created_at: Date;
}
