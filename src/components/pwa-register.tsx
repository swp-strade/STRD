"use client";

import { useEffect } from "react";

// PWA service-worker caching was causing stale app bundles and consumed
// Response bodies in production. Keep the app network-only and remove any
// previously installed worker and its caches on the next page load.
export default function PwaRegister() {
  useEffect(() => {
    async function removeLegacyWorker() {
      if (!("serviceWorker" in navigator)) return;
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((registration) => registration.unregister()));
        if ("caches" in window) {
          const keys = await caches.keys();
          await Promise.all(
            keys
              .filter((key) => key.startsWith("swp-strade-shell-"))
              .map((key) => caches.delete(key))
          );
        }
      } catch {
        // Service-worker cleanup must never prevent the ERP interface rendering.
      }
    }
    void removeLegacyWorker();
  }, []);
  return null;
}
