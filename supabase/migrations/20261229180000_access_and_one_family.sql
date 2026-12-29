-- Table access, spelled out rather than relying on project defaults (newer
-- Supabase projects don't give signed-in people access to new tables).
-- The row-level security rules still decide which rows each person can reach.
revoke all on public.families, public.family_members, public.invites, public.records from public, anon, authenticated;
grant select on public.families, public.family_members, public.invites, public.records to authenticated;
grant update (name) on public.families to authenticated;
grant delete on public.family_members to authenticated;
grant insert, update on public.records to authenticated;

-- This Kinly is for one family. The app and its address are public, so once a
-- family exists nobody else can start another one; people join by invite only.
create or replace function public.create_family(family_name text, my_name text, my_color text, my_tint text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  fid uuid;
  mid uuid := gen_random_uuid();
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in'; end if;
  perform pg_advisory_xact_lock(hashtext('kinly.create_family'));  -- one at a time
  if exists (select 1 from family_members where user_id = uid) then
    raise exception 'you are already in a family';
  end if;
  if exists (select 1 from families) then
    raise exception 'A family is already set up here. Ask a parent for an invite code and choose “Join a family”.';
  end if;
  insert into families (name, created_by) values (left(trim(family_name), 80), uid) returning id into fid;
  insert into family_members (user_id, family_id, member_id, role) values (uid, fid, mid, 'parent');
  insert into records (id, family_id, kind, data) values (mid, fid, 'members', jsonb_build_object(
    'id', mid, 'name', left(trim(my_name), 40), 'initial', upper(left(trim(my_name), 1)),
    'color', my_color, 'tint', my_tint, 'role', 'parent', 'updatedAt', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')));
  return fid;
end;
$$;
