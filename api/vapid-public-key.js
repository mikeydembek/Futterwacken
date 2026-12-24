import { getVapidPublicKey } from './_lib/db.js';

// The app asks for the public key here instead of using one built into it,
// so the phone always subscribes with the key the server signs pushes with.
export default function handler(req, res) {
  const key = getVapidPublicKey();
  if (!key) return res.status(500).json({ error: 'VAPID_PUBLIC_KEY is not set' });
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ key });
}
