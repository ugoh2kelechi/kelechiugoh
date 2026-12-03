"use client";

import { useEffect, useRef } from "react";

export function ArticleEngagement({ articleId }: { articleId: string }) {
  const highestProgress = useRef(0);
  useEffect(() => {
    const track = (progress: number) => {
      void fetch("/api/analytics/view", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ articleId, progress }),
        keepalive: true,
      });
    };
    track(0);
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.round((window.scrollY / max) * 100) : 100;
      if (progress > highestProgress.current && (progress >= 25 || progress >= 50 || progress >= 75 || progress === 100)) {
        highestProgress.current = progress;
        track(progress);
      }
    };
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [articleId]);
  return null;
}
