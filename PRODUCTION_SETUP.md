# Production setup and credential guide

## Already configured

- Google Cloud project: `kelechiugoh-5426453`
- Cloud SQL PostgreSQL 16 Enterprise instance: `kelechiugoh-db`
- Machine: `db-f1-micro`, zonal, `us-east1-c`
- Database: `kelechiugoh`
- Application user: `kelechiugoh_app`
- Automated daily backup retention: 7 backups
- Cloud Run service: `kelechiugoh-web` in `us-east1`
- Public Cloud Run URL: `https://kelechiugoh-web-dgb4asuhzq-ue.a.run.app`
- Runtime service account: `kelechiugoh-runtime@kelechiugoh-5426453.iam.gserviceaccount.com`
- Media bucket: `gs://kelechiugoh-media-5426453` with public reads and private writes
- Artifact Registry: `us-east1-docker.pkg.dev/kelechiugoh-5426453/kelechiugoh`
- Cloud Tasks queue: `kelechiugoh-ingestion`
- Scheduler: `kelechiugoh-ingest-every-2h`, every two hours in `Africa/Lagos`
- Prisma migration applied and production seed completed
- Super Admin: `info@ugohsolutions.com`

## Retrieve the generated admin password

The password is stored in Secret Manager and was never committed to the repository:

```bash
gcloud secrets versions access latest \
  --secret=ADMIN_PASSWORD \
  --project=kelechiugoh-5426453
```

Sign in at `/admin/sign-in`, then enable 2FA under `/admin/settings` immediately.
Rotate the generated password after the initial login.

## Provider credentials

Preferred: sign in as Super Admin and open `/admin/settings`. The **Provider
credentials** panel accepts and encrypts:

- OpenAI / Anthropic keys and the active AI provider
- NewsAPI / GNews keys
- X OAuth client ID and secret
- Facebook / Instagram app ID and secret
- LinkedIn OAuth client ID and secret
- Telegram bot token
- WhatsApp access token and phone number ID
- AdSense publisher ID

Existing values are shown only as configured/not configured and are never
returned to the browser. Telegram, WhatsApp, and OAuth account/channel
destinations are connected separately under `/admin/social`.

Command-line alternative:

```bash
chmod +x scripts/configure-providers.sh
./scripts/configure-providers.sh
```

The script securely prompts for each credential, stores it in Secret Manager, grants
the Cloud Run runtime service account access, and updates the running service:

- `OPENAI_API_KEY`
- `ANTHROPIC_API_KEY`
- `NEWS_API_KEY`
- `GNEWS_API_KEY`
- `SENDGRID_API_KEY`
- `X_CLIENT_ID`, `X_CLIENT_SECRET`
- `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`
- `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`
- `TELEGRAM_BOT_TOKEN`
- `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`

Provider requirements:

- OpenAI / Anthropic: billing-enabled API project and generated API key.
- NewsAPI / GNews: API subscription key.
- SendGrid: authenticated `kelechiugoh.com` sender domain, a verified sender, and a
  Mail Send-enabled API key.
- X: approved developer app with OAuth 2.0, callback `/api/social/oauth/x/callback`.
- Facebook/Instagram: Meta app, Page permissions, and callback
  `/api/social/oauth/facebook/callback` and `/api/social/oauth/instagram/callback`.
- LinkedIn: app with Sign In with LinkedIn and Share on LinkedIn, callback
  `/api/social/oauth/linkedin/callback`.
- Telegram: BotFather token and the destination channel ID.
- WhatsApp: official Meta Business Cloud API token and Phone Number ID.

Social-provider approvals cannot be completed by code alone. Complete each provider
dashboard review, then connect the final account from `/admin/social`.

## News feeds

After adding NewsAPI/GNews keys, use `/admin/feeds`:

1. Add the RSS or JSON endpoint.
2. Choose region and editorial category.
3. Set credibility threshold.
4. Run once to verify that drafts reach `/admin/review`.

AI-generated items are never auto-published.

## Google AdSense

Approval and the Publisher ID must be issued by Google. After approval, deploy once:

```bash
chmod +x scripts/deploy-adsense.sh
./scripts/deploy-adsense.sh
```

The script validates the `ca-pub-...` identifier and rebuilds the public bundle.
Then configure individual ad-unit slot IDs and enable placements in `/admin/ads`.

## DNS for the final domain

Cloud Run domain mappings exist for:

- `kelechiugoh.com`
- `www.kelechiugoh.com`

Configure at the authoritative DNS provider:

Root `kelechiugoh.com` records:

| Type | Name | Value |
| --- | --- | --- |
| A | @ | 216.239.32.21 |
| A | @ | 216.239.34.21 |
| A | @ | 216.239.36.21 |
| A | @ | 216.239.38.21 |
| AAAA | @ | 2001:4860:4802:32::15 |
| AAAA | @ | 2001:4860:4802:34::15 |
| AAAA | @ | 2001:4860:4802:36::15 |
| AAAA | @ | 2001:4860:4802:38::15 |
| CNAME | www | ghs.googlehosted.com. |

Remove conflicting A/AAAA/CNAME records first. Certificate issuance can take several
minutes after DNS propagation. Verify with:

```bash
gcloud beta run domain-mappings describe \
  --domain=kelechiugoh.com \
  --region=us-east1 \
  --project=kelechiugoh-5426453
```

## Expected ongoing cost

- Cloud SQL `db-f1-micro` is the main recurring cost and runs continuously.
- Cloud Run is scale-to-zero; normal idle traffic should remain in its free tier.
- Cloud Build, GCS, Cloud Scheduler, Cloud Tasks, and DNS mapping are low/no cost at the
  current volume but can become billable beyond free allowances.
- AI/news/email/social providers are billed separately by those providers.

Set a Google Cloud budget alert before increasing database tier or traffic capacity.
