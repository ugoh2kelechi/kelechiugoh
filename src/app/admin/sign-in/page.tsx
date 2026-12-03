import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { SignInForm } from "@/components/admin/sign-in-form";

export const metadata: Metadata = { title: "Editorial Desk Sign In", robots: { index: false } };

export default async function SignInPage() {
  const session = await auth();
  if (session?.user) redirect("/admin");
  return (
    <main className="grid min-h-[70vh] place-items-center bg-[#101923] px-4 py-16 text-white">
      <div className="w-full max-w-md border border-white/15 bg-white/5 p-8 backdrop-blur">
        <p className="text-xs font-black uppercase tracking-[0.22em] text-red-300">KelechiUgoh.com</p>
        <h1 className="editorial-title mt-3 text-4xl font-bold">Editorial desk</h1>
        <p className="mt-3 text-sm leading-6 text-slate-300">Sign in with your approved editorial account. Two-factor verification is required when enabled.</p>
        <SignInForm />
      </div>
    </main>
  );
}
