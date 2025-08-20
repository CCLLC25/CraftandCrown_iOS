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

  const handleUserSession = (session: Session | null) => {
    if (session?.user) {
      const supabaseUser = session.user;
      
      const adminEmails = ['admin@craftandcrownllc.com', 'kyle.balder@craftandcrownllc.com'];

      // Get role from profile or fallback to email check
      const profileRole = supabaseUser.user_metadata.profile_role ||
                         supabaseUser.user_metadata.role;

      let userRole: string;
      if (adminEmails.includes(supabaseUser.email || '') || profileRole === 'ADMIN') {
        userRole = 'admin';
      } else if (profileRole === 'USER') {
        userRole = 'client';
      } else {
        userRole = 'client'; // default fallback
      }

      const appUser: AppUser = {
        id: supabaseUser.id,
        email: supabaseUser.email || '',
        name: supabaseUser.user_metadata.name || 'User',
        role: userRole,
        avatar: supabaseUser.user_metadata.avatar,
        phone: supabaseUser.user_metadata.phone,
      };
      setUser(appUser);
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
