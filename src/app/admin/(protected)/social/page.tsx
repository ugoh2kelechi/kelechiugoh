import { SocialManager } from "@/components/admin/social-manager";

export default function SocialPage() {
  return <div><p className="text-xs font-black uppercase tracking-[0.2em] text-brand">Omnichannel distribution</p><h1 className="editorial-title mt-2 text-4xl font-black">Connected social channels</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-muted">Connect official accounts once. “Approve & Publish” can then post a tailored update to selected channels with a tracked article URL.</p><SocialManager /></div>;
}
