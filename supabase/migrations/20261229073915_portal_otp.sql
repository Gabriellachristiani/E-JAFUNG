-- Bind a second, fresh email sign-in to the preceding password challenge.
create table portal_private.admin_challenges (
  challenge uuid primary key default gen_random_uuid(),
  admin_id uuid not null references portal_private.super_admin(account_id) on delete cascade,
  password_session uuid not null unique,
  issued_at timestamptz not null default now(),
  otp_session uuid unique references auth.sessions(id) on delete cascade
);
alter table portal_private.admin_challenges enable row level security;
revoke all on portal_private.admin_challenges from public, anon, authenticated;

create function portal_private.begin_login()
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  sid uuid := (auth.jwt()->>'session_id')::uuid;
  ticket uuid;
begin
  if not exists (
    select 1 from portal_private.super_admin a
      join auth.users u on u.id=a.account_id and lower(u.email)=a.verified_email
      join auth.sessions s on s.id=sid and s.user_id=u.id
    where u.id=auth.uid() and u.email_confirmed_at is not null and u.deleted_at is null
      and (u.banned_until is null or u.banned_until<=now())
      and s.created_at > now()-interval '5 minutes'
      and (s.not_after is null or s.not_after>now())
      and (auth.jwt()->'amr') @> '[{"method":"password"}]'::jsonb
  ) then return null; end if;
  delete from portal_private.admin_challenges where otp_session is null and issued_at < now()-interval '10 minutes';
  insert into portal_private.admin_challenges(admin_id,password_session) values(auth.uid(),sid)
    on conflict(password_session) do nothing returning challenge into ticket;
  return ticket;
end $$;

create function portal_private.complete_login(ticket uuid)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  update portal_private.admin_challenges c set otp_session=s.id
  from auth.sessions s, portal_private.super_admin a, auth.users u
  where c.challenge=ticket and c.otp_session is null and c.admin_id=auth.uid()
    and a.account_id=c.admin_id and u.id=a.account_id and lower(u.email)=a.verified_email
    and u.email_confirmed_at is not null and u.deleted_at is null
    and (u.banned_until is null or u.banned_until<=now())
    and c.issued_at > now()-interval '10 minutes'
    and s.id=(auth.jwt()->>'session_id')::uuid and s.user_id=c.admin_id
    and s.id<>c.password_session and s.created_at>=c.issued_at
    and (s.not_after is null or s.not_after>now())
    and exists (select from auth.sessions p where p.id=c.password_session and p.user_id=c.admin_id)
    and (auth.jwt()->'amr') @> '[{"method":"otp"}]'::jsonb;
  return found;
end $$;

create or replace function portal_private.current_role_name()
returns text language sql stable security definer set search_path = ''
as $$
  select case when a.account_id is null then 'user'
    when a.verified_email=lower(u.email) and exists (
      select from portal_private.admin_challenges c
      where c.admin_id=u.id and c.otp_session=s.id
    ) then 'super_admin' else null end
  from auth.users u
  join auth.sessions s on s.user_id=u.id and s.id=(auth.jwt()->>'session_id')::uuid
  left join portal_private.super_admin a on a.account_id=u.id
  where u.id=auth.uid() and u.email_confirmed_at is not null
    and u.deleted_at is null and not u.is_anonymous
    and (u.banned_until is null or u.banned_until<=now())
    and (s.not_after is null or s.not_after>now())
    and (auth.jwt()->'amr') @> '[{"method":"otp"}]'::jsonb
$$;

create function public.portal_begin_admin()
returns uuid language sql security invoker set search_path = ''
as $$ select portal_private.begin_login() $$;
create function public.portal_complete_admin(ticket uuid)
returns boolean language sql security invoker set search_path = ''
as $$ select portal_private.complete_login(ticket) $$;
revoke all on function portal_private.begin_login(),portal_private.complete_login(uuid),
  public.portal_begin_admin(),public.portal_complete_admin(uuid) from public, anon;
grant execute on function portal_private.begin_login(),portal_private.complete_login(uuid),
  public.portal_begin_admin(),public.portal_complete_admin(uuid) to authenticated;
