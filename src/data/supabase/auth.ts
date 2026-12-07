import type { Session } from '@supabase/supabase-js';
import type { AppUser, AuthApi } from '../types';
import { supabase } from './client';

const toUser = (s: Session | null): AppUser | null =>
  s
    ? {
        id: s.user.id,
        email: s.user.email ?? '',
        name: (s.user.user_metadata?.full_name as string | undefined) ?? s.user.email ?? '',
      }
    : null;

export const supabaseAuth: AuthApi = {
  async signInWithGoogle() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) throw error;
  },
  async signOut() {
    await supabase.auth.signOut();
  },
  onSessionChange(cb) {
    supabase.auth.getSession().then(({ data }) => cb(toUser(data.session)));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => cb(toUser(s)));
    return () => data.subscription.unsubscribe();
  },
};
