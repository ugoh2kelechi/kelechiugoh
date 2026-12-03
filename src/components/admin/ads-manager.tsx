"use client";

import { FormEvent, useEffect, useState } from "react";
import { BarChart3, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

type Zone = { id: string; placement: string; name: string; enabled: boolean; minHeight: number; maxHeight: number; adsenseSlot: string | null; advertisements: { id: string; name: string; enabled: boolean; startsAt: string | null; endsAt: string | null }[] };

export function AdsManager() {
  const [zones, setZones] = useState<Zone[]>([]);
  const [publisherId, setPublisherId] = useState("");
  const [selectedZone, setSelectedZone] = useState("");
  const load = async () => {
    const response = await fetch("/api/admin/ads");
    const data = await response.json();
    setZones(data.zones ?? []);
    setPublisherId(String(data.adsensePublisherId ?? ""));
  };
  useEffect(() => {
    let active = true;
    fetch("/api/admin/ads").then((response) => response.json()).then((data) => {
      if (active) {
        setZones(data.zones ?? []);
        setPublisherId(String(data.adsensePublisherId ?? ""));
      }
    });
    return () => { active = false; };
  }, []);

  async function update(zoneId: string, body: object) {
    const response = await fetch(`/api/admin/ads/${zoneId}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (!response.ok) return toast.error("Ad setting could not be saved.");
    toast.success("Ad setting saved.");
    await load();
  }

  async function addCreative(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const response = await fetch("/api/admin/ads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...data, zoneId: selectedZone, enabled: true, startsAt: data.startsAt ? `${data.startsAt}T00:00:00.000Z` : undefined, endsAt: data.endsAt ? `${data.endsAt}T23:59:59.999Z` : undefined }),
    });
    const payload = await response.json();
    if (!response.ok) return toast.error(payload.error ?? "Creative could not be saved.");
    toast.success("Direct-sold creative added.");
    await load();
  }

  return (
    <div className="mt-8 grid gap-8 2xl:grid-cols-[1fr_360px]">
      <div className="space-y-4">
        {zones.map((zone) => (
          <article key={zone.id} className="border bg-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-widest text-brand">{zone.placement.replaceAll("_", " ")}</p><h2 className="editorial-title mt-1 text-xl font-bold">{zone.name}</h2><p className="mt-1 text-xs text-muted">Reserved: {zone.minHeight}–{zone.maxHeight}px</p></div><label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={zone.enabled} onChange={(event) => update(zone.id, { enabled: event.target.checked })} /> Enabled</label></div>
            <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]"><input defaultValue={zone.adsenseSlot ?? ""} onBlur={(event) => update(zone.id, { adsenseSlot: event.target.value || null })} placeholder="AdSense ad unit slot ID" className="h-10 border bg-background px-3 text-sm outline-none focus:border-brand" /><Button size="sm" variant="outline" onClick={() => setSelectedZone(zone.id)}><Plus className="size-3" /> Direct-sold creative</Button></div>
            {zone.advertisements.length > 0 && <div className="mt-4 divide-y border-t">{zone.advertisements.map((ad) => <div key={ad.id} className="flex items-center justify-between py-3 text-sm"><span>{ad.name}</span><span className="text-xs text-muted">{ad.enabled ? "Active" : "Disabled"}</span></div>)}</div>}
          </article>
        ))}
      </div>
      <aside className="space-y-5">
        <div className="border bg-surface p-5"><h2 className="editorial-title text-xl font-bold">AdSense</h2><label className="mt-4 grid gap-1 text-xs font-bold uppercase tracking-wider text-muted">Publisher ID<input value={publisherId} onChange={(event) => setPublisherId(event.target.value)} placeholder="ca-pub-xxxxxxxx" className="h-10 border bg-background px-3 text-sm font-normal normal-case tracking-normal" /></label>{zones[0] && <Button className="mt-4" variant="brand" onClick={() => update(zones[0].id, { adsensePublisherId: publisherId })}>Save publisher ID</Button>}<p className="mt-4 flex items-start gap-2 text-xs text-muted"><BarChart3 className="size-4 shrink-0" /> Impressions and clicks are tracked per zone and article.</p></div>
        {selectedZone && <form onSubmit={addCreative} className="border bg-surface p-5"><h2 className="editorial-title text-xl font-bold">Add custom creative</h2><div className="mt-4 grid gap-3"><Field name="name" label="Campaign name" required /><SelectField name="format" label="Format"><option value="IMAGE">Image</option><option value="VIDEO">Video</option><option value="HTML">HTML</option></SelectField><Field name="creativeUrl" label="Creative URL" type="url" /><Field name="videoUrl" label="Video URL" type="url" /><Field name="destinationUrl" label="Destination URL" type="url" required /><Field name="altText" label="Alt text" /><Field name="startsAt" label="Start date" type="date" /><Field name="endsAt" label="End date" type="date" /><Button type="submit" variant="brand">Add creative</Button></div></form>}
      </aside>
    </div>
  );
}

function Field({ label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) { return <label className="grid gap-1 text-xs font-bold uppercase tracking-wider text-muted">{label}<input {...props} className="h-10 border bg-background px-3 text-sm font-normal normal-case tracking-normal text-foreground" /></label>; }
function SelectField({ label, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string }) { return <label className="grid gap-1 text-xs font-bold uppercase tracking-wider text-muted">{label}<select {...props} className="h-10 border bg-background px-3 text-sm font-normal normal-case tracking-normal text-foreground">{children}</select></label>; }
