import { Prisma } from "@prisma/client";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { db } from "@/lib/db";

export const PROVIDER_CREDENTIALS = [
  "OPENAI_API_KEY",
  "ANTHROPIC_API_KEY",
  "NEWS_API_KEY",
  "GNEWS_API_KEY",
  "X_CLIENT_ID",
  "X_CLIENT_SECRET",
  "FACEBOOK_APP_ID",
  "FACEBOOK_APP_SECRET",
  "LINKEDIN_CLIENT_ID",
  "LINKEDIN_CLIENT_SECRET",
  "TELEGRAM_BOT_TOKEN",
  "WHATSAPP_ACCESS_TOKEN",
  "WHATSAPP_PHONE_NUMBER_ID",
] as const;

export type ProviderCredentialName = (typeof PROVIDER_CREDENTIALS)[number];

const settingKey = (name: string) => `credentials.${name}`;

export async function getCredential(
  name: ProviderCredentialName | "ADSENSE_PUBLISHER_ID",
): Promise<string | undefined> {
  const key =
    name === "ADSENSE_PUBLISHER_ID"
      ? "adsense.publisherId"
      : settingKey(name);
  const setting = await db.siteSetting.findUnique({ where: { key } });
  if (setting?.value) {
    if (typeof setting.value === "string") return setting.value;
    if (
      typeof setting.value === "object" &&
      "encrypted" in setting.value &&
      typeof setting.value.encrypted === "string"
    ) {
      return decryptSecret(setting.value.encrypted);
    }
  }
  return process.env[name];
}

export async function requireCredential(
  name: ProviderCredentialName | "ADSENSE_PUBLISHER_ID",
) {
  const value = await getCredential(name);
  if (!value) throw new Error(`${name} is required for this operation`);
  return value;
}

export async function credentialStatus() {
  const settings = await db.siteSetting.findMany({
    where: {
      key: {
        in: [
          ...PROVIDER_CREDENTIALS.map(settingKey),
          "adsense.publisherId",
          "ai.provider",
        ],
      },
    },
  });
  const configured = Object.fromEntries(
    PROVIDER_CREDENTIALS.map((name) => [
      name,
      Boolean(
        settings.some((setting) => setting.key === settingKey(name)) ||
          process.env[name],
      ),
    ]),
  );
  const providerSetting = settings.find(
    (setting) => setting.key === "ai.provider",
  );
  const publisherSetting = settings.find(
    (setting) => setting.key === "adsense.publisherId",
  );
  return {
    configured,
    aiProvider:
      typeof providerSetting?.value === "string"
        ? providerSetting.value
        : process.env.AI_PROVIDER ?? "openai",
    adsensePublisherId:
      typeof publisherSetting?.value === "string"
        ? publisherSetting.value
        : process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "",
  };
}

export function saveCredential(
  name: ProviderCredentialName,
  value: string,
  updatedBy: string,
) {
  return db.siteSetting.upsert({
    where: { key: settingKey(name) },
    update: {
      value: { encrypted: encryptSecret(value) } satisfies Prisma.InputJsonValue,
      updatedBy,
    },
    create: {
      key: settingKey(name),
      value: { encrypted: encryptSecret(value) } satisfies Prisma.InputJsonValue,
      updatedBy,
    },
  });
}

export function removeCredential(name: ProviderCredentialName) {
  return db.siteSetting.deleteMany({ where: { key: settingKey(name) } });
}
