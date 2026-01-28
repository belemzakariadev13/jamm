# API Specification — Backend GAYA

## POST /webhooks/mailgun
Receives Mailgun webhook payloads (stored/delivered).

- Method: POST
- Path: `/webhooks/mailgun`
- Content-Type: `application/json` (accepts transformed JSON)

Request example:
```json
{
  "event": "stored",
  "recipient": "recrutement@entreprise.com",
  "message": {
    "headers": {
      "subject": "INGENIEUR_JAVA_2026 - Candidature",
      "from": "candidat@example.com"
    },
    "attachments": [
      { "url": "https://...", "filename": "cv.pdf", "content-type": "application/pdf" }
    ],
    "stripped-text": "texte du corps"
  },
  "timestamp": 1670000000
}
```

Response example (HTTP 202 Accepted):
```json
{ "status": "accepted", "jobId": "uuid-job" }
```

Errors:
- 400 Bad Request: missing payload or required fields.
- 500 Internal Server Error: processing failure.

## POST /ai/score (internal)
Accepts an `application_id`, `job_offer` and `cv.text` to return a scoring JSON (see `AI_FORMAT.md` in `gaya_global/docs`).

This endpoint is internal and should be protected by API key or internal network.
