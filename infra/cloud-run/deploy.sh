#!/usr/bin/env bash
# Deploy the static marketing site to Google Cloud Run (australia-southeast1).
# Mirrors anytime-invoice/infra/cloud-run/deploy-web.sh.
#
# Usage:
#   GCP_PROJECT=anytime-invoice-nonprod SERVICE_NAME=anytime-invoice-website-preview \
#   IMAGE_URI=australia-southeast1-docker.pkg.dev/anytime-invoice-nonprod/web/anytime-invoice-website:preview \
#   bash infra/cloud-run/deploy.sh

set -euo pipefail

: "${GCP_PROJECT:?Set GCP_PROJECT}"
REGION="${REGION:-australia-southeast1}"
SERVICE_NAME="${SERVICE_NAME:-anytime-invoice-website}"
IMAGE_URI="${IMAGE_URI:-${REGION}-docker.pkg.dev/${GCP_PROJECT}/web/anytime-invoice-website:latest}"
MEMORY="${MEMORY:-256Mi}"
CPU="${CPU:-1}"
MIN_INSTANCES="${MIN_INSTANCES:-0}"
MAX_INSTANCES="${MAX_INSTANCES:-5}"
CONCURRENCY="${CONCURRENCY:-80}"
TIMEOUT="${TIMEOUT:-30s}"
ALLOW_UNAUTHENTICATED="${ALLOW_UNAUTHENTICATED:-true}"

AUTH_FLAG="--allow-unauthenticated"
if [ "$ALLOW_UNAUTHENTICATED" != "true" ]; then
  AUTH_FLAG="--no-allow-unauthenticated"
fi

gcloud run deploy "$SERVICE_NAME" \
  --project "$GCP_PROJECT" \
  --region "$REGION" \
  --image "$IMAGE_URI" \
  --platform managed \
  "$AUTH_FLAG" \
  --cpu "$CPU" \
  --memory "$MEMORY" \
  --min-instances "$MIN_INSTANCES" \
  --max-instances "$MAX_INSTANCES" \
  --concurrency "$CONCURRENCY" \
  --timeout "$TIMEOUT" \
  --cpu-throttling \
  --quiet

SERVICE_URL=$(gcloud run services describe "$SERVICE_NAME" \
  --project "$GCP_PROJECT" \
  --region "$REGION" \
  --format='value(status.url)' \
  --quiet)

echo ""
echo "Deployed $SERVICE_NAME to $REGION (min-instances=$MIN_INSTANCES, auth=$AUTH_FLAG)."
echo "Service URL: $SERVICE_URL"
