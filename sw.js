/* FretAtlas — Offline copy of the app (service worker).
   Nothing to update here when the app changes: the list of files is read in index.html and its stylesheets,
   and a new deployment is found by comparing the files themselves. */
'use strict';

const PREFIX = 'fretatlas-'; // the site shares its storage with the other projects of the same domain
const HOME = self.registration.scope;

async function get(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  // The host lets browsers reuse a file for 10 minutes without asking: after an update, old and new scripts would mix
  const headers = new Headers(res.headers);
  headers.set('Cache-Control', 'no-cache');
  return new Response(await res.blob(), { headers });
}

// Addresses found in a file, limited to this app
function linksIn(text, pattern, base) {
  return Array.from(text.matchAll(pattern), (m) => new URL(m[1], base).href.split('#')[0]).filter((url) => url.startsWith(HOME) && url !== HOME);
}

// The whole app as it is online now, or an error: never half of it
async function download() {
  const files = new Map();
  const add = async (url) => files.set(url, await get(url));
  await add(HOME);
  const html = await files.get(HOME).clone().text();
  if (!html.includes('id="appMain"')) throw new Error('Not the app (network sign-in page?)');
  await Promise.all(linksIn(html, /(?:src|href)="([^"]+)"/g, HOME).map(add));
  for (const css of Array.from(files.keys()).filter((url) => url.endsWith('.css'))) {
    await Promise.all(linksIn(await files.get(css).clone().text(), /url\(["']?([^"')]+)/g, css).map(add));
  }
  return files;
}

// Each version has its own cache. The page is written last: a copy without it was interrupted, and does not count
async function save(files) {
  const name = PREFIX + Date.now();
  const cache = await caches.open(name);
  await Promise.all(Array.from(files, ([url, res]) => url !== HOME && cache.put(url, res)));
  await cache.put(HOME, files.get(HOME));
  const old = (await caches.keys()).filter((key) => key.startsWith(PREFIX) && key !== name);
  await Promise.all(old.map((key) => caches.delete(key)));
}

async function currentCopy() {
  const names = (await caches.keys()).filter((key) => key.startsWith(PREFIX)).sort().reverse();
  for (const name of names) {
    const cache = await caches.open(name);
    if (await cache.match(HOME)) return cache;
  }
  return null;
}

async function isSame(copy, files) {
  if ((await copy.keys()).length !== files.size) return false;
  const checks = await Promise.all(
    Array.from(files, async ([url, res]) => {
      const kept = await copy.match(url);
      return !!kept && (await kept.text()) === (await res.clone().text());
    })
  );
  return checks.every(Boolean);
}

self.addEventListener('install', (event) => {
  event.waitUntil(download().then(save).then(() => self.skipWaiting()));
});

// Local copy first: the app opens at once, with or without a network
self.addEventListener('fetch', (event) => {
  const url = event.request.url.split(/[?#]/)[0].replace(/\/index\.html$/, '/');
  if (event.request.method !== 'GET' || !url.startsWith(HOME)) return;
  event.respondWith(
    currentCopy()
      .then((copy) => copy && copy.match(url))
      .then((kept) => kept || fetch(event.request))
  );
});

// The page asks for this once it is loaded, so that it never mixes two versions
self.addEventListener('message', (event) => {
  if (event.data !== 'check') return;
  const check = async () => {
    const files = await download();
    const copy = await currentCopy();
    if (copy && (await isSame(copy, files))) return;
    await save(files);
    if (copy) event.source.postMessage('updated');
  };
  event.waitUntil(check().catch(() => {})); // offline: keep the copy we have
});
