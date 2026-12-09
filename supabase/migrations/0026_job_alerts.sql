-- 0026_job_alerts.sql
--
-- Jobbevakningar: en återkommande koll (en veckodag) som mejlar kandidaten nya jobb som
-- matchar profilen och preferenserna. Skapas från karriärcoachen efter att kandidaten
-- bekräftat, och hanteras på sidan Jobbpreferenser.
--
-- Utskicken görs av /api/cron/job-alerts med service role. Kandidaten får bara ändra
-- veckodag, sökord, ort och om bevakningen är aktiv. Token för avregistrering och listan
-- över redan skickade jobb skrivs bara av servern.

create table if not exists public.job_alerts (
  id uuid primary key default gen_random_uuid(),
  seeker_id uuid not null references public.profiles(id) on delete cascade,
  -- ISO-veckodag: 1 = måndag ... 7 = söndag
  weekday smallint not null check (weekday between 1 and 7),
  -- null betyder att kandidatens sparade preferenser och profil används vid varje utskick
  query text check (query is null or char_length(query) <= 100),
  location text check (location is null or char_length(location) <= 60),
  active boolean not null default true,
  last_checked_at timestamptz,
  last_sent_at timestamptz,
  sent_job_ids text[] not null default '{}',
  unsubscribe_token uuid not null default gen_random_uuid() unique,
  created_at timestamptz not null default now()
);

create index if not exists job_alerts_seeker_idx on public.job_alerts(seeker_id);
create index if not exists job_alerts_due_idx on public.job_alerts(active, weekday);

alter table public.job_alerts enable row level security;

drop policy if exists "Seekers read own alerts" on public.job_alerts;
create policy "Seekers read own alerts" on public.job_alerts
  for select using (auth.uid() = seeker_id);

drop policy if exists "Seekers create own alerts" on public.job_alerts;
create policy "Seekers create own alerts" on public.job_alerts
  for insert with check (auth.uid() = seeker_id);

drop policy if exists "Seekers update own alerts" on public.job_alerts;
create policy "Seekers update own alerts" on public.job_alerts
  for update using (auth.uid() = seeker_id) with check (auth.uid() = seeker_id);

drop policy if exists "Seekers delete own alerts" on public.job_alerts;
create policy "Seekers delete own alerts" on public.job_alerts
  for delete using (auth.uid() = seeker_id);

-- Inloggade får bara skapa med och ändra de fält kandidaten styr över
revoke insert, update on public.job_alerts from anon, authenticated;
grant insert (seeker_id, weekday, query, location, active) on public.job_alerts to authenticated;
grant update (weekday, query, location, active) on public.job_alerts to authenticated;
