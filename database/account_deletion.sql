-- ════════════════════════════════════════════════════════════════════════════
-- Islamic Guide — Hesap Silme (Account Deletion)
-- ────────────────────────────────────────────────────────────────────────────
-- Google Play, hesap oluşturan uygulamalarda UYGULAMA İÇİ hesap silme zorunlu kılar.
-- İstemci kendi auth kullanıcısını doğrudan silemez (admin yetkisi gerekir); bu
-- nedenle `security definer` bir RPC fonksiyonu kullanıyoruz. Fonksiyon yalnızca
-- çağıran kullanıcının (auth.uid()) kendi verisini ve hesabını siler.
--
-- NOT: Dinamik SQL (EXECUTE) + to_regclass kullanır; böylece bazı tablolar bu
-- projede yoksa fonksiyon oluşturma HATA VERMEZ ve çalışırken olmayan tabloları
-- güvenle atlar.
--
-- Bu SQL'i Supabase → SQL Editor'de bir kez çalıştırın.
-- Uygulama tarafı çağrı: supabase.rpc("delete_user_account")
-- ════════════════════════════════════════════════════════════════════════════

create or replace function public.delete_user_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  tbl text;
  user_tables text[] := array[
    'favorites', 'prayer_requests', 'prayers_given', 'reports_given',
    'worship_history', 'notes', 'reminders', 'user_progress'
  ];
begin
  if uid is null then
    raise exception 'Oturum bulunamadı (not authenticated)';
  end if;

  -- Var olan tablolardan kullanıcının verisini sil (yoksa atla).
  foreach tbl in array user_tables loop
    if to_regclass('public.' || tbl) is not null then
      execute format('delete from public.%I where user_id = $1', tbl) using uid;
    end if;
  end loop;

  -- Son olarak auth kullanıcısını sil → oturum geçersizleşir.
  delete from auth.users where id = uid;
end;
$$;

-- Yalnızca giriş yapmış (authenticated) kullanıcılar çağırabilsin.
revoke all     on function public.delete_user_account() from public, anon;
grant  execute on function public.delete_user_account() to authenticated;
