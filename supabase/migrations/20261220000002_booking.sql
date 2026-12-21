-- =============================================================================
-- Café René — booking engine
-- All availability rules are enforced here, inside the database, so they hold
-- no matter which client calls them. Every write takes a per-date advisory
-- lock, so two concurrent requests for the same day are serialized and the
-- capacity check always sees the latest committed data.
--
-- These functions are SECURITY DEFINER and can ONLY be executed by the
-- service_role (server code). See 20261220000003_security.sql.
-- =============================================================================

-- Current wall-clock time in Burgos.
create or replace function public.now_local()
returns timestamp
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Europe/Madrid')::timestamp;
$$;

-- Serializes every booking write for one date.
create or replace function public.lock_booking_date(p_date date)
returns void
language sql
volatile
set search_path = ''
as $$
  select pg_advisory_xact_lock(hashtextextended('cafe-rene-booking:' || p_date::text, 0));
$$;

create or replace function public.hash_token(p_token text)
returns bytea
language sql
immutable
set search_path = ''
as $$
  select extensions.digest(convert_to(p_token, 'UTF8'), 'sha256');
$$;

-- -----------------------------------------------------------------------------
-- check_booking_slot: validates one (date, time, party) request.
-- Returns error = NULL when the slot can be booked.
-- Error codes: booking_disabled, invalid_party_size, too_soon, too_far, closed,
--              outside_hours, blocked, full
-- -----------------------------------------------------------------------------
create or replace function public.check_booking_slot(
  p_date              date,
  p_time              time,
  p_party             integer,
  p_exclude_id        uuid default null,
  p_ignore_advance    boolean default false,
  p_ignore_capacity   boolean default false
)
returns table (error text, shift_id uuid, end_time time, capacity integer, remaining integer)
language plpgsql
stable
set search_path = ''
as $$
declare
  v_settings public.booking_settings%rowtype;
  v_shift    public.service_shifts%rowtype;
  v_end      time;
  v_now      timestamp := public.now_local();
  v_peak     integer;
begin
  select * into v_settings from public.booking_settings where id = 1;

  if not found or not v_settings.is_enabled or v_settings.duration_minutes is null then
    return query select 'booking_disabled'::text, null::uuid, null::time, null::integer, null::integer;
    return;
  end if;

  if p_party is null or p_party < v_settings.min_party_size
     or (v_settings.max_party_size is not null and p_party > v_settings.max_party_size) then
    return query select 'invalid_party_size'::text, null::uuid, null::time, null::integer, null::integer;
    return;
  end if;

  if not p_ignore_advance then
    if (p_date + p_time) < v_now + make_interval(mins => v_settings.min_advance_minutes) then
      return query select 'too_soon'::text, null::uuid, null::time, null::integer, null::integer;
      return;
    end if;
    if p_date > (v_now::date + v_settings.max_advance_days) then
      return query select 'too_far'::text, null::uuid, null::time, null::integer, null::integer;
      return;
    end if;
  elsif (p_date + p_time) < v_now - interval '12 hours' then
    -- Even the admin cannot create bookings in the past.
    return query select 'too_soon'::text, null::uuid, null::time, null::integer, null::integer;
    return;
  end if;

  if exists (select 1 from public.closed_dates c where c.date = p_date) then
    return query select 'closed'::text, null::uuid, null::time, null::integer, null::integer;
    return;
  end if;

  select s.* into v_shift
  from public.service_shifts s
  where s.is_active
    and s.weekday = extract(isodow from p_date)::smallint
    and p_time between s.starts_at and s.last_arrival_at
    and (extract(epoch from (p_time - s.starts_at))::integer / 60) % s.slot_interval_minutes = 0
  order by s.starts_at
  limit 1;

  if not found then
    return query select 'outside_hours'::text, null::uuid, null::time, null::integer, null::integer;
    return;
  end if;

  v_end := p_time + make_interval(mins => v_settings.duration_minutes);
  if v_end <= p_time then
    -- Would cross midnight.
    return query select 'outside_hours'::text, null::uuid, null::time, null::integer, null::integer;
    return;
  end if;

  if exists (
    select 1 from public.slot_blocks b
    where b.date = p_date and b.starts_at < v_end and b.ends_at > p_time
  ) then
    return query select 'blocked'::text, v_shift.id, v_end, v_shift.capacity, 0;
    return;
  end if;

  -- Peak number of guests seated at the same time during [p_time, v_end).
  -- The occupancy only increases at reservation start times, so it is enough
  -- to evaluate p_time and every overlapping start time inside the window.
  select coalesce(max(occ), 0) into v_peak
  from (
    select (
      select coalesce(sum(r.party_size), 0)
      from public.reservations r
      where r.reservation_date = p_date
        and r.status in ('pending', 'confirmed')
        and (p_exclude_id is null or r.id <> p_exclude_id)
        and r.start_time <= t.instant
        and r.end_time > t.instant
    )::integer as occ
    from (
      select p_time as instant
      union
      select r2.start_time
      from public.reservations r2
      where r2.reservation_date = p_date
        and r2.status in ('pending', 'confirmed')
        and (p_exclude_id is null or r2.id <> p_exclude_id)
        and r2.start_time > p_time
        and r2.start_time < v_end
    ) t
  ) occupancy;

  if not p_ignore_capacity and v_peak + p_party > v_shift.capacity then
    return query select 'full'::text, v_shift.id, v_end, v_shift.capacity, greatest(v_shift.capacity - v_peak, 0);
    return;
  end if;

  return query select null::text, v_shift.id, v_end, v_shift.capacity, greatest(v_shift.capacity - v_peak, 0);
end;
$$;

-- -----------------------------------------------------------------------------
-- get_available_slots: every candidate time of a date with its availability.
-- -----------------------------------------------------------------------------
create or replace function public.get_available_slots(p_date date, p_party integer)
returns table (slot_time time, available boolean, reason text)
language plpgsql
stable
set search_path = ''
as $$
declare
  v_shift public.service_shifts%rowtype;
  v_time  time;
  v_check record;
begin
  for v_shift in
    select * from public.service_shifts s
    where s.is_active and s.weekday = extract(isodow from p_date)::smallint
    order by s.starts_at
  loop
    v_time := v_shift.starts_at;
    loop
      exit when v_time > v_shift.last_arrival_at;
      select * into v_check from public.check_booking_slot(p_date, v_time, p_party);
      slot_time := v_time;
      available := v_check.error is null;
      reason := v_check.error;
      return next;
      exit when v_time + make_interval(mins => v_shift.slot_interval_minutes) <= v_time; -- midnight wrap
      v_time := v_time + make_interval(mins => v_shift.slot_interval_minutes);
    end loop;
  end loop;
end;
$$;

-- Builds the public JSON representation of a reservation (no hashes, no IPs).
create or replace function public.reservation_json(r public.reservations)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', r.id,
    'code', r.code,
    'date', r.reservation_date,
    'start_time', to_char(r.start_time, 'HH24:MI'),
    'end_time', to_char(r.end_time, 'HH24:MI'),
    'party_size', r.party_size,
    'customer_name', r.customer_name,
    'customer_email', r.customer_email,
    'customer_phone', r.customer_phone,
    'notes', r.notes,
    'locale', r.locale,
    'status', r.status,
    'source', r.source,
    'created_at', r.created_at
  );
$$;

create or replace function public.generate_reservation_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  -- No ambiguous characters (0/O, 1/I/L).
  v_alphabet constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  v_bytes bytea := extensions.gen_random_bytes(6);
  v_code  text := '';
  i integer;
begin
  for i in 0..5 loop
    v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, i) % length(v_alphabet)) + 1, 1);
  end loop;
  return 'CR-' || v_code;
end;
$$;

-- -----------------------------------------------------------------------------
-- create_reservation
-- -----------------------------------------------------------------------------
create or replace function public.create_reservation(
  p_date            date,
  p_time            time,
  p_party           integer,
  p_name            text,
  p_email           text,
  p_phone           text,
  p_notes           text,
  p_locale          text,
  p_idempotency_key uuid,
  p_token           text,
  p_token_ciphertext text default null,
  p_ip_hash         text default null,
  p_source          text default 'web',
  p_actor_user_id   uuid default null,
  p_force_capacity  boolean default false
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_existing public.reservations%rowtype;
  v_check    record;
  v_settings public.booking_settings%rowtype;
  v_code     text;
  v_status   public.reservation_status;
  v_row      public.reservations%rowtype;
  v_is_admin boolean := p_source = 'admin';
begin
  if p_source not in ('web', 'admin') then
    raise exception 'invalid source';
  end if;
  -- The token is generated by the server with a CSPRNG (>= 32 random bytes).
  if p_token is null or length(p_token) < 40 then
    raise exception 'invalid token';
  end if;

  -- Idempotent retry: same key returns the original reservation (no new token).
  if p_idempotency_key is not null then
    select * into v_existing from public.reservations where idempotency_key = p_idempotency_key;
    if found then
      return jsonb_build_object('ok', true, 'replayed', true, 'reservation', public.reservation_json(v_existing));
    end if;
  end if;

  perform public.lock_booking_date(p_date);

  -- Re-check after acquiring the lock (a concurrent retry may have committed).
  if p_idempotency_key is not null then
    select * into v_existing from public.reservations where idempotency_key = p_idempotency_key;
    if found then
      return jsonb_build_object('ok', true, 'replayed', true, 'reservation', public.reservation_json(v_existing));
    end if;
  end if;

  select * into v_check
  from public.check_booking_slot(p_date, p_time, p_party, null, v_is_admin, v_is_admin and p_force_capacity);

  if v_check.error is not null then
    return jsonb_build_object('ok', false, 'error', v_check.error);
  end if;

  -- Same person (email or phone) with an overlapping active reservation.
  if exists (
    select 1 from public.reservations r
    where r.reservation_date = p_date
      and r.status in ('pending', 'confirmed')
      and (lower(r.customer_email) = lower(p_email) or r.customer_phone = p_phone)
      and r.start_time < v_check.end_time
      and r.end_time > p_time
  ) then
    return jsonb_build_object('ok', false, 'error', 'duplicate');
  end if;

  select * into v_settings from public.booking_settings where id = 1;
  v_status := case when v_settings.auto_confirm or v_is_admin then 'confirmed' else 'pending' end;

  loop
    v_code := public.generate_reservation_code();
    exit when not exists (select 1 from public.reservations where code = v_code);
  end loop;

  insert into public.reservations (
    code, reservation_date, start_time, end_time, party_size,
    customer_name, customer_email, customer_phone, notes, locale,
    status, source, shift_id, manage_token_hash, manage_token_ciphertext, idempotency_key,
    privacy_accepted_at, ip_hash, confirmed_at
  ) values (
    v_code, p_date, p_time, v_check.end_time, p_party,
    btrim(p_name), lower(btrim(p_email)), p_phone, nullif(btrim(coalesce(p_notes, '')), ''), coalesce(p_locale, 'es'),
    v_status, p_source, v_check.shift_id, public.hash_token(p_token), p_token_ciphertext, p_idempotency_key,
    now(), p_ip_hash, case when v_status = 'confirmed' then now() end
  )
  returning * into v_row;

  insert into public.reservation_events (reservation_id, event, actor, actor_user_id, details)
  values (v_row.id, 'created', case when v_is_admin then 'admin' else 'customer' end, p_actor_user_id,
          jsonb_build_object('status', v_status, 'forced', v_is_admin and p_force_capacity));

  return jsonb_build_object(
    'ok', true,
    'replayed', false,
    'reservation', public.reservation_json(v_row)
  );
exception
  when unique_violation then
    -- Concurrent identical request or exact duplicate.
    if p_idempotency_key is not null then
      select * into v_existing from public.reservations where idempotency_key = p_idempotency_key;
      if found then
        return jsonb_build_object('ok', true, 'replayed', true, 'reservation', public.reservation_json(v_existing));
      end if;
    end if;
    return jsonb_build_object('ok', false, 'error', 'duplicate');
end;
$$;

-- -----------------------------------------------------------------------------
-- Customer self-service through the secret token
-- -----------------------------------------------------------------------------

create or replace function public.can_customer_change(r public.reservations)
returns boolean
language sql
stable
set search_path = ''
as $$
  select r.status in ('pending', 'confirmed')
     and (r.reservation_date + r.start_time) - make_interval(mins => (
           select s.cancellation_cutoff_minutes from public.booking_settings s where s.id = 1
         )) > public.now_local();
$$;

create or replace function public.get_reservation_by_token(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_row public.reservations%rowtype;
begin
  if p_token is null or length(p_token) < 30 then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  select * into v_row from public.reservations where manage_token_hash = public.hash_token(p_token);
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  return jsonb_build_object(
    'ok', true,
    'reservation', public.reservation_json(v_row),
    'can_change', public.can_customer_change(v_row)
  );
end;
$$;

create or replace function public.cancel_reservation_by_token(p_token text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_row public.reservations%rowtype;
begin
  select * into v_row from public.reservations
  where manage_token_hash = public.hash_token(p_token)
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  if v_row.status = 'cancelled' then
    return jsonb_build_object('ok', false, 'error', 'already_cancelled', 'reservation', public.reservation_json(v_row));
  end if;
  if not public.can_customer_change(v_row) then
    return jsonb_build_object('ok', false, 'error', 'too_late', 'reservation', public.reservation_json(v_row));
  end if;

  update public.reservations
  set status = 'cancelled', cancelled_at = now(), cancelled_by = 'customer'
  where id = v_row.id
  returning * into v_row;

  insert into public.reservation_events (reservation_id, event, actor)
  values (v_row.id, 'cancelled', 'customer');

  return jsonb_build_object('ok', true, 'reservation', public.reservation_json(v_row));
end;
$$;

create or replace function public.modify_reservation_by_token(
  p_token text,
  p_date  date,
  p_time  time,
  p_party integer
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_row      public.reservations%rowtype;
  v_check    record;
  v_settings public.booking_settings%rowtype;
  v_status   public.reservation_status;
  v_old      jsonb;
begin
  select * into v_row from public.reservations where manage_token_hash = public.hash_token(p_token);
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  -- Lock both dates in a stable order to avoid deadlocks.
  perform public.lock_booking_date(least(v_row.reservation_date, p_date));
  if p_date <> v_row.reservation_date then
    perform public.lock_booking_date(greatest(v_row.reservation_date, p_date));
  end if;

  select * into v_row from public.reservations where id = v_row.id for update;

  if not public.can_customer_change(v_row) then
    return jsonb_build_object('ok', false, 'error', 'too_late', 'reservation', public.reservation_json(v_row));
  end if;

  select * into v_check from public.check_booking_slot(p_date, p_time, p_party, v_row.id);
  if v_check.error is not null then
    return jsonb_build_object('ok', false, 'error', v_check.error);
  end if;

  if exists (
    select 1 from public.reservations r
    where r.id <> v_row.id
      and r.reservation_date = p_date
      and r.status in ('pending', 'confirmed')
      and (lower(r.customer_email) = lower(v_row.customer_email) or r.customer_phone = v_row.customer_phone)
      and r.start_time < v_check.end_time
      and r.end_time > p_time
  ) then
    return jsonb_build_object('ok', false, 'error', 'duplicate');
  end if;

  select * into v_settings from public.booking_settings where id = 1;
  v_status := case when v_settings.auto_confirm then 'confirmed' else 'pending' end;
  v_old := jsonb_build_object('date', v_row.reservation_date, 'start_time', v_row.start_time, 'party_size', v_row.party_size);

  update public.reservations
  set reservation_date = p_date,
      start_time = p_time,
      end_time = v_check.end_time,
      party_size = p_party,
      shift_id = v_check.shift_id,
      status = v_status,
      confirmed_at = case when v_status = 'confirmed' then now() else null end,
      reminder_sent_at = null
  where id = v_row.id
  returning * into v_row;

  insert into public.reservation_events (reservation_id, event, actor, details)
  values (v_row.id, 'modified', 'customer', jsonb_build_object('before', v_old, 'status', v_status));

  return jsonb_build_object('ok', true, 'reservation', public.reservation_json(v_row));
exception
  when unique_violation then
    return jsonb_build_object('ok', false, 'error', 'duplicate');
end;
$$;

-- -----------------------------------------------------------------------------
-- Admin operations (server verifies the admin session before calling them).
-- -----------------------------------------------------------------------------

create or replace function public.admin_set_reservation_status(
  p_id            uuid,
  p_status        public.reservation_status,
  p_actor_user_id uuid
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_row public.reservations%rowtype;
  v_check record;
begin
  select * into v_row from public.reservations where id = p_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  perform public.lock_booking_date(v_row.reservation_date);
  select * into v_row from public.reservations where id = p_id for update;

  if v_row.status = p_status then
    return jsonb_build_object('ok', true, 'unchanged', true, 'reservation', public.reservation_json(v_row));
  end if;

  -- Allowed transitions.
  if not (
       (v_row.status = 'pending'   and p_status in ('confirmed', 'rejected', 'cancelled'))
    or (v_row.status = 'confirmed' and p_status = 'cancelled')
    or (v_row.status in ('rejected', 'cancelled') and p_status in ('pending', 'confirmed'))
  ) then
    return jsonb_build_object('ok', false, 'error', 'invalid_transition');
  end if;

  -- Re-activating a rejected/cancelled booking must still respect capacity.
  if v_row.status in ('rejected', 'cancelled') then
    select * into v_check
    from public.check_booking_slot(v_row.reservation_date, v_row.start_time, v_row.party_size, v_row.id, true, false);
    if v_check.error is not null then
      return jsonb_build_object('ok', false, 'error', v_check.error);
    end if;
  end if;

  update public.reservations
  set status = p_status,
      confirmed_at = case when p_status = 'confirmed' then now() else confirmed_at end,
      cancelled_at = case when p_status = 'cancelled' then now() else null end,
      cancelled_by = case when p_status = 'cancelled' then 'admin' else null end
  where id = p_id
  returning * into v_row;

  insert into public.reservation_events (reservation_id, event, actor, actor_user_id)
  values (
    p_id,
    case p_status when 'pending' then 'modified' else p_status::text end,
    'admin',
    p_actor_user_id
  );

  return jsonb_build_object('ok', true, 'reservation', public.reservation_json(v_row));
end;
$$;

create or replace function public.admin_update_reservation(
  p_id             uuid,
  p_date           date,
  p_time           time,
  p_party          integer,
  p_name           text,
  p_email          text,
  p_phone          text,
  p_notes          text,
  p_admin_notes    text,
  p_force_capacity boolean,
  p_actor_user_id  uuid
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_row   public.reservations%rowtype;
  v_check record;
  v_old   jsonb;
begin
  select * into v_row from public.reservations where id = p_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  perform public.lock_booking_date(least(v_row.reservation_date, p_date));
  if p_date <> v_row.reservation_date then
    perform public.lock_booking_date(greatest(v_row.reservation_date, p_date));
  end if;
  select * into v_row from public.reservations where id = p_id for update;

  select * into v_check
  from public.check_booking_slot(p_date, p_time, p_party, p_id, true, p_force_capacity);
  if v_check.error is not null then
    return jsonb_build_object('ok', false, 'error', v_check.error);
  end if;

  v_old := public.reservation_json(v_row);

  update public.reservations
  set reservation_date = p_date,
      start_time = p_time,
      end_time = v_check.end_time,
      party_size = p_party,
      shift_id = v_check.shift_id,
      customer_name = btrim(p_name),
      customer_email = lower(btrim(p_email)),
      customer_phone = p_phone,
      notes = nullif(btrim(coalesce(p_notes, '')), ''),
      admin_notes = nullif(btrim(coalesce(p_admin_notes, '')), ''),
      reminder_sent_at = case
        when p_date <> v_row.reservation_date or p_time <> v_row.start_time then null
        else reminder_sent_at end
  where id = p_id
  returning * into v_row;

  insert into public.reservation_events (reservation_id, event, actor, actor_user_id, details)
  values (p_id, 'modified', 'admin', p_actor_user_id,
          jsonb_build_object('before', v_old, 'forced', p_force_capacity));

  return jsonb_build_object('ok', true, 'reservation', public.reservation_json(v_row));
exception
  when unique_violation then
    return jsonb_build_object('ok', false, 'error', 'duplicate');
end;
$$;

-- -----------------------------------------------------------------------------
-- Reminders: atomically claims the confirmed reservations that are due for a
-- reminder, so two cron runs can never send the same reminder twice.
-- -----------------------------------------------------------------------------
create or replace function public.claim_due_reminders()
returns setof public.reservations
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_hours integer;
  v_send  boolean;
begin
  select reminder_hours_before, send_reminders into v_hours, v_send
  from public.booking_settings where id = 1;

  if not coalesce(v_send, false) then
    return;
  end if;

  return query
  update public.reservations r
  set reminder_sent_at = now()
  where r.status = 'confirmed'
    and r.reminder_sent_at is null
    and (r.reservation_date + r.start_time) > public.now_local()
    and (r.reservation_date + r.start_time) - make_interval(hours => v_hours) <= public.now_local()
  returning r.*;
end;
$$;

-- -----------------------------------------------------------------------------
-- Rate limiting (fixed window). Returns TRUE when the request is allowed.
-- -----------------------------------------------------------------------------
create or replace function public.rate_limit_hit(p_key text, p_window_seconds integer, p_max integer)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_count  integer;
begin
  insert into public.rate_limits as rl (key, window_start, count)
  values (p_key, v_window, 1)
  on conflict (key, window_start) do update set count = rl.count + 1
  returning count into v_count;

  -- Opportunistic cleanup of old windows.
  if random() < 0.02 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;

  return v_count <= p_max;
end;
$$;

-- -----------------------------------------------------------------------------
-- GDPR: anonymize personal data of old reservations (run from the daily cron).
-- -----------------------------------------------------------------------------
create or replace function public.anonymize_old_reservations(p_months integer default 24)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.reservations
  set customer_name = 'Anonimizado',
      customer_email = 'anon+' || replace(id::text, '-', '') || '@invalid.local',
      customer_phone = '000000',
      notes = null,
      admin_notes = null,
      ip_hash = null
  where reservation_date < (public.now_local()::date - make_interval(months => p_months))
    and customer_name <> 'Anonimizado';
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- -----------------------------------------------------------------------------
-- Non-sensitive booking information for the public site (no emails, no
-- capacity numbers): whether online booking is open and its basic rules.
-- -----------------------------------------------------------------------------
create or replace function public.public_booking_info()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'is_enabled', s.is_enabled
                  and s.duration_minutes is not null
                  and exists (select 1 from public.service_shifts sh where sh.is_active),
    'min_party_size', s.min_party_size,
    'max_party_size', s.max_party_size,
    'max_advance_days', s.max_advance_days,
    'min_advance_minutes', s.min_advance_minutes,
    'cancellation_cutoff_minutes', s.cancellation_cutoff_minutes,
    'open_weekdays', coalesce((
      select jsonb_agg(distinct sh.weekday order by sh.weekday)
      from public.service_shifts sh where sh.is_active
    ), '[]'::jsonb),
    'closed_dates', coalesce((
      select jsonb_agg(c.date order by c.date)
      from public.closed_dates c
      where c.date >= public.now_local()::date
        and c.date <= public.now_local()::date + s.max_advance_days
    ), '[]'::jsonb)
  )
  from public.booking_settings s
  where s.id = 1;
$$;
