/* Service worker لإشعارات التسجيل (Web Push) — بيشتغل من جوه نطاق الموقع. */
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener("push", function (event) {
  var d = {};
  try { d = event.data ? event.data.json() : {}; } catch (err) {
    d = { body: event.data ? event.data.text() : "" };
  }
  var title = d.title || "مذكرة — تسجيل جديد";
  var body = d.body || "طالب جديد سجّل في المنصة";
  event.waitUntil(self.registration.showNotification(title, {
    body: body,
    icon: d.icon || "./og-image.png",
    badge: d.badge || "./favicon.svg",
    tag: d.tag || "signup",
    renotify: true,
    dir: "rtl",
    lang: "ar",
    vibrate: [120, 60, 120],
    data: { url: d.url || "./admin.html" }
  }));
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  var url = (event.notification.data && event.notification.data.url) || "./admin.html";
  event.waitUntil((async function () {
    var all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (var i = 0; i < all.length; i++) {
      if (all[i].url.indexOf("admin.html") !== -1) { await all[i].focus(); return; }
    }
    await self.clients.openWindow(url);
  })());
});
