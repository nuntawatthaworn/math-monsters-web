export const TRIAL_LIMIT_SECONDS = 300;
export const MAX_TICK_SECONDS = 20;

/** Seconds actually charged for a tick request. Mirrors SQL tick_trial. */
export function clampTick(requested: number, used: number): number {
  return Math.max(0, Math.min(requested, MAX_TICK_SECONDS, TRIAL_LIMIT_SECONDS - used));
}
