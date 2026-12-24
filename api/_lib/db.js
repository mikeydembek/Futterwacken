// Shared database + web-push helpers for the API routes.
// Files in folders starting with "_" are not turned into API routes by Vercel.
import { neon } from '@neondatabase/serverless';
import * as webpush from 'web-push';

const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';

export function getSql() {
  if (!DATABASE_URL) {
    throw new Error('No database configured. Add a Neon (Postgres) database to the Vercel project so DATABASE_URL is set.');
  }
  return neon(DATABASE_URL);
}

let tableReady = false;
export async function ensureTable(sql) {
  if (tableReady) return;
  await sql`
    CREATE TABLE IF NOT EXISTS subscriptions (
      id SERIAL PRIMARY KEY,
      endpoint TEXT UNIQUE NOT NULL,
      subscription_json TEXT NOT NULL,
      timezone TEXT NOT NULL,
      hhmm TEXT NOT NULL,
      last_sent_date TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `;
  // due_counts: JSON object { "YYYY-MM-DD": number of reviews due that day }
  await sql`ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS due_counts TEXT;`;
  tableReady = true;
}

let vapidReady = false;
export function getWebPush() {
  if (!vapidReady) {
    const pub = process.env.VAPID_PUBLIC_KEY;
    const priv = process.env.VAPID_PRIVATE_KEY;
    if (!pub || !priv) throw new Error('VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY are not set.');
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@example.com', pub, priv);
    vapidReady = true;
  }
  return webpush;
}

// Accepts { "YYYY-MM-DD": n } and returns a cleaned JSON string, or null.
export function cleanDueCounts(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const out = {};
  for (const key of Object.keys(input).slice(0, 400)) {
    const n = Number(input[key]);
    if (/^\d{4}-\d{2}-\d{2}$/.test(key) && Number.isFinite(n) && n > 0) out[key] = Math.round(n);
  }
  return JSON.stringify(out);
}

export function isValidHHMM(v) {
  return typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
}

export function isValidTimezone(tz) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
