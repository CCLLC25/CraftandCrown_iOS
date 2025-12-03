-- Priority Chat System Tables
-- Run this SQL in your Supabase SQL editor

-- Priority Chats Table
CREATE TABLE IF NOT EXISTS priority_chats (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  issue_type TEXT NOT NULL CHECK (issue_type IN ('safety', 'structural', 'electrical', 'plumbing', 'general', 'other')),
  contact_preference TEXT NOT NULL CHECK (contact_preference IN ('chat', 'call', 'email')),
  immediate_response BOOLEAN DEFAULT false,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'resolved', 'closed')),
  admin_notes TEXT,
  resolved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Admin Notifications Table
CREATE TABLE IF NOT EXISTS admin_notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  chat_id UUID REFERENCES priority_chats(id) ON DELETE CASCADE,
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE priority_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies for Priority Chats
-- Users can only see their own priority chats
CREATE POLICY "Users can view own priority chats" ON priority_chats
  FOR SELECT USING (auth.uid() = user_id);

-- Users can insert their own priority chats
CREATE POLICY "Users can create own priority chats" ON priority_chats
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own priority chats
CREATE POLICY "Users can update own priority chats" ON priority_chats
  FOR UPDATE USING (auth.uid() = user_id);

-- Admins can view all priority chats
CREATE POLICY "Admins can view all priority chats" ON priority_chats
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin'
    )
  );

-- RLS Policies for Admin Notifications
-- Only admins can view admin notifications
CREATE POLICY "Only admins can view notifications" ON admin_notifications
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin'
    )
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_priority_chats_user_id ON priority_chats(user_id);
CREATE INDEX IF NOT EXISTS idx_priority_chats_status ON priority_chats(status);
CREATE INDEX IF NOT EXISTS idx_priority_chats_priority ON priority_chats(priority);
CREATE INDEX IF NOT EXISTS idx_priority_chats_created_at ON priority_chats(created_at);

CREATE INDEX IF NOT EXISTS idx_admin_notifications_type ON admin_notifications(type);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_priority ON admin_notifications(priority);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_is_read ON admin_notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_created_at ON admin_notifications(created_at);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to automatically update updated_at
CREATE TRIGGER update_priority_chats_updated_at 
  BEFORE UPDATE ON priority_chats 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data for testing (optional)
-- INSERT INTO priority_chats (user_id, title, description, priority, issue_type, contact_preference, immediate_response)
-- VALUES (
--   'your-user-id-here',
--   'Water leak in basement',
--   'There is a significant water leak in the basement near the electrical panel. Water is pooling and I am concerned about electrical safety.',
--   'urgent',
--   'safety',
--   'call',
--   true
-- );

-- Grant necessary permissions
GRANT ALL ON priority_chats TO authenticated;
GRANT ALL ON admin_notifications TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;
