"use client";

import { FormEvent, useEffect, useState } from "react";
import QRCode from "next/image";
import { ShieldCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

type User = { id: string; name: string | null; email: string; role: string; twoFactorEnabled: boolean };

export function SettingsManager() {
  const [users, setUsers] = useState<User[]>([]);
  const [qrCode, setQrCode] = useState("");
  const [secret, setSecret] = useState("");
  const [tone, setTone] = useState("Insightful, balanced, authoritative, empathetic, and useful to civic-minded readers.");
  const [confirmCode, setConfirmCode] = useState("");
  const [sendgridKey, setSendgridKey] = useState("");
  const [emailFrom, setEmailFrom] = useState("briefing@kelechiugoh.com");
  const [sendgridConfigured, setSendgridConfigured] = useState(false);

  const load = async () => {
    const [team, settings] = await Promise.all([fetch("/api/admin/team").then((response) => response.json()), fetch("/api/admin/settings").then((response) => response.json())]);
    setUsers(team.users ?? []);
    setTone(settings.settings?.["ai.tone"] ?? tone);
  };
  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/admin/team").then((response) => response.json()),
      fetch("/api/admin/settings").then((response) => response.json()),
      fetch("/api/admin/email-settings").then((response) => response.json()),
    ]).then(([team, settings, email]) => {
      if (active) {
        setUsers(team.users ?? []);
        setTone(settings.settings?.["ai.tone"] ?? "Insightful, balanced, authoritative, empathetic, and useful to civic-minded readers.");
        setEmailFrom(email.from ?? "briefing@kelechiugoh.com");
        setSendgridConfigured(Boolean(email.hasApiKey));
      }
    });
    return () => { active = false; };
  }, []);

  async function addUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    const response = await fetch("/api/admin/team", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const result = await response.json();
    if (!response.ok) return toast.error(result.error ?? "User could not be added.");
    toast.success("Editorial account created.");
    event.currentTarget.reset();
    await load();
  }

  async function saveTone() {
    const response = await fetch("/api/admin/settings", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ "ai.tone": tone }) });
    if (!response.ok) return toast.error("Settings could not be saved.");
    toast.success("AI tone saved for the ingestion pipeline.");
  }

  async function setup2fa() {
    const response = await fetch("/api/admin/2fa");
    const result = await response.json();
    if (!response.ok) return toast.error(result.error ?? "2FA setup could not start.");
    setQrCode(result.qrCode);
    setSecret(result.secret);
  }

  async function confirm2fa() {
    const response = await fetch("/api/admin/2fa", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: confirmCode }) });
    const result = await response.json();
    if (!response.ok) return toast.error(result.error ?? "The code could not be verified.");
    toast.success("Two-factor authentication enabled. Save the recovery codes shown below.");
    alert(`Recovery codes (store securely):\n\n${result.recoveryCodes.join("\n")}`);
    setQrCode("");
    await load();
  }

  async function saveEmailSettings() {
    const response = await fetch("/api/admin/email-settings", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ apiKey: sendgridKey || undefined, from: emailFrom }),
    });
    const result = await response.json();
    if (!response.ok) return toast.error(result.error ?? "SendGrid settings could not be saved.");
    setSendgridKey("");
    if (sendgridKey) setSendgridConfigured(true);
    toast.success("SendGrid settings saved securely.");
  }

  return (
    <div className="mt-8 grid gap-8 xl:grid-cols-2">
      <section className="border bg-surface p-6"><div className="flex items-center gap-2"><UserPlus className="size-5 text-brand" /><h2 className="editorial-title text-2xl font-bold">Editorial team</h2></div><div className="mt-5 divide-y border-y">{users.map((user) => <div key={user.id} className="flex items-center justify-between gap-4 py-4"><div><p className="font-bold">{user.name ?? user.email}</p><p className="text-xs text-muted">{user.email}</p></div><div className="text-right"><p className="text-[10px] font-black uppercase tracking-wider">{user.role.replace("_", " ")}</p><p className="text-xs text-muted">2FA {user.twoFactorEnabled ? "enabled" : "not enabled"}</p></div></div>)}</div><form onSubmit={addUser} className="mt-6 grid gap-3"><h3 className="font-bold">Add contributor or editor</h3><Field name="name" label="Full name" required /><Field name="email" label="Email" type="email" required /><Field name="password" label="Temporary password (12+ chars)" type="password" minLength={12} required /><label className="grid gap-1 text-xs font-bold">Role<select name="role" className="h-10 border bg-background px-3 font-normal"><option value="CONTRIBUTOR">Contributor</option><option value="SENIOR_EDITOR">Senior Editor</option></select></label><Button type="submit" variant="brand">Create account</Button></form></section>
      <div className="space-y-8">
        <section className="border bg-surface p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="editorial-title text-2xl font-bold">SendGrid email</h2>
            <span className={`rounded-full px-2 py-1 text-[10px] font-black ${sendgridConfigured ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-900"}`}>
              {sendgridConfigured ? "CONFIGURED" : "NOT CONFIGURED"}
            </span>
          </div>
          <p className="mt-3 text-sm leading-6 text-muted">
            Add a Mail Send API key. The key is encrypted before storage and is never shown
            again in this dashboard.
          </p>
          <div className="mt-4 grid gap-3">
            <Field
              label="SendGrid API key"
              type="password"
              value={sendgridKey}
              onChange={(event) => setSendgridKey(event.target.value)}
              autoComplete="off"
              placeholder={sendgridConfigured ? "Leave blank to keep existing key" : "SG..."}
            />
            <Field
              label="Verified sender email"
              type="email"
              value={emailFrom}
              onChange={(event) => setEmailFrom(event.target.value)}
            />
            <Button type="button" onClick={saveEmailSettings}>Save SendGrid settings</Button>
          </div>
        </section>
        <section className="border bg-surface p-6"><h2 className="editorial-title text-2xl font-bold">AI editorial voice</h2><textarea value={tone} onChange={(event) => setTone(event.target.value)} className="mt-5 min-h-32 w-full border bg-background p-3 text-sm outline-none focus:border-brand" /><Button className="mt-3" onClick={saveTone}>Save tone</Button></section>
        <section className="border bg-surface p-6"><div className="flex items-center gap-2"><ShieldCheck className="size-5 text-brand" /><h2 className="editorial-title text-2xl font-bold">Two-factor authentication</h2></div><p className="mt-3 text-sm leading-6 text-muted">Use an authenticator app for newsroom accounts. Recovery codes are shown once.</p>{!qrCode ? <Button className="mt-4" onClick={setup2fa}>Set up 2FA</Button> : <div className="mt-5"><QRCode src={qrCode} alt="2FA QR code" width={220} height={220} unoptimized /><p className="mt-3 break-all text-xs text-muted">Manual key: {secret}</p><div className="mt-4 flex gap-2"><input value={confirmCode} onChange={(event) => setConfirmCode(event.target.value)} inputMode="numeric" maxLength={6} placeholder="6-digit code" className="h-10 border bg-background px-3 text-sm" /><Button onClick={confirm2fa}>Verify & enable</Button></div></div>}</section>
      </div>
    </div>
  );
}
function Field({ label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) { return <label className="grid gap-1 text-xs font-bold">{label}<input {...props} className="h-10 border bg-background px-3 font-normal" /></label>; }
