# Game Hub + Login + Entitlements — Design

Status: awaiting approval · Date: 2026-12-07

## Intent
Turn Math Monsters Web into a multi-game site. Teacher logs in, sees a game menu, opens a game for students. Later, games are sold: new accounts get a 5-minute trial, paying (QR/PromptPay) unlocks a game permanently.

## Goals
- Login with Google (Supabase project "GameApp"). Teacher is the primary user.
- Game menu (hub) with a registry: adding a game = one folder + one registry entry.
- Games come in two kinds: `room` (existing Math Monsters, Socket.IO, multi-device) and `local` (new, single screen, 1–4 players on one device, no server). A game may declare both.
- Entitlement check ("can this user play game X?") with a 5-minute trial per account (shared across all games), designed so payment can be added without touching the UI.
- Database access isolated so Supabase can be replaced later.

## Non-goals (now)
- Real payment / PromptPay QR (only the place it plugs in).
- Student accounts / student-owned purchases (students keep joining rooms by code, no login).
- Building the new games (quiz race, tug-of-war): each gets its own spec.
- Server-enforced content protection for local games.

## Anti-goals
- Breaking the existing Math Monsters flow or its free access today.
- Any code outside `src/data/` importing `@supabase/supabase-js`.

## Constraints
- Server on Render free tier sleeps; hub/login must NOT depend on it.
- Local games run fully in the browser, so a determined user can bypass the lock. Accepted: the lock is at the menu, not the content.
- Trial time and purchases must be decided by the database (server time), never by localStorage.

## Approaches considered
- A: frontend talks to Supabase directly. Fast, but swapping DB later touches everything.
- B: Express API in front of everything. Most portable, but hub waits on Render wake-up (~tens of seconds) and more code.
- **C (chosen): A now, with a thin `src/data/` layer, and "grant entitlement" kept as a separate server-only path** (service role, later an Express webhook). Payments later move to Express without UI changes.

## Design

### Frontend structure
- `App.tsx` becomes a shell: no session → `LoginScreen`; session → `GameHub`; picked game → its component.
- Current `App.tsx` body moves unchanged into `src/games/mathmonsters/MathMonstersGame.tsx` (props: `onExit`).
- `src/games/registry.ts`: `{ id, title, description, thumbnail, kinds: ('room'|'local')[], players?: [min,max], priceThb: number|null, component }`. Math Monsters starts with `priceThb: null` (free, never gated).
- Local game contract: component receives `{ players: number, onExit }`.
- Hub card states: playable / free / locked (shows trial time left and a disabled "ปลดล็อก — เร็วๆ นี้" button until payment exists).

### Data layer (`src/data/`)
Interfaces (the only thing the UI imports):
- `auth`: `signInWithGoogle()`, `signOut()`, `onSessionChange(cb)`, `currentUser()`.
- `access`: `getAccess(gameId) → { allowed, reason: 'free'|'owned'|'trial'|'locked', trialSecondsLeft }`, `tickTrial(seconds)`.
- `src/data/supabase/` is the only implementation. Swap DB = write another implementation.

### Supabase schema (RLS on, users read only their own rows)
- `profiles(id uuid pk → auth.users, display_name, role default 'teacher', created_at)` — created by trigger on signup.
- `entitlements(user_id, game_id, source 'purchase'|'grant', ref text, granted_at)` — **no client insert/update policy**; written only with service role.
- `trial_usage(user_id pk, seconds_used int default 0)`.
- RPC `get_access(game_id)` (security definer): free game → allowed; row in `entitlements` → owned; else `300 - seconds_used > 0` → trial; else locked.
- RPC `tick_trial(seconds)` (security definer): adds `min(seconds, 20)` to `seconds_used`, capped at 300, only if user has no entitlement; returns seconds left. Client calls it every 15 s while a gated game is open.

### Trial rules (my calls)
- 5 min total per account across all games, counted only while a gated game is open; at 0 the game shows a locked overlay and returns to the hub.
- Owning a game stops trial counting for it.

### Payment hook (future, not built)
Express endpoint receives gateway/PromptPay confirmation → inserts into `entitlements` with service role. UI already re-reads `get_access`.

### Config
`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (local `.env`, Cloudflare Pages env). Google provider enabled in Supabase; redirect URLs for localhost and the Pages domain.

## Build order
1. Hub + registry + move Math Monsters into `games/mathmonsters` (no auth yet; behaviour identical).
2. Supabase schema + login screen + session shell.
3. Access check + trial tick + locked card UI.

## Testing
- Unit test for pure access-decision/trial-clamp logic (SQL functions mirrored in a small TS test or SQL test script).
- Manual: new account gets 300 s, tick stops at 0, granted row unlocks, Math Monsters unaffected.

## Left to the builder
Visual design of login/hub (reuse existing app styles), exact copy, SQL file location (`supabase/migrations/`).

## Needed from the user
Supabase URL + anon key (put in `.env` yourself, not in chat), Google provider enabled, and the redirect URLs set.
