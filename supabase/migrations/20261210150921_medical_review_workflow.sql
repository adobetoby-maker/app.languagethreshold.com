alter table public.product_feedback
 add column if not exists survey jsonb not null default '{}'::jsonb,
 add column if not exists testimonial_text text check(length(testimonial_text) between 20 and 1000),
 add column if not exists testimonial_consent boolean not null default false,
 add column if not exists published_at timestamptz,
 add column if not exists published_by uuid references auth.users(id),
 add column if not exists reward_expires_at timestamptz,
 add column if not exists invitation_id uuid references public.customer_email_messages(id);
alter table public.customer_email_messages
 add column if not exists template_key text,
 add column if not exists practice_minutes integer;
create unique index if not exists learning_habit_once_per_account on public.customer_email_messages(user_id,template_key)
 where template_key='habit_day1_v1';
create table if not exists public.learning_email_campaigns (
 id text primary key check(id='habit_day1_v1'),
 enabled boolean not null default true,
 starts_at timestamptz not null default now()
);
alter table public.learning_email_campaigns enable row level security;
revoke all on public.learning_email_campaigns from public,anon,authenticated;
grant select,insert,update on public.learning_email_campaigns to service_role;
insert into public.learning_email_campaigns(id) values('habit_day1_v1') on conflict do nothing;

create or replace function public.save_review_feedback(
 p_id uuid,p_user uuid,p_category text,p_message text,p_rating smallint,
 p_survey jsonb,p_testimonial text,p_consent boolean,p_invitation uuid
) returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if p_invitation is not null and not exists(select 1 from public.customer_email_messages where id=p_invitation and user_id=p_user and template_key='medical_review_v1') then raise exception 'Review invitation does not belong to this account'; end if;
 if p_testimonial is not null and (not coalesce(p_consent,false) or length(trim(p_testimonial)) not between 20 and 1000) then raise exception 'Permission and a complete testimonial are required'; end if;
 if p_survey is null or jsonb_typeof(p_survey)<>'object' or octet_length(p_survey::text)>8000 then raise exception 'Invalid survey'; end if;
 if p_rating is not null then perform public.save_app_rating_feedback(p_id,p_user,p_category,p_message,p_rating);
 else perform public.save_product_feedback(p_id,p_user,p_category,p_message); end if;
 update public.product_feedback set survey=p_survey,testimonial_text=p_testimonial,testimonial_consent=p_consent,invitation_id=p_invitation where id=p_id and user_id=p_user and published_at is null;
 return true;
end $$;
revoke all on function public.save_review_feedback(uuid,uuid,text,text,smallint,jsonb,text,boolean,uuid) from public,anon,authenticated;
grant execute on function public.save_review_feedback(uuid,uuid,text,text,smallint,jsonb,text,boolean,uuid) to service_role;

create or replace function public.publish_review_and_gift_month(p_feedback uuid,p_actor uuid)
returns timestamptz language plpgsql security invoker set search_path='' as $$
declare f public.product_feedback; until_date timestamptz; existing_date timestamptz; paid_end numeric;
begin
 if not exists(select 1 from public.platform_admin_roles where user_id=p_actor and role='owner') then raise exception 'Owner access required'; end if;
 select * into f from public.product_feedback where id=p_feedback for update;
 if not found or not f.testimonial_consent or f.testimonial_text is null then raise exception 'Public testimonial permission is required'; end if;
 if f.reward_expires_at is not null then return f.reward_expires_at; end if;
 perform pg_advisory_xact_lock(hashtextextended('testimonial:'||f.user_id::text,0));
 -- One gift per account. Publishing another quote never creates another benefit.
 select max(reward_expires_at) into existing_date from public.product_feedback where user_id=f.user_id;
 if existing_date is not null then
   update public.product_feedback set published_at=now(),published_by=p_actor,reward_expires_at=existing_date where id=f.id;
   return existing_date;
 end if;
 select greatest(now(),max(e.period_end)) into until_date from public.platform_user_grants g join public.team_entitlements e on e.organization_id=g.organization_id where g.user_id=f.user_id;
 select greatest(until_date,coalesce(max(expires_at),now())) into until_date from public.promo_redemptions where user_id=f.user_id;
 select case when data->>'period_end' ~ '^[0-9]+$' then (data->>'period_end')::numeric else null end into paid_end from public.profiles where id=f.user_id;
 if paid_end is not null and paid_end>0 and paid_end<4000000000 then until_date=greatest(until_date,to_timestamp(paid_end::double precision)); end if;
 until_date=greatest(until_date,now())+interval '1 month';
 perform public.platform_grant_user(p_actor,f.user_id,until_date,'Published voluntary testimonial: one month gift; no rating requirement');
 update public.product_feedback set published_at=now(),published_by=p_actor,reward_expires_at=until_date where id=f.id;
 return until_date;
end $$;
revoke all on function public.publish_review_and_gift_month(uuid,uuid) from public,anon,authenticated;
grant execute on function public.publish_review_and_gift_month(uuid,uuid) to service_role;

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
   and (u.banned_until is null or u.banned_until<now())
   and not exists(select 1 from public.customer_email_preferences pref where pref.user_id=u.id and pref.unsubscribed_at is not null)
   and not exists(select 1 from public.customer_email_messages m where m.user_id=u.id and m.template_key='habit_day1_v1')
  order by u.created_at limit 20
  on conflict (user_id,template_key) where template_key='habit_day1_v1' do nothing
  returning customer_email_messages.id,customer_email_messages.user_id,customer_email_messages.actor_id
 ) select count(*) into inserted_count from inserted;
 return query select m.id,m.user_id,m.actor_id,u.email::text from public.customer_email_messages m join auth.users u on u.id=m.user_id
 where m.template_key='habit_day1_v1' and m.status='draft'
 and not exists(select 1 from public.customer_email_preferences p where p.user_id=m.user_id and p.unsubscribed_at is not null)
 order by m.created_at limit 20;
end $$;
revoke all on function public.prepare_habit_email_batch(text,text) from public,anon,authenticated;
grant execute on function public.prepare_habit_email_batch(text,text) to service_role;
