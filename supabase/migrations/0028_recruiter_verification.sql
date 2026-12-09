-- 0028_recruiter_verification.sql
--
-- Talangpoolen visar namn, kompetenser, erfarenhet och AI-sammanfattning för jobbsökare
-- som valt att synas. Rekryterarkonton kontrolleras inte vid registrering, så under betan
-- får bara manuellt godkända rekryterare se poolen, skriva till personer där och bjuda in dem.
-- Rekryterare som en kandidat själv har sökt till påverkas inte.
--
-- recruiter_verified sätts bara av oss (service role eller SQL-editorn). Den finns inte i
-- kolumnrättigheterna för profiles (0024), så användare kan inte sätta den själva.

alter table public.profiles
  add column if not exists recruiter_verified boolean not null default false;

-- Samma funktion som i 0016, men grenen för talangpoolen kräver nu en godkänd rekryterare.
-- Tidigare kontrollerades inte ens att den som frågade var rekryterare i den grenen.
create or replace function public.recruiter_can_view_seeker(seeker uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select
    exists (
      select 1 from applications a
      join jobs j on j.id = a.job_id
      where a.seeker_id = seeker and j.recruiter_id = auth.uid()
    )
    or exists (
      select 1 from conversations c
      where c.seeker_id = seeker and c.recruiter_id = auth.uid()
    )
    or (
      exists (
        select 1 from cv_profiles cv
        where cv.seeker_id = seeker and cv.talent_pool_visible
      )
      and exists (
        select 1 from profiles p
        where p.id = auth.uid() and p.user_type = 'recruiter' and p.recruiter_verified
      )
    )
$$;

-- Godkänn en rekryterare (kör i SQL-editorn, byt e-postadressen):
--   update public.profiles set recruiter_verified = true
--   where id = (select id from auth.users where email = 'rekryterare@example.se');
