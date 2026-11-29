-- =========================================================================
-- IZMIR Digital QR Menu — Полная схема базы данных Supabase (PostgreSQL)
-- Таблицы: restaurant_settings, categories, dishes, analytics_events
-- Storage: публичный бакет dish-images + политики RLS
-- =========================================================================

create extension if not exists "pgcrypto";

-- -------------------------------------------------------------------------
-- 1. Настройки заведения (одна запись профиля 'default')
-- -------------------------------------------------------------------------
create table if not exists public.restaurant_settings (
  id text primary key default 'default',
  name text not null default 'IZMIR',
  tagline_ru text not null default 'Сеть кафе и ресторанов · Жемчужина Эгейского моря',
  tagline_kz text not null default 'Кафе мен мейрамханалар желісі · Эгей теңізінің інжу-маржаны',
  tagline_en text not null default 'Cafe & Restaurant Chain · Pearl of the Aegean',
  legend_ru text not null default '',
  legend_kz text not null default '',
  legend_en text not null default '',
  service_percent integer not null default 10 check (service_percent >= 0 and service_percent <= 30),
  halal_cert_number text not null default 'QMDB HALAL · halaldamu.kz',
  wifi_ssid text not null default 'IZMIR_GUEST',
  wifi_password text not null default 'izmir2026',
  twogis_url text not null default 'https://2gis.kz/search/IZMIR',
  whatsapp_phone text not null default '77001234567',
  instagram_url text not null default 'https://www.instagram.com/izmir_cafe_astana?gwpx=MW50bml0ZG1xZ2g3',
  profile_content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Безопасное добавление profile_content для редактирования всех текстов профиля заведения
alter table public.restaurant_settings add column if not exists profile_content jsonb not null default '{}'::jsonb;

-- -------------------------------------------------------------------------
-- 2. Категории меню
-- -------------------------------------------------------------------------
create table if not exists public.categories (
  id text primary key,
  slug text unique not null,
  section_slug text not null,
  title_ru text not null,
  title_kz text not null,
  title_en text not null,
  sort_order integer not null default 0,
  is_visible boolean not null default true
);

create index if not exists idx_categories_sort on public.categories (sort_order asc);

-- -------------------------------------------------------------------------
-- 3. Позиции меню (блюда, острота и стоп-лист)
-- -------------------------------------------------------------------------
create table if not exists public.dishes (
  id text primary key,
  category_id text not null references public.categories(id) on delete cascade,
  title_ru text not null,
  title_kz text not null,
  title_en text not null,
  description_ru text not null default '',
  description_kz text not null default '',
  description_en text not null default '',
  price integer not null default 0 check (price >= 0),
  variants jsonb not null default '[]'::jsonb,
  addons jsonb not null default '[]'::jsonb,
  image_url text not null default '',
  is_spicy boolean not null default false,
  tags text[] not null default '{}',
  calories integer,
  protein numeric(5,1),
  fat numeric(5,1),
  carbs numeric(5,1),
  is_available boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

-- Безопасное добавление колонки is_spicy, если таблица dishes уже была создана ранее
alter table public.dishes add column if not exists is_spicy boolean not null default false;
update public.dishes set is_spicy = true where 'spicy' = any(tags) and is_spicy = false;

create index if not exists idx_dishes_category_sort on public.dishes (category_id, sort_order asc);
create index if not exists idx_dishes_available on public.dishes (is_available);

-- -------------------------------------------------------------------------
-- 4. Анонимная телеметрия спроса и аналитика зала
-- -------------------------------------------------------------------------
create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (event_type in ('menu_open', 'dish_view', 'lang_switch', 'notepad_add')),
  dish_id text check (dish_id is null or char_length(dish_id) <= 80),
  language text not null default 'ru' check (language in ('ru', 'kz', 'en')),
  table_number text check (table_number is null or char_length(table_number) <= 20),
  hour_of_day smallint not null check (hour_of_day >= 0 and hour_of_day <= 23),
  created_at timestamptz not null default now()
);

-- Ограничения длины для уже существующей таблицы analytics_events (защита от спам-нагрузки)
alter table public.analytics_events drop constraint if exists analytics_dish_id_len;
alter table public.analytics_events add constraint analytics_dish_id_len check (dish_id is null or char_length(dish_id) <= 80);
alter table public.analytics_events drop constraint if exists analytics_table_len;
alter table public.analytics_events add constraint analytics_table_len check (table_number is null or char_length(table_number) <= 20);

create index if not exists idx_analytics_created_at on public.analytics_events (created_at desc);
create index if not exists idx_analytics_event_type on public.analytics_events (event_type, created_at desc);
create index if not exists idx_analytics_dish_id on public.analytics_events (dish_id) where dish_id is not null;

-- -------------------------------------------------------------------------
-- 5. Row Level Security (RLS)
-- -------------------------------------------------------------------------
alter table public.restaurant_settings enable row level security;
alter table public.categories enable row level security;
alter table public.dishes enable row level security;
alter table public.analytics_events enable row level security;

drop policy if exists "Public read restaurant_settings" on public.restaurant_settings;
create policy "Public read restaurant_settings"
  on public.restaurant_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated write restaurant_settings" on public.restaurant_settings;
create policy "Authenticated write restaurant_settings"
  on public.restaurant_settings for all
  to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Public read categories" on public.categories;
create policy "Public read categories"
  on public.categories for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated write categories" on public.categories;
create policy "Authenticated write categories"
  on public.categories for all
  to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Public read dishes" on public.dishes;
create policy "Public read dishes"
  on public.dishes for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated write dishes" on public.dishes;
create policy "Authenticated write dishes"
  on public.dishes for all
  to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Public insert analytics_events" on public.analytics_events;
create policy "Public insert analytics_events"
  on public.analytics_events for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Authenticated select analytics_events" on public.analytics_events;
create policy "Authenticated select analytics_events"
  on public.analytics_events for select
  to authenticated
  using (auth.role() = 'authenticated');

drop policy if exists "Authenticated delete analytics_events" on public.analytics_events;
create policy "Authenticated delete analytics_events"
  on public.analytics_events for delete
  to authenticated
  using (auth.role() = 'authenticated');

-- -------------------------------------------------------------------------
-- 6. Supabase Storage: публичный бакет dish-images
-- -------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'dish-images',
  'dish-images',
  true,
  5242880,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update set public = true;

drop policy if exists "Public read dish-images" on storage.objects;
create policy "Public read dish-images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'dish-images');

drop policy if exists "Authenticated upload dish-images" on storage.objects;
create policy "Authenticated upload dish-images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'dish-images' and auth.role() = 'authenticated');

drop policy if exists "Authenticated update dish-images" on storage.objects;
create policy "Authenticated update dish-images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'dish-images' and auth.role() = 'authenticated')
  with check (bucket_id = 'dish-images' and auth.role() = 'authenticated');

drop policy if exists "Authenticated delete dish-images" on storage.objects;
create policy "Authenticated delete dish-images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'dish-images' and auth.role() = 'authenticated');
