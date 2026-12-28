-- Run in the SQL Editor on a disposable project with two test accounts.
begin;
do $$
declare
  ids uuid[];
  key uuid := gen_random_uuid();
begin
  select array_agg(id) into ids from (select id from auth.users order by id limit 2) users;
  if coalesce(array_length(ids, 1), 0) <> 2 then
    raise exception 'Create two test accounts first';
  end if;
  perform set_config('test.thread',key::text,true);
  perform set_config('request.jwt.claim.sub',ids[1]::text,true);
  insert into public.ai_turns(owner_id,thread_id,position,question,answer)
  values (ids[1],key,1,'first','example'),(ids[2],key,1,'second','example');
end $$;

set local role authenticated;
do $$
declare
  key uuid := current_setting('test.thread')::uuid;
  n int;
begin
  if has_table_privilege(current_user,'public.ai_turns','INSERT')
    or has_function_privilege(current_user,'public.ai_reserve(uuid)','EXECUTE')
    or has_table_privilege(current_user,'public.ai_usage','UPDATE') then
    raise exception 'Client has excess write privileges';
  end if;
  if (select count(*) from public.ai_turns where thread_id=key) <> 1
    or (select title from public.ai_history() where thread_id=key) is distinct from 'first' then
    raise exception 'Incorrect visible history';
  end if;
  delete from public.ai_turns where thread_id=key;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Incorrect delete scope'; end if;
end $$;

reset role;
do $$
begin
  if (select question from public.ai_turns where thread_id=current_setting('test.thread')::uuid)
     is distinct from 'second' then raise exception 'Other account affected'; end if;
  delete from public.ai_usage where owner_id=auth.uid();
end $$;

set local role service_role;
do $$
begin
  for i in 1..20 loop
    if not public.ai_reserve(auth.uid()) then raise exception 'Early quota rejection'; end if;
  end loop;
  if public.ai_reserve(auth.uid()) then raise exception 'Quota not enforced'; end if;
end $$;
rollback;
