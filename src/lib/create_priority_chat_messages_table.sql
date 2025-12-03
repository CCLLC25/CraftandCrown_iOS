-- Create Priority Chat Messages Table
-- This table stores the actual chat messages between admins and users in priority chats

CREATE TABLE IF NOT EXISTS priority_chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  chat_id UUID NOT NULL REFERENCES priority_chats(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  is_admin BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE priority_chat_messages ENABLE ROW LEVEL SECURITY;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_priority_chat_messages_chat_id ON priority_chat_messages(chat_id);
CREATE INDEX IF NOT EXISTS idx_priority_chat_messages_user_id ON priority_chat_messages(user_id);
CREATE INDEX IF NOT EXISTS idx_priority_chat_messages_created_at ON priority_chat_messages(created_at);

-- RLS Policies

-- Users can view messages from their own priority chats
CREATE POLICY "Users can view messages from their own priority chats" ON priority_chat_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM priority_chats 
      WHERE priority_chats.id = priority_chat_messages.chat_id 
      AND priority_chats.user_id = auth.uid()
    )
  );

-- Users can insert messages in their own priority chats
CREATE POLICY "Users can insert messages in their own priority chats" ON priority_chat_messages
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM priority_chats 
      WHERE priority_chats.id = priority_chat_messages.chat_id 
      AND priority_chats.user_id = auth.uid()
    )
  );

-- Admins can view all messages
CREATE POLICY "Admins can view all priority chat messages" ON priority_chat_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin'
    )
  );

-- Admins can insert messages in any priority chat
CREATE POLICY "Admins can insert messages in any priority chat" ON priority_chat_messages
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin'
    )
  );

-- Users can update their own messages
CREATE POLICY "Users can update their own messages" ON priority_chat_messages
  FOR UPDATE USING (user_id = auth.uid());

-- Admins can update any message
CREATE POLICY "Admins can update any message" ON priority_chat_messages
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin'
    )
  );

-- Grant permissions
GRANT ALL ON priority_chat_messages TO authenticated;

-- Insert some sample data for testing (optional)
-- INSERT INTO priority_chat_messages (chat_id, user_id, message, is_admin) 
-- VALUES ('your-chat-id-here', 'your-user-id-here', 'Hello! How can I help you today?', true);
