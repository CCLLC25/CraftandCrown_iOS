-- Check User Roles and Priority Chat Ownership
-- Run this in your Supabase SQL Editor

-- 1. Check who created the priority chat
SELECT 
    pc.*,
    p.full_name,
    p.email,
    p.role as user_role
FROM priority_chats pc
LEFT JOIN profiles p ON pc.user_id = p.id;

-- 2. Check your current user's profile
SELECT 
    id,
    full_name,
    email,
    role
FROM profiles 
WHERE id = auth.uid();

-- 3. Check all users in the profiles table
SELECT 
    id,
    full_name,
    email,
    role,
    created_at
FROM profiles 
ORDER BY created_at DESC;

-- 4. Check if there are any admin users
SELECT 
    COUNT(*) as total_users,
    COUNT(CASE WHEN role = 'admin' THEN 1 END) as admin_users,
    COUNT(CASE WHEN role IS NULL OR role = '' THEN 1 END) as no_role_users
FROM profiles;

-- 5. Test the admin policy specifically
-- This should return TRUE if you're an admin, FALSE if not
SELECT 
    EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role = 'admin'
    ) as is_current_user_admin;
