-- Synthetic identities only. The entire transaction is rolled back.
begin;
do $$
declare
  principal uuid := gen_random_uuid();
  member uuid := gen_random_uuid();
  pwd uuid := gen_random_uuid();
  google_sid uuid := gen_random_uuid();
  other uuid := gen_random_uuid();
begin
  insert into auth.users(id,email,email_confirmed_at,is_anonymous)
    values (principal,principal::text||'@example.invalid',now(),false),
           (member,member::text||'@example.invalid',now(),false);
  insert into auth.sessions(id,user_id,created_at) values(pwd,principal,now()),(google_sid,principal,now()),(other,member,now());
  perform set_config('test.admin',principal::text,true);
  perform set_config('test.member',member::text,true);
  perform set_config('test.pwd',pwd::text,true);
  perform set_config('test.google_sid',google_sid::text,true);
  perform set_config('test.other',other::text,true);
  insert into portal_private.super_admin(account_id,verified_email)
    values(principal,principal::text||'@example.invalid')
    on conflict(singleton) do update set account_id=excluded.account_id,verified_email=excluded.verified_email;
end $$;
set local role authenticated;
do $$

begin
  if has_function_privilege('anon','public.portal_role()','execute')
    or has_table_privilege(current_user,'portal_private.super_admin','select,insert,update,delete')
    or has_table_privilege(current_user,'portal_private.admin_challenges','select,insert,update,delete') then
    raise exception 'Excess privileges';
  end if;
  perform set_config('request.jwt.claim.sub',current_setting('test.admin'),true);
  perform set_config('request.jwt.claims',format('{"session_id":"%s","amr":[{"method":"password"}]}',current_setting('test.pwd')),true);
  if public.portal_role() is distinct from 'user' then raise exception 'Incorrect pilot access'; end if;
  if has_function_privilege(current_user,'public.portal_begin_admin()','execute') then raise exception 'Old flow enabled'; end if;
  perform set_config('request.jwt.claims',format('{"session_id":"%s","amr":[{"method":"oauth"}]}',current_setting('test.google_sid')),true);
  if public.portal_role() is not null then raise exception 'Missing identity accepted'; end if;
end $$;
reset role;
insert into auth.identities(provider_id,user_id,provider,identity_data)
  select id::text,id,'google',jsonb_build_object('sub',id::text,'email',email,'email_verified',true)
  from auth.users where id=any(array[current_setting('test.admin')::uuid,current_setting('test.member')::uuid]);
set local role authenticated;
do $$
begin
  if public.portal_role() is distinct from 'super_admin' then raise exception 'Admin denied'; end if;
  perform set_config('request.jwt.claims',format('{"session_id":"%s","amr":[{"method":"password"}]}',current_setting('test.pwd')),true);
  if public.portal_role() is not null then raise exception 'Linked password accepted'; end if;
  perform set_config('request.jwt.claims',format('{"session_id":"%s","amr":[{"method":"oauth"}],"user_metadata":{"role":"super_admin"}}',current_setting('test.other')),true);
  if public.portal_role() is not null then raise exception 'Wrong session accepted'; end if;
  perform set_config('request.jwt.claim.sub',current_setting('test.member'),true);
  if public.portal_role() is distinct from 'user' then raise exception 'Incorrect member role'; end if;
end $$;
reset role;
update auth.identities set identity_data=identity_data||'{"email_verified":false}'::jsonb
  where user_id=current_setting('test.member')::uuid;
set local role authenticated;
do $$
begin
  if public.portal_role() is not null then raise exception 'Unverified email accepted'; end if;
end $$;
reset role;
select 'roles passed' as result;
rollback;