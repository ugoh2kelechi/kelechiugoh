import { randomBytes, createHash } from "node:crypto";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { SocialPlatform } from "@prisma/client";
import { requireAdmin } from "@/lib/authz";
import { absoluteUrl } from "@/lib/utils";
import { requireCredential } from "@/lib/credentials";

export async function GET(request: NextRequest, { params }: { params: Promise<{ platform: string }> }) {
  await requireAdmin("SUPER_ADMIN");
  const { platform } = await params;
  const normalized = platform.toUpperCase() as SocialPlatform;
  const state = randomBytes(24).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const cookieStore = await cookies();
  cookieStore.set(`social_oauth_state_${platform}`, state, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600 });
  cookieStore.set(`social_oauth_verifier_${platform}`, verifier, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600 });
  const callback = absoluteUrl(`/api/social/oauth/${platform}/callback`);
  let target: URL;

  if (normalized === SocialPlatform.X) {
    target = new URL("https://twitter.com/i/oauth2/authorize");
    target.search = new URLSearchParams({
      response_type: "code",
      client_id: await required("X_CLIENT_ID"),
      redirect_uri: callback,
      scope: "tweet.read tweet.write users.read offline.access",
      state,
      code_challenge: createHash("sha256").update(verifier).digest("base64url"),
      code_challenge_method: "S256",
    }).toString();
  } else if (normalized === SocialPlatform.FACEBOOK || normalized === SocialPlatform.INSTAGRAM) {
    target = new URL("https://www.facebook.com/v23.0/dialog/oauth");
    target.search = new URLSearchParams({
      client_id: await required("FACEBOOK_APP_ID"),
      redirect_uri: callback,
      state,
      response_type: "code",
      scope: "pages_show_list,pages_read_engagement,pages_manage_posts,instagram_basic,instagram_content_publish",
    }).toString();
  } else if (normalized === SocialPlatform.LINKEDIN) {
    target = new URL("https://www.linkedin.com/oauth/v2/authorization");
    target.search = new URLSearchParams({
      response_type: "code",
      client_id: await required("LINKEDIN_CLIENT_ID"),
      redirect_uri: callback,
      state,
      scope: "openid profile email w_member_social",
    }).toString();
  } else {
    return NextResponse.redirect(absoluteUrl("/admin/social?error=oauth-not-supported"));
  }
  return NextResponse.redirect(target);
}

function required(
  name:
    | "X_CLIENT_ID"
    | "FACEBOOK_APP_ID"
    | "LINKEDIN_CLIENT_ID",
) {
  return requireCredential(name);
}
