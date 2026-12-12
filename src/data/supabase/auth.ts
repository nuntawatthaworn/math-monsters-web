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
  const { data, error } = await supabase.from('profiles').select('roles(name)').eq('id', userId).maybeSingle();
  if (error) throw error; // a failed check must not demote a known admin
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
    // report the user at once, then again once the role is known. Supabase repeats SIGNED_IN whenever the tab
    // comes back, so reuse the last known role: a brief "not admin" would remount the admin-only screens.
    let known: { id: string; isAdmin: boolean } | null = null;
    const report = (s: Session | null) => {
      const user = toUser(s);
      if (!user) {
        known = null;
        cb(null);
        return;
      }
      cb({ ...user, isAdmin: known?.id === user.id && known.isAdmin });
      fetchIsAdmin(user.id)
        .then((isAdmin) => {
          known = { id: user.id, isAdmin };
          cb({ ...user, isAdmin });
        })
        .catch(() => {});
    };
    supabase.auth.getSession().then(({ data }) => report(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => report(s));
    return () => data.subscription.unsubscribe();
  },
};
