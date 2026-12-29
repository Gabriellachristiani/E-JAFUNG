-- Synthetic identities only. The entire transaction is rolled back.
begin;
do $$
declare
  principal uuid := gen_random_uuid();
  member uuid := gen_random_uuid();
  pwd uuid := gen_random_uuid();
  otp uuid := gen_random_uuid();
  other uuid := gen_random_uuid();
begin
  insert into auth.users(id,email,email_confirmed_at,is_anonymous)
    values (principal,principal::text||'@example.invalid',now(),false),
           (member,member::text||'@example.invalid',now(),false);
  insert into auth.sessions(id,user_id,created_at) values(pwd,principal,now()),(otp,principal,now()),(other,member,now());
  perform set_config('test.admin',principal::text,true);
  perform set_config('test.member',member::text,true);
  perform set_config('test.pwd',pwd::text,true);
  perform set_config('test.otp',otp::text,true);
  perform set_config('test.other',other::text,true);
  insert into portal_private.super_admin(account_id,verified_email)
    values(principal,principal::text||'@example.invalid')
    on conflict(singleton) do update set account_id=excluded.account_id,verified_email=excluded.verified_email;
end $$;
set local role authenticated;
do $$
declare ticket uuid;
begin
  if has_function_privilege('anon','public.portal_role()','execute')
    or has_table_privilege(current_user,'portal_private.super_admin','select,insert,update,delete')
    or has_table_privilege(current_user,'portal_private.admin_challenges','select,insert,update,delete') then
    raise exception 'Excess privileges';
  end if;
  perform set_config('request.jwt.claim.sub',current_setting('test.admin'),true);
  perform set_config('request.jwt.claims',format('{"session_id":"%s","amr":[{"method":"password"}]}',current_setting('test.pwd')),true);
  if public.portal_role() is not null then raise exception 'Password alone accepted'; end if;
  ticket := public.portal_begin_admin();
  if ticket is null or public.portal_complete_admin(ticket) then raise exception 'Incorrect first step'; end if;
  perform set_config('request.jwt.claim.sub',current_setting('test.member'),true);
  perform set_config('request.jwt.claims',format('{"session_id":"%s","amr":[{"method":"otp"}],"user_metadata":{"role":"super_admin"}}',current_setting('test.other')),true);
  if public.portal_role() is distinct from 'user' or public.portal_complete_admin(ticket)
    or public.portal_begin_admin() is not null then raise exception 'Incorrect member role'; end if;
  perform set_config('request.jwt.claim.sub',current_setting('test.admin'),true);
  perform set_config('request.jwt.claims',format('{"session_id":"%s","amr":[{"method":"otp"}]}',current_setting('test.otp')),true);
  if public.portal_role() is not null then raise exception 'OTP alone accepted'; end if;
  if not public.portal_complete_admin(ticket) then raise exception 'Valid ticket rejected'; end if;
  if public.portal_role() is distinct from 'super_admin' then raise exception 'Admin denied'; end if;
  if public.portal_complete_admin(ticket) then raise exception 'Replay accepted'; end if;
end $$;
reset role;
select 'roles passed' as result;
rollback;
