-- 0029_jobs_require_verified_recruiter.sql
--
-- Vem som helst kan skapa ett rekryterarkonto. Utan kontroll kunde en falsk rekryterare
-- publicera en annons och samla in CV:n och telefonnummer från dem som söker. Talangpoolen
-- kräver redan en godkänd rekryterare (0028); nu gäller samma sak för att publicera annonser.
--
-- Annonser skapas och ändras både via API:t och direkt från webbläsaren, så kontrollen görs
-- här i databasen. En annons från en rekryterare som inte är godkänd sparas, men som pausad,
-- så att inget arbete går förlorat. Den kan publiceras när rekryteraren har godkänts.
-- Ansökningar till pausade annonser nekas redan av 0020.

create or replace function public.enforce_verified_recruiter_for_active_jobs()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'active' and not exists (
    select 1 from profiles p
    where p.id = new.recruiter_id and p.user_type = 'recruiter' and p.recruiter_verified
  ) then
    new.status := 'paused';
  end if;
  return new;
end;
$$;

drop trigger if exists jobs_require_verified_recruiter on public.jobs;
create trigger jobs_require_verified_recruiter
  before insert or update of status, recruiter_id on public.jobs
  for each row execute function public.enforce_verified_recruiter_for_active_jobs();

-- Annonser som redan är aktiva från rekryterare som inte är godkända pausas
update public.jobs j
set status = 'paused', updated_at = now()
where j.status = 'active'
  and not exists (
    select 1 from public.profiles p
    where p.id = j.recruiter_id and p.recruiter_verified
  );

-- Godkänn en rekryterare och publicera de annonser som pausades i väntan på godkännandet
-- (kör i SQL-editorn, byt e-postadressen):
--   update public.profiles set recruiter_verified = true
--   where id = (select id from auth.users where email = 'rekryterare@example.se');
--   update public.jobs set status = 'active', updated_at = now()
--   where status = 'paused'
--     and recruiter_id = (select id from auth.users where email = 'rekryterare@example.se');
