import type { Session } from '@supabase/supabase-js';
import type { AppUser, AuthApi } from '../types';
import { supabase } from './client';

const toUser = (s: Session | null): AppUser | null =>
  s
    ? {
        id: s.user.id,
        email: s.user.email ?? '',
        name: (s.user.user_metadata?.full_name as string | undefined) ?? s.user.email ?? '',
        isAdmin: false,
      }
    : null;

// profiles.role_id -> roles.name; RLS lets a user read only their own profile row
async function fetchIsAdmin(userId: string): Promise<boolean> {
  const { data } = await supabase.from('profiles').select('roles(name)').eq('id', userId).maybeSingle();
  const role = (data as unknown as { roles: { name: string } | null } | null)?.roles;
  return role?.name === 'admin';
}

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
  async getAccessToken() {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  },
  onSessionChange(cb) {
    // report the user at once (isAdmin false), then again once the role is known
    const report = (s: Session | null) => {
      const user = toUser(s);
      cb(user);
      if (user) fetchIsAdmin(user.id).then((isAdmin) => cb({ ...user, isAdmin })).catch(() => {});
    };
    supabase.auth.getSession().then(({ data }) => report(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => report(s));
    return () => data.subscription.unsubscribe();
  },
};
