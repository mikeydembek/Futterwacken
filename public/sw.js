// Service Worker for Futterwacken
// Bump this when the caching logic changes; old caches are deleted on activate.
const CACHE_NAME = 'futterwacken-v3';
const DATA_CACHE = 'data-cache-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(['/']))
      .catch((error) => console.error('Cache installation failed:', error))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) => Promise.all(
      names
        .filter((name) => name !== CACHE_NAME && name !== DATA_CACHE)
        .map((name) => caches.delete(name))
    )).then(() => self.clients.claim())
  );
});

// Pages: network first, so a new deploy shows up right away; cached copy when offline.
// Built assets (hashed file names) and icons: cache first.
// API calls: never cached.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('/', copy));
          return res;
        })
        .catch(() => caches.match('/'))
    );
    return;
  }

  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(
      caches.match(req).then((cached) => cached || fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      }))
    );
  }
});

// Periodic background sync for daily reminders
self.addEventListener('periodicsync', (event) => {
  console.log('Periodic sync triggered:', event.tag);
  if (event.tag === 'check-reminders-daily') {
    event.waitUntil(checkAndNotify());
  }
});

// One-time background sync fallback
self.addEventListener('sync', (event) => {
  console.log('Sync triggered:', event.tag);
  if (event.tag === 'check-reminders') {
    event.waitUntil(checkAndNotify());
  }
});

// Reminder texts in the chosen language, sent by the app (src/utils/notifications.js)
const ENGLISH_TEXTS = {
  title: 'Futterwacken Reminder',
  bodies: ['You have videos to review today!'],
  open: 'Open App',
  dismiss: 'Dismiss'
};

async function getTexts() {
  try {
    const cache = await caches.open(DATA_CACHE);
    const saved = await cache.match('/api/texts');
    return saved ? await saved.json() : ENGLISH_TEXTS;
  } catch (_) {
    return ENGLISH_TEXTS;
  }
}

// False once the app says "Daily reminder" is off
async function remindersEnabled() {
  try {
    const cache = await caches.open(DATA_CACHE);
    const saved = await cache.match('/api/settings');
    return saved ? (await saved.json()).enabled !== false : true;
  } catch (_) {
    return true;
  }
}

// NEW: Handle Web Push – display notification payload from server
self.addEventListener('push', (event) => {
  event.waitUntil(showPush(event).catch((e) => console.error('Push event error:', e)));
});

async function showPush(event) {
  const texts = await getTexts();
  const data = { title: texts.title, body: texts.bodies[0] };
  if (event.data) {
    try {
      const json = event.data.json();
      data.title = json.title || data.title;
      data.body = json.body || data.body;
    } catch (_) {
      // if not JSON, fallback to text
      data.body = event.data.text() || data.body;
    }
  }
  await self.registration.showNotification(data.title, {
    body: data.body,
    icon: '/icons/hat-192.png',
    badge: '/icons/hat-badge.png',
    tag: 'futterwacken-reminder',
    requireInteraction: false,
    vibrate: [200, 100, 200],
    data
  });
}

// Function to check for reminders and show notification (when SW wakes via sync)
async function checkAndNotify() {
  try {
    console.log('Checking for reminders...');
    
    const allClients = await clients.matchAll({ type: 'window' });
    if (allClients.length > 0) {
      allClients.forEach(client => {
        client.postMessage({ type: 'check-reminders' });
      });
      return;
    }
    
    if (!(await remindersEnabled())) return;

    const lastCheckKey = 'lastNotificationDate';
    const today = new Date().toDateString();
    const lastCheck = await getFromIndexedDB(lastCheckKey);
    if (lastCheck === today) {
      console.log('Already checked today');
      return;
    }
    
    const cache = await caches.open('data-cache-v1');
    const cachedResponse = await cache.match('/api/videos');
    
    let videos = [];
    if (cachedResponse) {
      videos = await cachedResponse.json();
    } else {
      console.log('SW: No cached videos found at /api/videos');
    }
    
    const todaysReminders = getTodaysReminders(videos);
    const pendingCount = todaysReminders.filter(r => !r.completed).length;
    
    if (pendingCount > 0) {
      const texts = await getTexts();
      await self.registration.showNotification(texts.title, {
        body: texts.bodies[pendingCount] || texts.bodies[0],
        icon: '/icons/hat-192.png',
        badge: '/icons/hat-badge.png',
        tag: 'daily-reminder',
        requireInteraction: false,
        vibrate: [200, 100, 200],
        actions: [
          { action: 'open', title: texts.open },
          { action: 'dismiss', title: texts.dismiss }
        ],
        data: { dateOfArrival: Date.now(), pendingCount }
      });
      await saveToIndexedDB(lastCheckKey, today);
    }
    
    console.log(`Notification check complete. Pending: ${pendingCount}`);
  } catch (error) {
    console.error('Error in checkAndNotify:', error);
  }
}

function getTodaysReminders(videos) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayTime = today.getTime();
  
  const reminders = [];
  videos.forEach(video => {
    if (!video.isActive) return;
    if (video.reminders) {
      video.reminders.forEach(reminder => {
        const d = new Date(reminder.date);
        d.setHours(0, 0, 0, 0);
        if (d.getTime() === todayTime) {
          reminders.push({
            videoId: video.id,
            title: video.title,
            day: reminder.day,
            completed: reminder.completed
          });
        }
      });
    }
    // After the last fixed day, repeat every 30 days (same rule as src/utils/schedule.js)
    const last = (video.reminders || [])[(video.reminders || []).length - 1];
    if (last) {
      const lastDay = new Date(last.date);
      lastDay.setHours(0, 0, 0, 0);
      const daysAfter = Math.round((todayTime - lastDay.getTime()) / 86400000);
      if (daysAfter > 0 && daysAfter % 30 === 0) {
        reminders.push({
          videoId: video.id,
          title: video.title,
          day: last.day + daysAfter,
          completed: (video.completedRepeats || []).includes(daysAfter / 30)
        });
      }
    }
  });
  return reminders;
}

// Click handling – unchanged
self.addEventListener('notificationclick', (event) => {
  console.log('Notification clicked:', event.action);
  event.notification.close();
  if (event.action === 'dismiss') return;
  event.waitUntil(
    clients.matchAll({ type: 'window' }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(self.registration.scope) && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow('/');
      }
    })
  );
});

// Messaging – unchanged
self.addEventListener('message', (event) => {
  console.log('Service Worker received message:', event.data);
  if (event.data && event.data.type === 'CHECK_REMINDERS') {
    event.waitUntil(checkAndNotify());
  }
  if (event.data && event.data.type === 'CACHE_TEXTS') {
    event.waitUntil(
      caches.open(DATA_CACHE).then((cache) =>
        cache.put('/api/texts', new Response(JSON.stringify(event.data.texts))))
    );
  }
  if (event.data && event.data.type === 'CACHE_SETTINGS') {
    event.waitUntil(
      caches.open(DATA_CACHE).then((cache) =>
        cache.put('/api/settings', new Response(JSON.stringify(event.data.settings))))
    );
  }
  if (event.data && event.data.type === 'CACHE_VIDEOS') {
    event.waitUntil(
      caches.open('data-cache-v1').then(cache => {
        const response = new Response(JSON.stringify(event.data.videos), {
          headers: { 'Content-Type': 'application/json' }
        });
        return cache.put('/api/videos', response);
      })
    );
  }
});

// IndexedDB helpers – unchanged
function openIndexedDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('ServiceWorkerData', 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('data')) {
        db.createObjectStore('data');
      }
    };
  });
}

async function saveToIndexedDB(key, value) {
  try {
    const db = await openIndexedDB();
    const transaction = db.transaction(['data'], 'readwrite');
    const store = transaction.objectStore('data');
    store.put(value, key);
    return new Promise((resolve, reject) => {
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
    });
  } catch (error) {
    console.error('Error saving to IndexedDB:', error);
  }
}

async function getFromIndexedDB(key) {
  try {
    const db = await openIndexedDB();
    const transaction = db.transaction(['data'], 'readonly');
    const store = transaction.objectStore('data');
    const request = store.get(key);
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.error('Error reading from IndexedDB:', error);
    return null;
  }
}