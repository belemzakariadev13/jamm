# Secrets & Configuration for GAYA Backend

This document lists the environment variables (secrets) used by the backend and recommended ways to manage them.

## Required (for production)
- DATABASE_URL - PostgreSQL connection string (store in secret manager)
- REDIS_URL - Redis connection string (store in secret manager)
- JWT_SECRET - secret used to sign JWT tokens
- OPENROUTER_API_KEY - API key for OpenRouter

## Optional / Alerting
- GROQ_API_KEY - GROQ provider API key (if using GROQ as provider)
- PAGERDUTY_KEY / PAGERDUTY_ROUTING_KEY - for PagerDuty alerts
- ALERT_WEBHOOK_URL - generic webhook for DLQ alerts

## Recommendations
- Use GitHub Secrets (Actions) for CI, and a secrets manager (HashiCorp Vault, AWS Secrets Manager) for production.
- Do NOT commit secrets to git or put them in dotenv files in source control.
- Rotate keys regularly and update the CI secrets accordingly.

## Example: adding a secret to GitHub Actions
1. Go to repository Settings → Secrets and variables → Actions → New repository secret
2. Add `OPENROUTER_API_KEY` (and others) there
3. Reference them in `.github/workflows/ci.yml` as `${{ secrets.OPENROUTER_API_KEY }}`

### Optional: enforce presence of secrets in CI
If you want CI to fail when required secrets are missing, add the repo secret `ENFORCE_SECRETS=true`. The CI job includes an optional step that will run only when `ENFORCE_SECRETS` is present and set to `true` and will fail if critical secrets (JWT_SECRET, OPENROUTER_API_KEY) are not configured.

## Optional: S3 / Object storage
To enable S3 presigned URL support set these variables in your secret manager:
- AWS_ACCESS_KEY_ID
- AWS_SECRET_ACCESS_KEY
- AWS_REGION (optional)
- S3_BUCKET (bucket name)
- S3_PRESIGN_EXPIRES (seconds, optional)

