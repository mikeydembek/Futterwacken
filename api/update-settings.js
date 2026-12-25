import { getSql, ensureTable, cleanDueCounts, isValidHHMM, isValidTimezone } from './_lib/db.js';
import { isLanguage } from '../src/i18n/translate.js';

// Updates reminder time, timezone, language and/or the per-day review counts for one device.
export default async function handler(req, res) {
  if (req.method !== 'PUT' && req.method !== 'POST') return res.status(405).end();
  try {
    const { endpoint, timezone, hhmm, dueCounts, language } = req.body || {};
    if (!endpoint) return res.status(400).json({ error: 'Missing endpoint' });
    if (timezone !== undefined && !isValidTimezone(timezone)) return res.status(400).json({ error: 'Invalid timezone' });
    if (hhmm !== undefined && !isValidHHMM(hhmm)) return res.status(400).json({ error: 'Invalid time' });

    const due = dueCounts !== undefined ? cleanDueCounts(dueCounts) : null;
    const sql = getSql();
    await ensureTable(sql);
    const rows = await sql`
      UPDATE subscriptions
      SET timezone = COALESCE(${timezone ?? null}, timezone),
          hhmm = COALESCE(${hhmm ?? null}, hhmm),
          due_counts = COALESCE(${due}, due_counts),
          language = COALESCE(${isLanguage(language) ? language : null}, language),
          updated_at = NOW()
      WHERE endpoint = ${endpoint}
      RETURNING id;
    `;
    // found:false tells the app to subscribe again (e.g. database was reset)
    return res.status(200).json({ ok: true, found: rows.length > 0 });
  } catch (e) {
    console.error('/api/update-settings error', e);
    return res.status(500).json({ error: 'Server error', detail: e.message });
  }
}
