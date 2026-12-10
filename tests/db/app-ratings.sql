begin;
select set_config('request.jwt.claim.role','service_role',true);
select set_config('request.jwt.claims','{"role":"service_role"}',true);
do $$
declare existing_count int; reviewer uuid; extra uuid; fid uuid; fid2 uuid; owner_id uuid; expiry timestamptz; second_expiry timestamptz; n int;
begin
 if has_function_privilege('anon','public.get_app_rating_summary()','EXECUTE') or has_function_privilege('authenticated','public.publish_review_and_gift_month(uuid,uuid)','EXECUTE') then raise exception 'Private function exposed'; end if;
 select count(distinct user_id) into existing_count from public.product_feedback where rating is not null;
 if existing_count>=10 then raise exception 'Threshold test requires fewer than ten current reviews'; end if;
 for reviewer in select u.id from auth.users u where u.deleted_at is null and not exists(select 1 from public.product_feedback f where f.user_id=u.id and f.rating is not null) order by u.id limit (9-existing_count) loop
  perform public.save_app_rating_feedback(gen_random_uuid(),reviewer,'experience','Rollback-only rating test.',1::smallint);
 end loop;
 if exists(select 1 from public.get_app_rating_summary()) then raise exception 'Nine reviews must stay hidden'; end if;
 select u.id into extra from auth.users u where u.deleted_at is null and not exists(select 1 from public.product_feedback f where f.user_id=u.id and f.rating is not null) order by u.id limit 1;
 fid=gen_random_uuid();
 perform public.save_review_feedback(fid,extra,'experience','Rollback-only survey test.',1::smallint,'{"termsRating":2,"learningMethodAvailable":"partly"}','An honest review for a rollback-only verification.',true,null);
 select review_count into n from public.get_app_rating_summary();
 if n<>10 then raise exception 'Ten distinct learners must show the score'; end if;
 if (select average_stars from public.get_app_rating_summary())>2 then raise exception 'Low ratings were filtered'; end if;
 fid2=gen_random_uuid();
 perform public.save_review_feedback(fid2,extra,'experience','Rollback-only second survey.',2::smallint,'{}','Another honest review for rollback-only verification.',true,null);
 select review_count into n from public.get_app_rating_summary();
 if n<>10 then raise exception 'Repeat reviewer counted twice'; end if;
 select user_id into owner_id from public.platform_admin_roles where role='owner' order by user_id limit 1;
 expiry=public.publish_review_and_gift_month(fid,owner_id);
 second_expiry=public.publish_review_and_gift_month(fid,owner_id);
 if expiry is distinct from second_expiry then raise exception 'Retry extended gift'; end if;
 second_expiry=public.publish_review_and_gift_month(fid2,owner_id);
 if expiry is distinct from second_expiry then raise exception 'Second review duplicated gift'; end if;
 if not exists(select 1 from public.platform_user_grants g join public.team_entitlements e on e.organization_id=g.organization_id where g.user_id=extra and e.period_end=expiry) then raise exception 'Gift did not grant access'; end if;
end $$;
select 'PASS: 9 hidden; 10 visible; low scores included; repeat reviewer counted once; gift grants real access exactly once; private functions protected' as verification;
rollback;
