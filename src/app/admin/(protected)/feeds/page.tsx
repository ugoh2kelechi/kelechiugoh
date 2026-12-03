import { FeedsManager } from "@/components/admin/feeds-manager";

export default function FeedsPage() {
  return <div><p className="text-xs font-black uppercase tracking-[0.2em] text-brand">Multi-region aggregation</p><h1 className="editorial-title mt-2 text-4xl font-black">News feeds</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-muted">Scheduled ingestion deduplicates stories and creates AI-assisted drafts only. Every draft enters the human approval queue.</p><FeedsManager /></div>;
}
