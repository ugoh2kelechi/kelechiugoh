#!/usr/bin/env bash
set -euo pipefail

PROJECT="${PROJECT_ID:-kelechiugoh-5426453}"
REGION="${REGION:-us-east1}"
SERVICE="${SERVICE:-kelechiugoh-web}"
RUNTIME_SA="${RUNTIME_SA:-kelechiugoh-runtime@${PROJECT}.iam.gserviceaccount.com}"

SECRETS=(
  OPENAI_API_KEY
  ANTHROPIC_API_KEY
  NEWS_API_KEY
  GNEWS_API_KEY
  SENDGRID_API_KEY
  X_CLIENT_ID
  X_CLIENT_SECRET
  FACEBOOK_APP_ID
  FACEBOOK_APP_SECRET
  LINKEDIN_CLIENT_ID
  LINKEDIN_CLIENT_SECRET
  TELEGRAM_BOT_TOKEN
  WHATSAPP_ACCESS_TOKEN
  WHATSAPP_PHONE_NUMBER_ID
)

configured=()

put_secret() {
  local name="$1"
  local value
  read -r -s -p "$name (leave blank to skip): " value
  printf '\n'
  if [[ -z "$value" ]]; then
    return
  fi
  if ! gcloud secrets describe "$name" --project="$PROJECT" >/dev/null 2>&1; then
    gcloud secrets create "$name" --project="$PROJECT" --replication-policy=automatic >/dev/null
  fi
  printf '%s' "$value" | gcloud secrets versions add "$name" --project="$PROJECT" --data-file=- >/dev/null
  gcloud secrets add-iam-policy-binding "$name" \
    --project="$PROJECT" \
    --member="serviceAccount:${RUNTIME_SA}" \
    --role=roles/secretmanager.secretAccessor \
    --quiet >/dev/null
  configured+=("$name")
}

for secret in "${SECRETS[@]}"; do
  put_secret "$secret"
done

if (( ${#configured[@]} == 0 )); then
  echo "No provider credentials configured."
  exit 0
fi

refs=()
for secret in "${configured[@]}"; do
  refs+=("${secret}=${secret}:latest")
done

gcloud run services update "$SERVICE" \
  --project="$PROJECT" \
  --region="$REGION" \
  --update-secrets="$(IFS=,; echo "${refs[*]}")"

echo "Configured ${#configured[@]} provider credentials for $SERVICE."
echo "Values were written only to Google Secret Manager; none were stored in this repository."
