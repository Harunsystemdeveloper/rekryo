-- Håll isär AI:ns poäng och rekryterarens justering (GDPR art. 22, AI-förordningen art. 14).
--
-- När en rekryterare justerade poängen skrevs match_score över, och i gränssnittet såg den
-- justerade poängen ut som AI:ns. Kördes matchningen om efter att kandidaten ändrat sitt CV
-- skrev AI:n dessutom tyst över justeringen.
--
-- ai_match_score sparar AI:ns poäng när en människa har justerat den. Är kolumnen satt är
-- match_score rekryterarens poäng, och matchningen skriver inte över den. Är den null kommer
-- match_score från AI:n eller förfiltreringen, som tidigare.
--
-- Bara servern (service role) skriver kolumnen: sedan 0017 får inloggade användare bara
-- ändra status på ansökningar, och nya kolumner får ingen skrivbehörighet.

alter table public.applications
  add column if not exists ai_match_score integer check (ai_match_score between 0 and 100);

-- Befintliga justeringar: hämta AI:ns poäng från den senaste mänskliga ändringen i loggen
update public.applications a
set ai_match_score = (l.decision_data->>'original_ai_score')::integer
from (
  select distinct on (application_id) application_id, decision_data
  from public.ai_decision_logs
  where model_id = 'human' and decision_data ? 'original_ai_score'
  order by application_id, created_at asc
) l
where l.application_id = a.id
  and a.ai_match_score is null
  and (l.decision_data->>'original_ai_score') ~ '^\d+$';
