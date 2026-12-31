-- ════════════════════════════════════════════════════════════════════════════
-- Islamic Guide — Bulut Senkron Şeması
-- ────────────────────────────────────────────────────────────────────────────
-- Bu SQL'i Supabase → SQL Editor'de bir kez çalıştırın. Mevcut `favorites`,
-- `prayer_requests`, `prayers_given`, `reports_given` tablolarına DOKUNMAZ; yalnızca
-- şimdiye dek sadece cihazda (AsyncStorage) tutulan kullanıcı verileri için
-- yeni tablolar + RLS ekler.
--
-- Senkron stratejisi (uygulama tarafı): offline-first "replace-all".
--   - Yedekleme: kullanıcının satırları silinir, mevcut yerel durum yeniden yazılır.
--   - Geri yükleme: yerel boşsa buluttan çekilir (yereldeki veri ASLA ezilmez).
-- ════════════════════════════════════════════════════════════════════════════

-- ── 1) Namaz takibi geçmişi ─────────────────────────────────────────────────
-- Yerel karşılığı: AsyncStorage "worship_history_<userId>" = { "YYYY-MM-DD": number[] }
create table if not exists public.worship_history (
  user_id    uuid        not null references auth.users (id) on delete cascade,
  date       text        not null,                 -- "YYYY-MM-DD"
  prayers    jsonb       not null default '[]'::jsonb,  -- kılınan vakit id'leri: [0..4]
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

-- ── 2) Notlar & Yapılacaklar ────────────────────────────────────────────────
-- Yerel karşılığı: AsyncStorage "@islamic_guide_notes_<userId>" = Note[]
create table if not exists public.notes (
  id         text        not null,                 -- istemci üretimi id
  user_id    uuid        not null references auth.users (id) on delete cascade,
  data       jsonb       not null,                 -- Note nesnesinin tamamı
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ── 3) Hatırlatıcılar ───────────────────────────────────────────────────────
-- Yerel karşılığı: AsyncStorage "@reminders_<userId>" = Reminder[]
create table if not exists public.reminders (
  id         text        not null,
  user_id    uuid        not null references auth.users (id) on delete cascade,
  data       jsonb       not null,                 -- Reminder nesnesinin tamamı
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ── 4) İlerleme (Tesbih + ElifBa) ───────────────────────────────────────────
-- Yerel karşılığı: "tesbih_total_history" + "elifba_learned_letters" /
-- "elifba_completed_lessons" / "elifba_quiz_highscore" (kullanıcı başına tek satır)
create table if not exists public.user_progress (
  user_id    uuid        primary key references auth.users (id) on delete cascade,
  tesbih     jsonb       not null default '{}'::jsonb,  -- { "YYYY-MM-DD": { tesbihId: count } }
  elifba     jsonb       not null default '{}'::jsonb,  -- { learned:[], lessons:[], highscore:0 }
  updated_at timestamptz not null default now()
);

-- ════════════════════════════════════════════════════════════════════════════
-- Row Level Security — her kullanıcı yalnızca kendi satırlarını görür/yazar.
-- ════════════════════════════════════════════════════════════════════════════
alter table public.worship_history enable row level security;
alter table public.notes           enable row level security;
alter table public.reminders       enable row level security;
alter table public.user_progress   enable row level security;

-- worship_history
drop policy if exists "wh_select" on public.worship_history;
drop policy if exists "wh_modify" on public.worship_history;
create policy "wh_select" on public.worship_history
  for select using (auth.uid() = user_id);
create policy "wh_modify" on public.worship_history
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- notes
drop policy if exists "notes_select" on public.notes;
drop policy if exists "notes_modify" on public.notes;
create policy "notes_select" on public.notes
  for select using (auth.uid() = user_id);
create policy "notes_modify" on public.notes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- reminders
drop policy if exists "rem_select" on public.reminders;
drop policy if exists "rem_modify" on public.reminders;
create policy "rem_select" on public.reminders
  for select using (auth.uid() = user_id);
create policy "rem_modify" on public.reminders
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- user_progress
drop policy if exists "prog_select" on public.user_progress;
drop policy if exists "prog_modify" on public.user_progress;
create policy "prog_select" on public.user_progress
  for select using (auth.uid() = user_id);
create policy "prog_modify" on public.user_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ── İsteğe bağlı performans indeksleri ──────────────────────────────────────
create index if not exists idx_worship_history_user on public.worship_history (user_id);
create index if not exists idx_notes_user           on public.notes (user_id);
create index if not exists idx_reminders_user       on public.reminders (user_id);
