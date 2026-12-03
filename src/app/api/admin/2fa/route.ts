import { randomBytes, createHash } from "node:crypto";
import { NextRequest } from "next/server";
import QRCode from "qrcode";
import { generateSecret, generateURI, verifySync } from "otplib";
import { z } from "zod";
import { AuditAction } from "@prisma/client";
import { audit } from "@/lib/audit";
import { AppError, errorResponse, requireAdmin } from "@/lib/authz";
import { db } from "@/lib/db";
import { assertSameOrigin } from "@/lib/security";

export async function GET() {
  try {
    const session = await requireAdmin();
    const secret = generateSecret();
    await db.user.update({ where: { id: session.user.id }, data: { twoFactorSecret: secret, twoFactorEnabled: false } });
    const uri = generateURI({
      issuer: "KelechiUgoh Editorial Desk",
      label: session.user.email ?? session.user.id,
      secret,
    });
    const qrCode = await QRCode.toDataURL(uri);
    return Response.json({ qrCode, secret });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const session = await requireAdmin();
    const { code } = z.object({ code: z.string().length(6) }).parse(await request.json());
    const user = await db.user.findUniqueOrThrow({ where: { id: session.user.id } });
    if (!user.twoFactorSecret || !verifySync({ token: code, secret: user.twoFactorSecret }).valid) {
      throw new AppError("The authentication code is invalid", 400, "INVALID_2FA_CODE");
    }
    const recoveryCodes = Array.from({ length: 10 }, () => randomBytes(8).toString("hex").toUpperCase());
    await db.$transaction([
      db.user.update({ where: { id: user.id }, data: { twoFactorEnabled: true } }),
      db.twoFactorRecoveryCode.deleteMany({ where: { userId: user.id } }),
      db.twoFactorRecoveryCode.createMany({
        data: recoveryCodes.map((value) => ({
          userId: user.id,
          codeHash: createHash("sha256").update(value).digest("hex"),
        })),
      }),
    ]);
    await audit({ actorId: user.id, action: AuditAction.UPDATE, entity: "User", entityId: user.id, after: { twoFactorEnabled: true } });
    return Response.json({ enabled: true, recoveryCodes });
  } catch (error) {
    return errorResponse(error);
  }
}
