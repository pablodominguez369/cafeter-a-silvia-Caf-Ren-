-- =============================================================================
-- Booking engine tests. Run with:
--   psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/booking_test.sql
-- Everything runs inside a transaction that is rolled back at the end.
-- =============================================================================
begin;

-- Test configuration (NOT real business data).
update public.booking_settings
set is_enabled = true, auto_confirm = false, duration_minutes = 90,
    min_party_size = 1, max_party_size = 8, min_advance_minutes = 60,
    max_advance_days = 60, cancellation_cutoff_minutes = 120
where id = 1;

-- Start from a clean slate (everything is rolled back at the end).
delete from public.reservations;
delete from public.closed_dates;
delete from public.slot_blocks;
delete from public.rate_limits;
delete from public.service_shifts;
-- Every weekday: 09:00-12:00 arrivals, every 30 min, capacity 10 guests.
insert into public.service_shifts (name, weekday, starts_at, last_arrival_at, slot_interval_minutes, capacity)
select 'Test', d, '09:00', '12:00', 30, 10 from generate_series(1, 7) d;

create temp table t_ctx (k text primary key, v text);
-- A date 7 days ahead (always inside the window and never "too soon").
insert into t_ctx values ('date', (public.now_local()::date + 7)::text);

create or replace function pg_temp.assert(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is distinct from true then raise exception 'ASSERTION FAILED: %', msg; end if;
  raise notice 'ok - %', msg;
end; $$;

create or replace function pg_temp.book(p_time text, p_party int, p_email text, p_phone text,
  p_key uuid default gen_random_uuid(), p_token text default encode(extensions.gen_random_bytes(32), 'hex'))
returns jsonb language sql as $$
  select public.create_reservation(
    (select v::date from t_ctx where k = 'date'), p_time::time, p_party,
    'Test Guest', p_email, p_phone, null, 'es', p_key, p_token);
$$;

do $$
declare
  r jsonb; r2 jsonb; v_key uuid := gen_random_uuid(); tok text; d date;
begin
  select t.v::date into d from t_ctx t where t.k = 'date';

  -- 1. Valid booking -> pending (manual approval), token returned once.
  tok := encode(extensions.gen_random_bytes(32), 'hex');
  r := pg_temp.book('09:00', 4, 'a@example.com', '600000001', v_key, tok);
  perform pg_temp.assert((r->>'ok')::boolean, 'valid booking is accepted');
  perform pg_temp.assert(r->'reservation'->>'status' = 'pending', 'manual mode creates pending booking');
  perform pg_temp.assert(r->'reservation'->>'end_time' = '10:30', 'end time = start + duration');
  perform pg_temp.assert((select manage_token_hash from public.reservations where id = (r->'reservation'->>'id')::uuid) = public.hash_token(tok), 'only the token hash is stored');
  insert into t_ctx values ('token', tok);
  begin
    perform pg_temp.book('11:30', 1, 'short@example.com', '600000077', gen_random_uuid(), 'tooshort');
    raise exception 'ASSERTION FAILED: short token accepted';
  exception when raise_exception then
    if sqlerrm like 'ASSERTION%' then raise; end if;
    raise notice 'ok - weak tokens are rejected';
  end;

  -- 2. Network retry with same idempotency key -> same reservation, no token.
  r2 := pg_temp.book('09:00', 4, 'a@example.com', '600000001', v_key);
  perform pg_temp.assert((r2->>'replayed')::boolean and r2->'reservation'->>'id' = r->'reservation'->>'id', 'idempotent retry returns the same booking');
  perform pg_temp.assert((select count(*) from public.reservations where manage_token_hash = public.hash_token(tok)) = 1, 'retry keeps the original token');
  perform pg_temp.assert((select count(*) from public.reservations) = 1, 'retry did not create a second row');

  -- 3. Same person, overlapping time (different key) -> duplicate.
  r := pg_temp.book('09:30', 2, 'A@Example.com', '611111111');
  perform pg_temp.assert(r->>'error' = 'duplicate', 'same email overlapping is rejected (case-insensitive)');
  r := pg_temp.book('10:00', 2, 'other@example.com', '600000001');
  perform pg_temp.assert(r->>'error' = 'duplicate', 'same phone overlapping is rejected');

  -- 4. Same person, non-overlapping time later that day -> allowed.
  r := pg_temp.book('11:00', 1, 'a@example.com', '600000001');
  perform pg_temp.assert((r->>'ok')::boolean, 'same person at a non-overlapping time is allowed');

  -- 5. Capacity: 4 (09:00-10:30) + 1 (11:00-12:30) already. Add 6 at 09:30 -> 10 at peak, OK.
  r := pg_temp.book('09:30', 6, 'b@example.com', '600000002');
  perform pg_temp.assert((r->>'ok')::boolean, 'booking up to exact capacity is allowed');
  -- Peak at 10:00 is now 10 -> any extra guest overlapping 10:00 fails.
  r := pg_temp.book('10:00', 1, 'c@example.com', '600000003');
  perform pg_temp.assert(r->>'error' = 'full', 'capacity cannot be exceeded');
  -- 08:30 is outside the shift
  r := pg_temp.book('08:30', 1, 'c@example.com', '600000003');
  perform pg_temp.assert(r->>'error' = 'outside_hours', 'cannot book before shift start');
  r := pg_temp.book('12:30', 1, 'c@example.com', '600000003');
  perform pg_temp.assert(r->>'error' = 'outside_hours', 'cannot book after last arrival');
  r := pg_temp.book('09:15', 1, 'c@example.com', '600000003');
  perform pg_temp.assert(r->>'error' = 'outside_hours', 'cannot book off the slot grid');
  -- Window check: a booking at 09:00 that ends 10:30 overlaps the 09:30 group (6) + 09:00 group (4).
  r := pg_temp.book('11:30', 9, 'c@example.com', '600000003');
  perform pg_temp.assert(r->>'error' = 'invalid_party_size', 'max party size is enforced');
  r := pg_temp.book('11:30', 9 - 0, 'c@example.com', '600000003');
  -- 11:30: overlapping = 11:00 group (1). 9 > max party anyway; try 8 -> 1+8 = 9 <= 10 OK.
  r := pg_temp.book('11:30', 8, 'c@example.com', '600000003');
  perform pg_temp.assert((r->>'ok')::boolean, 'later slot with free capacity is accepted');

  -- 6. Too soon / too far / closed / blocked
  r := public.create_reservation(public.now_local()::date, '09:00', 2, 'X Y', 'z@example.com', '600000009', null, 'es', gen_random_uuid(), encode(extensions.gen_random_bytes(32), 'hex'));
  perform pg_temp.assert(r->>'error' in ('too_soon', 'outside_hours'), 'cannot book in the past / too soon');
  r := public.create_reservation(public.now_local()::date + 90, '09:00', 2, 'X Y', 'z@example.com', '600000009', null, 'es', gen_random_uuid(), encode(extensions.gen_random_bytes(32), 'hex'));
  perform pg_temp.assert(r->>'error' = 'too_far', 'cannot book beyond max advance days');

  insert into public.closed_dates (date, reason) values (d + 1, 'Test holiday');
  r := public.create_reservation(d + 1, '09:00', 2, 'X Y', 'z@example.com', '600000009', null, 'es', gen_random_uuid(), encode(extensions.gen_random_bytes(32), 'hex'));
  perform pg_temp.assert(r->>'error' = 'closed', 'closed dates are not bookable');

  insert into public.slot_blocks (date, starts_at, ends_at, reason) values (d + 2, '10:00', '11:00', 'Private event');
  r := public.create_reservation(d + 2, '09:00', 2, 'X Y', 'z@example.com', '600000009', null, 'es', gen_random_uuid(), encode(extensions.gen_random_bytes(32), 'hex'));
  perform pg_temp.assert(r->>'error' = 'blocked', 'booking overlapping a block is rejected');
  r := public.create_reservation(d + 2, '11:00', 2, 'X Y', 'z@example.com', '600000009', null, 'es', gen_random_uuid(), encode(extensions.gen_random_bytes(32), 'hex'));
  perform pg_temp.assert((r->>'ok')::boolean, 'booking after the block is allowed');

  -- Inactive shift / disabled booking
  update public.booking_settings set is_enabled = false where id = 1;
  r := public.create_reservation(d + 3, '09:00', 2, 'X Y', 'q@example.com', '600000010', null, 'es', gen_random_uuid(), encode(extensions.gen_random_bytes(32), 'hex'));
  perform pg_temp.assert(r->>'error' = 'booking_disabled', 'disabled booking rejects requests');
  update public.booking_settings set is_enabled = true where id = 1;
end $$;

-- 7. Token based self-service
do $$
declare
  tok text; r jsonb; d date;
begin
  select v into tok from t_ctx where k = 'token';
  select t.v::date into d from t_ctx t where t.k = 'date';

  r := public.get_reservation_by_token(tok);
  perform pg_temp.assert((r->>'ok')::boolean and (r->>'can_change')::boolean, 'token gives access to own booking');
  r := public.get_reservation_by_token(tok || 'x');
  perform pg_temp.assert(r->>'error' = 'not_found', 'altered token gives no access');
  r := public.get_reservation_by_token('short');
  perform pg_temp.assert(r->>'error' = 'not_found', 'short token gives no access');

  -- Modify to a slot that is full (10:00 has peak 10 incl. own 4 -> excluding self: 6 + 4 = 10 fits).
  r := public.modify_reservation_by_token(tok, d, '10:00', 5);
  perform pg_temp.assert(r->>'error' = 'full', 'modification respects capacity');
  r := public.modify_reservation_by_token(tok, d, '10:00', 4);
  perform pg_temp.assert(r->>'error' = 'duplicate', 'modification cannot overlap the same customer''s other booking (11:00)');
  r := public.modify_reservation_by_token(tok, d, '09:30', 4);
  perform pg_temp.assert((r->>'ok')::boolean and r->'reservation'->>'start_time' = '09:30', 'modification within capacity works (own seats excluded)');

  r := public.cancel_reservation_by_token(tok);
  perform pg_temp.assert((r->>'ok')::boolean and r->'reservation'->>'status' = 'cancelled', 'customer can cancel');
  r := public.cancel_reservation_by_token(tok);
  perform pg_temp.assert(r->>'error' = 'already_cancelled', 'double cancel is detected');
  perform pg_temp.assert(
    (select count(*) from public.reservation_events e join public.reservations x on x.id = e.reservation_id
     where x.manage_token_hash = public.hash_token(tok)) = 3,
    'events logged (created, modified, cancelled)');

  -- Cancelled seats are released: the 10:00 slot accepts 4 again.
  r := public.create_reservation(d, '10:00', 4, 'New Guest', 'new@example.com', '600000020', null, 'es', gen_random_uuid(), encode(extensions.gen_random_bytes(32), 'hex'));
  perform pg_temp.assert((r->>'ok')::boolean, 'seats of cancelled booking are released');
end $$;

-- 8. Admin status transitions
do $$
declare
  v_id uuid; r jsonb;
begin
  select id into v_id from public.reservations where customer_email = 'b@example.com';
  r := public.admin_set_reservation_status(v_id, 'confirmed', null);
  perform pg_temp.assert(r->'reservation'->>'status' = 'confirmed', 'admin confirms pending booking');
  r := public.admin_set_reservation_status(v_id, 'rejected', null);
  perform pg_temp.assert(r->>'error' = 'invalid_transition', 'confirmed cannot be rejected (must cancel)');
  r := public.admin_set_reservation_status(v_id, 'cancelled', null);
  perform pg_temp.assert(r->'reservation'->>'status' = 'cancelled', 'admin cancels booking');
end $$;

-- 9. Auto-confirm mode
do $$
declare r jsonb; d date;
begin
  select t.v::date into d from t_ctx t where t.k = 'date';
  update public.booking_settings set auto_confirm = true where id = 1;
  r := public.create_reservation(d + 5, '09:00', 2, 'Auto Guest', 'auto@example.com', '600000030', null, 'en', gen_random_uuid(), encode(extensions.gen_random_bytes(32), 'hex'));
  perform pg_temp.assert(r->'reservation'->>'status' = 'confirmed', 'auto-confirm mode confirms immediately');
end $$;

-- 10. Available slots listing
do $$
declare n int; nfree int; d date;
begin
  select t.v::date into d from t_ctx t where t.k = 'date';
  select count(*), count(*) filter (where available) into n, nfree from public.get_available_slots(d, 2);
  perform pg_temp.assert(n = 7, 'slot grid 09:00..12:00 every 30 min has 7 slots');
  raise notice 'free slots for 2 guests: % of %', nfree, n;
end $$;

-- 11. Rate limit
do $$
declare ok1 boolean; ok3 boolean;
begin
  ok1 := public.rate_limit_hit('test:ip', 60, 2);
  perform public.rate_limit_hit('test:ip', 60, 2);
  ok3 := public.rate_limit_hit('test:ip', 60, 2);
  perform pg_temp.assert(ok1 and not ok3, 'rate limit blocks the 3rd request in the window');
end $$;

-- 12. Privileges: anon cannot read reservations nor call the booking engine
set local role anon;
do $$
declare n int;
begin
  begin
    select count(*) into n from public.reservations;
    raise exception 'ASSERTION FAILED: anon could read reservations';
  exception when insufficient_privilege then
    raise notice 'ok - anon cannot read reservations';
  end;
  begin
    perform public.create_reservation(current_date + 7, '09:00', 2, 'Hacker', 'h@example.com', '600000099', null, 'es', gen_random_uuid(), encode(extensions.gen_random_bytes(32), 'hex'));
    raise exception 'ASSERTION FAILED: anon could call create_reservation';
  exception when insufficient_privilege then
    raise notice 'ok - anon cannot call create_reservation';
  end;
  begin
    select count(*) into n from public.booking_settings;
    raise exception 'ASSERTION FAILED: anon could read booking settings';
  exception when insufficient_privilege then
    raise notice 'ok - anon cannot read booking settings';
  end;
  select count(*) into n from public.categories;
  perform pg_temp.assert(n = 9, 'anon can read the 9 public categories');
end $$;
reset role;

-- authenticated but NOT admin sees no reservations
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000000","role":"authenticated"}';
do $$
declare n int;
begin
  select count(*) into n from public.reservations;
  perform pg_temp.assert(n = 0, 'non-admin authenticated user sees 0 reservations');
end $$;
reset role;

rollback;
