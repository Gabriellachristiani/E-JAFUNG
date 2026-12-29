-- Use live sessions and verified identities rather than editable user metadata.
revoke execute on function portal_private.begin_login(),portal_private.complete_login(uuid),
  public.portal_begin_admin(),public.portal_complete_admin(uuid) from authenticated;
create or replace function portal_private.current_role_name()
returns text language sql stable security definer set search_path = ''
as $$
 select case
   when (auth.jwt()->'amr') @> '[{"method":"oauth"}]'::jsonb
     and exists (select 1 from auth.identities g where g.user_id=u.id and g.provider='google'
       and lower(g.email)=lower(u.email) and g.identity_data->>'email_verified'='true')
     and not exists(select 1 from auth.identities i where i.user_id=u.id and i.provider not in ('google','email'))
   then case when a.verified_email=lower(u.email) then 'super_admin' when a.account_id is null then 'user' end
   -- Pilot chat access ends once Google has been linked. This path can never grant admin.
   when a.verified_email=lower(u.email) and (auth.jwt()->'amr') @> '[{"method":"password"}]'::jsonb
     and not exists(select 1 from auth.identities i where i.user_id=u.id and i.provider='google')
   then 'user'
 end
 from auth.users u join auth.sessions s on s.user_id=u.id and s.id=(auth.jwt()->>'session_id')::uuid
 left join portal_private.super_admin a on a.account_id=u.id
 where u.id=auth.uid() and u.email_confirmed_at is not null and u.deleted_at is null and not u.is_anonymous
   and (u.banned_until is null or u.banned_until<=now()) and (s.not_after is null or s.not_after>now())
$$;
