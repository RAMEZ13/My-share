
const CACHE_NAME = "my-share-pwa-v4";

const APP_FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

// نصب و ذخیره فایل‌های ضروری برای اجرای آفلاین
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      const urls = APP_FILES.map(
        (path) => new URL(path, self.registration.scope).href
      );

      await cache.addAll(urls);
      await self.skipWaiting();
    })()
  );
});

// فعال‌سازی نسخه جدید و حذف Cache نسخه‌های قبلی همین برنامه
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();

      await Promise.all(
        cacheNames
          .filter(
            (name) =>
              name.startsWith("my-share-pwa-") &&
              name !== CACHE_NAME
          )
          .map((name) => caches.delete(name))
      );

      await self.clients.claim();
    })()
  );
});

// برای صفحات برنامه: ابتدا شبکه، و در صورت قطع اینترنت Cache
self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (
    request.method !== "GET" ||
    request.mode !== "navigate"
  ) {
    return;
  }

  const requestUrl = new URL(request.url);

  if (requestUrl.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const response = await fetch(request);

        if (response && response.ok) {
          await cache.put(request, response.clone());
        }

        return response;
      } catch (error) {
        const cachedPage = await cache.match(request);

        if (cachedPage) {
          return cachedPage;
        }

        const offlinePage = await cache.match(
          new URL("./index.html", self.registration.scope).href
        );

        if (offlinePage) {
          return offlinePage;
        }

        return new Response(
          "اتصال اینترنت برقرار نیست و نسخه ذخیره‌شده برنامه در دسترس نیست.",
          {
            status: 503,
            headers: {
              "Content-Type": "text/plain; charset=utf-8"
            }
          }
        );
      }
    })()
  );
});
