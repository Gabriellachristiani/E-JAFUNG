-- Store a completed exchange as one row. No files, passwords or API keys.
create table public.ai_turns (
  owner_id uuid not null references auth.users(id) on delete cascade,
  thread_id uuid not null,
  position integer not null check (position between 1 and 100),
  question text not null check (char_length(question) between 1 and 4000),
  answer text not null check (char_length(answer) between 1 and 16000),
  attachment text check (attachment in ('pdf','md','txt','csv')),
  created_at timestamptz not null default now(),
  primary key (owner_id, thread_id, position)
);
alter table public.ai_turns enable row level security;
revoke all on public.ai_turns from public, anon, authenticated;
grant select, delete on public.ai_turns to authenticated;
grant select, insert on public.ai_turns to service_role;

create policy "Read own chats" on public.ai_turns for select to authenticated
  using (owner_id = (select auth.uid()));
create policy "Delete own chats" on public.ai_turns for delete to authenticated
  using (owner_id = (select auth.uid()));

-- The invoker sees only their own rows. Keep the first question as the title.
create function public.ai_history()
returns table(thread_id uuid, title text, updated_at timestamptz)
language sql stable security invoker set search_path = ''
as $$
  select t.thread_id, left(max(t.question) filter (where t.position=1), 64),
         max(t.created_at) as last_activity
  from public.ai_turns t where t.owner_id = auth.uid()
  group by t.thread_id order by last_activity desc
$$;
revoke all on function public.ai_history() from public, anon;
grant execute on function public.ai_history() to authenticated;

-- One row per user. Atomic increments also count failures at the model provider.
create table public.ai_usage (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  bucket timestamptz not null,
  calls integer not null
);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from public, anon, authenticated;
grant select, insert, update on public.ai_usage to service_role;

create function public.ai_reserve(account uuid) returns boolean
language plpgsql security invoker set search_path = ''
as $$
begin
  insert into public.ai_usage as u (owner_id, bucket, calls)
    values (account, date_trunc('hour', now()), 1)
  on conflict (owner_id) do update set
    bucket = excluded.bucket,
    calls = case when u.bucket < excluded.bucket then 1 else u.calls + 1 end
    where u.bucket < excluded.bucket or u.calls < 20;
  return found;
end
$$;
revoke all on function public.ai_reserve(uuid) from public, anon, authenticated;
grant execute on function public.ai_reserve(uuid) to service_role;
