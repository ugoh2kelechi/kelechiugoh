"use client";

import { AtSign, Copy, Link2, MessageCircle } from "lucide-react";
import { toast } from "sonner";

export function ShareBar({ title }: { title: string }) {
  const url = typeof window === "undefined" ? "" : window.location.href;
  const share = (destination: string) => window.open(destination, "_blank", "noopener,noreferrer,width=720,height=650");
  return (
    <aside className="sticky top-40 hidden h-fit flex-col gap-2 xl:flex" aria-label="Share article">
      <button
        type="button"
        aria-label="Share on WhatsApp"
        onClick={() => share(`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`)}
        className="rounded-full border bg-surface p-3 shadow-sm hover:border-brand hover:text-brand"
      >
        <MessageCircle className="size-4" />
      </button>
      <button
        type="button"
        aria-label="Share on Facebook"
        onClick={() => share(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`)}
        className="rounded-full border bg-surface p-3 shadow-sm hover:border-brand hover:text-brand"
      >
        <AtSign className="size-4" />
      </button>
      <button
        type="button"
        aria-label="Share on LinkedIn"
        onClick={() => share(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`)}
        className="rounded-full border bg-surface p-3 shadow-sm hover:border-brand hover:text-brand"
      >
        <Link2 className="size-4" />
      </button>
      <button
        type="button"
        aria-label="Copy article link"
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          toast.success("Article link copied.");
        }}
        className="rounded-full border bg-surface p-3 shadow-sm hover:border-brand hover:text-brand"
      >
        <Copy className="size-4" />
      </button>
    </aside>
  );
}
