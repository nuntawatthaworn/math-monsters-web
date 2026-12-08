-- roles lookup table; profiles reference it by role_id instead of free text
create table public.roles (
  id int generated always as identity primary key,
  name text not null unique
);

insert into public.roles (name) values ('teacher'), ('admin');

-- roles are not secret; any signed-in user may read them (needed to show the user's own role)
alter table public.roles enable row level security;
create policy "roles readable" on public.roles for select to authenticated using (true);

alter table public.profiles add column role_id int references public.roles (id);

update public.profiles p
  set role_id = r.id
  from public.roles r
  where r.name = p.role;

update public.profiles
  set role_id = (select id from public.roles where name = 'teacher')
  where role_id is null;

alter table public.profiles alter column role_id set not null;
alter table public.profiles drop column role;

-- new signups get the 'teacher' role; admins are promoted by hand (see README note in the chat)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, role_id)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    (select id from public.roles where name = 'teacher')
  );
  insert into public.trial_usage (user_id) values (new.id);
  return new;
end $$;
