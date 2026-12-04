"use client";

import { useEffect } from "react";

export function AdSenseScript() {
  useEffect(() => {
    let active = true;
    fetch("/api/ads/config")
      .then((response) => response.json())
      .then((data: { publisherId?: string | null }) => {
        if (!active || !data.publisherId || document.querySelector("#adsense-runtime")) return;
        const script = document.createElement("script");
        script.id = "adsense-runtime";
        script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(data.publisherId)}`;
        script.async = true;
        script.crossOrigin = "anonymous";
        document.head.appendChild(script);
      });
    return () => {
      active = false;
    };
  }, []);
  return null;
}
