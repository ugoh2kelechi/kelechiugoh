"use client";

import { FormEvent, useEffect, useState } from "react";
import { Link2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

type Connection = { id: string; platform: string; accountName: string; accountId: string; enabled: boolean; scopes: string[]; expiresAt: string | null; _count: { posts: number } };

const oauthPlatforms = ["X", "FACEBOOK", "INSTAGRAM", "LINKEDIN"] as const;

export function SocialManager() {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [showManual, setShowManual] = useState(false);
  useEffect(() => { void fetch("/api/admin/social-connections").then((response) => response.json()).then((data) => setConnections(data.connections ?? [])); }, []);

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const response = await fetch("/api/admin/social-connections", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...data, scopes: [] }) });
    const payload = await response.json();
    if (!response.ok) return toast.error(payload.error ?? "Connection could not be saved.");
    toast.success("Channel connected.");
    window.location.reload();
  }

  return (
    <div className="mt-8 grid gap-8 2xl:grid-cols-[1fr_360px]">
      <div className="grid gap-4 md:grid-cols-2">
        {oauthPlatforms.map((platform) => {
          const connection = connections.find((item) => item.platform === platform);
          return <article key={platform} className="border bg-surface p-5"><div className="flex items-start justify-between"><div><p className="text-[10px] font-black uppercase tracking-widest text-brand">{platform}</p><h2 className="editorial-title mt-2 text-xl font-bold">{connection?.accountName ?? "Not connected"}</h2>{connection && <p className="mt-1 text-xs text-muted">{connection._count.posts} post(s) · {connection.expiresAt ? `expires ${new Date(connection.expiresAt).toLocaleDateString()}` : "long-lived token"}</p>}</div><span className={`size-2.5 rounded-full ${connection?.enabled ? "bg-green-500" : "bg-slate-300"}`} /></div><a href={`/api/social/oauth/${platform.toLowerCase()}`} className="mt-5 inline-flex items-center gap-2 border px-3 py-2 text-xs font-bold"><Link2 className="size-3.5" />{connection ? "Reconnect account" : "Connect with OAuth"}</a></article>;
        })}
      </div>
      <aside className="border bg-surface p-5"><div className="flex items-center justify-between"><h2 className="editorial-title text-xl font-bold">Telegram & WhatsApp</h2><Button size="icon" variant="ghost" onClick={() => setShowManual(!showManual)}><Plus className="size-4" /></Button></div><p className="mt-3 text-sm leading-6 text-muted">Bot and channel credentials are encrypted before storage. Use the platform’s provider ID/channel and token.</p>{showManual && <form onSubmit={add} className="mt-5 grid gap-3"><label className="grid gap-1 text-xs font-bold">Platform<select name="platform" className="h-10 border bg-background px-3 font-normal"><option value="TELEGRAM">Telegram</option><option value="WHATSAPP">WhatsApp Channel</option></select></label><Field name="accountName" label="Channel name" required /><Field name="accountId" label="Chat / phone number ID" required /><Field name="accessToken" label="Bot / access token" type="password" required /><Button type="submit" variant="brand">Save encrypted connection</Button></form>}</aside>
    </div>
  );
}
function Field({ label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) { return <label className="grid gap-1 text-xs font-bold">{label}<input {...props} className="h-10 border bg-background px-3 font-normal" /></label>; }
