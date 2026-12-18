import { useState, useEffect } from 'react';
import { User } from '@supabase/supabase-js';
import { getSession, onAuthStateChange, signInWith, signOut } from '../lib/supabase';

export const useSupabaseAuth = () => {
  const [supabaseUser, setSupabaseUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const { data: { session } } = await getSession();
      setSupabaseUser(session?.user ?? null);
      setIsLoading(false);
    };
    initAuth();

    const unsubscribe = onAuthStateChange((user) => {
      setSupabaseUser(user);
    });

    return () => unsubscribe();
  }, []);

  return {
    supabaseUser,
    isLoading,
    handleLogin: signInWith,
    handleLogout: signOut
  };
};
