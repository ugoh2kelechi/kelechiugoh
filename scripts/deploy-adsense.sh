#!/usr/bin/env bash
set -euo pipefail

PROJECT="${PROJECT_ID:-kelechiugoh-5426453}"
REGION="${REGION:-us-east1}"
read -r -p "AdSense Publisher ID (for example ca-pub-...): " ADSENSE_CLIENT

if [[ ! "$ADSENSE_CLIENT" =~ ^ca-pub-[0-9]+$ ]]; then
  echo "Invalid AdSense Publisher ID format." >&2
  exit 1
fi

gcloud builds submit \
  --project="$PROJECT" \
  --region="$REGION" \
  --config=cloudbuild.deploy.yaml \
  --substitutions="_ADSENSE_CLIENT=${ADSENSE_CLIENT}" \
  .
