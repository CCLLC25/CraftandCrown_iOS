-- Fix Admin Policy to See All Priority Chats
-- Run this in your Supabase SQL Editor

-- 1. First, let's see what we currently have
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'priority_chats' AND cmd = 'SELECT';

-- 2. Drop the existing admin SELECT policy
DROP POLICY IF EXISTS "Admins can view all priority chats" ON priority_chats;

-- 3. Create a simpler, more robust admin policy
CREATE POLICY "Admins can view all priority chats" ON priority_chats
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- 4. Verify the policy was created
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'priority_chats' AND cmd = 'SELECT';

-- 5. Test if admin can now see all priority chats
-- This should return your priority chat regardless of user profile completeness
SELECT 
    pc.*,
    COALESCE(p.full_name, 'No Name') as user_name,
    COALESCE(p.email, 'No Email') as user_email,
    COALESCE(p.role, 'user') as user_role,
    CASE 
        WHEN p.id IS NULL THEN 'Profile Missing'
        WHEN p.full_name IS NULL OR p.full_name = '' THEN 'No Full Name'
        ELSE 'Complete Profile'
    END as profile_status
FROM priority_chats pc
LEFT JOIN profiles p ON pc.user_id = p.id
WHERE EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
);

-- 6. Test the simple query (this should work)
SELECT * FROM priority_chats;
