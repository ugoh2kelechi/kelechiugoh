import { Resend } from "resend";
import { absoluteUrl } from "@/lib/utils";

export async function sendNewsletterVerification(email: string, token: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY is required to send newsletter verification");
  const resend = new Resend(apiKey);
  const verifyUrl = absoluteUrl(`/api/newsletter/verify?token=${encodeURIComponent(token)}`);
  const result = await resend.emails.send({
    from: process.env.NEWSLETTER_FROM ?? "KelechiUgoh.com <briefing@kelechiugoh.com>",
    to: email,
    subject: "Confirm your Kelechi’s Daily Briefing subscription",
    html: `
      <div style="font-family:Arial,sans-serif;max-width:640px;margin:auto;color:#172033">
        <p style="letter-spacing:2px;font-size:11px;text-transform:uppercase;color:#a51c30">KelechiUgoh.com</p>
        <h1 style="font-family:Georgia,serif">The context behind the headlines.</h1>
        <p>Confirm your subscription to Kelechi’s Daily Briefing.</p>
        <p><a href="${verifyUrl}" style="display:inline-block;background:#a51c30;color:white;padding:12px 20px;text-decoration:none;font-weight:bold">Confirm subscription</a></p>
        <p style="font-size:12px;color:#667085">If you did not request this, you can ignore this email.</p>
      </div>
    `,
  });
  if (result.error) throw new Error(result.error.message);
}
