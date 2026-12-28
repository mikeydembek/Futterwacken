// The app's own copy of the newest backup, so that bringing it back
// doesn't need the file. A web app can't look for files on the device.
const STORAGE_KEY = 'lastCopy';

// { name, date, videos } or null
export function getLastCopy() {
  try {
    const copy = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return copy && Array.isArray(copy.videos) ? copy : null;
  } catch (e) {
    return null;
  }
}

// Keeps this backup, unless the app already has a newer one
export function rememberCopy(name, date, videos) {
  const last = getLastCopy();
  if (last && new Date(last.date) > date) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ name, date: date.toISOString(), videos }));
  } catch (e) {
    // Storage is full: the file itself is still there
    console.log('Copy not remembered:', e && e.message);
  }
}
