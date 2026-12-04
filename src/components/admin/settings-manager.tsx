"use client";

import { FormEvent, useEffect, useState } from "react";
import QRCode from "next/image";
import * as Tabs from "@radix-ui/react-tabs";
import { Bot, KeyRound, Mail, ShieldCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

type User = { id: string; name: string | null; email: string; role: string; twoFactorEnabled: boolean };

export function SettingsManager() {
  const [activeTab, setActiveTab] = useState("team");
  const [users, setUsers] = useState<User[]>([]);
  const [qrCode, setQrCode] = useState("");
  const [secret, setSecret] = useState("");
  const [tone, setTone] = useState("Insightful, balanced, authoritative, empathetic, and useful to civic-minded readers.");
  const [confirmCode, setConfirmCode] = useState("");
  const [sendgridKey, setSendgridKey] = useState("");
  const [emailFrom, setEmailFrom] = useState("briefing@kelechiugoh.com");
  const [sendgridConfigured, setSendgridConfigured] = useState(false);
  const [credentialStatus, setCredentialStatus] = useState<Record<string, boolean>>({});
  const [credentialValues, setCredentialValues] = useState<Record<string, string>>({});
  const [aiProvider, setAiProvider] = useState("openai");
  const [adsensePublisherId, setAdsensePublisherId] = useState("");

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
      fetch("/api/admin/credentials").then((response) => response.json()),
    ]).then(([team, settings, email, credentials]) => {
      if (active) {
        setUsers(team.users ?? []);
        setTone(settings.settings?.["ai.tone"] ?? "Insightful, balanced, authoritative, empathetic, and useful to civic-minded readers.");
        setEmailFrom(email.from ?? "briefing@kelechiugoh.com");
        setSendgridConfigured(Boolean(email.hasApiKey));
        setCredentialStatus(credentials.configured ?? {});
        setAiProvider(credentials.aiProvider ?? "openai");
        setAdsensePublisherId(credentials.adsensePublisherId ?? "");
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

  async function saveProviderCredentials(clear: string[] = []) {
    const values = Object.fromEntries(
      Object.entries(credentialValues).filter(([, value]) => value.trim()),
    );
    const response = await fetch("/api/admin/credentials", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        values,
        clear,
        aiProvider,
        adsensePublisherId,
      }),
    });
    const result = await response.json();
    if (!response.ok) {
      toast.error(result.error ?? "Provider credentials could not be saved.");
      return;
    }
    setCredentialValues({});
    setCredentialStatus(result.configured ?? {});
    setAiProvider(result.aiProvider ?? aiProvider);
    setAdsensePublisherId(result.adsensePublisherId ?? "");
    toast.success(
      clear.length
        ? "Provider credential removed."
        : "Provider credentials saved securely.",
    );
  }

  return (
    <Tabs.Root value={activeTab} onValueChange={setActiveTab} className="mt-8">
      <Tabs.List
        aria-label="Platform settings sections"
        className="hide-scrollbar flex overflow-x-auto border-b border-border"
      >
        <SettingsTab value="team" icon={<UserPlus className="size-4" />}>Editorial team</SettingsTab>
        <SettingsTab value="email" icon={<Mail className="size-4" />}>Email</SettingsTab>
        <SettingsTab value="integrations" icon={<KeyRound className="size-4" />}>Integrations</SettingsTab>
        <SettingsTab value="ai" icon={<Bot className="size-4" />}>AI editorial</SettingsTab>
        <SettingsTab value="security" icon={<ShieldCheck className="size-4" />}>Security</SettingsTab>
      </Tabs.List>

      <Tabs.Content value="team" className="pt-7 outline-none">
        <section className="border bg-surface p-6">
          <div className="flex items-center gap-2"><UserPlus className="size-5 text-brand" /><h2 className="editorial-title text-2xl font-bold">Editorial team</h2></div>
          <div className="mt-5 divide-y border-y">
            {users.map((user) => <div key={user.id} className="flex items-center justify-between gap-4 py-4"><div><p className="font-bold">{user.name ?? user.email}</p><p className="text-xs text-muted">{user.email}</p></div><div className="text-right"><p className="text-[10px] font-black uppercase tracking-wider">{user.role.replace("_", " ")}</p><p className="text-xs text-muted">2FA {user.twoFactorEnabled ? "enabled" : "not enabled"}</p></div></div>)}
          </div>
          <form onSubmit={addUser} className="mt-6 grid max-w-2xl gap-3">
            <h3 className="font-bold">Add contributor or editor</h3>
            <div className="grid gap-3 md:grid-cols-2">
              <Field name="name" label="Full name" required />
              <Field name="email" label="Email" type="email" required />
              <Field name="password" label="Temporary password (12+ chars)" type="password" minLength={12} required />
              <label className="grid gap-1 text-xs font-bold">Role<select name="role" className="h-10 border bg-background px-3 font-normal"><option value="CONTRIBUTOR">Contributor</option><option value="SENIOR_EDITOR">Senior Editor</option></select></label>
            </div>
            <Button type="submit" variant="brand" className="w-fit">Create account</Button>
          </form>
        </section>
      </Tabs.Content>

      <Tabs.Content value="email" className="pt-7 outline-none">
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
      </Tabs.Content>

      <Tabs.Content value="integrations" className="pt-7 outline-none">
        <section className="border bg-surface p-6">
          <div className="flex items-center gap-2">
            <KeyRound className="size-5 text-brand" />
            <h2 className="editorial-title text-2xl font-bold">Provider credentials</h2>
          </div>
          <p className="mt-3 text-sm leading-6 text-muted">
            Super Admin credentials are encrypted before storage and are never shown
            again. Leave an existing field blank to keep it.
          </p>

          <CredentialGroup
            title="AI editorial engine"
            fields={[
              ["OPENAI_API_KEY", "OpenAI API key"],
              ["ANTHROPIC_API_KEY", "Anthropic API key"],
            ]}
            status={credentialStatus}
            values={credentialValues}
            onValue={setCredentialValues}
            onClear={(name) => saveProviderCredentials([name])}
          >
            <label className="grid gap-1 text-xs font-bold">
              Active provider
              <select value={aiProvider} onChange={(event) => setAiProvider(event.target.value)} className="h-10 border bg-background px-3 font-normal">
                <option value="openai">OpenAI</option>
                <option value="anthropic">Anthropic</option>
              </select>
            </label>
          </CredentialGroup>

          <CredentialGroup
            title="News APIs"
            fields={[
              ["NEWS_API_KEY", "NewsAPI key"],
              ["GNEWS_API_KEY", "GNews key"],
            ]}
            status={credentialStatus}
            values={credentialValues}
            onValue={setCredentialValues}
            onClear={(name) => saveProviderCredentials([name])}
          />

          <CredentialGroup
            title="X OAuth"
            fields={[
              ["X_CLIENT_ID", "Client ID"],
              ["X_CLIENT_SECRET", "Client secret"],
            ]}
            status={credentialStatus}
            values={credentialValues}
            onValue={setCredentialValues}
            onClear={(name) => saveProviderCredentials([name])}
          />

          <CredentialGroup
            title="Facebook & Instagram OAuth"
            fields={[
              ["FACEBOOK_APP_ID", "App ID"],
              ["FACEBOOK_APP_SECRET", "App secret"],
            ]}
            status={credentialStatus}
            values={credentialValues}
            onValue={setCredentialValues}
            onClear={(name) => saveProviderCredentials([name])}
          />

          <CredentialGroup
            title="LinkedIn OAuth"
            fields={[
              ["LINKEDIN_CLIENT_ID", "Client ID"],
              ["LINKEDIN_CLIENT_SECRET", "Client secret"],
            ]}
            status={credentialStatus}
            values={credentialValues}
            onValue={setCredentialValues}
            onClear={(name) => saveProviderCredentials([name])}
          />

          <CredentialGroup
            title="Telegram & WhatsApp"
            fields={[
              ["TELEGRAM_BOT_TOKEN", "Telegram bot token"],
              ["WHATSAPP_ACCESS_TOKEN", "WhatsApp access token"],
              ["WHATSAPP_PHONE_NUMBER_ID", "WhatsApp phone number ID"],
            ]}
            status={credentialStatus}
            values={credentialValues}
            onValue={setCredentialValues}
            onClear={(name) => saveProviderCredentials([name])}
          >
            <p className="text-xs leading-5 text-muted">
              Configure channel/chat destinations separately under Admin → Social
              channels.
            </p>
          </CredentialGroup>

          <div className="mt-6 border-t pt-5">
            <h3 className="font-bold">AdSense</h3>
            <Field
              label="Publisher ID"
              value={adsensePublisherId}
              onChange={(event) => setAdsensePublisherId(event.target.value)}
              placeholder="ca-pub-..."
            />
            <p className="mt-2 text-xs text-muted">
              Add each placement’s Ad Unit slot ID from Admin → Ad controls.
              No rebuild is required when changing the publisher ID.
            </p>
          </div>

          <Button type="button" variant="brand" className="mt-5 w-full" onClick={() => saveProviderCredentials()}>
            Save provider credentials
          </Button>
        </section>
      </Tabs.Content>

      <Tabs.Content value="ai" className="pt-7 outline-none">
        <section className="border bg-surface p-6">
          <div className="flex items-center gap-2">
            <Bot className="size-5 text-brand" />
            <h2 className="editorial-title text-2xl font-bold">AI editorial voice</h2>
          </div>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
            These instructions guide AI-assisted drafts. Every generated story still
            remains pending until an authorized editor reviews and publishes it.
          </p>
          <textarea value={tone} onChange={(event) => setTone(event.target.value)} className="mt-5 min-h-40 w-full border bg-background p-3 text-sm outline-none focus:border-brand" />
          <Button className="mt-3" onClick={saveTone}>Save tone</Button>
        </section>
      </Tabs.Content>

      <Tabs.Content value="security" className="pt-7 outline-none">
        <section className="border bg-surface p-6">
          <div className="flex items-center gap-2"><ShieldCheck className="size-5 text-brand" /><h2 className="editorial-title text-2xl font-bold">Two-factor authentication</h2></div>
          <p className="mt-3 text-sm leading-6 text-muted">Use an authenticator app for newsroom accounts. Recovery codes are shown once.</p>
          {!qrCode ? <Button className="mt-4" onClick={setup2fa}>Set up 2FA</Button> : <div className="mt-5"><QRCode src={qrCode} alt="2FA QR code" width={220} height={220} unoptimized /><p className="mt-3 break-all text-xs text-muted">Manual key: {secret}</p><div className="mt-4 flex gap-2"><input value={confirmCode} onChange={(event) => setConfirmCode(event.target.value)} inputMode="numeric" maxLength={6} placeholder="6-digit code" className="h-10 border bg-background px-3 text-sm" /><Button onClick={confirm2fa}>Verify & enable</Button></div></div>}
        </section>
      </Tabs.Content>
    </Tabs.Root>
  );
}
function Field({ label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) { return <label className="grid gap-1 text-xs font-bold">{label}<input {...props} className="h-10 border bg-background px-3 font-normal" /></label>; }

function SettingsTab({
  value,
  icon,
  children,
}: {
  value: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Tabs.Trigger
      value={value}
      className="flex shrink-0 items-center gap-2 border-b-2 border-transparent px-4 py-3 text-xs font-bold uppercase tracking-wider text-muted transition-colors hover:text-foreground data-[state=active]:border-brand data-[state=active]:text-brand"
    >
      {icon}
      {children}
    </Tabs.Trigger>
  );
}

function CredentialGroup({
  title,
  fields,
  status,
  values,
  onValue,
  onClear,
  children,
}: {
  title: string;
  fields: [string, string][];
  status: Record<string, boolean>;
  values: Record<string, string>;
  onValue: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  onClear: (name: string) => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="mt-6 border-t pt-5">
      <h3 className="font-bold">{title}</h3>
      <div className="mt-3 grid gap-3">
        {fields.map(([name, label]) => (
          <div key={name} className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <Field
                label={label}
                type="password"
                autoComplete="off"
                value={values[name] ?? ""}
                placeholder={status[name] ? "Configured — leave blank to keep" : "Not configured"}
                onChange={(event) =>
                  onValue((current) => ({ ...current, [name]: event.target.value }))
                }
              />
            </div>
            {status[name] && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => onClear(name)}
                aria-label={`Remove ${label}`}
              >
                Clear
              </Button>
            )}
          </div>
        ))}
        {children}
      </div>
    </div>
  );
}
