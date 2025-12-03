import React, { createContext, useContext, useEffect, useState } from 'react';
import { User as AppUser } from '@/types';
import { supabase } from '@/lib/supabase';
import { AuthError, Session } from '@supabase/supabase-js';

interface AuthContextType {
  user: AppUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<void>;
  resetPasswordForEmail: (email: string) => Promise<{ error: AuthError | null }>;
  updatePassword: (password: string) => Promise<{ error: AuthError | null }>;
  isAdmin: boolean;
  isClient: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  const handleUserSession = async (session: Session | null) => {
    if (session?.user) {
      const supabaseUser = session.user;

      try {
        // Fetch user profile from database to get actual role
        const { data: profile } = await supabase
          .from('profiles')
          .select('role, full_name, email')
          .eq('id', supabaseUser.id)
          .single();

        const adminEmails = ['admin@craftandcrownllc.com', 'kyle.balder@craftandcrownllc.com'];

        // Debug logging
        console.log('Auth Debug:', {
          email: supabaseUser.email,
          profileRole: profile?.role,
          profileFullName: profile?.full_name,
          profileEmail: profile?.email,
          isAdminEmail: adminEmails.includes(supabaseUser.email || ''),
          profileRoleUppercase: profile?.role === 'ADMIN',
          profileRoleLowercase: profile?.role === 'admin'
        });

        let userRole: 'admin' | 'client';
        if (adminEmails.includes(supabaseUser.email || '') || 
            profile?.role === 'ADMIN' || 
            profile?.role === 'admin') {
          userRole = 'admin';
        } else if (profile?.role === 'USER' || profile?.role === 'user') {
          userRole = 'client';
        } else {
          userRole = 'client'; // default fallback
        }

        const appUser: AppUser = {
          id: supabaseUser.id,
          email: profile?.email || supabaseUser.email || '',
          name: profile?.full_name || supabaseUser.user_metadata.name || 'User',
          role: userRole,
          avatar: supabaseUser.user_metadata.avatar,
          phone: supabaseUser.user_metadata.phone,
        };
        
        // Debug: Log the final user object
        console.log('Final AppUser object:', appUser);
        
        setUser(appUser);
      } catch (error) {
        console.error('Error fetching user profile:', error);
        // Fallback to basic user info if profile fetch fails
        const appUser: AppUser = {
          id: supabaseUser.id,
          email: supabaseUser.email || '',
          name: supabaseUser.user_metadata.name || 'User',
          role: 'client',
          avatar: supabaseUser.user_metadata.avatar,
          phone: supabaseUser.user_metadata.phone,
        };
        setUser(appUser);
      }
    } else {
      setUser(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      handleUserSession(session);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        handleUserSession(session);
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  const resetPasswordForEmail = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/update-password`,
    });
    return { error };
  };

  const updatePassword = async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    return { error };
  };

  const isAdmin = user?.role === 'admin';
  const isClient = user?.role === 'client';

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      signIn,
      signOut,
      resetPasswordForEmail,
      updatePassword,
      isAdmin,
      isClient
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
