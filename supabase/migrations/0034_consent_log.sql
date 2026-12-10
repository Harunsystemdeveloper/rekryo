-- Logg över lämnade och återkallade samtycken (GDPR art. 7.1: kunna visa att samtycke lämnats).
--
-- Tidigare sparades bara tidpunkten för det aktuella samtycket, och den nollställdes när
-- samtycket återkallades. Det gick därför inte att visa när ett samtycke gällde.
--
-- Loggen sparar bara det som behövs: vem, vilket samtycke, lämnat eller återkallat, vilken
-- version av samtyckestexten och när. Inga demografiska värden sparas här.
-- Raden försvinner när kontot raderas (cascade). Bara servern skriver.

create table if not exists public.consent_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  consent_type text not null check (consent_type in ('talent_pool', 'demographics')),
  action text not null check (action in ('given', 'withdrawn')),
  consent_version text,
  created_at timestamptz not null default now()
);

create index if not exists consent_events_user_idx on public.consent_events(user_id, created_at);

alter table public.consent_events enable row level security;

drop policy if exists "Users read own consent events" on public.consent_events;
create policy "Users read own consent events"
  on public.consent_events for select
  using (user_id = auth.uid());

revoke insert, update, delete on public.consent_events from anon, authenticated;
