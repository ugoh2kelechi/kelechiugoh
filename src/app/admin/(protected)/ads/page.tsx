import { AdsManager } from "@/components/admin/ads-manager";

export default function AdsPage() {
  return <div><p className="text-xs font-black uppercase tracking-[0.2em] text-brand">Revenue controls</p><h1 className="editorial-title mt-2 text-4xl font-black">Ad placements & sponsorships</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-muted">Reserved dimensions prevent layout shift. Toggle placements globally, connect AdSense, or schedule direct-sold creative.</p><AdsManager /></div>;
}
