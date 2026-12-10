-- Logg över beslut om ansökningar (AI-förordningen art. 12 och 14, GDPR art. 22).
--
-- Varje statusbyte loggas med vem som gjorde det, när, från vilken till vilken status och
-- vilken matchpoäng ansökan hade då. Det visar i efterhand att ett avslag fattades av en
-- människa och inte automatiskt. Loggningen sker i en trigger, så den fångar alla vägar
-- till ett statusbyte, även direkta uppdateringar.
--
-- Här loggas också när en kandidat begär mänsklig granskning av sin bedömning. Den raden
-- skrivs av servern (service role) i /api/applications/request-review.
--
-- Raderas kandidaten eller ansökan försvinner loggen med dem (cascade). Raderas
-- rekryteraren blir actor_id null, men händelsen finns kvar för kandidaten.

create table if not exists public.application_decision_log (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  job_id uuid not null references public.jobs(id) on delete cascade,
  seeker_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  event_type text not null check (event_type in ('status_change', 'review_requested')),
  from_status text,
  to_status text,
  match_score_at_time integer,
  note text check (note is null or char_length(note) <= 1000),
  created_at timestamptz not null default now()
);

create index if not exists application_decision_log_application_idx on public.application_decision_log(application_id, created_at);
create index if not exists application_decision_log_seeker_idx on public.application_decision_log(seeker_id);

-- En granskningsbegäran per ansökan, så att knappen inte kan användas för att skicka
-- upprepade notiser till rekryteraren
create unique index if not exists application_decision_log_one_review_request
  on public.application_decision_log(application_id) where event_type = 'review_requested';

alter table public.application_decision_log enable row level security;

-- Kandidaten ser händelserna för sina egna ansökningar
drop policy if exists "Seekers read own decision log" on public.application_decision_log;
create policy "Seekers read own decision log"
  on public.application_decision_log for select
  using (seeker_id = auth.uid());

-- Rekryteraren ser händelserna för ansökningar till sina egna jobb
drop policy if exists "Recruiters read decision log for own jobs" on public.application_decision_log;
create policy "Recruiters read decision log for own jobs"
  on public.application_decision_log for select
  using (exists (select 1 from public.jobs j where j.id = job_id and j.recruiter_id = auth.uid()));

-- Inga insert-, update- eller delete-policyer: bara triggern och servern skriver, och
-- ingen användare kan ändra eller ta bort en loggrad.

create or replace function public.log_application_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from old.status then
    insert into public.application_decision_log
      (application_id, job_id, seeker_id, actor_id, event_type, from_status, to_status, match_score_at_time)
    values
      (new.id, new.job_id, new.seeker_id, auth.uid(), 'status_change', old.status, new.status, new.match_score);
  end if;
  return new;
end;
$$;

drop trigger if exists applications_log_status_change on public.applications;
create trigger applications_log_status_change
  after update of status on public.applications
  for each row execute function public.log_application_status_change();
