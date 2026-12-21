-- =============================================================================
-- Café René — security: Row Level Security, grants and storage policies
--
-- Model:
--   * anon / authenticated  -> read-only access to PUBLIC content.
--   * admins (admin_users)   -> full management through RLS policies.
--   * service_role (server)  -> booking engine functions only.
--   * Reservations and personal data are NEVER readable by anon.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Role helpers
-- -----------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()));
$$;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()) and a.role = 'owner');
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.is_owner() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;
grant execute on function public.is_owner() to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Enable RLS everywhere
-- -----------------------------------------------------------------------------

alter table public.admin_users                enable row level security;
alter table public.categories                 enable row level security;
alter table public.category_translations      enable row level security;
alter table public.products                   enable row level security;
alter table public.product_translations       enable row level security;
alter table public.promotions                 enable row level security;
alter table public.promotion_translations     enable row level security;
alter table public.faqs                       enable row level security;
alter table public.faq_translations           enable row level security;
alter table public.content_blocks             enable row level security;
alter table public.site_images                enable row level security;
alter table public.gallery_images             enable row level security;
alter table public.gallery_image_translations enable row level security;
alter table public.reviews                    enable row level security;
alter table public.business_settings          enable row level security;
alter table public.opening_hours              enable row level security;
alter table public.booking_settings           enable row level security;
alter table public.service_shifts             enable row level security;
alter table public.closed_dates               enable row level security;
alter table public.slot_blocks                enable row level security;
alter table public.reservations               enable row level security;
alter table public.reservation_events         enable row level security;
alter table public.notification_log           enable row level security;
alter table public.rate_limits                enable row level security;

-- -----------------------------------------------------------------------------
-- Explicit grants (do not rely on platform defaults)
-- -----------------------------------------------------------------------------

revoke all on all tables in schema public from anon, authenticated;

grant select on
  public.categories, public.category_translations,
  public.products, public.product_translations,
  public.promotions, public.promotion_translations,
  public.faqs, public.faq_translations,
  public.site_images,
  public.gallery_images, public.gallery_image_translations,
  public.reviews, public.business_settings, public.opening_hours
to anon, authenticated;

-- Edited texts: the public sees the text, not who edited it.
grant select (key, locale, value) on public.content_blocks to anon;

grant select, insert, update, delete on
  public.categories, public.category_translations,
  public.products, public.product_translations,
  public.promotions, public.promotion_translations,
  public.faqs, public.faq_translations,
  public.content_blocks, public.site_images,
  public.gallery_images, public.gallery_image_translations,
  public.reviews, public.opening_hours,
  public.service_shifts, public.closed_dates, public.slot_blocks
to authenticated;

grant select, update on public.business_settings, public.booking_settings to authenticated;
grant select on public.reservations, public.reservation_events, public.notification_log to authenticated;
grant select on public.admin_users to authenticated;
-- Reservations are only modified through the booking functions (service_role).

grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- -----------------------------------------------------------------------------
-- Policies: public content
-- -----------------------------------------------------------------------------

-- Categories
create policy "public read active categories" on public.categories
  for select to anon, authenticated using (is_active or (select public.is_admin()));
create policy "admin manage categories" on public.categories
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "public read category translations" on public.category_translations
  for select to anon, authenticated using (true);
create policy "admin manage category translations" on public.category_translations
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Products
create policy "public read published products" on public.products
  for select to anon, authenticated using (is_published or (select public.is_admin()));
create policy "admin manage products" on public.products
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "public read product translations" on public.product_translations
  for select to anon, authenticated using (true);
create policy "admin manage product translations" on public.product_translations
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Promotions: only active and within dates for the public
create policy "public read current promotions" on public.promotions
  for select to anon, authenticated using (
    (is_active
      and (starts_on is null or starts_on <= public.now_local()::date)
      and (ends_on is null or ends_on >= public.now_local()::date))
    or (select public.is_admin())
  );
create policy "admin manage promotions" on public.promotions
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "public read promotion translations" on public.promotion_translations
  for select to anon, authenticated using (true);
create policy "admin manage promotion translations" on public.promotion_translations
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- FAQ
create policy "public read active faqs" on public.faqs
  for select to anon, authenticated using (is_active or (select public.is_admin()));
create policy "admin manage faqs" on public.faqs
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "public read faq translations" on public.faq_translations
  for select to anon, authenticated using (true);
create policy "admin manage faq translations" on public.faq_translations
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Content & images
create policy "public read content" on public.content_blocks
  for select to anon, authenticated using (true);
create policy "admin manage content" on public.content_blocks
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "public read site images" on public.site_images
  for select to anon, authenticated using (true);
create policy "admin manage site images" on public.site_images
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Gallery
create policy "public read active gallery" on public.gallery_images
  for select to anon, authenticated using (is_active or (select public.is_admin()));
create policy "admin manage gallery" on public.gallery_images
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "public read gallery translations" on public.gallery_image_translations
  for select to anon, authenticated using (true);
create policy "admin manage gallery translations" on public.gallery_image_translations
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Reviews
create policy "public read published reviews" on public.reviews
  for select to anon, authenticated using (is_published or (select public.is_admin()));
create policy "admin manage reviews" on public.reviews
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Business info & opening hours (public information)
create policy "public read business settings" on public.business_settings
  for select to anon, authenticated using (true);
-- Business, legal and booking configuration: owner only (staff can read it).
create policy "owner update business settings" on public.business_settings
  for update to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));

create policy "public read opening hours" on public.opening_hours
  for select to anon, authenticated using (true);
create policy "owner insert opening hours" on public.opening_hours
  for insert to authenticated with check ((select public.is_owner()));
create policy "owner update opening hours" on public.opening_hours
  for update to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));
create policy "owner delete opening hours" on public.opening_hours
  for delete to authenticated using ((select public.is_owner()));

-- -----------------------------------------------------------------------------
-- Policies: private data (admins only)
-- -----------------------------------------------------------------------------

create policy "admin read booking settings" on public.booking_settings
  for select to authenticated using ((select public.is_admin()));
create policy "owner update booking settings" on public.booking_settings
  for update to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));

create policy "admin read shifts" on public.service_shifts
  for select to authenticated using ((select public.is_admin()));
create policy "owner insert shifts" on public.service_shifts
  for insert to authenticated with check ((select public.is_owner()));
create policy "owner update shifts" on public.service_shifts
  for update to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));
create policy "owner delete shifts" on public.service_shifts
  for delete to authenticated using ((select public.is_owner()));
create policy "admin manage closed dates" on public.closed_dates
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin manage slot blocks" on public.slot_blocks
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "admin read reservations" on public.reservations
  for select to authenticated using ((select public.is_admin()));
create policy "admin read reservation events" on public.reservation_events
  for select to authenticated using ((select public.is_admin()));
create policy "admin read notification log" on public.notification_log
  for select to authenticated using ((select public.is_admin()));

create policy "admins read admin list" on public.admin_users
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

-- rate_limits: no policy at all -> only service_role.

-- -----------------------------------------------------------------------------
-- Functions: lock down execution
-- -----------------------------------------------------------------------------

revoke all on function public.check_booking_slot(date, time, integer, uuid, boolean, boolean) from public, anon, authenticated;
revoke all on function public.get_available_slots(date, integer) from public, anon, authenticated;
revoke all on function public.create_reservation(date, time, integer, text, text, text, text, text, uuid, text, text, text, text, uuid, boolean) from public, anon, authenticated;
revoke all on function public.get_reservation_by_token(text) from public, anon, authenticated;
revoke all on function public.cancel_reservation_by_token(text) from public, anon, authenticated;
revoke all on function public.modify_reservation_by_token(text, date, time, integer) from public, anon, authenticated;
revoke all on function public.admin_set_reservation_status(uuid, public.reservation_status, uuid) from public, anon, authenticated;
revoke all on function public.admin_update_reservation(uuid, date, time, integer, text, text, text, text, text, boolean, uuid) from public, anon, authenticated;
revoke all on function public.claim_due_reminders() from public, anon, authenticated;
revoke all on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.anonymize_old_reservations(integer) from public, anon, authenticated;
revoke all on function public.lock_booking_date(date) from public, anon, authenticated;
revoke all on function public.generate_reservation_code() from public, anon, authenticated;
revoke all on function public.reservation_json(public.reservations) from public, anon, authenticated;
revoke all on function public.can_customer_change(public.reservations) from public, anon, authenticated;
revoke all on function public.hash_token(text) from public, anon, authenticated;

grant execute on function public.check_booking_slot(date, time, integer, uuid, boolean, boolean) to service_role;
grant execute on function public.get_available_slots(date, integer) to service_role;
grant execute on function public.create_reservation(date, time, integer, text, text, text, text, text, uuid, text, text, text, text, uuid, boolean) to service_role;
grant execute on function public.get_reservation_by_token(text) to service_role;
grant execute on function public.cancel_reservation_by_token(text) to service_role;
grant execute on function public.modify_reservation_by_token(text, date, time, integer) to service_role;
grant execute on function public.admin_set_reservation_status(uuid, public.reservation_status, uuid) to service_role;
grant execute on function public.admin_update_reservation(uuid, date, time, integer, text, text, text, text, text, boolean, uuid) to service_role;
grant execute on function public.claim_due_reminders() to service_role;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;
grant execute on function public.anonymize_old_reservations(integer) to service_role;
grant execute on function public.lock_booking_date(date) to service_role;
grant execute on function public.generate_reservation_code() to service_role;
grant execute on function public.reservation_json(public.reservations) to service_role;
grant execute on function public.can_customer_change(public.reservations) to service_role;
grant execute on function public.hash_token(text) to service_role;
-- now_local() is harmless and used inside a public RLS policy.
grant execute on function public.now_local() to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Storage: public "media" bucket (images only, 5 MB). Admins write.
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Admins need SELECT on their objects for upsert/remove; the public never lists the bucket.
create policy "admin read media objects" on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));

create policy "admin upload media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (select public.is_admin()));

create policy "admin update media" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and (select public.is_admin()))
  with check (bucket_id = 'media' and (select public.is_admin()));

create policy "admin delete media" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));
-- Public read happens through the public bucket URL; no SELECT policy is
-- needed, which also prevents anonymous listing of the bucket.

revoke all on function public.public_booking_info() from public;
grant execute on function public.public_booking_info() to anon, authenticated, service_role;
