import { SettingsManager } from "@/components/admin/settings-manager";

export default function SettingsPage() {
  return <div><p className="text-xs font-black uppercase tracking-[0.2em] text-brand">Access & policy</p><h1 className="editorial-title mt-2 text-4xl font-black">Team & platform settings</h1><SettingsManager /></div>;
}
