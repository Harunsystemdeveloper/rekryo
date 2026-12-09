-- 0025_seeker_preferences.sql
--
-- Kandidatens jobbpreferenser: orter, roller, lägsta lön och arbetsform. Sätts i
-- karriärcoachen ("jag vill bara jobba i Göteborg") eller på sidan Jobbpreferenser, och
-- används av jobbsöket i coachen och av jobbevakningarna.
--
-- Bara kandidaten själv läser och ändrar sin rad. Servern (service role) läser den när
-- coachen eller en bevakning söker jobb åt kandidaten.

create table if not exists seeker_preferences (
  seeker_id uuid primary key references profiles(id) on delete cascade,
  locations text[] not null default '{}',
  roles text[] not null default '{}',
  min_salary integer check (min_salary is null or (min_salary >= 0 and min_salary <= 1000000)),
  work_types text[] not null default '{}'
    check (work_types <@ array['remote', 'hybrid', 'on-site']::text[]),
  updated_at timestamptz not null default now(),
  constraint seeker_preferences_sizes check (
    cardinality(locations) <= 10 and cardinality(roles) <= 10
  )
);

alter table seeker_preferences enable row level security;

drop policy if exists "Seekers read own preferences" on seeker_preferences;
create policy "Seekers read own preferences" on seeker_preferences
  for select using (auth.uid() = seeker_id);

drop policy if exists "Seekers insert own preferences" on seeker_preferences;
create policy "Seekers insert own preferences" on seeker_preferences
  for insert with check (auth.uid() = seeker_id);

drop policy if exists "Seekers update own preferences" on seeker_preferences;
create policy "Seekers update own preferences" on seeker_preferences
  for update using (auth.uid() = seeker_id) with check (auth.uid() = seeker_id);

drop policy if exists "Seekers delete own preferences" on seeker_preferences;
create policy "Seekers delete own preferences" on seeker_preferences
  for delete using (auth.uid() = seeker_id);
