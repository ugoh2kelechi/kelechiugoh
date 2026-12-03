import { UserRole } from "@prisma/client";
import type { Session } from "next-auth";
import { ZodError } from "zod";
import { auth } from "@/lib/auth";

export class AppError extends Error {
  constructor(
    message: string,
    readonly status = 400,
    readonly code = "BAD_REQUEST",
  ) {
    super(message);
  }
}

type AuthenticatedSession = Session & {
  user: NonNullable<Session["user"]> & {
    id: string;
    role: UserRole;
  };
};

export async function requireAdmin(
  minimum: UserRole = UserRole.CONTRIBUTOR,
): Promise<AuthenticatedSession> {
  const session = await auth();
  const role = session?.user?.role as UserRole | undefined;
  if (!role) throw new AppError("Authentication required", 401, "UNAUTHENTICATED");

  const rank: Record<UserRole, number> = {
    [UserRole.CONTRIBUTOR]: 1,
    [UserRole.SENIOR_EDITOR]: 2,
    [UserRole.SUPER_ADMIN]: 3,
  };
  if (rank[role] < rank[minimum]) {
    throw new AppError("You do not have permission to perform this action", 403, "FORBIDDEN");
  }
  return session as AuthenticatedSession;
}

export function errorResponse(error: unknown) {
  if (error instanceof AppError) {
    return Response.json({ error: error.message, code: error.code }, { status: error.status });
  }
  if (error instanceof ZodError) {
    return Response.json(
      { error: "Request validation failed", code: "VALIDATION_ERROR", issues: error.issues },
      { status: 422 },
    );
  }
  console.error(error);
  return Response.json({ error: "An unexpected server error occurred" }, { status: 500 });
}
