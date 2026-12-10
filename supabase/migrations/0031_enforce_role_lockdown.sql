-- KRITISK: säkerställ att användare inte kan byta roll eller godkänna sig själva.
--
-- Behörighetstesterna 2026-12-10 (tests/security/access-control.test.mjs) visade att
-- skydden i 0024 inte gällde i produktionsdatabasen: en inloggad jobbsökare kunde via
-- Supabase REST-API:t sätta user_type = 'recruiter' och recruiter_verified = true på sin
-- egen profil, och därefter se talangpoolen och bjuda in kandidater. Jobbsökare kunde också
-- skapa annonser och kandidatanteckningar direkt i databasen. Andra migrationer (0016–0023)
-- gällde, så 0024 har sannolikt aldrig körts. Ingen riktig användare hade utnyttjat det:
-- databasen innehöll vid testet en jobbsökare och inga rekryterare.
--
-- Den här migrationen
--   1) kör om 0024 (den är idempotent), och
--   2) lägger en trigger på profiles som stoppar ändringar av user_type och
--      recruiter_verified från inloggade användare, oavsett hur kolumnbehörigheterna står.
--      Triggern är ett andra skydd om behörigheterna någon gång återställs, till exempel av
--      att schema.sql körs om.
-- Servern (service role) och SQL-editorn kan fortfarande ändra rollen och godkänna
-- rekryterare.
--
-- Kontrollera efteråt med frågorna längst ner. Alla ska ge false respektive en rad.

-- 1) Samma som 0024
revoke update on profiles from anon, authenticated;
grant update (full_name, headline, location, bio, website, avatar_url, onboarding_complete, updated_at)
  on profiles to authenticated;
revoke insert on profiles from anon, authenticated;

drop policy if exists "Only recruiters can create jobs" on jobs;
create policy "Only recruiters can create jobs"
  on jobs as restrictive for insert
  to authenticated
  with check (public.current_user_type() = 'recruiter');

drop policy if exists "Notes only about connected candidates" on candidate_notes;
create policy "Notes only about connected candidates"
  on candidate_notes as restrictive for insert
  to authenticated
  with check (
    public.current_user_type() = 'recruiter'
    and public.recruiter_can_view_seeker(seeker_id)
  );

-- 2) Andra skyddet
create or replace function public.protect_profile_role_columns()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if (new.user_type is distinct from old.user_type or new.recruiter_verified is distinct from old.recruiter_verified)
     and coalesce(auth.role(), '') in ('authenticated', 'anon') then
    raise exception 'Roll och godkännande kan bara ändras av Rekryo' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_role_columns on profiles;
create trigger profiles_protect_role_columns
  before update on profiles
  for each row execute function public.protect_profile_role_columns();

-- Kontroll (kör separat efter migrationen):
--   select has_column_privilege('authenticated', 'public.profiles', 'user_type', 'UPDATE');          -- false
--   select has_column_privilege('authenticated', 'public.profiles', 'recruiter_verified', 'UPDATE'); -- false
--   select policyname from pg_policies where policyname in
--     ('Only recruiters can create jobs', 'Notes only about connected candidates');                   -- två rader
--   select tgname from pg_trigger where tgname = 'profiles_protect_role_columns';                     -- en rad
