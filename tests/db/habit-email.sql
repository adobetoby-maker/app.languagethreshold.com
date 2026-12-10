begin;
select set_config('request.jwt.claim.role','service_role',true);
select set_config('request.jwt.claims','{"role":"service_role"}',true);
do $$
declare app_user uuid=gen_random_uuid(); other_user uuid=gen_random_uuid(); n int;
begin
 update public.learning_email_campaigns set starts_at=now()-interval '2 days',enabled=true where id='habit_day1_v1';
 insert into auth.users(id,email,email_confirmed_at,created_at,updated_at,raw_app_meta_data,raw_user_meta_data)
 values(app_user,'habit-test-app@example.invalid',now(),now()-interval '25 hours',now(),'{}','{}'),
 (other_user,'habit-test-other@example.invalid',now(),now()-interval '25 hours',now(),'{}','{}');
 insert into public.profiles(id,data) values(app_user,'{"selectedLanguage":"Spanish"}'),(other_user,'{}') on conflict(id) do update set data=excluded.data;
 insert into public.customer_email_preferences(user_id,unsubscribed_at) values(app_user,now());
 perform public.prepare_habit_email_batch('Habit verification','Rollback-only template verification.');
 if exists(select 1 from public.customer_email_messages where user_id in(app_user,other_user)) then raise exception 'Opt-out or product scope was ignored'; end if;
 delete from public.customer_email_preferences where user_id=app_user;
 perform public.prepare_habit_email_batch('Habit verification','Rollback-only template verification.');
 perform public.prepare_habit_email_batch('Habit verification','Rollback-only template verification.');
 select count(*) into n from public.customer_email_messages where user_id=app_user and template_key='habit_day1_v1';
 if n<>1 then raise exception 'Habit email was not queued exactly once'; end if;
 if exists(select 1 from public.customer_email_messages where user_id=other_user) then raise exception 'Other product entered the signup chain'; end if;
 update public.learning_email_campaigns set enabled=false where id='habit_day1_v1';
 if exists(select 1 from public.prepare_habit_email_batch('Habit verification','Rollback-only template verification.')) then raise exception 'Paused campaign returned mail'; end if;
end $$;
select 'PASS: opt-outs respected; new app account queued once; other products excluded; pause honored; no emails sent' as verification;
rollback;
