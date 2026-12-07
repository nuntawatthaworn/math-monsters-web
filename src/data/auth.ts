// The only auth entry point the UI imports. Swap the implementation here to change backend.
export { supabaseAuth as auth } from './supabase/auth';
export { supabaseConfigured as authConfigured } from './supabase/client';
export type { AppUser } from './types';
