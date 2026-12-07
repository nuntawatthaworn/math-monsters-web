# Game Hub + Login + Entitlements Implementation Plan

> **For agentic workers:** use superpowers:executing-plans. Checkbox steps.

**Goal:** Multi-game hub with Google login and trial/purchase gating.
**Architecture:** `App.tsx` shell → LoginScreen / GameHub / game. Games in a registry. All Supabase access in `src/data/`.
**Tech Stack:** React 18, Vite, TS, `@supabase/supabase-js`.
**Spec:** `docs/superpowers/specs/2026-12-07-game-hub-auth-design.md`

## Global Constraints
- Trial = 300 s per account across all games; `tick_trial` clamps each call to 20 s.
- Only `src/data/supabase/*` imports `@supabase/supabase-js`.
- Math Monsters stays free (`priceThb: null`) and behaves identically.
- Env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.

## Review Focus
- Session expires mid-game → return to login, no crash.
- Supabase unreachable → hub shows error, free games still open.
- Trial ticks while tab hidden → counts only while the gated game is mounted.
- User with entitlement must never be charged trial seconds.
- Missing env vars → clear message, not a blank page.

---

### Task 1: Hub + registry (no auth)
**Files:** Move `src/App.tsx` → `src/games/mathmonsters/MathMonstersGame.tsx` (props `{ onExit: () => void }`); Create `src/games/registry.ts`, `src/screens/GameHub.tsx`; Modify `src/App.tsx`, `src/styles.css`.
**Interfaces:** Produces `GameDef { id; title; description; kinds: ('room'|'local')[]; players?: [number, number]; priceThb: number | null; component: React.FC<{ onExit: () => void }> }`, `GAMES: GameDef[]`.
- [ ] Move file, fix relative imports, rename export to `MathMonstersGame`, add `onExit` button wired to leave-room + exit when no room.
- [ ] `registry.ts` with the Math Monsters entry.
- [ ] `GameHub` lists cards; click sets selected game; `App` renders hub or selected game.
- [ ] Verify: `npm run typecheck` passes; `npm run build` passes; manual: hub → game → back.

### Task 2: Supabase schema + login
**Files:** Create `supabase/migrations/0001_init.sql` (profiles + trigger, entitlements, trial_usage, RLS), `src/data/types.ts`, `src/data/auth.ts`, `src/data/supabase/client.ts`, `src/data/supabase/auth.ts`, `src/screens/LoginScreen.tsx`; Modify `src/App.tsx`, `package.json`.
**Interfaces:** `auth: { signInWithGoogle(): Promise<void>; signOut(): Promise<void>; onSessionChange(cb: (user: AppUser | null) => void): () => void }`, `AppUser { id: string; email: string; name: string }`.
- [ ] Add dependency; implement; App gates on session; missing env shows message.
- [ ] Verify: typecheck/build; manual Google login with user's Supabase project.

### Task 3: Access + trial
**Files:** Add to migration: RPC `get_access(game_id)`, `tick_trial(seconds)`; Create `src/data/access.ts`, `src/data/supabase/access.ts`, `src/data/accessLogic.ts` + test; Modify `GameHub`, `App`.
**Interfaces:** `Access { allowed: boolean; reason: 'free'|'owned'|'trial'|'locked'; trialSecondsLeft: number }`; `getAccess(gameId): Promise<Access>`; `tickTrial(seconds: number): Promise<number>`; pure `clampTick(requested: number, used: number): number`.
- [ ] Test `clampTick`: (60,0)→20; (15,295)→5; (15,300)→0; (-5,0)→0.
- [ ] Implement; locked overlay returns to hub at 0; tick every 15 s only while a non-free, non-owned game is mounted.
- [ ] Verify: new account gets 300 s; granted row stops ticking.
