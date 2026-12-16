// RevMate service worker — only handles phone push notifications.
// (No offline caching: the app always loads fresh from the network.)

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : "" };
  }
  const title = payload.title || "RevMate";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: payload.body || "You have a new notification",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: payload.tag || undefined,
      // Open through /n/<id> so the app works out the exact page (post, chat,
      // request...) the same way the in-app list does. Falls back to the url.
      data: {
        url:
          payload.tag && /^[0-9a-f-]{36}$/i.test(payload.tag)
            ? "/n/" + payload.tag
            : payload.url || "/",
      },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      // Reuse an open RevMate tab/app window if there is one.
      for (const client of windows) {
        if (client.url.startsWith(self.location.origin) && "focus" in client) {
          client.navigate(target);
          return client.focus();
        }
      }
      return self.clients.openWindow(target);
    }),
  );
});
