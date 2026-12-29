-- Lets a person delete their own Kinly account (required by Google Play and Apple).
--
-- What happens:
--   • Their member card and their phones are removed from each family they
--     belong to (other phones see this through sync).
--   • If they were a family's only parent, the longest-standing remaining
--     member becomes a parent, so someone can still invite and approve jobs.
--   • If nobody else is left in a family, the whole family and its data go.
--   • Their sign-in is deleted.
--   Lists, events and other things they added for the family stay with the
--   family, because they belong to everyone.

create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public, auth as $$
declare
  uid uuid := auth.uid();
  fam record;
  heir uuid;
begin
  if uid is null then
    raise exception 'not signed in';
  end if;

  for fam in select family_id, member_id, role from public.family_members where user_id = uid loop
    -- Remove my member card and my devices (soft delete, so other phones sync it).
    update public.records set deleted = true, data = '{}'::jsonb
      where family_id = fam.family_id and kind = 'members' and id = fam.member_id;
    update public.records set deleted = true, data = '{}'::jsonb
      where family_id = fam.family_id and kind = 'devices' and data ->> 'memberId' = fam.member_id::text;

    -- Someone else to hand the family to: a parent first, then the longest-standing member.
    select user_id into heir from public.family_members
      where family_id = fam.family_id and user_id <> uid
      order by (role = 'parent') desc, joined_at asc
      limit 1;

    if heir is null then
      delete from public.families where id = fam.family_id;  -- cascades to members, invites, records
    else
      if fam.role = 'parent' and not exists (
        select 1 from public.family_members
        where family_id = fam.family_id and user_id <> uid and role = 'parent'
      ) then
        update public.family_members set role = 'parent' where family_id = fam.family_id and user_id = heir;
        update public.records set data = jsonb_set(data, '{role}', '"parent"')
          where family_id = fam.family_id and kind = 'members'
            and id = (select member_id from public.family_members where family_id = fam.family_id and user_id = heir);
      end if;
      update public.families set created_by = heir where id = fam.family_id and created_by = uid;
      update public.invites set created_by = heir where family_id = fam.family_id and created_by = uid;
    end if;
  end loop;

  update public.invites set used_by = null where used_by = uid;
  delete from public.invites where created_by = uid;  -- any left in families that were deleted
  delete from public.family_members where user_id = uid;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
