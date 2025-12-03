-- Quick Test for Priority Chats Table
-- Run this in your Supabase SQL Editor

-- 1. Check if table exists
SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'priority_chats'
) as table_exists;

-- 2. Check table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'priority_chats'
ORDER BY ordinal_position;

-- 3. Check if RLS is enabled
SELECT 
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE tablename = 'priority_chats';

-- 4. Count total rows (bypassing RLS temporarily)
-- This will show if there's actually data in the table
SELECT COUNT(*) as total_rows FROM priority_chats;

-- 5. Show all rows (bypassing RLS temporarily)
-- This will show the actual data
SELECT * FROM priority_chats;

-- 6. Check current user context
SELECT 
    auth.uid() as current_user_id,
    auth.role() as current_user_role;

-- 7. Check if current user is admin
SELECT 
    id,
    full_name,
    email,
    role
FROM profiles 
WHERE id = auth.uid();
