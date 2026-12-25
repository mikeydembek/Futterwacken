import { getSql, ensureTable, getWebPush, getVapidPublicKey } from './_lib/db.js';
import { translate } from '../src/i18n/translate.js';

// Sends a push right now to one subscribed device, so you can check the whole
// server -> phone path works without waiting for the daily reminder.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  try {
    const { endpoint, appKey } = req.body || {};
    if (!endpoint) return res.status(400).json({ error: 'Missing endpoint' });

    const webpush = getWebPush();
    // The phone subscribed with the key built into the app; it must be the server's key.
    const toBytes = (k) => Buffer.from(String(k).trim().replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'), 'base64url').toString('hex');
    if (appKey && toBytes(appKey) !== toBytes(getVapidPublicKey())) {
      return res.status(409).json({ error: 'The app was built with a different VAPID public key than the server uses (VITE_VAPID_PUBLIC_KEY on Netlify vs VAPID_PUBLIC_KEY on Vercel).' });
    }
    const sql = getSql();
    await ensureTable(sql);
    const rows = await sql`SELECT subscription_json, language FROM subscriptions WHERE endpoint = ${endpoint};`;
    if (rows.length === 0) return res.status(404).json({ error: 'This device is not subscribed on the server' });

    await webpush.sendNotification(
      JSON.parse(rows[0].subscription_json),
      JSON.stringify({
        title: translate(rows[0].language, 'reminder.serverTestTitle'),
        body: translate(rows[0].language, 'reminder.serverTestBody')
      }),
      { TTL: 600 }
    );
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('/api/test-push error', e);
    return res.status(500).json({ error: 'Push failed', detail: e.message, statusCode: e.statusCode });
  }
}
