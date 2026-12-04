"use client";

import { useEffect } from "react";
import Link from "next/link";
import type { AdFormat, AdPlacement } from "@prisma/client";
import Script from "next/script";

type AdData = {
  id: string;
  placement: AdPlacement;
  name: string;
  minHeight: number;
  maxHeight: number;
  adsenseSlot: string | null;
  adsensePublisherId?: string | null;
  advertisement: {
    id: string;
    format: AdFormat;
    creativeUrl: string | null;
    videoUrl: string | null;
    html: string | null;
    destinationUrl: string | null;
    altText: string | null;
  } | null;
};

export function AdSlot({ ad, articleId }: { ad: AdData | null; articleId?: string }) {
  useEffect(() => {
    if (!ad) return;
    void fetch("/api/ads/track", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "impression", zoneId: ad.id, advertisementId: ad.advertisement?.id, articleId }),
      keepalive: true,
    });
  }, [ad, articleId]);

  if (!ad) return null;
  const creative = ad.advertisement;

  return (
    <aside
      className="my-8 flex w-full flex-col items-center justify-center overflow-hidden border-y bg-surface text-muted"
      style={{ minHeight: ad.minHeight, maxHeight: ad.maxHeight }}
      aria-label="Advertisement"
    >
      <span className="mb-2 text-[9px] font-semibold uppercase tracking-[0.22em]">Advertisement</span>
      {creative?.format === "IMAGE" && creative.creativeUrl ? (
        <Link
          href={creative.destinationUrl ?? "#"}
          target="_blank"
          rel="sponsored noopener noreferrer"
          onClick={() => {
            void fetch("/api/ads/track", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ type: "click", zoneId: ad.id, advertisementId: creative.id, articleId }),
              keepalive: true,
            });
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={creative.creativeUrl} alt={creative.altText ?? ad.name} className="max-h-full max-w-full object-contain" />
        </Link>
      ) : creative?.format === "VIDEO" && creative.videoUrl ? (
        <video controls muted playsInline preload="metadata" className="max-h-full max-w-full">
          <source src={creative.videoUrl} />
        </video>
      ) : ad.adsenseSlot ? (
        <>
          <ins
            className="adsbygoogle block w-full"
            style={{ display: "block", minHeight: ad.minHeight }}
            data-ad-client={ad.adsensePublisherId ?? ""}
            data-ad-slot={ad.adsenseSlot}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
          <Script id={`adsense-push-${ad.id}`}>{`(adsbygoogle = window.adsbygoogle || []).push({});`}</Script>
        </>
      ) : (
        <div className="flex min-h-16 w-full items-center justify-center border bg-background/60 px-4 text-center text-xs">
          Reserved ad placement
        </div>
      )}
    </aside>
  );
}
