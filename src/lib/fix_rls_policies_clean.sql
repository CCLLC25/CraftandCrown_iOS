-- Clean and Fix RLS Policies for Priority Chats
-- Run this in your Supabase SQL Editor to fix the duplicate policies

-- 1. First, let's see what we have currently
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'priority_chats'
ORDER BY cmd, policyname;

-- 2. Drop ALL existing policies to start fresh
DROP POLICY IF EXISTS "Users can view own priority chats" ON priority_chats;
DROP POLICY IF EXISTS "Admins can view all priority chats" ON priority_chats;
DROP POLICY IF EXISTS "Users can create own priority chats" ON priority_chats;
DROP POLICY IF EXISTS "Users can create priority chats" ON priority_chats;
DROP POLICY IF EXISTS "Users can update own priority chats" ON priority_chats;
DROP POLICY IF EXISTS "Admins can update any priority chat" ON priority_chats;

-- 3. Create clean, single policies for each operation
-- SELECT policy for users to view their own chats
CREATE POLICY "Users can view own priority chats" ON priority_chats
    FOR SELECT USING (auth.uid() = user_id);

-- SELECT policy for admins to view all chats
CREATE POLICY "Admins can view all priority chats" ON priority_chats
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- INSERT policy for users to create chats (with proper check)
CREATE POLICY "Users can create priority chats" ON priority_chats
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- UPDATE policy for users to update their own chats
CREATE POLICY "Users can update own priority chats" ON priority_chats
    FOR UPDATE USING (auth.uid() = user_id);

-- UPDATE policy for admins to update any chat
CREATE POLICY "Admins can update any priority chat" ON priority_chats
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- 4. Verify the policies were created correctly
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'priority_chats'
ORDER BY cmd, policyname;

-- 5. Test the query as the current user
-- This should now work properly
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

-- 6. Check if current user is admin
SELECT 
    id,
    full_name,
    email,
    role
FROM profiles 
WHERE id = auth.uid();
