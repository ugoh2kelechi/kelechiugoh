"use client";

import { Bell } from "lucide-react";
import { toast } from "sonner";

export function NotificationButton() {
  async function subscribe() {
    if (!("Notification" in window) || !("serviceWorker" in navigator)) {
      toast.error("Push notifications are not supported by this browser.");
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      toast.info("Notification permission was not enabled.");
      return;
    }
    const keyResponse = await fetch("/api/push/public-key");
    const { publicKey } = await keyResponse.json();
    if (!publicKey) {
      toast.info("Push notifications are not configured yet.");
      return;
    }
    const registration = await navigator.serviceWorker.register("/sw.js");
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
    const response = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(subscription),
    });
    if (!response.ok) {
      toast.error("Notification signup could not be completed.");
      return;
    }
    toast.success("Breaking-news notifications enabled.");
  }
  return <button type="button" onClick={subscribe} aria-label="Enable notifications" className="rounded-full p-2 hover:bg-foreground/5"><Bell className="size-4" /></button>;
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replaceAll("-", "+").replaceAll("_", "/");
  const raw = atob(base64);
  return Uint8Array.from([...raw].map((char) => char.charCodeAt(0)));
}
