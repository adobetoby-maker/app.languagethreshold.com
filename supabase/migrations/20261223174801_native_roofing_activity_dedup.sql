-- Keep the legacy web overlap rule. If either interval comes from native Roofing,
-- keep only the first accepted interval, including partial overlap.
create or replace function public.guard_platform_activity_overlap() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text, 0));
  if exists (select 1 from public.platform_activity_intervals where idempotency_key = new.idempotency_key) then
    return new;
  end if;
  if exists (
    select 1 from public.platform_activity_intervals a
    where a.user_id = new.user_id
      and (a.activity = 'native-roofing' or new.activity = 'native-roofing')
      and a.started_at < new.started_at + pg_catalog.make_interval(secs => new.active_seconds)
      and a.started_at + pg_catalog.make_interval(secs => a.active_seconds) > new.started_at
  ) then
    return null;
  end if;
  if exists (
    select 1 from public.platform_activity_intervals a
    where a.user_id = new.user_id
      and a.started_at < new.started_at + pg_catalog.make_interval(secs => new.active_seconds) - interval '2 seconds'
      and a.started_at + pg_catalog.make_interval(secs => a.active_seconds) > new.started_at + interval '2 seconds'
  ) then
    raise exception 'Overlapping activity interval';
  end if;
  return new;
end;
$$;

-- The API writes to the platform ledger first and then the team ledger.
-- Suppress rejected overlaps in both and share native progress only on an
-- assigned course. Web-only traffic retains its historical behavior.
create function public.guard_team_native_activity_overlap() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text, 0));
  if new.activity = 'native-roofing' then
    if new.module_id <> 'roofing' or not exists (
      select 1 from public.team_assignments a
      where a.organization_id = new.organization_id and a.user_id = new.user_id
        and a.module_id = new.module_id and a.assigned_at <= new.started_at
    ) then
      return null;
    end if;
  end if;
  if exists (
    select 1 from public.team_activity_intervals a
    where a.organization_id = new.organization_id and a.user_id = new.user_id
      and a.idempotency_key <> new.idempotency_key
      and (a.activity = 'native-roofing' or new.activity = 'native-roofing')
      and a.started_at < new.started_at + pg_catalog.make_interval(secs => new.active_seconds)
      and a.started_at + pg_catalog.make_interval(secs => a.active_seconds) > new.started_at
  ) then
    return null;
  end if;
  if (new.activity = 'native-roofing' or exists (
    select 1 from public.platform_activity_intervals a
    where a.user_id = new.user_id and a.activity = 'native-roofing'
      and a.started_at < new.started_at + pg_catalog.make_interval(secs => new.active_seconds)
      and a.started_at + pg_catalog.make_interval(secs => a.active_seconds) > new.started_at
  )) and not exists (
    select 1 from public.platform_activity_intervals a
    where a.idempotency_key = new.idempotency_key and a.user_id = new.user_id
      and a.started_at = new.started_at and a.active_seconds = new.active_seconds
      and a.module_id = new.module_id and a.activity = new.activity
  ) then
    return null;
  end if;
  return new;
end;
$$;
revoke all on function public.guard_team_native_activity_overlap() from public, anon, authenticated;
create trigger team_native_activity_no_overlap before insert on public.team_activity_intervals
for each row execute function public.guard_team_native_activity_overlap();
