-- Previsioni "come l'ultima volta" del flusso di cassa che non arriveranno (bottoni "Non arriva" in Flusso).
-- 'schema|AAAA-MM' toglie un mese; 'schema|dopo:AAAA-MM-GG' le toglie finché non arriva un movimento nuovo.
alter table public.user_settings
  add column if not exists skipped_forecasts text[] not null default '{}';
