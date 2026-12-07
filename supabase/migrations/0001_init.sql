-- profiles: one row per auth user, created by trigger
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text,
  role text not null default 'teacher',
  created_at timestamptz not null default now()
);

-- purchased/granted games; written ONLY with the service role (no client policy)
create table public.entitlements (
  user_id uuid not null references auth.users on delete cascade,
  game_id text not null,
  source text not null check (source in ('purchase', 'grant')),
  ref text,
  granted_at timestamptz not null default now(),
  primary key (user_id, game_id)
);

-- trial seconds used, shared across all games (limit 300)
create table public.trial_usage (
  user_id uuid primary key references auth.users on delete cascade,
  seconds_used int not null default 0 check (seconds_used >= 0)
);

alter table public.profiles enable row level security;
alter table public.entitlements enable row level security;
alter table public.trial_usage enable row level security;

create policy "own profile" on public.profiles for select using (auth.uid() = id);
create policy "own entitlements" on public.entitlements for select using (auth.uid() = user_id);
create policy "own trial" on public.trial_usage for select using (auth.uid() = user_id);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email));
  insert into public.trial_usage (user_id) values (new.id);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- access decision. free games are decided by the client registry (price null) and never call this.
create function public.get_access(p_game_id text) returns json
language plpgsql security definer set search_path = public as $$
declare used int;
begin
  if exists (select 1 from entitlements where user_id = auth.uid() and game_id = p_game_id) then
    return json_build_object('allowed', true, 'reason', 'owned', 'trialSecondsLeft', 0);
  end if;
  select seconds_used into used from trial_usage where user_id = auth.uid();
  used := coalesce(used, 300);
  return json_build_object(
    'allowed', used < 300,
    'reason', case when used < 300 then 'trial' else 'locked' end,
    'trialSecondsLeft', greatest(300 - used, 0));
end $$;

-- add up to 20 s of trial per call, capped at 300; owners are never charged
create function public.tick_trial(p_game_id text, p_seconds int) returns int
language plpgsql security definer set search_path = public as $$
declare used int;
begin
  if exists (select 1 from entitlements where user_id = auth.uid() and game_id = p_game_id) then
    return 0;
  end if;
  update trial_usage
    set seconds_used = least(300, seconds_used + greatest(0, least(p_seconds, 20)))
    where user_id = auth.uid()
    returning seconds_used into used;
  return greatest(300 - coalesce(used, 300), 0);
end $$;

revoke all on function public.get_access(text), public.tick_trial(text, int) from public, anon;
grant execute on function public.get_access(text), public.tick_trial(text, int) to authenticated;
