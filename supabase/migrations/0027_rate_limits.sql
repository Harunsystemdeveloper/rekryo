-- 0027_rate_limits.sql
--
-- Delad rate limiting. Den tidigare räknaren låg i serverns minne, men på Vercel har varje
-- instans sitt eget minne som nollställs ofta, så gränserna gällde i praktiken inte. Det
-- gjorde det möjligt att anropa demot och AI-routes i stort sett obegränsat.
--
-- Räknaren är ett fast tidsfönster per nyckel (t.ex. "demo:<ip>" eller "analyze-cv:<user>").
-- Bara servern (service role) anropar funktionen. Gamla rader rensas av cron-jobbet.

create table if not exists public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (key, window_start)
);

-- RLS utan policyer: inloggade och anonyma kommer inte åt tabellen alls
alter table public.rate_limits enable row level security;

create or replace function public.rate_limit_hit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  c integer;
begin
  insert into public.rate_limits (key, window_start, count)
  values (left(p_key, 200), w, 1)
  on conflict (key, window_start) do update set count = public.rate_limits.count + 1
  returning count into c;
  return c <= p_limit;
end;
$$;

revoke all on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;
