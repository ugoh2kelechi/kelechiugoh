import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { SocialPlatform, AuditAction } from "@prisma/client";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/authz";
import { encryptSecret } from "@/lib/crypto";
import { db } from "@/lib/db";
import { absoluteUrl } from "@/lib/utils";
import { requireCredential } from "@/lib/credentials";

export async function GET(request: NextRequest, { params }: { params: Promise<{ platform: string }> }) {
  const session = await requireAdmin("SUPER_ADMIN");
  const { platform: routePlatform } = await params;
  const platform = routePlatform.toUpperCase() as SocialPlatform;
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieStore = await cookies();
  const expectedState = cookieStore.get(`social_oauth_state_${routePlatform}`)?.value;
  const verifier = cookieStore.get(`social_oauth_verifier_${routePlatform}`)?.value;
  if (!code || !state || state !== expectedState) return redirectWithError("oauth-state-invalid");

  try {
    const callback = absoluteUrl(`/api/social/oauth/${routePlatform}/callback`);
    let token: Record<string, unknown>;
    let account: { id: string; name: string } | null = null;
    let scopes: string[] = [];

    if (platform === SocialPlatform.X) {
      token = await formToken("https://api.x.com/2/oauth2/token", {
        code,
        grant_type: "authorization_code",
        client_id: await credential("X_CLIENT_ID"),
        redirect_uri: callback,
        code_verifier: verifier ?? "",
      }, `Basic ${Buffer.from(`${await credential("X_CLIENT_ID")}:${await credential("X_CLIENT_SECRET")}`).toString("base64")}`);
      const profile = await jsonFetch("https://api.x.com/2/users/me", token.access_token as string);
      account = { id: String(profile.data?.id), name: String(profile.data?.name ?? profile.data?.username) };
      scopes = String(token.scope ?? "").split(" ");
    } else if (platform === SocialPlatform.FACEBOOK || platform === SocialPlatform.INSTAGRAM) {
      const result = await jsonFetch(
        `https://graph.facebook.com/v23.0/oauth/access_token?client_id=${encodeURIComponent(await credential("FACEBOOK_APP_ID"))}&redirect_uri=${encodeURIComponent(callback)}&client_secret=${encodeURIComponent(await credential("FACEBOOK_APP_SECRET"))}&code=${encodeURIComponent(code)}`,
      );
      const pages = await jsonFetch(`https://graph.facebook.com/v23.0/me/accounts?fields=id,name,access_token,instagram_business_account&access_token=${encodeURIComponent(String(result.access_token))}`);
      const page = pages.data?.[0];
      if (!page) throw new Error("No Facebook Page is available to connect");
      account = { id: String(page.id), name: String(page.name) };
      token = { access_token: page.access_token, scope: "pages_manage_posts pages_read_engagement" };
      if (platform === SocialPlatform.INSTAGRAM && page.instagram_business_account?.id) {
        account = { id: String(page.instagram_business_account.id), name: `${page.name} (Instagram)` };
        token.scope = "instagram_basic instagram_content_publish";
      }
      scopes = String(token.scope).split(" ");
    } else if (platform === SocialPlatform.LINKEDIN) {
      token = await formToken("https://www.linkedin.com/oauth/v2/accessToken", {
        code,
        grant_type: "authorization_code",
        client_id: await credential("LINKEDIN_CLIENT_ID"),
        client_secret: await credential("LINKEDIN_CLIENT_SECRET"),
        redirect_uri: callback,
      });
      const profile = await jsonFetch("https://api.linkedin.com/v2/userinfo", token.access_token as string);
      account = { id: String(profile.sub), name: String(profile.name ?? profile.email) };
      scopes = String(token.scope ?? "").split(" ");
    } else {
      return redirectWithError("oauth-not-supported");
    }

    if (!account) throw new Error("Connected account could not be identified");
    const connection = await db.socialConnection.upsert({
      where: { platform_accountId: { platform, accountId: account.id } },
      update: {
        accountName: account.name,
        accessToken: encryptSecret(String(token.access_token)),
        refreshToken: token.refresh_token ? encryptSecret(String(token.refresh_token)) : null,
        scopes,
        expiresAt: token.expires_in ? new Date(Date.now() + Number(token.expires_in) * 1000) : null,
        enabled: true,
      },
      create: {
        platform,
        accountName: account.name,
        accountId: account.id,
        accessToken: encryptSecret(String(token.access_token)),
        refreshToken: token.refresh_token ? encryptSecret(String(token.refresh_token)) : null,
        scopes,
        expiresAt: token.expires_in ? new Date(Date.now() + Number(token.expires_in) * 1000) : null,
      },
    });
    await audit({ actorId: session.user.id, action: AuditAction.CONNECT_SOCIAL, entity: "SocialConnection", entityId: connection.id, after: { platform, accountName: account.name } });
    return NextResponse.redirect(absoluteUrl("/admin/social?connected=1"));
  } catch (error) {
    console.error(error);
    return redirectWithError("oauth-failed");
  }
}

function credential(
  name:
    | "X_CLIENT_ID"
    | "X_CLIENT_SECRET"
    | "FACEBOOK_APP_ID"
    | "FACEBOOK_APP_SECRET"
    | "LINKEDIN_CLIENT_ID"
    | "LINKEDIN_CLIENT_SECRET",
) {
  return requireCredential(name);
}

async function formToken(endpoint: string, body: Record<string, string>, authorization?: string) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", ...(authorization ? { authorization } : {}) },
    body: new URLSearchParams(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(JSON.stringify(result));
  return result;
}

async function jsonFetch(endpoint: string, bearer?: string) {
  const response = await fetch(endpoint, { headers: bearer ? { authorization: `Bearer ${bearer}` } : undefined });
  const result = await response.json();
  if (!response.ok) throw new Error(JSON.stringify(result));
  return result;
}

function redirectWithError(error: string) {
  return NextResponse.redirect(absoluteUrl(`/admin/social?error=${error}`));
}
