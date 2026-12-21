-- =============================================================================
-- Café René — core schema
-- Tables, constraints, indexes and updated_at triggers.
-- Security (RLS, grants) lives in 20261220000003_security.sql
-- Booking logic lives in 20261220000002_booking.sql
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Supported locales. Kept as a domain so every translation table shares it.
create domain public.locale_code as text
  check (value in ('es', 'en', 'de', 'fr'));

-- -----------------------------------------------------------------------------
-- Administrators
-- -----------------------------------------------------------------------------

create table public.admin_users (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  role         text not null default 'staff' check (role in ('owner', 'staff')),
  display_name text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create trigger admin_users_updated_at before update on public.admin_users
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Menu: categories and products
-- -----------------------------------------------------------------------------

create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

create table public.category_translations (
  category_id uuid not null references public.categories (id) on delete cascade,
  locale      public.locale_code not null,
  name        text not null check (char_length(name) between 1 and 120),
  description text check (char_length(description) <= 600),
  updated_at  timestamptz not null default now(),
  primary key (category_id, locale)
);

create trigger category_translations_updated_at before update on public.category_translations
  for each row execute function public.set_updated_at();

create table public.products (
  id          uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete restrict,
  -- Price in euro cents. NULL means "price pending" and is never shown publicly as 0.
  price_cents integer check (price_cents is null or price_cents between 0 and 100000),
  image_path  text check (char_length(image_path) <= 500),
  allergens   text[] not null default '{}'
    check (allergens <@ array[
      'gluten','crustaceans','eggs','fish','peanuts','soy','milk','nuts',
      'celery','mustard','sesame','sulphites','lupin','molluscs'
    ]::text[]),
  is_available boolean not null default true,  -- temporarily sold out when false
  is_featured  boolean not null default false,
  is_published boolean not null default true,  -- hidden from the public site when false
  is_demo      boolean not null default false, -- demo content, never for production
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index products_category_idx on public.products (category_id, sort_order);
create index products_featured_idx on public.products (is_featured) where is_featured and is_published;

create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

create table public.product_translations (
  product_id  uuid not null references public.products (id) on delete cascade,
  locale      public.locale_code not null,
  name        text not null check (char_length(name) between 1 and 160),
  description text check (char_length(description) <= 1000),
  updated_at  timestamptz not null default now(),
  primary key (product_id, locale)
);

create trigger product_translations_updated_at before update on public.product_translations
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Promotions
-- -----------------------------------------------------------------------------

create table public.promotions (
  id          uuid primary key default gen_random_uuid(),
  image_path  text check (char_length(image_path) <= 500),
  starts_on   date,
  ends_on     date,
  is_active   boolean not null default false,
  is_featured boolean not null default false, -- shown in the home page highlight
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint promotions_dates_check check (ends_on is null or starts_on is null or ends_on >= starts_on)
);

create index promotions_active_idx on public.promotions (is_active, starts_on, ends_on);

create trigger promotions_updated_at before update on public.promotions
  for each row execute function public.set_updated_at();

create table public.promotion_translations (
  promotion_id uuid not null references public.promotions (id) on delete cascade,
  locale       public.locale_code not null,
  title        text not null check (char_length(title) between 1 and 160),
  description  text check (char_length(description) <= 1500),
  updated_at   timestamptz not null default now(),
  primary key (promotion_id, locale)
);

create trigger promotion_translations_updated_at before update on public.promotion_translations
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- FAQ
-- -----------------------------------------------------------------------------

create table public.faqs (
  id         uuid primary key default gen_random_uuid(),
  topic      text not null default 'general'
    check (topic in ('general', 'reservations', 'menu', 'hours', 'location')),
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger faqs_updated_at before update on public.faqs
  for each row execute function public.set_updated_at();

create table public.faq_translations (
  faq_id     uuid not null references public.faqs (id) on delete cascade,
  locale     public.locale_code not null,
  question   text not null check (char_length(question) between 1 and 300),
  answer     text not null check (char_length(answer) between 1 and 3000),
  updated_at timestamptz not null default now(),
  primary key (faq_id, locale)
);

create trigger faq_translations_updated_at before update on public.faq_translations
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Editable site content (texts per locale). Missing keys fall back to the
-- default texts bundled with the code (src/messages/*.json).
-- -----------------------------------------------------------------------------

create table public.content_blocks (
  key        text not null check (key ~ '^[A-Za-z0-9_.]+$' and char_length(key) <= 120),
  locale     public.locale_code not null,
  value      text not null check (char_length(value) <= 8000),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  primary key (key, locale)
);

create trigger content_blocks_updated_at before update on public.content_blocks
  for each row execute function public.set_updated_at();

-- Editable images for fixed slots of the site (hero, sections...).
create table public.site_images (
  slot       text primary key check (slot ~ '^[a-z0-9_.]+$'),
  image_path text not null check (char_length(image_path) <= 500),
  updated_at timestamptz not null default now()
);

create trigger site_images_updated_at before update on public.site_images
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Gallery
-- -----------------------------------------------------------------------------

create table public.gallery_images (
  id         uuid primary key default gen_random_uuid(),
  image_path text not null check (char_length(image_path) <= 500),
  category   text not null
    check (category in ('interior', 'terrace', 'products', 'drinks', 'breakfast', 'brunch')),
  width      integer check (width > 0),
  height     integer check (height > 0),
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index gallery_images_category_idx on public.gallery_images (category, sort_order);

create trigger gallery_images_updated_at before update on public.gallery_images
  for each row execute function public.set_updated_at();

create table public.gallery_image_translations (
  image_id   uuid not null references public.gallery_images (id) on delete cascade,
  locale     public.locale_code not null,
  alt        text not null check (char_length(alt) between 1 and 300),
  primary key (image_id, locale)
);

-- -----------------------------------------------------------------------------
-- Reviews: only real, verifiable reviews (copied from Google or another public
-- source). A source URL is mandatory so anyone can verify them.
-- -----------------------------------------------------------------------------

create table public.reviews (
  id           uuid primary key default gen_random_uuid(),
  author_name  text not null check (char_length(author_name) between 1 and 120),
  rating       smallint not null check (rating between 1 and 5),
  body         text not null check (char_length(body) between 1 and 2000),
  locale       public.locale_code,
  source       text not null default 'google' check (source in ('google', 'tripadvisor', 'other')),
  source_url   text not null check (source_url ~ '^https://'),
  review_date  date,
  is_published boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create trigger reviews_updated_at before update on public.reviews
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Business information (single row). NULL = pending, never invented.
-- -----------------------------------------------------------------------------

create table public.business_settings (
  id                smallint primary key default 1 check (id = 1),
  name              text not null default 'Café René',
  legal_name        text,
  tax_id            text,
  address_line      text,
  postal_code       text check (postal_code is null or postal_code ~ '^[0-9]{5}$'),
  city              text not null default 'Burgos',
  region            text default 'Castilla y León',
  country_code      text not null default 'ES',
  latitude          numeric(9, 6) check (latitude is null or latitude between -90 and 90),
  longitude         numeric(9, 6) check (longitude is null or longitude between -180 and 180),
  phone             text check (phone is null or phone ~ '^\+?[0-9 ]{6,20}$'),
  whatsapp          text check (whatsapp is null or whatsapp ~ '^\+?[0-9 ]{6,20}$'),
  email             text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  instagram_url     text check (instagram_url is null or instagram_url ~ '^https://(www\.)?instagram\.com/'),
  google_maps_url   text check (google_maps_url is null or google_maps_url ~ '^https://'),
  google_review_url text check (google_review_url is null or google_review_url ~ '^https://'),
  price_range       text check (price_range is null or price_range in ('€', '€€', '€€€')),
  updated_at        timestamptz not null default now()
);

create trigger business_settings_updated_at before update on public.business_settings
  for each row execute function public.set_updated_at();

-- Public opening hours (what is displayed and used for structured data).
-- Several ranges per weekday are allowed (e.g. split shifts).
create table public.opening_hours (
  id         uuid primary key default gen_random_uuid(),
  weekday    smallint not null check (weekday between 1 and 7), -- ISO: 1 = Monday
  opens_at   time not null,
  closes_at  time not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint opening_hours_range_check check (closes_at > opens_at)
);

create index opening_hours_weekday_idx on public.opening_hours (weekday, opens_at);

create trigger opening_hours_updated_at before update on public.opening_hours
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Booking configuration
-- -----------------------------------------------------------------------------

create table public.booking_settings (
  id                        smallint primary key default 1 check (id = 1),
  -- Reservations stay disabled until the owner configures shifts and capacity.
  is_enabled                boolean not null default false,
  auto_confirm              boolean not null default false,
  -- Duration a table is held. NULL until the owner decides.
  duration_minutes          integer check (duration_minutes is null or duration_minutes between 15 and 480),
  min_party_size            integer not null default 1 check (min_party_size >= 1),
  max_party_size            integer check (max_party_size is null or max_party_size >= 1),
  min_advance_minutes       integer not null default 60 check (min_advance_minutes between 0 and 10080),
  max_advance_days          integer not null default 60 check (max_advance_days between 1 and 365),
  -- Customers can cancel/modify online until this many minutes before the booking.
  cancellation_cutoff_minutes integer not null default 120 check (cancellation_cutoff_minutes between 0 and 10080),
  reminder_hours_before     integer not null default 24 check (reminder_hours_before between 1 and 168),
  owner_notification_email  text check (owner_notification_email is null or owner_notification_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  owner_notification_whatsapp text check (owner_notification_whatsapp is null or owner_notification_whatsapp ~ '^\+?[0-9 ]{6,20}$'),
  notify_owner_email        boolean not null default true,
  notify_owner_whatsapp     boolean not null default false,
  notify_customer_email     boolean not null default true,
  notify_customer_whatsapp  boolean not null default false,
  send_reminders            boolean not null default true,
  updated_at                timestamptz not null default now(),
  constraint booking_party_range_check check (max_party_size is null or max_party_size >= min_party_size)
);

create trigger booking_settings_updated_at before update on public.booking_settings
  for each row execute function public.set_updated_at();

-- Bookable shifts. A guest can arrive between starts_at and last_arrival_at,
-- every slot_interval_minutes. capacity = max guests seated at the same time.
create table public.service_shifts (
  id                    uuid primary key default gen_random_uuid(),
  name                  text not null check (char_length(name) between 1 and 60),
  weekday               smallint not null check (weekday between 1 and 7),
  starts_at             time not null,
  last_arrival_at       time not null,
  slot_interval_minutes integer not null default 30 check (slot_interval_minutes in (15, 20, 30, 45, 60, 90, 120)),
  capacity              integer not null check (capacity between 1 and 1000),
  is_active             boolean not null default true,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  constraint service_shifts_range_check check (last_arrival_at >= starts_at)
);

create index service_shifts_weekday_idx on public.service_shifts (weekday, starts_at) where is_active;

create trigger service_shifts_updated_at before update on public.service_shifts
  for each row execute function public.set_updated_at();

-- Whole-day closures: holidays, vacations, exceptions.
create table public.closed_dates (
  id         uuid primary key default gen_random_uuid(),
  date       date not null unique,
  reason     text check (char_length(reason) <= 200),
  created_at timestamptz not null default now()
);

-- Partial blocks: a time range on a specific date (private event, maintenance...).
create table public.slot_blocks (
  id         uuid primary key default gen_random_uuid(),
  date       date not null,
  starts_at  time not null,
  ends_at    time not null,
  reason     text check (char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  constraint slot_blocks_range_check check (ends_at > starts_at)
);

create index slot_blocks_date_idx on public.slot_blocks (date);

-- -----------------------------------------------------------------------------
-- Reservations
-- -----------------------------------------------------------------------------

create type public.reservation_status as enum ('pending', 'confirmed', 'rejected', 'cancelled');

create table public.reservations (
  id                 uuid primary key default gen_random_uuid(),
  code               text not null unique,
  reservation_date   date not null,
  start_time         time not null,
  end_time           time not null,
  party_size         integer not null check (party_size between 1 and 1000),
  customer_name      text not null check (char_length(customer_name) between 2 and 120),
  customer_email     text not null check (customer_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(customer_email) <= 254),
  customer_phone     text not null check (customer_phone ~ '^\+?[0-9]{6,15}$'),
  notes              text check (char_length(notes) <= 500),
  locale             public.locale_code not null default 'es',
  status             public.reservation_status not null default 'pending',
  source             text not null default 'web' check (source in ('web', 'admin')),
  shift_id           uuid references public.service_shifts (id) on delete set null,
  -- Only the SHA-256 hash of the management token is stored.
  manage_token_hash  bytea not null unique,
  -- Token encrypted with BOOKING_TOKEN_KEY (server env), so later emails can
  -- include the management link. The database alone cannot decrypt it.
  manage_token_ciphertext text,
  -- Client generated key: a retried request (network error) returns the same reservation.
  idempotency_key    uuid unique,
  privacy_accepted_at timestamptz not null,
  ip_hash            text,
  confirmed_at       timestamptz,
  cancelled_at       timestamptz,
  cancelled_by       text check (cancelled_by in ('customer', 'admin')),
  reminder_sent_at   timestamptz,
  admin_notes        text check (char_length(admin_notes) <= 1000),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint reservations_time_check check (end_time > start_time)
);

create index reservations_date_idx on public.reservations (reservation_date, start_time);
create index reservations_status_idx on public.reservations (status, reservation_date);
create index reservations_email_idx on public.reservations (lower(customer_email), reservation_date);
create index reservations_phone_idx on public.reservations (customer_phone, reservation_date);
-- Hard guarantee against exact duplicates (same person, same date and time).
create unique index reservations_no_exact_duplicate
  on public.reservations (lower(customer_email), reservation_date, start_time)
  where status in ('pending', 'confirmed');

create trigger reservations_updated_at before update on public.reservations
  for each row execute function public.set_updated_at();

create table public.reservation_events (
  id             bigint generated always as identity primary key,
  reservation_id uuid not null references public.reservations (id) on delete cascade,
  event          text not null check (event in ('created', 'confirmed', 'rejected', 'cancelled', 'modified', 'reminder_sent')),
  actor          text not null check (actor in ('customer', 'admin', 'system')),
  actor_user_id  uuid references auth.users (id) on delete set null,
  details        jsonb not null default '{}',
  created_at     timestamptz not null default now()
);

create index reservation_events_reservation_idx on public.reservation_events (reservation_id, created_at);

-- Every notification attempt is logged with its real result.
create table public.notification_log (
  id                  bigint generated always as identity primary key,
  reservation_id      uuid references public.reservations (id) on delete cascade,
  channel             text not null check (channel in ('email', 'whatsapp')),
  recipient_type      text not null check (recipient_type in ('customer', 'owner')),
  kind                text not null check (kind in ('created', 'confirmed', 'rejected', 'cancelled', 'modified', 'reminder')),
  status              text not null check (status in ('sent', 'failed', 'skipped')),
  provider_message_id text,
  error               text,
  created_at          timestamptz not null default now()
);

create index notification_log_reservation_idx on public.notification_log (reservation_id, created_at);

-- Fixed-window rate limiting counters (used only by server code).
create table public.rate_limits (
  key          text not null,
  window_start timestamptz not null,
  count        integer not null default 0,
  primary key (key, window_start)
);
