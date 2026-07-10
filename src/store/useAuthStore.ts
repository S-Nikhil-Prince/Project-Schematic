import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { User, Session } from '@supabase/supabase-js';

interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
  guestMode: boolean;
  setGuestMode: (val: boolean) => void;
  init: () => void;
  signUp: (email: string, password: string, username: string) => Promise<{ error: any }>;
  login: (email: string, password: string) => Promise<{ error: any }>;
  logout: () => Promise<{ error: any }>;
  updateAvatarEmoji: (emoji: string) => Promise<{ error: any }>;
  resendVerification: (email: string) => Promise<{ error: any }>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  session: null,
  loading: true,
  guestMode: false,

  setGuestMode: (val) => set({ guestMode: val }),

  init: async () => {
    if (!supabase) {
      set({ loading: false, guestMode: true });
      return;
    }
    // 1. Get initial session
    const { data: { session } } = await supabase.auth.getSession();
    // Only auto-login if the user has confirmed their email
    const confirmedUser = session?.user?.email_confirmed_at ? session.user : null;
    set({ session: confirmedUser ? session : null, user: confirmedUser, loading: false });

    // 2. Listen for auth changes (login, logout, token refresh)
    supabase.auth.onAuthStateChange((event, session) => {
      // When a user signs up but hasn't confirmed their email yet,
      // Supabase may still fire SIGNED_IN with a session. We must
      // ignore it so the AuthPortal can show the "check your email" screen.
      if (event === 'SIGNED_IN' && session?.user && !session.user.email_confirmed_at) {
        return; // Don't auto-login unverified users
      }
      set({ session, user: session?.user ?? null, loading: false });
    });
  },

  signUp: async (email, password, username) => {
    if (!supabase) return { error: { message: 'Database client not initialized' } };
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: 'https://schematic-lab.vercel.app',
        data: {
          username,
          full_name: username,
          display_name: username,
        }
      }
    });
    return { error };
  },

  login: async (email, password) => {
    if (!supabase) return { error: { message: 'Database client not initialized' } };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  },

  logout: async () => {
    if (!supabase) return { error: { message: 'Database client not initialized' } };
    set({ loading: true });
    const { error } = await supabase.auth.signOut();
    set({ user: null, session: null, loading: false });
    return { error };
  },

  updateAvatarEmoji: async (emoji: string) => {
    if (!supabase) return { error: { message: 'Database client not initialized' } };
    const { data, error } = await supabase.auth.updateUser({
      data: { avatar_emoji: emoji }
    });
    if (data?.user) {
      set({ user: data.user });
    }
    return { error };
  },

  resendVerification: async (email: string) => {
    if (!supabase) return { error: { message: 'Database client not initialized' } };
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: {
        emailRedirectTo: 'https://schematic-lab.vercel.app',
      }
    });
    return { error };
  },
}));
