import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { compare } from "bcryptjs";
import { verifySync } from "otplib";
import { createHash } from "node:crypto";
import { z } from "zod";
import { AuditAction } from "@prisma/client";
import { db } from "@/lib/db";

const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(8),
  code: z.string().optional(),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
  pages: { signIn: "/admin/sign-in" },
  trustHost: true,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        code: { label: "Authentication code", type: "text" },
      },
      authorize: async (raw) => {
        const credentials = credentialsSchema.safeParse(raw);
        if (!credentials.success) return null;

        const email = credentials.data.email.toLowerCase();
        const user = await db.user.findUnique({ where: { email } });
        if (!user?.passwordHash) return null;

        const validPassword = await compare(credentials.data.password, user.passwordHash);
        if (!validPassword) return null;

        if (user.twoFactorEnabled) {
          const secret = user.twoFactorSecret;
          const code = credentials.data.code?.trim();
          if (!secret || !code) throw new Error("2FA_REQUIRED");

          const validTotp = verifySync({ token: code, secret }).valid;
          if (!validTotp) {
            const recoveryCode = await db.twoFactorRecoveryCode.findUnique({
              where: {
                codeHash: createHash("sha256").update(code.toUpperCase()).digest("hex"),
              },
            });
            if (!recoveryCode || recoveryCode.usedAt || recoveryCode.userId !== user.id) {
              throw new Error("INVALID_2FA_CODE");
            }
            await db.twoFactorRecoveryCode.update({
              where: { id: recoveryCode.id },
              data: { usedAt: new Date() },
            });
          }
        }

        await db.auditLog.create({
          data: {
            actorId: user.id,
            action: AuditAction.LOGIN,
            entity: "User",
            entityId: user.id,
          },
        });

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          role: user.role,
          twoFactorEnabled: user.twoFactorEnabled,
        };
      },
    }),
  ],
  callbacks: {
    jwt: async ({ token, user }) => {
      if (user) {
        token.id = user.id ?? token.sub ?? "";
        token.role = user.role;
        token.twoFactorEnabled = user.twoFactorEnabled;
      }
      return token;
    },
    session: async ({ session, token }) => {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as typeof session.user.role;
        session.user.twoFactorEnabled = token.twoFactorEnabled as boolean;
      }
      return session;
    },
  },
});
