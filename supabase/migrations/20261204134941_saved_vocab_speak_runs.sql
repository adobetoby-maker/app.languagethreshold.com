create table public.saved_vocab_speak_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_language text not null,
  native_language text not null,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  word_keys text[] not null check (cardinality(word_keys) between 1 and 500),
  learning_reset_id uuid,
  created_at timestamptz not null default now()
);

create index saved_vocab_speak_runs_owner_pair_idx
  on public.saved_vocab_speak_runs (user_id, target_language, native_language, created_at desc);

alter table public.saved_vocab_speak_runs enable row level security;
revoke all on public.saved_vocab_speak_runs from anon, authenticated;
grant select, insert, delete on public.saved_vocab_speak_runs to authenticated;

create policy "Learners can read their saved Speak runs"
  on public.saved_vocab_speak_runs for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Learners can create their saved Speak runs"
  on public.saved_vocab_speak_runs for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Learners can delete their saved Speak runs"
  on public.saved_vocab_speak_runs for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Serialize a save with a concurrent reset and reject writes from a stale screen.
create function public.guard_saved_vocab_speak_run_reset()
returns trigger language plpgsql set search_path = '' as $$
declare reset_id text;
begin
  select data->>'learningResetId' into reset_id
    from public.profiles where id = new.user_id for share;
  if reset_id is distinct from new.learning_reset_id::text then
    raise exception 'Learning progress was reset. Reload before saving a Speak run.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function public.guard_saved_vocab_speak_run_reset() from public, anon, authenticated;

create trigger guard_saved_vocab_speak_run_reset
  before insert on public.saved_vocab_speak_runs
  for each row execute function public.guard_saved_vocab_speak_run_reset();

-- Clear these alongside My Vocab when the learner resets progress.
create function public.clear_saved_vocab_speak_runs_on_reset()
returns trigger language plpgsql set search_path = '' as $$
begin
  delete from public.saved_vocab_speak_runs where user_id = new.id;
  return new;
end;
$$;
revoke all on function public.clear_saved_vocab_speak_runs_on_reset() from public, anon, authenticated;

create trigger clear_saved_vocab_speak_runs_on_reset
  after update of data on public.profiles
  for each row
  when (old.data->>'learningResetId' is distinct from new.data->>'learningResetId')
  execute function public.clear_saved_vocab_speak_runs_on_reset();
