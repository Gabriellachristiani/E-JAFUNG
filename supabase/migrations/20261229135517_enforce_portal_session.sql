-- Existing owner-only policies still apply. No admin override for personal conversations.
create policy "Require verified portal session" on public.ai_turns as restrictive
  for all to authenticated using ((select public.portal_role()) is not null);
