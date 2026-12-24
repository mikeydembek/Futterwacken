import { getSql, ensureTable, getWebPush } from './_lib/db.js';

// Sends a push right now to one subscribed device, so you can check the whole
// server -> phone path works without waiting for the daily reminder.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  try {
    const { endpoint } = req.body || {};
    if (!endpoint) return res.status(400).json({ error: 'Missing endpoint' });
    const sql = getSql();
    await ensureTable(sql);
    const rows = await sql`SELECT subscription_json FROM subscriptions WHERE endpoint = ${endpoint};`;
    if (rows.length === 0) return res.status(404).json({ error: 'This device is not subscribed on the server' });

    await getWebPush().sendNotification(
      JSON.parse(rows[0].subscription_json),
      JSON.stringify({ title: 'Futterwacken test 🎉', body: 'Push from the server works. Daily reminders will arrive like this.' }),
      { TTL: 600 }
    );
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('/api/test-push error', e);
    return res.status(500).json({ error: 'Push failed', detail: e.message, statusCode: e.statusCode });
  }
}
