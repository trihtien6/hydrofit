// HydroFit service worker — cho phép mở app khi không có mạng và hiện thông báo nhắc uống nước.
// Mỗi lần phát hành bản mới: tăng VERSION để người dùng nhận bản cập nhật.
const VERSION = "hydrofit-v3.8.3";
const SHELL = [
  "./",
  "./index.html",
  "./privacy.html",
  "./404.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon.svg"
];

self.addEventListener("install", (e) => {
  // cache "reload": lấy thẳng từ máy chủ, không lấy bản cũ trong bộ nhớ đệm HTTP của trình duyệt
  const fresh = SHELL.map((u) => new Request(new URL(u, self.location.href).href, { cache: "reload" }));
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(fresh)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Trang chính: ưu tiên mạng (để nhận bản mới), mất mạng thì dùng bản đã lưu.
// Tệp tĩnh: ưu tiên bản đã lưu.
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(
      // no-cache: luôn hỏi lại máy chủ (GitHub Pages cho giữ trang 10 phút → app mở ra bản cũ)
      fetch(req, { cache: "no-cache" })
        .then((res) => {
          // Lưu đúng trang vừa mở (không ghi privacy.html / trang 404 đè lên index.html).
          if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("./index.html")))
    );
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
});

// Bấm vào thông báo: mở (hoặc chuyển tới) tab Nước của app
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ("focus" in c) { c.navigate && c.navigate("./#water"); return c.focus(); }
      }
      return self.clients.openWindow("./#water");
    })
  );
});
