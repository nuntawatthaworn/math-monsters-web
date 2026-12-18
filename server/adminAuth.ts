import { createClient } from '@supabase/supabase-js';

export interface AdminAuthConfig {
  url?: string;
  anonKey?: string;
}

/**
 * True when the token belongs to a user whose profile role is 'admin'.
 * Uses the public anon key plus the user's own token, so RLS limits the lookup
 * to that user's profile. No service-role key is needed.
 */
export async function isAdminToken(token: unknown, cfg: AdminAuthConfig): Promise<boolean> {
  const url = cfg.url?.trim();
  const anonKey = cfg.anonKey?.trim();
  if (typeof token !== 'string' || !token || !url || !anonKey) return false;
  try {
    const sb = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: userData, error } = await sb.auth.getUser(token);
    if (error || !userData.user) return false;
    const { data } = await sb.from('profiles').select('roles(name)').eq('id', userData.user.id).maybeSingle();
    const role = (data as unknown as { roles: { name: string } | null } | null)?.roles;
    return role?.name === 'admin';
  } catch {
    return false;
  }
}
