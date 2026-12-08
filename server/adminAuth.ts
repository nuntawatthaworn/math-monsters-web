import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL?.trim();
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY?.trim();

/**
 * True when the token belongs to a user whose profile role is 'admin'.
 * Uses the public anon key plus the user's own token, so RLS limits the lookup
 * to that user's profile. No service-role key is needed.
 */
export async function isAdminToken(token: unknown): Promise<boolean> {
  if (typeof token !== 'string' || !token || !supabaseUrl || !supabaseAnonKey) return false;
  try {
    const sb = createClient(supabaseUrl, supabaseAnonKey, {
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
