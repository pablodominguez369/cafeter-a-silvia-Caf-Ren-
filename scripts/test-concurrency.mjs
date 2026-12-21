// Concurrency test for the booking engine (LOCAL DATABASE ONLY).
// Fires many simultaneous booking requests for the same slot through separate
// connections and checks that capacity is never exceeded.
//
// Usage: DB_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres node scripts/test-concurrency.mjs
import pg from "pg";
import { randomUUID } from "node:crypto";

const DB_URL = process.env.DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
if (!/127\.0\.0\.1|localhost/.test(DB_URL)) {
  console.error("Refusing to run against a non-local database.");
  process.exit(1);
}

const CAPACITY = 10;
const PARTY = 3;
const REQUESTS = 25;

const admin = new pg.Client({ connectionString: DB_URL });
await admin.connect();

// Snapshot config so it can be restored afterwards.
const { rows: [settingsBackup] } = await admin.query("select * from public.booking_settings where id = 1");
const { rows: shiftsBackup } = await admin.query("select * from public.service_shifts");

const { rows: [{ d }] } = await admin.query("select (public.now_local()::date + 10)::text as d");

let failed = false;
try {
  await admin.query(
    `update public.booking_settings set is_enabled = true, duration_minutes = 90, max_party_size = 8,
       min_advance_minutes = 60, max_advance_days = 60 where id = 1`,
  );
  await admin.query("delete from public.service_shifts");
  await admin.query(
    `insert into public.service_shifts (name, weekday, starts_at, last_arrival_at, slot_interval_minutes, capacity)
     select 'Concurrency test', w, '09:00', '12:00', 30, $1 from generate_series(1, 7) w`,
    [CAPACITY],
  );

  const pool = new pg.Pool({ connectionString: DB_URL, max: REQUESTS });

  // 1) Many different customers racing for the same slot.
  const results = await Promise.all(
    Array.from({ length: REQUESTS }, (_, i) =>
      pool
        .query(
          `select public.create_reservation($1::date, '10:00', $2, 'Guest ${i}', $3, $4, null, 'es', $5, encode(extensions.gen_random_bytes(32), 'hex')) as r`,
          [d, PARTY, `guest${i}@example.com`, `6100000${String(i).padStart(2, "0")}`, randomUUID()],
        )
        .then((res) => res.rows[0].r),
    ),
  );
  const ok = results.filter((r) => r.ok).length;
  const full = results.filter((r) => r.error === "full").length;
  const expected = Math.floor(CAPACITY / PARTY);
  const { rows: [{ seated }] } = await admin.query(
    "select coalesce(sum(party_size),0)::int as seated from public.reservations where reservation_date = $1 and status in ('pending','confirmed')",
    [d],
  );
  console.log(`race 1: ${ok} accepted, ${full} rejected as full, ${seated} guests seated (capacity ${CAPACITY})`);
  if (ok !== expected || seated > CAPACITY) {
    failed = true;
    console.error(`FAIL: expected exactly ${expected} accepted bookings`);
  } else {
    console.log("ok - capacity holds under concurrency");
  }

  // 2) The same request sent 10 times in parallel (double click / network retries).
  const key = randomUUID();
  const dup = await Promise.all(
    Array.from({ length: 10 }, () =>
      pool
        .query(
          `select public.create_reservation(($1::date + 1), '09:00', 2, 'Retry Guest', 'retry@example.com', '620000000', null, 'es', $2, encode(extensions.gen_random_bytes(32), 'hex')) as r`,
          [d, key],
        )
        .then((res) => res.rows[0].r),
    ),
  );
  const { rows: [{ n }] } = await admin.query(
    "select count(*)::int as n from public.reservations where idempotency_key = $1",
    [key],
  );
  const tokens = dup.filter((r) => !r.replayed).length;
  console.log(`race 2: ${n} row(s) created, ${tokens} original response(s), ${dup.filter((r) => r.replayed).length} replays`);
  if (n !== 1 || tokens !== 1) {
    failed = true;
    console.error("FAIL: duplicated request created more than one booking");
  } else {
    console.log("ok - repeated request creates exactly one booking");
  }

  await pool.end();
} finally {
  // Cleanup test data and restore configuration.
  await admin.query("delete from public.reservations where reservation_date in ($1::date, $1::date + 1)", [d]);
  await admin.query("delete from public.service_shifts");
  for (const s of shiftsBackup) {
    await admin.query(
      `insert into public.service_shifts (id, name, weekday, starts_at, last_arrival_at, slot_interval_minutes, capacity, is_active)
       values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [s.id, s.name, s.weekday, s.starts_at, s.last_arrival_at, s.slot_interval_minutes, s.capacity, s.is_active],
    );
  }
  await admin.query(
    `update public.booking_settings set is_enabled = $1, duration_minutes = $2, max_party_size = $3,
       min_advance_minutes = $4, max_advance_days = $5 where id = 1`,
    [
      settingsBackup.is_enabled,
      settingsBackup.duration_minutes,
      settingsBackup.max_party_size,
      settingsBackup.min_advance_minutes,
      settingsBackup.max_advance_days,
    ],
  );
  await admin.end();
}

process.exit(failed ? 1 : 0);
