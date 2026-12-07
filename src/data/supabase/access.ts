import type { Access, AccessApi } from '../types';
import { supabase } from './client';

export const supabaseAccess: AccessApi = {
  async getAccess(gameId) {
    const { data, error } = await supabase.rpc('get_access', { p_game_id: gameId });
    if (error) throw error;
    return data as Access;
  },
  async tickTrial(gameId, seconds) {
    const { data, error } = await supabase.rpc('tick_trial', { p_game_id: gameId, p_seconds: seconds });
    if (error) throw error;
    return data as number;
  },
};
