-- The owner dashboard counts distinct users in platform_activity_intervals.
-- Keep the roster on the same intervals and start boundary as its module total.
create function public.platform_module_learners(p_module text, p_since timestamptz)
returns jsonb language sql stable security definer set search_path = '' as $$
  with practice as (
    select user_id, sum(active_seconds) as seconds, max(started_at) as last_practice
    from public.platform_activity_intervals
    where module_id = p_module and started_at >= p_since
    group by user_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.user_id,
    'name', coalesce(nullif(trim(u.raw_user_meta_data->>'display_name'), ''),
                     nullif(trim(u.raw_user_meta_data->>'full_name'), '')),
    'email', case when u.email not like '%@kids.languagethreshold.app' then u.email end,
    'junior', coalesce(u.email like '%@kids.languagethreshold.app', false),
    'seconds', p.seconds,
    'lastPractice', p.last_practice
  ) order by p.last_practice desc, p.user_id), '[]'::jsonb)
  from practice p left join auth.users u on u.id = p.user_id;
$$;

revoke all on function public.platform_module_learners(text, timestamptz) from public, anon, authenticated;
grant execute on function public.platform_module_learners(text, timestamptz) to service_role;
