-- Raw reviews and comments retain their existing private access controls.
alter table public.product_feedback add column if not exists rating smallint
  check (rating between 1 and 5);

-- Preserve existing ratings written by the previous feedback form. The last
-- server-generated details block wins if a comment contains a similar label.
update public.product_feedback f set rating = (
  select (parts[1])::smallint
  from regexp_matches(f.message, E'\n--- Feedback details ---\nOverall rating: ([1-5])/5(\n|$)', 'g')
    with ordinality as parsed(parts, position)
  order by position desc limit 1
) where f.rating is null;

create or replace function public.save_app_rating_feedback(
  p_id uuid, p_user uuid, p_category text, p_message text, p_rating smallint
) returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'Choose a star rating between 1 and 5';
  end if;
  -- Existing function supplies account rate limiting and retry-id protection.
  perform public.save_product_feedback(p_id, p_user, p_category, p_message);
  update public.product_feedback set rating = p_rating
    where id = p_id and user_id = p_user and category = p_category
      and message = p_message and (rating is null or rating = p_rating);
  if not found then raise exception 'Feedback does not match this rating'; end if;
  return true;
end;
$$;
revoke all on function public.save_app_rating_feedback(uuid, uuid, text, text, smallint) from public, anon, authenticated;
grant execute on function public.save_app_rating_feedback(uuid, uuid, text, text, smallint) to service_role;

create or replace function public.get_app_rating_summary()
returns table(review_count bigint, average_stars numeric)
language sql stable security invoker set search_path = '' as $$
  with latest as (
    select distinct on (user_id) user_id, rating
    from public.product_feedback
    where rating is not null
    order by user_id, created_at desc, id desc
  )
  select count(*), round(avg(rating), 1) from latest having count(*) >= 10;
$$;
-- Only the server can query the aggregate. No private rows are exposed to clients.
revoke all on function public.get_app_rating_summary() from public, anon, authenticated;
grant execute on function public.get_app_rating_summary() to service_role;
