-- Provision the verified Tata Usaha account separately, outside the public repository.
create schema portal_private;
revoke all on schema portal_private from public, anon, authenticated;
grant usage on schema portal_private to authenticated;

create table portal_private.super_admin (
  singleton boolean primary key default true check (singleton),
  account_id uuid not null unique references auth.users(id) on delete cascade,
  verified_email text not null
);
alter table portal_private.super_admin enable row level security;
revoke all on portal_private.super_admin from public, anon, authenticated;

-- No caller-supplied account, email or role. An email OTP never grants admin rights.
create function portal_private.current_role_name()
returns text language sql stable security definer set search_path = ''
as $$
  select case
    when a.account_id is null then 'user'
    when a.verified_email = lower(u.email) and
      (auth.jwt() -> 'amr') @> '[{"method":"password"}]'::jsonb then 'super_admin'
    else null
  end
  from auth.users u
  left join portal_private.super_admin a on a.account_id = u.id
  where u.id = auth.uid() and u.email_confirmed_at is not null
    and u.deleted_at is null and not u.is_anonymous
    and (u.banned_until is null or u.banned_until <= now());
$$;
revoke all on function portal_private.current_role_name() from public, anon;
grant execute on function portal_private.current_role_name() to authenticated;

create function public.portal_role()
returns text language sql stable security invoker set search_path = ''
as $$ select portal_private.current_role_name() $$;
revoke all on function public.portal_role() from public, anon;
grant execute on function public.portal_role() to authenticated;
