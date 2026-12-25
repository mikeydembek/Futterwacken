import { getSql, ensureTable, getWebPush } from './_lib/db.js';
import { translate } from '../src/i18n/translate.js';

// Called by the Vercel schedule in vercel.json (every 15 minutes, with up to
// 15 minutes of jitter on the Hobby plan). For each device it sends one
// reminder per day, the first time this runs at or after the chosen time,
// and only on days that have reviews due.

function localParts(tz) {
  let zone = tz;
  try { new Intl.DateTimeFormat('en-US', { timeZone: zone }); } catch { zone = 'UTC'; }
  const now = new Date();
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const time = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
  return { date, time }; // "YYYY-MM-DD", "HH:MM"
}

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const sql = getSql();
    await ensureTable(sql);
    const webpush = getWebPush();
    const rows = await sql`SELECT id, subscription_json, timezone, hhmm, last_sent_date, due_counts, language FROM subscriptions;`;

    let sent = 0;
    let skipped = 0;
    for (const row of rows) {
      const { date, time } = localParts(row.timezone || 'UTC');
      const hhmm = row.hhmm || '09:00';

      if (time < hhmm || row.last_sent_date === date) { skipped++; continue; }

      let count = null;
      if (row.due_counts) {
        try { count = JSON.parse(row.due_counts)[date] || 0; } catch { count = null; }
      }
      if (count === 0) {
        // Nothing due today: mark the day as handled so we don't re-check it.
        await sql`UPDATE subscriptions SET last_sent_date = ${date} WHERE id = ${row.id};`;
        skipped++;
        continue;
      }

      const body = count
        ? translate(row.language, 'reminder.body', { n: count })
        : translate(row.language, 'reminder.bodyNoCount');

      try {
        await webpush.sendNotification(
          JSON.parse(row.subscription_json),
          JSON.stringify({ title: translate(row.language, 'reminder.title'), body }),
          { TTL: 6 * 3600 }
        );
        await sql`UPDATE subscriptions SET last_sent_date = ${date}, updated_at = NOW() WHERE id = ${row.id};`;
        sent++;
      } catch (err) {
        if (err && (err.statusCode === 404 || err.statusCode === 410)) {
          await sql`DELETE FROM subscriptions WHERE id = ${row.id};`;
        } else {
          console.error('Push send error for id', row.id, err?.statusCode || err);
        }
      }
    }

    return res.status(200).json({ ok: true, sent, skipped, total: rows.length });
  } catch (e) {
    console.error('/api/cron error', e);
    return res.status(500).json({ error: 'Server error' });
  }
}
