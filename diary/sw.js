// النسخة القديمة من دفتر الأيام انتقلت إلى /Diary/ — هذا الملف يزيل الخدمة القديمة من المتصفح
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('daftar-')) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate('https://mishkatapps.github.io/Diary/');
})()));
