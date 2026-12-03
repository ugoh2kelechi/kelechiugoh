"use client";

import { FormEvent, useEffect, useState } from "react";
import { Play, Plus, Radio, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

type Feed = { id: string; name: string; url: string; type: string; region: string; credibilityScore: number; enabled: boolean; lastError: string | null; runs: { status: string; itemsDrafted: number; startedAt: string }[]; category: { id: string; name: string } | null };
type Category = { id: string; name: string };

export function FeedsManager() {
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [open, setOpen] = useState(false);

  const load = async () => {
    const [feedResponse, categoryResponse] = await Promise.all([fetch("/api/admin/feeds"), fetch("/api/categories")]);
    setFeeds((await feedResponse.json()).feeds ?? []);
    setCategories((await categoryResponse.json()).categories ?? []);
  };
  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/admin/feeds"), fetch("/api/categories")])
      .then(async ([feedResponse, categoryResponse]) => {
        const [feedData, categoryData] = await Promise.all([feedResponse.json(), categoryResponse.json()]);
        if (active) {
          setFeeds(feedData.feeds ?? []);
          setCategories(categoryData.categories ?? []);
        }
      });
    return () => { active = false; };
  }, []);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const response = await fetch("/api/admin/feeds", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...data, credibilityScore: Number(data.credibilityScore), enabled: true, runNow: true }),
    });
    const payload = await response.json();
    if (!response.ok) return toast.error(payload.error ?? "Feed could not be added.");
    toast.success("Feed added and ingestion started.");
    event.currentTarget.reset();
    setOpen(false);
    await load();
  }

  async function action(feedId: string, method: string, path = "", body?: unknown) {
    const response = await fetch(`/api/admin/feeds/${feedId}${path}`, {
      method,
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) return toast.error(payload?.error ?? "Feed operation failed.");
    toast.success(method === "DELETE" ? "Feed removed." : "Feed updated.");
    await load();
  }

  return (
    <div className="mt-8">
      <div className="flex justify-end"><Button variant="brand" onClick={() => setOpen(!open)}><Plus className="size-4" /> Add feed</Button></div>
      {open && (
        <form onSubmit={create} className="mt-5 grid gap-4 border bg-surface p-6 md:grid-cols-2">
          <Field name="name" label="Feed name" required placeholder="Reuters Africa" />
          <Field name="url" label="RSS or News API URL" required type="url" placeholder="https://…" />
          <SelectField name="type" label="Feed type"><option value="RSS">RSS</option><option value="NEWS_API">NewsAPI JSON endpoint</option><option value="GNEWS">GNews JSON endpoint</option></SelectField>
          <SelectField name="region" label="Region"><option>Nigeria</option><option>West Africa</option><option>USA</option><option>UK</option><option>Europe</option><option>Global</option></SelectField>
          <Field name="credibilityScore" label="Credibility score (0–100)" type="number" min="0" max="100" defaultValue="75" />
          <SelectField name="categoryId" label="Draft category"><option value="">Select category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</SelectField>
          <div className="md:col-span-2"><Button type="submit" variant="brand">Add and run</Button></div>
        </form>
      )}
      <div className="mt-6 grid gap-4">
        {feeds.map((feed) => (
          <article key={feed.id} className="border bg-surface p-5">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
              <div className="min-w-0"><div className="flex items-center gap-2"><Radio className="size-4 text-brand" /><h2 className="font-bold">{feed.name}</h2><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${feed.enabled ? "bg-green-100 text-green-800" : "bg-slate-200 text-slate-700"}`}>{feed.enabled ? "ACTIVE" : "PAUSED"}</span></div><p className="mt-2 truncate text-xs text-muted">{feed.url}</p><p className="mt-2 text-xs font-semibold">{feed.region} · {feed.type} · credibility {feed.credibilityScore}/100 · {feed.category?.name ?? "No category"}</p>{feed.lastError && <p className="mt-3 text-sm text-red-600">{feed.lastError}</p>}</div>
              <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => action(feed.id, "POST", "/run")}><Play className="size-3" /> Run now</Button><Button size="sm" variant="outline" onClick={() => action(feed.id, "PATCH", "", { enabled: !feed.enabled })}>{feed.enabled ? "Pause" : "Enable"}</Button><Button size="sm" variant="ghost" onClick={() => confirm("Remove this feed?") && action(feed.id, "DELETE")}><Trash2 className="size-3 text-red-600" /></Button></div>
            </div>
            <div className="mt-4 border-t pt-3 text-xs text-muted">{feed.runs[0] ? `Latest: ${feed.runs[0].status} · ${feed.runs[0].itemsDrafted} draft(s)` : "Not run yet"}</div>
          </article>
        ))}
      </div>
    </div>
  );
}

function Field({ label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className="grid gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">{label}<input {...props} className="h-10 border bg-background px-3 text-sm font-normal normal-case tracking-normal text-foreground outline-none focus:border-brand" /></label>;
}
function SelectField({ label, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return <label className="grid gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">{label}<select {...props} className="h-10 border bg-background px-3 text-sm font-normal normal-case tracking-normal text-foreground outline-none focus:border-brand">{children}</select></label>;
}
