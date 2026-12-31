-- ════════════════════════════════════════════════════════════════════════════
-- Islamic Guide — Yapay Zeka Günlük Kullanım Sayacı
-- ────────────────────────────────────────────────────────────────────────────
-- "imam-robo" Edge Function'ı her soruda bu sayacı kullanır. Uygulamadaki günlük
-- hak cihazda tutulduğu için aşılabilir; asıl üst sınır burasıdır.
--
-- Tabloya ve fonksiyonlara YALNIZCA sunucu (service_role) erişir; kullanıcılar
-- kendi haklarını geri yükleyemez. Hesap silinince satırlar da silinir.
--
-- Bu SQL'i Supabase → SQL Editor'de bir kez çalıştırın (tekrarı zararsızdır).
-- ════════════════════════════════════════════════════════════════════════════

create table if not exists public.ai_usage (
  user_id uuid    not null references auth.users (id) on delete cascade,
  day     date    not null,
  used    integer not null default 0 check (used >= 0),
  primary key (user_id, day)
);

-- Politika yok: RLS açıkken istemciler hiçbir satıra erişemez.
alter table public.ai_usage enable row level security;
revoke all on table public.ai_usage from public, anon, authenticated;
grant select, insert, update, delete on table public.ai_usage to service_role;

-- Bir hak düşer; günlük sınır dolduysa false döner. Tek ifade olduğundan aynı
-- anda gelen istekler sınırı aşamaz.
create or replace function public.consume_ai_quota(p_user_id uuid, p_limit integer)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Europe/Istanbul')::date;
begin
  if p_limit < 1 then
    return false;
  end if;

  delete from public.ai_usage where user_id = p_user_id and day < today;

  insert into public.ai_usage as u (user_id, day, used)
  values (p_user_id, today, 1)
  on conflict (user_id, day) do update
    set used = u.used + 1
    where u.used < p_limit;

  return found;
end;
$$;

-- Yanıt üretilemediğinde düşülen hakkı geri verir.
create or replace function public.refund_ai_quota(p_user_id uuid)
returns void
language sql
set search_path = ''
as $$
  update public.ai_usage
     set used = used - 1
   where user_id = p_user_id
     and day = (now() at time zone 'Europe/Istanbul')::date
     and used > 0;
$$;

revoke all on function public.consume_ai_quota(uuid, integer) from public, anon, authenticated;
revoke all on function public.refund_ai_quota(uuid)           from public, anon, authenticated;
grant execute on function public.consume_ai_quota(uuid, integer) to service_role;
grant execute on function public.refund_ai_quota(uuid)           to service_role;
