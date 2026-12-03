import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { absoluteUrl } from "@/lib/utils";

export async function GET(request: NextRequest) {
  const parsed = z.object({ email: z.email(), token: z.string().min(8) }).safeParse({
    email: request.nextUrl.searchParams.get("email"),
    token: request.nextUrl.searchParams.get("token"),
  });
  if (!parsed.success) return NextResponse.redirect(absoluteUrl("/newsletter?status=invalid"));
  const expected = await db.subscriber.findUnique({ where: { email: parsed.data.email } });
  if (!expected || expected.unsubscribeToken !== parsed.data.token) {
    return NextResponse.redirect(absoluteUrl("/newsletter?status=invalid"));
  }
  await db.subscriber.update({
    where: { email: parsed.data.email },
    data: { status: "UNSUBSCRIBED", unsubscribedAt: new Date(), verificationToken: null, unsubscribeToken: null },
  });
  return NextResponse.redirect(absoluteUrl("/newsletter?status=unsubscribed"));
}
