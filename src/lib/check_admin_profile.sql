-- Check Admin Profile and Fix RLS Issue
-- Run this in your Supabase SQL Editor

-- 1. Check if your current user has a profile record
SELECT 
    id,
    full_name,
    email,
    role,
    created_at
FROM profiles 
WHERE id = '95265db5-a8e2-4fc8-9af1-aa4f5ed8058b';

-- 2. Check all profiles to see the structure
SELECT 
    id,
    full_name,
    email,
    role,
    created_at
FROM profiles 
ORDER BY created_at DESC;

-- 3. If no profile exists, create one for the admin user
INSERT INTO profiles (id, full_name, email, role, created_at)
VALUES (
    '95265db5-a8e2-4fc8-9af1-aa4f5ed8058b',
    'Admin User',
    'admin@craftandcrownllc.com',
    'admin',
    NOW()
)
ON CONFLICT (id) 
DO UPDATE SET 
    role = 'admin',
    full_name = COALESCE(profiles.full_name, 'Admin User');

-- 4. Verify the profile was created/updated
SELECT 
    id,
    full_name,
    email,
    role,
    created_at
FROM profiles 
WHERE id = '95265db5-a8e2-4fc8-9af1-aa4f5ed8058b';

-- 5. Test the admin policy now
SELECT 
    EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = '95265db5-a8e2-4fc8-9af1-aa4f5ed8058b'
        AND role = 'admin'
    ) as admin_policy_check;

-- 6. Test if you can now see priority chats
SELECT * FROM priority_chats;
