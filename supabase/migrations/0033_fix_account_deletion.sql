-- Rätta kontoradering för rekryterare som justerat AI-poäng (GDPR art. 17).
--
-- Behörighetstesterna 2026-12-10 visade att en rekryterare inte gick att radera när en rad i
-- ai_decision_logs pekade på rekryteraren (triggered_by_user_id, reviewed_by) och samtidigt på
-- rekryterarens annons och ansökan (job_id, application_id). Raderingen tar bort annonserna och
-- ansökningarna, och flera ON DELETE SET NULL träffar då samma rad i samma kommando. Postgres
-- avbryter det ("tuple to be updated was already modified"), och Supabase svarar
-- "Database error deleting user". Varje manuell poängjustering skapar en sådan rad, så varje
-- rekryterare som justerat en poäng kunde inte radera sitt konto.
--
-- Triggern nollställer referenserna innan användaren raderas, så att kaskaderna inte krockar.
-- Den körs vid alla raderingar: från Integritet & GDPR, från Supabase-panelen och från servern.
-- Loggraderna om kandidaten finns kvar så länge kandidaten finns, men utan koppling till den
-- raderade rekryteraren, på samma sätt som ON DELETE SET NULL redan var tänkt att fungera.

create or replace function public.prepare_user_deletion()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update ai_decision_logs set triggered_by_user_id = null where triggered_by_user_id = old.id;
  update ai_decision_logs set reviewed_by = null where reviewed_by = old.id;
  update ai_decision_logs set job_id = null, application_id = null
    where job_id in (select id from jobs where recruiter_id = old.id);

  if to_regclass('public.application_decision_log') is not null then
    update application_decision_log set actor_id = null where actor_id = old.id;
  end if;

  return old;
end;
$$;

drop trigger if exists before_user_deleted on auth.users;
create trigger before_user_deleted
  before delete on auth.users
  for each row execute function public.prepare_user_deletion();
