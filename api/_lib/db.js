// Shared database + web-push helpers for the API routes.
// Files in folders starting with "_" are not turned into API routes by Vercel.
import { neon } from '@neondatabase/serverless';
import * as webpush from 'web-push';
import crypto from 'node:crypto';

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
  // language: code from src/i18n/translate.js; empty for devices that never sent one
  await sql`ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS language TEXT;`;
  tableReady = true;
}

// Env values pasted into a dashboard often carry spaces, quotes or line breaks.
function cleanEnv(name) {
  return (process.env[name] || '').trim().replace(/^["']|["']$/g, '').trim();
}

// web-push needs a URL. Accept a bare email address and add "mailto:".
export function normalizeSubject(value) {
  const v = (value || '').trim();
  if (!v) return 'mailto:admin@example.com';
  if (/^(mailto:|https?:\/\/)/i.test(v)) return v;
  if (/^[^\s@]+@[^\s@]+$/.test(v)) return 'mailto:' + v;
  return v;
}

// The public key that belongs to the private key, so a mismatched pair is
// reported clearly instead of failing later with an unclear error.
export function publicKeyFromPrivate(privateKey) {
  const ecdh = crypto.createECDH('prime256v1');
  ecdh.setPrivateKey(Buffer.from(privateKey, 'base64url'));
  return ecdh.getPublicKey().toString('base64url');
}

export function getVapidPublicKey() {
  return cleanEnv('VAPID_PUBLIC_KEY');
}

let vapidReady = false;
export function getWebPush() {
  if (!vapidReady) {
    const pub = cleanEnv('VAPID_PUBLIC_KEY');
    const priv = cleanEnv('VAPID_PRIVATE_KEY');
    if (!pub || !priv) throw new Error('VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY are not set.');
    let derived;
    try {
      derived = publicKeyFromPrivate(priv);
    } catch {
      throw new Error('VAPID_PRIVATE_KEY is not a valid key.');
    }
    if (derived !== pub) {
      throw new Error('VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY are not a matching pair.');
    }
    webpush.setVapidDetails(normalizeSubject(cleanEnv('VAPID_SUBJECT')), pub, priv);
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
