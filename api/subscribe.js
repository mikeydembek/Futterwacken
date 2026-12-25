import { getSql, ensureTable, cleanDueCounts, isValidHHMM, isValidTimezone } from './_lib/db.js';
import { isLanguage } from '../src/i18n/translate.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  try {
    const { subscription, timezone, hhmm, dueCounts, language } = req.body || {};
    if (!subscription || !subscription.endpoint || !isValidTimezone(timezone) || !isValidHHMM(hhmm)) {
      return res.status(400).json({ error: 'Invalid payload' });
    }
    const due = cleanDueCounts(dueCounts);
    const sql = getSql();
    await ensureTable(sql);
    await sql`
      INSERT INTO subscriptions (endpoint, subscription_json, timezone, hhmm, last_sent_date, due_counts, language, updated_at)
      VALUES (${subscription.endpoint}, ${JSON.stringify(subscription)}, ${timezone}, ${hhmm}, NULL, ${due}, ${isLanguage(language) ? language : null}, NOW())
      ON CONFLICT (endpoint)
      DO UPDATE SET subscription_json = EXCLUDED.subscription_json,
                    timezone = EXCLUDED.timezone,
                    hhmm = EXCLUDED.hhmm,
                    due_counts = COALESCE(EXCLUDED.due_counts, subscriptions.due_counts),
                    language = COALESCE(EXCLUDED.language, subscriptions.language),
                    updated_at = NOW();
    `;
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('/api/subscribe error', e);
    return res.status(500).json({ error: 'Server error', detail: e.message });
  }
}
