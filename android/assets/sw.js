/* 쏙 웹페이지용 (홈 화면 앱): 인터넷이 되면 항상 새 파일, 안 되거나 사이트가 닫히면 저장해 둔 파일로 열어요.
   안드로이드에서 다른 앱의 '공유하기'로 보낸 캡처를 받아 잠깐 보관했다가 앱이 가져가면 지워요. 바깥으로 보내는 것은 없어요. */
'use strict';
const BASE = new URL('./', self.location.href).pathname;
const CACHE = 'pwa' + BASE, INBOX = 'ssok-share';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./'])).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });
async function takeShare(req) {
  // 다른 사이트가 보낸 것은 받지 않아요 (휴대폰 '공유하기'만)
  if (req.headers.get('sec-fetch-site') === 'cross-site') return Response.redirect(BASE, 303);
  try {
    const form = await req.formData();
    const box = await caches.open(INBOX);
    let i = 0;
    for (const f of form.getAll('f')) {
      if (!(f instanceof File) || !/^image\//.test(f.type) || f.size > 30 * 1024 * 1024 || i >= 100) continue;
      await box.put(BASE + '__share/' + Date.now() + '_' + (i++), new Response(f, { headers: { 'content-type': f.type, 'x-name': encodeURIComponent(f.name || ''), 'x-time': String(f.lastModified || 0) } }));
    }
  } catch (e) {}
  return Response.redirect(BASE + '?shared=1', 303);
}
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;
  if (req.method === 'POST' && url.pathname === BASE && url.search === '?share') { e.respondWith(takeShare(req)); return; }
  if (req.method !== 'GET' || url.pathname.endsWith('sw.js')) return;
  const saved = () => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('./') : undefined));
  e.respondWith(fetch(req).then(res => {
    if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); return res; }
    return saved().then(r => r || res);
  }).catch(() => saved().then(r => r || Response.error())));
});
