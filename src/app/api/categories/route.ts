import { db } from "@/lib/db";
import { errorResponse } from "@/lib/authz";

export async function GET() {
  try {
    const categories = await db.category.findMany({ orderBy: { sortOrder: "asc" } });
    return Response.json({ categories });
  } catch (error) {
    return errorResponse(error);
  }
}
