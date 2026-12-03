self.addEventListener("push", (event) => {
  if (!event.data) return;
  const payload = event.data.json();
  event.waitUntil(
    self.registration.showNotification(payload.title || "KelechiUgoh.com", {
      body: payload.body,
      icon: payload.icon || "/brand/mark.svg",
      image: payload.image,
      data: { url: payload.url || "/" },
      tag: "kku-news",
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow(event.notification.data.url));
});
