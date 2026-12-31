-- ════════════════════════════════════════════════════════════════════════════
-- Islamic Guide — Mevcut Tablolar için Row Level Security (RLS)
-- ────────────────────────────────────────────────────────────────────────────
-- ⚠️ ÖNCE KONTROL EDİN: Bu tablolarda RLS zaten doğru yapılandırılmışsa bu dosyayı
--    çalıştırmanıza gerek yoktur.
--
-- NOT: Tüm ifadeler to_regclass ile korunur; bir tablo bu projede yoksa o bölüm
-- güvenle ATLANIR ve hata vermez. İfadeler idempotenttir (varsa düşürüp yeniden
-- oluşturur).
--
-- Tasarım, uygulamanın gerçek erişim desenine göre yapılmıştır:
--  • prayer_requests: topluluk akışı HERKESE açık okunur; yalnızca sahibi yazar/siler.
--  • favorites / prayers_given / reports_given: yalnızca sahibi erişir.
-- ════════════════════════════════════════════════════════════════════════════

do $$
begin
  -- ── favorites: tamamen özel ─────────────────────────────────────────────────
  if to_regclass('public.favorites') is not null then
    execute 'alter table public.favorites enable row level security';
    execute 'drop policy if exists "fav_select" on public.favorites';
    execute 'drop policy if exists "fav_modify" on public.favorites';
    execute 'create policy "fav_select" on public.favorites for select using (auth.uid() = user_id)';
    execute 'create policy "fav_modify" on public.favorites for all using (auth.uid() = user_id) with check (auth.uid() = user_id)';
  end if;

  -- ── prayer_requests: herkes okur, sahibi yazar/günceller/siler ───────────────
  if to_regclass('public.prayer_requests') is not null then
    execute 'alter table public.prayer_requests enable row level security';
    execute 'drop policy if exists "pr_select" on public.prayer_requests';
    execute 'drop policy if exists "pr_insert" on public.prayer_requests';
    execute 'drop policy if exists "pr_update" on public.prayer_requests';
    execute 'drop policy if exists "pr_delete" on public.prayer_requests';
    execute 'create policy "pr_select" on public.prayer_requests for select using (true)';
    execute 'create policy "pr_insert" on public.prayer_requests for insert with check (auth.uid() = user_id)';
    execute 'create policy "pr_update" on public.prayer_requests for update using (auth.uid() = user_id) with check (auth.uid() = user_id)';
    execute 'create policy "pr_delete" on public.prayer_requests for delete using (auth.uid() = user_id)';
  end if;

  -- ── prayers_given: yalnızca sahibi ──────────────────────────────────────────
  -- (prayer_count artışı sunucu tarafı trigger ile yapılır; trigger RLS'i baypas eder.)
  if to_regclass('public.prayers_given') is not null then
    execute 'alter table public.prayers_given enable row level security';
    execute 'drop policy if exists "pg_select" on public.prayers_given';
    execute 'drop policy if exists "pg_insert" on public.prayers_given';
    execute 'create policy "pg_select" on public.prayers_given for select using (auth.uid() = user_id)';
    execute 'create policy "pg_insert" on public.prayers_given for insert with check (auth.uid() = user_id)';
  end if;

  -- ── reports_given: yalnızca sahibi ──────────────────────────────────────────
  if to_regclass('public.reports_given') is not null then
    execute 'alter table public.reports_given enable row level security';
    execute 'drop policy if exists "rg_select" on public.reports_given';
    execute 'drop policy if exists "rg_insert" on public.reports_given';
    execute 'create policy "rg_select" on public.reports_given for select using (auth.uid() = user_id)';
    execute 'create policy "rg_insert" on public.reports_given for insert with check (auth.uid() = user_id)';
  end if;
end $$;
