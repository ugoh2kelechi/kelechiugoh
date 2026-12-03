import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { absoluteUrl } from "@/lib/utils";
import { randomBytes } from "node:crypto";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!token) return NextResponse.redirect(absoluteUrl("/newsletter?status=invalid"));
  const subscriber = await db.subscriber.updateMany({
    where: { verificationToken: token },
    data: { status: "VERIFIED", verifiedAt: new Date(), verificationToken: null, unsubscribeToken: randomBytes(24).toString("hex") },
  });
  return NextResponse.redirect(
    absoluteUrl(`/newsletter?status=${subscriber.count ? "verified" : "invalid"}`),
  );
}
