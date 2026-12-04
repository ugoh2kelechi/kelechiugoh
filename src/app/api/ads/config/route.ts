import { getCredential } from "@/lib/credentials";

export async function GET() {
  const publisherId =
    (await getCredential("ADSENSE_PUBLISHER_ID")) ??
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT ??
    null;
  return Response.json({ publisherId });
}
