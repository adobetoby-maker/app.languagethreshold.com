-- Avoid ambiguity with the table-valued function output names when claiming mail.
-- Only Language Threshold app signups enter this chain; the database also hosts other products.
create or replace function public.prepare_habit_email_batch(p_subject text,p_body text)
returns table(id uuid,user_id uuid,actor_id uuid,email text)
language plpgsql security invoker set search_path='' as $$
declare owner_id uuid; launch_date timestamptz; is_enabled boolean; inserted_count bigint;
begin
 select c.starts_at,c.enabled into launch_date,is_enabled from public.learning_email_campaigns c where c.id='habit_day1_v1';
 if not coalesce(is_enabled,false) then return; end if;
 select r.user_id into owner_id from public.platform_admin_roles r where r.role='owner' order by r.user_id limit 1;
 if owner_id is null then return; end if;
 with inserted as (
  insert into public.customer_email_messages(id,user_id,actor_id,subject,body,template_key)
  select gen_random_uuid(),u.id,owner_id,p_subject,p_body,'habit_day1_v1' from auth.users u
  where u.created_at>=launch_date and u.created_at<=now()-interval '24 hours'
   and u.created_at>now()-interval '14 days' and u.email_confirmed_at is not null and u.deleted_at is null
   and exists(select 1 from public.profiles app_profile where app_profile.id=u.id and app_profile.data ? 'selectedLanguage')
   and (u.banned_until is null or u.banned_until<now())
   and not exists(select 1 from public.customer_email_preferences pref where pref.user_id=u.id and pref.unsubscribed_at is not null)
   and not exists(select 1 from public.customer_email_messages m where m.user_id=u.id and m.template_key='habit_day1_v1')
  order by u.created_at limit 20
  on conflict do nothing
  returning customer_email_messages.id,customer_email_messages.user_id,customer_email_messages.actor_id
 ) select count(*) into inserted_count from inserted;
 return query select m.id,m.user_id,m.actor_id,u.email::text from public.customer_email_messages m join auth.users u on u.id=m.user_id
 where m.template_key='habit_day1_v1' and m.status='draft'
 and not exists(select 1 from public.customer_email_preferences p where p.user_id=m.user_id and p.unsubscribed_at is not null)
 order by m.created_at limit 20;
end $$;
revoke all on function public.prepare_habit_email_batch(text,text) from public,anon,authenticated;
grant execute on function public.prepare_habit_email_batch(text,text) to service_role;
