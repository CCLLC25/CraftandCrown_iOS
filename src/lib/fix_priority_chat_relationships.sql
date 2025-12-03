-- Fix Priority Chat Database Relationships
-- Run this in your Supabase SQL Editor to establish proper foreign key relationships

-- First, let's check what tables exist and their current structure
SELECT table_name, column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name IN ('priority_chats', 'profiles', 'admin_notifications')
ORDER BY table_name, ordinal_position;

-- Check existing foreign key constraints
SELECT 
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name 
FROM 
    information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
    AND tc.table_name IN ('priority_chats', 'admin_notifications');

-- Add proper foreign key constraints if they don't exist
-- This will establish the relationship between priority_chats and profiles

-- Add foreign key for priority_chats.user_id -> profiles.id
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'priority_chats_user_id_fkey'
    ) THEN
        ALTER TABLE priority_chats 
        ADD CONSTRAINT priority_chats_user_id_fkey 
        FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;
END $$;

-- Add foreign key for admin_notifications.user_id -> profiles.id
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'admin_notifications_user_id_fkey'
    ) THEN
        ALTER TABLE admin_notifications 
        ADD CONSTRAINT admin_notifications_user_id_fkey 
        FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;
END $$;

-- Add foreign key for admin_notifications.chat_id -> priority_chats.id
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'admin_notifications_chat_id_fkey'
    ) THEN
        ALTER TABLE admin_notifications 
        ADD CONSTRAINT admin_notifications_chat_id_fkey 
        FOREIGN KEY (chat_id) REFERENCES priority_chats(id) ON DELETE CASCADE;
    END IF;
END $$;

-- Verify the constraints were added
SELECT 
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name 
FROM 
    information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
    AND tc.table_name IN ('priority_chats', 'admin_notifications');

-- Test the relationship by trying to fetch data
-- This should now work properly:
-- SELECT pc.*, p.full_name, p.email 
-- FROM priority_chats pc 
-- LEFT JOIN profiles p ON pc.user_id = p.id;
