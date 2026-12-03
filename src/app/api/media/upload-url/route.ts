import { Storage } from "@google-cloud/storage";
import { NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { errorResponse, requireAdmin } from "@/lib/authz";
import { requireSecret } from "@/lib/env";
import { assertSameOrigin } from "@/lib/security";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    await requireAdmin();
    const { fileName, contentType } = z.object({
      fileName: z.string().min(1).max(200),
      contentType: z.string().refine((value) => ["image/jpeg", "image/png", "image/webp", "image/avif", "video/mp4"].includes(value)),
    }).parse(await request.json());
    const cleanName = fileName.replace(/[^a-zA-Z0-9._-]/g, "-");
    const objectName = `editorial/${new Date().getFullYear()}/${randomUUID()}-${cleanName}`;
    const bucketName = requireSecret("GCS_MEDIA_BUCKET");
    const bucket = new Storage({ projectId: process.env.GCP_PROJECT_ID }).bucket(bucketName);
    const [uploadUrl] = await bucket.file(objectName).getSignedUrl({
      version: "v4",
      action: "write",
      expires: Date.now() + 10 * 60 * 1000,
      contentType,
    });
    return Response.json({
      uploadUrl,
      publicUrl: `https://storage.googleapis.com/${bucketName}/${objectName}`,
      objectName,
      contentType,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
