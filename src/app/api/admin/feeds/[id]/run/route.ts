import { NextRequest } from "next/server";
import { UserRole } from "@prisma/client";
import { errorResponse, requireAdmin } from "@/lib/authz";
import { runIngestion } from "@/lib/ingestion";
import { assertSameOrigin } from "@/lib/security";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const session = await requireAdmin(UserRole.SENIOR_EDITOR);
    const { id } = await params;
    await runIngestion(id, session.user.id);
    return Response.json({ completed: true });
  } catch (error) {
    return errorResponse(error);
  }
}
