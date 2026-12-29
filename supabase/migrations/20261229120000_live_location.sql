-- Live location: the latest position of each person who is choosing to share.
--
--   • One row per person. A new position replaces the last; no history is kept.
--   • Only the person themselves can start, update or stop their sharing.
--     Nobody else (parents included) can switch it on for them.
--   • Only their own family can read it, and only until the end time they chose.
--     A position that hasn't been updated for 24 hours is hidden too.
--   • Stopping wipes the position. Leaving the family or deleting the account
--     removes the row.
--
-- Sharing can only be changed through the functions below; a late update from
-- a phone can never switch sharing back on after it was stopped.

create table public.live_locations (
  user_id uuid primary key references auth.users (id) on delete cascade,
  family_id uuid not null,
  member_id uuid not null,
  sharing boolean not null default true,
  expires_at timestamptz,  -- null = until they turn it off
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  accuracy real,           -- metres
  recorded_at timestamptz,
  foreign key (family_id, member_id) references public.family_members (family_id, member_id) on delete cascade
);

create index live_locations_family_idx on public.live_locations (family_id);

alter table public.live_locations enable row level security;
revoke all on public.live_locations from public, anon, authenticated;
grant select on public.live_locations to authenticated;

create policy "family sees who is sharing" on public.live_locations
  for select using (
    public.is_family_member(family_id)
    and (expires_at is null or expires_at > now())
    and (recorded_at is null or recorded_at > now() - interval '24 hours')
  );

-- Start sharing for some minutes (null = until turned off). Returns the end time.
create or replace function public.start_location_sharing(for_minutes int)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare
  me family_members%rowtype;
  ends timestamptz := now() + make_interval(mins => for_minutes);
begin
  select * into me from family_members where user_id = auth.uid() limit 1;
  if not found then raise exception 'you are not in a family'; end if;
  if for_minutes is not null and for_minutes not between 1 and 1440 then
    raise exception 'sharing time must be between 1 minute and 24 hours';
  end if;
  insert into live_locations (user_id, family_id, member_id, sharing, expires_at)
    values (me.user_id, me.family_id, me.member_id, true, ends)
    on conflict (user_id) do update set
      family_id = excluded.family_id, member_id = excluded.member_id, sharing = true,
      expires_at = excluded.expires_at, lat = null, lng = null, accuracy = null, recorded_at = null;
  return ends;
end;
$$;

-- Send a new position. Returns false if sharing has stopped or run out, which
-- tells the phone to switch its location off.
create or replace function public.update_my_location(new_lat double precision, new_lng double precision, new_accuracy real, at timestamptz)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update live_locations set
      lat = new_lat, lng = new_lng, accuracy = new_accuracy, recorded_at = least(at, now())
    where user_id = auth.uid() and sharing
      and (expires_at is null or expires_at > now())
      and (recorded_at is null or recorded_at <= at);
  if found then return true; end if;
  -- An out-of-order position is ignored, but sharing is still on.
  return exists (
    select 1 from live_locations
    where user_id = auth.uid() and sharing and (expires_at is null or expires_at > now())
  );
end;
$$;

create or replace function public.stop_location_sharing()
returns void language sql security definer set search_path = public as $$
  update live_locations
    set sharing = false, expires_at = null, lat = null, lng = null, accuracy = null, recorded_at = null
    where user_id = auth.uid();
$$;

revoke all on function public.start_location_sharing(int) from public, anon;
revoke all on function public.update_my_location(double precision, double precision, real, timestamptz) from public, anon;
revoke all on function public.stop_location_sharing() from public, anon;
grant execute on function public.start_location_sharing(int) to authenticated;
grant execute on function public.update_my_location(double precision, double precision, real, timestamptz) to authenticated;
grant execute on function public.stop_location_sharing() to authenticated;

alter publication supabase_realtime add table public.live_locations;
