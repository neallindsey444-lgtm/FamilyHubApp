-- Family Hub database.
--
-- Security model
--   • Everyone signs in (email code). A signed-in person can only ever read or
--     change the data of a family they belong to; row-level security (RLS)
--     enforces this inside the database, whatever the app does.
--   • People join a family only with a one-time invite code made by a parent.
--   • Roles (parent / member) live in family_members and can't be changed from
--     the app; the copy shown in the app is kept in step by a trigger.
--
-- Data model
--   All family data (events, lists, items, meals, jobs, check-ins, members,
--   devices) is stored in one `records` table as JSON, one row per thing.
--   Deletes are "soft" (deleted = true) so other phones learn about them.

-- ── Tables ─────────────────────────────────────────────────────────────────

create table public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now()
);

create table public.family_members (
  user_id uuid not null references auth.users (id) on delete cascade,
  family_id uuid not null references public.families (id) on delete cascade,
  member_id uuid not null,
  role text not null check (role in ('parent', 'member')),
  joined_at timestamptz not null default now(),
  primary key (user_id, family_id),
  unique (family_id, member_id)
);

create table public.invites (
  code text primary key,
  family_id uuid not null references public.families (id) on delete cascade,
  role text not null check (role in ('parent', 'member')),
  created_by uuid not null references auth.users (id),
  expires_at timestamptz not null default now() + interval '7 days',
  used_by uuid references auth.users (id),
  used_at timestamptz
);

create table public.records (
  id uuid primary key,
  family_id uuid not null references public.families (id) on delete cascade,
  kind text not null check (kind in ('members', 'events', 'lists', 'items', 'meals', 'jobs', 'checkins', 'devices')),
  data jsonb not null,
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);

create index records_family_idx on public.records (family_id, kind);
create index family_members_user_idx on public.family_members (user_id);

-- ── Helper checks (security definer so policies don't recurse) ────────────

create or replace function public.is_family_member(fid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from family_members where family_id = fid and user_id = auth.uid());
$$;

create or replace function public.is_family_parent(fid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from family_members where family_id = fid and user_id = auth.uid() and role = 'parent');
$$;

create or replace function public.my_member_id(fid uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select member_id from family_members where family_id = fid and user_id = auth.uid();
$$;

-- ── Row-level security ─────────────────────────────────────────────────────

alter table public.families enable row level security;
alter table public.family_members enable row level security;
alter table public.invites enable row level security;
alter table public.records enable row level security;

create policy "members read their family" on public.families
  for select using (public.is_family_member(id));

create policy "parents rename their family" on public.families
  for update using (public.is_family_parent(id)) with check (public.is_family_parent(id));

create policy "members see who is in the family" on public.family_members
  for select using (public.is_family_member(family_id));

create policy "parents remove people" on public.family_members
  for delete using (public.is_family_parent(family_id));

create policy "parents see invites" on public.invites
  for select using (public.is_family_parent(family_id));

create policy "members read family records" on public.records
  for select using (public.is_family_member(family_id));

create policy "members add family records" on public.records
  for insert with check (public.is_family_member(family_id));

create policy "members change family records" on public.records
  for update using (public.is_family_member(family_id)) with check (public.is_family_member(family_id));

-- No delete policy on records: the app marks rows deleted instead.

-- ── Guard trigger on records ───────────────────────────────────────────────

create or replace function public.records_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  real_role text;
  prev_status text;
begin
  new.updated_at := now();
  new.updated_by := auth.uid();

  if tg_op = 'UPDATE' and new.family_id <> old.family_id then
    raise exception 'records cannot move between families';
  end if;

  if new.kind = 'members' then
    -- Only a parent, or the person themselves, can change a member's details.
    if auth.uid() is not null
       and not public.is_family_parent(new.family_id)
       and new.id is distinct from public.my_member_id(new.family_id) then
      raise exception 'only parents can change other people''s details';
    end if;
    -- The role shown in the app always matches the real one.
    select role into real_role from family_members where family_id = new.family_id and member_id = new.id;
    if real_role is not null then
      new.data := jsonb_set(new.data, '{role}', to_jsonb(real_role));
    end if;
  end if;

  -- Only parents can mark a job done (children's ticks wait for a check).
  if new.kind = 'jobs' and auth.uid() is not null
     and new.data ->> 'status' = 'done'
     and not public.is_family_parent(new.family_id) then
    if tg_op = 'UPDATE' then
      prev_status := old.data ->> 'status';
    else
      -- An upsert of a row that already exists runs this as an insert first.
      select data ->> 'status' into prev_status from records where id = new.id;
    end if;
    if coalesce(prev_status, '') <> 'done' then
      raise exception 'only parents can approve jobs';
    end if;
  end if;

  return new;
end;
$$;

create trigger records_guard before insert or update on public.records
  for each row execute function public.records_guard();

-- ── Functions the app calls ────────────────────────────────────────────────

-- Start a new family; the caller becomes its first parent.
create or replace function public.create_family(family_name text, my_name text, my_color text, my_tint text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  fid uuid;
  mid uuid := gen_random_uuid();
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in'; end if;
  if exists (select 1 from family_members where user_id = uid) then
    raise exception 'you are already in a family';
  end if;
  insert into families (name, created_by) values (left(trim(family_name), 80), uid) returning id into fid;
  insert into family_members (user_id, family_id, member_id, role) values (uid, fid, mid, 'parent');
  insert into records (id, family_id, kind, data) values (mid, fid, 'members', jsonb_build_object(
    'id', mid, 'name', left(trim(my_name), 40), 'initial', upper(left(trim(my_name), 1)),
    'color', my_color, 'tint', my_tint, 'role', 'parent', 'updatedAt', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')));
  return fid;
end;
$$;

-- Parents make a one-time invite code (8 letters/digits, valid 7 days).
create or replace function public.create_invite(invite_role text)
returns text language plpgsql security definer set search_path = public as $$
declare
  fid uuid;
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  hex text;
  new_code text;
begin
  select family_id into fid from family_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only parents can invite people'; end if;
  if invite_role not in ('parent', 'member') then raise exception 'unknown role'; end if;
  loop
    hex := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
    new_code := '';
    for i in 1..8 loop
      new_code := new_code || substr(alphabet, 1 + (('x' || substr(hex, i * 4 - 3, 4))::bit(16)::int % 32), 1);
    end loop;
    exit when not exists (select 1 from invites where code = new_code);
  end loop;
  insert into invites (code, family_id, role, created_by) values (new_code, fid, invite_role, auth.uid());
  return new_code;
end;
$$;

-- Join a family with an invite code.
create or replace function public.join_family(invite_code text, my_name text, my_color text, my_tint text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  inv invites%rowtype;
  mid uuid := gen_random_uuid();
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in'; end if;
  select * into inv from invites
    where code = upper(trim(invite_code)) and used_by is null and expires_at > now()
    for update;
  if not found then raise exception 'invite code not valid'; end if;
  if exists (select 1 from family_members where user_id = uid) then
    raise exception 'you are already in a family';
  end if;
  insert into family_members (user_id, family_id, member_id, role) values (uid, inv.family_id, mid, inv.role);
  insert into records (id, family_id, kind, data) values (mid, inv.family_id, 'members', jsonb_build_object(
    'id', mid, 'name', left(trim(my_name), 40), 'initial', upper(left(trim(my_name), 1)),
    'color', my_color, 'tint', my_tint, 'role', inv.role, 'updatedAt', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')));
  update invites set used_by = uid, used_at = now() where code = inv.code;
  return inv.family_id;
end;
$$;

revoke all on function public.create_family(text, text, text, text) from public, anon;
revoke all on function public.create_invite(text) from public, anon;
revoke all on function public.join_family(text, text, text, text) from public, anon;
grant execute on function public.create_family(text, text, text, text) to authenticated;
grant execute on function public.create_invite(text) to authenticated;
grant execute on function public.join_family(text, text, text, text) to authenticated;

-- ── Live sync ──────────────────────────────────────────────────────────────

alter publication supabase_realtime add table public.records;
