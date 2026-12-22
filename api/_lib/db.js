// Database connection, schema and starting data for the staff sales system.
// Works with any Postgres; on Vercel it uses the database connected in Storage
// (which provides DATABASE_URL or POSTGRES_URL).
import pg from 'pg';
import { SEED_SERVICES, MENU_VERSION } from './seed.js';

// Return dates and numbers as plain values
pg.types.setTypeParser(1082, v => v);               // date -> 'YYYY-MM-DD'
pg.types.setTypeParser(20, v => parseInt(v, 10));   // bigint (counts, sums) -> number

let pool;
let ready;

export function dbConfigured() {
  return !!(process.env.DATABASE_URL || process.env.POSTGRES_URL);
}

function getPool() {
  if (!pool) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url) || url.includes('host=/');
    // Hosted databases: always encrypt and check the server's certificate.
    // (sslmode is removed from the URL so the setting below is the one used.)
    const connectionString = local ? url : url.replace(/([?&])sslmode=[^&]*&?/, '$1').replace(/[?&]$/, '');
    pool = new pg.Pool({
      connectionString,
      max: 3,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 10000, // give up rather than hang if the database can't be reached
      query_timeout: 25000,
      ssl: local ? false : { rejectUnauthorized: true }
    });
  }
  return pool;
}

export async function q(text, params) {
  await init();
  return getPool().query(text, params);
}

// Run several statements as one all-or-nothing transaction
export async function tx(fn) {
  await init();
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const out = await fn((text, params) => client.query(text, params));
    await client.query('COMMIT');
    return out;
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS staff_users (
  id            serial PRIMARY KEY,
  name          text NOT NULL,
  email         text NOT NULL,
  password_hash text NOT NULL,
  role          text NOT NULL DEFAULT 'staff' CHECK (role IN ('owner','staff')),
  active        boolean NOT NULL DEFAULT true,
  session_ver   integer NOT NULL DEFAULT 1,
  must_change_password boolean NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS staff_users_email ON staff_users (lower(email));
ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS lang text NOT NULL DEFAULT 'en';

CREATE TABLE IF NOT EXISTS services (
  id          serial PRIMARY KEY,
  category    text NOT NULL,
  grp         text NOT NULL DEFAULT '',
  name        text NOT NULL,
  price_pence integer NOT NULL DEFAULT 0 CHECK (price_pence >= 0),
  variable    boolean NOT NULL DEFAULT false,
  duration    text NOT NULL DEFAULT '',
  active      boolean NOT NULL DEFAULT true,
  sort        integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sales (
  id              serial PRIMARY KEY,
  created_at      timestamptz NOT NULL DEFAULT now(),
  sale_date       date NOT NULL,
  staff_id        integer REFERENCES staff_users(id),
  recorded_by     integer NOT NULL REFERENCES staff_users(id),
  client_name     text NOT NULL DEFAULT '',
  subtotal_pence  integer NOT NULL,
  discount_pence  integer NOT NULL DEFAULT 0,
  discount_label  text NOT NULL DEFAULT '',
  tip_pence       integer NOT NULL DEFAULT 0,
  total_pence     integer NOT NULL,
  payment_method  text NOT NULL CHECK (payment_method IN ('card','cash','transfer','voucher','other')),
  note            text NOT NULL DEFAULT '',
  voided          boolean NOT NULL DEFAULT false,
  voided_at       timestamptz,
  voided_by       integer REFERENCES staff_users(id),
  void_reason     text NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS sales_date ON sales (sale_date);

CREATE TABLE IF NOT EXISTS sale_items (
  id               serial PRIMARY KEY,
  sale_id          integer NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  service_id       integer REFERENCES services(id),
  name             text NOT NULL,
  category         text NOT NULL DEFAULT '',
  list_price_pence integer NOT NULL DEFAULT 0,
  unit_price_pence integer NOT NULL CHECK (unit_price_pence >= 0),
  qty              integer NOT NULL DEFAULT 1 CHECK (qty > 0)
);
CREATE INDEX IF NOT EXISTS sale_items_sale ON sale_items (sale_id);

-- Clients checked in at the studio, waiting to be checked out (paid)
CREATE TABLE IF NOT EXISTS visits (
  id            serial PRIMARY KEY,
  created_at    timestamptz NOT NULL DEFAULT now(),
  visit_date    date NOT NULL,
  client_name   text NOT NULL,
  staff_id      integer REFERENCES staff_users(id),
  services      jsonb NOT NULL DEFAULT '[]',
  note          text NOT NULL DEFAULT '',
  status        text NOT NULL DEFAULT 'open' CHECK (status IN ('open','done','cancelled')),
  checked_in_by integer NOT NULL REFERENCES staff_users(id),
  closed_at     timestamptz,
  closed_by     integer REFERENCES staff_users(id),
  sale_id       integer REFERENCES sales(id),
  cancel_reason text NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS visits_open ON visits (status, created_at);
CREATE INDEX IF NOT EXISTS visits_date ON visits (visit_date);
ALTER TABLE visits ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT '';
ALTER TABLE sales  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS login_attempts (
  id  serial PRIMARY KEY,
  k   text NOT NULL,
  at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS login_attempts_k ON login_attempts (k, at);

-- Website mailing list ("Join the Sora circle")
CREATE TABLE IF NOT EXISTS subscribers (
  id         serial PRIMARY KEY,
  email      text NOT NULL,
  lang       text NOT NULL DEFAULT 'en',
  page       text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS subscribers_email ON subscribers (lower(email));

-- SORA Privé members, signed up in the studio by staff (welcome email sent through Brevo)
CREATE TABLE IF NOT EXISTS members (
  id              serial PRIMARY KEY,
  created_at      timestamptz NOT NULL DEFAULT now(),
  full_name       text NOT NULL,
  dob             date NOT NULL,
  email           text NOT NULL,
  phone           text NOT NULL,
  plan            text NOT NULL CHECK (plan IN ('monthly','upfront')),
  created_by      integer NOT NULL REFERENCES staff_users(id),
  welcome_sent_at timestamptz,
  welcome_sent_by integer REFERENCES staff_users(id),
  welcome_error   text NOT NULL DEFAULT ''
);
CREATE UNIQUE INDEX IF NOT EXISTS members_email ON members (lower(email));

CREATE TABLE IF NOT EXISTS app_meta (
  key   text PRIMARY KEY,
  value text NOT NULL
);
`;

// Is the database already up to date? (Update this check when the schema above changes.)
const UP_TO_DATE = `
  SELECT to_regclass('public.visits') IS NOT NULL
     AND to_regclass('public.subscribers') IS NOT NULL
     AND to_regclass('public.members') IS NOT NULL
     AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff_users' AND column_name = 'lang')
     AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'sales' AND column_name = 'source')
     AND EXISTS (SELECT 1 FROM services)
     AND EXISTS (SELECT 1 FROM app_meta WHERE key = 'menu' AND value = $1) AS ok`;

function init() {
  if (!ready) {
    ready = (async () => {
      const client = await getPool().connect();
      try {
        const { rows: chk } = await client.query(UP_TO_DATE, [MENU_VERSION]).catch(() => ({ rows: [{ ok: false }] }));
        if (!chk[0].ok) {
          // Create / update tables and add the starting services, one server at a time.
          // A transaction-level lock is used because it is safe with Neon's connection pooling,
          // and lock_timeout stops this from ever waiting forever.
          await client.query('BEGIN');
          try {
            await client.query("SET LOCAL lock_timeout = '15s'");
            await client.query('SELECT pg_advisory_xact_lock(727002)');
            await client.query(SCHEMA);
            // Load the service menu: on a new database, or once each time MENU_VERSION changes.
            // A new price list hides the old services (never deletes them, so past sales and
            // reports keep their names) and adds the new list in their place.
            const { rows: meta } = await client.query("SELECT value FROM app_meta WHERE key = 'menu'");
            if (!meta.length || meta[0].value !== MENU_VERSION) {
              await client.query('UPDATE services SET active = false WHERE active');
              const { rows: mx } = await client.query('SELECT COALESCE(max(sort), 0)::int AS m FROM services');
              let sort = mx[0].m;
              for (const s of SEED_SERVICES) {
                await client.query(
                  'INSERT INTO services (category, grp, name, price_pence, variable, duration, sort) VALUES ($1,$2,$3,$4,$5,$6,$7)',
                  [s.category, s.grp, s.name, s.price, s.variable, s.duration, sort += 10]
                );
              }
              await client.query(
                "INSERT INTO app_meta (key, value) VALUES ('menu', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
                [MENU_VERSION]
              );
            }
            await client.query('COMMIT');
          } catch (e) {
            await client.query('ROLLBACK').catch(() => {});
            throw e;
          }
        }
        await client.query("DELETE FROM login_attempts WHERE at < now() - interval '1 day'");
      } finally {
        client.release();
      }
    })().catch(e => { ready = null; throw e; });
  }
  return ready;
}
