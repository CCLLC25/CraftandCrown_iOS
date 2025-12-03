-- Fix the INSERT Policy for Priority Chats
-- Run this in your Supabase SQL Editor

-- Drop the existing INSERT policy
DROP POLICY IF EXISTS "Users can create priority chats" ON priority_chats;

-- Create the INSERT policy with proper WITH CHECK
CREATE POLICY "Users can create priority chats" ON priority_chats
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Verify the policy was created correctly
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'priority_chats' AND cmd = 'INSERT';

-- Test the current user's admin status
SELECT 
    id,
    full_name,
    email,
    role
FROM profiles 
WHERE id = auth.uid();

-- Test if we can now see priority chats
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
