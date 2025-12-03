-- Check and Fix RLS Policies for Priority Chats
-- Run this in your Supabase SQL Editor

-- 1. First, let's check what RLS policies exist
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'priority_chats';

-- 2. Check if RLS is enabled
SELECT 
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE tablename = 'priority_chats';

-- 3. Check table permissions
SELECT 
    grantee,
    privilege_type,
    is_grantable
FROM information_schema.role_table_grants 
WHERE table_name = 'priority_chats';

-- 4. If no policies exist, let's create them properly
-- First, drop any existing policies to start fresh
DROP POLICY IF EXISTS "Users can view own priority chats" ON priority_chats;
DROP POLICY IF EXISTS "Admins can view all priority chats" ON priority_chats;
DROP POLICY IF EXISTS "Users can create priority chats" ON priority_chats;
DROP POLICY IF EXISTS "Users can update own priority chats" ON priority_chats;

-- 5. Create proper RLS policies
-- Policy for users to view their own chats
CREATE POLICY "Users can view own priority chats" ON priority_chats
    FOR SELECT USING (auth.uid() = user_id);

-- Policy for admins to view all chats
CREATE POLICY "Admins can view all priority chats" ON priority_chats
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- Policy for users to create chats
CREATE POLICY "Users can create priority chats" ON priority_chats
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Policy for users to update their own chats
CREATE POLICY "Users can update own priority chats" ON priority_chats
    FOR UPDATE USING (auth.uid() = user_id);

-- Policy for admins to update any chat
CREATE POLICY "Admins can update any priority chat" ON priority_chats
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- 6. Grant necessary permissions
GRANT ALL ON priority_chats TO authenticated;
GRANT ALL ON priority_chats TO service_role;

-- 7. Verify the policies were created
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'priority_chats';

-- 8. Test the query as the current user
-- This will show what the current user can see
SELECT 
    pc.*,
    p.role as user_role
FROM priority_chats pc
LEFT JOIN profiles p ON pc.user_id = p.id
WHERE EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
) OR pc.user_id = auth.uid();
