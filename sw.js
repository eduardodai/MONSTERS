self.addEventListener('install', e => {
  e.waitUntil(caches.open('mq-cache-v10').then(c => c.addAll([
    './','./index.html','./style.css','./game.js','./data/monsters.json','./data/story.json','./data/gyms.json','./data/npcs.json','./manifest.webmanifest'
  ])));
});
self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
