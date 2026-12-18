/*
  Pharmacist's Note: offline copy (service worker)
  ลิขสิทธิ์ © 2569 (2026) ภญ.ธมลวรรณ จันทร์แก้ว สงวนลิขสิทธิ์
  Copyright © 2026 Tamonwan Chankaew. All rights reserved. See LICENSE.

  Keeps a copy of the app in the browser so it still opens when the internet is down.
  Online: always loads the newest version from GitHub and refreshes the copy.
  Offline (or no answer within 4 seconds): uses the saved copy.
*/
const CACHE = 'pharmacist-note-v1';
const CORE = ['pharmacist_note.html', 'drug_labels.js', 'drug_list.js', 'MR_form.html'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) e.respondWith(networkFirst(req));
  else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') e.respondWith(cacheFirst(req));
});

async function networkFirst(req){
  const cache = await caches.open(CACHE);
  // no-cache: always ask GitHub, so a new version shows at once instead of after the 10-minute browser cache
  const net = fetch(req, { cache: 'no-cache' }).then(res => {
    if (res.ok) cache.put(req, res.clone());
    return res;
  });
  const cached = await cache.match(req, { ignoreSearch: true });
  if (!cached) return net;
  const slow = new Promise(resolve => setTimeout(() => resolve(cached), 4000));
  return Promise.race([net.catch(() => cached), slow]);
}

// fonts never change at the same URL
async function cacheFirst(req){
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
  return res;
}
