# Mailgun Webhooks Setup

This document explains how to configure Mailgun webhooks to work with the GAYA backend.

1. On Mailgun dashboard, go to the domain settings -> Webhooks.
2. Add a webhook for the event you want (e.g., `Stored` or `Delivered`) and set the URL to your public endpoint:
   - e.g. https://your-host.example.com/webhooks/mailgun
3. Mailgun webhooks include a `signature` object with `timestamp`, `token`, and `signature` (HMAC-SHA256 of timestamp+token using your Mailgun API key).
4. Set `MAILGUN_API_KEY` in your `.env` for production, and optionally `MAILGUN_API_KEY_TEST` for local tests.

Testing locally with ngrok:

- Start your app locally: `npm run start:dev` (or `npm run start:dev-express` to enable admin UI).
- Run ngrok to expose port 3000: `ngrok http 3000`
- Use the generated public URL in Mailgun webhook settings.

Quick curl example to simulate a signed webhook (generate signature with your API key):

```bash
TIMESTAMP=$(date +%s)
TOKEN=$(openssl rand -hex 8)
SIGN=$(node -e "const crypto=require('crypto'); console.log(crypto.createHmac('sha256', process.env.MAILGUN_API_KEY_TEST||process.env.MAILGUN_API_KEY).update(String(${TIMESTAMP})+String('${TOKEN}')).digest('hex'))")

curl -X POST https://your-host.example.com/webhooks/mailgun \
  -H 'Content-Type: application/json' \
  -d '{"event":"stored","recipient":"recrutement@entreprise.com","message":{"headers":{"subject":"DATA_2026 - candidature","from":"candidat@example.com"},"attachments":[{"url":"https://se.kernel.mailgun.net/abcd1234","filename":"cv.pdf"}],"stripped-text":"Bonjour"},"signature":{"timestamp":"'${TIMESTAMP}'","token":"'${TOKEN}'","signature":"'${SIGN}'"}}'
```

Notes:
- For production, configure `MAILGUN_API_KEY` as a secret and ensure your webhook URL is HTTPS.
- If `MAILGUN_API_KEY` is not set, the service will skip signature validation (useful for legacy/test flows).