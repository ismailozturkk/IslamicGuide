-- ════════════════════════════════════════════════════════════════════════════
-- Islamic Guide — Yanlış Veritabanına Uygulanan Değişiklikleri Geri Alma
-- ────────────────────────────────────────────────────────────────────────────
-- ⚠️ DİKKAT: Bu script tablo SİLER. Çalıştırmadan önce MUTLAKA aşağıdaki kontrolü
--    yapın. Eğer "yanlış proje" başka bir gerçek projenizse ve bu tablolarda VERİ
--    varsa, silmek o verileri kalıcı olarak yok eder.
--
-- 1) Önce satır sayılarını kontrol edin (hiçbir şey silmez):
--    do $$
--    declare t text; n bigint;
--    begin
--      foreach t in array array['worship_history','notes','reminders','user_progress'] loop
--        if to_regclass('public.'||t) is not null then
--          execute format('select count(*) from public.%I', t) into n;
--          raise notice '% : % satır', t, n;
--        else
--          raise notice '% : (tablo yok)', t;
--        end if;
--      end loop;
--    end $$;
--
-- 2) Hepsi "0 satır" ise aşağıdakileri çalıştırın. Herhangi birinde veri varsa,
--    o tablonun DROP satırını SİLİN ve çalıştırmayın.
-- ════════════════════════════════════════════════════════════════════════════

-- Fonksiyonu kaldır (her durumda güvenli — bu fonksiyonu kurulum script'i oluşturdu).
drop function if exists public.delete_user_account();

-- ⚠️ Tablolar: yalnızca BOŞ ve bu projeye ait DEĞİLse silin.
drop table if exists public.worship_history cascade;
drop table if exists public.notes           cascade;
drop table if exists public.reminders       cascade;
drop table if exists public.user_progress   cascade;
