# JobShield — Check before you pay.

Job and internship fraud checker for students and freshers, in English and Hindi.

## Run locally
Needs Node.js 22.13 or newer.

```bash
npm install
cp .env.example .env      # Windows: copy .env.example .env
npm run dev               # web http://localhost:5173, API http://localhost:8787
```
Production: `npm run build && npm start`, then open http://localhost:8787. Tests: `npm test`.

## Structure
```
shared/engine.ts     scoring rules, URL checks, company cross-check, redaction (server + browser)
shared/samples.ts    five fictitious demo scenarios
server/src/app.ts    Express REST API, validation, auth, rate limits, security headers
server/src/services.ts  Claude AI review, RDAP domain age, Google Safe Browsing
server/src/files.ts  upload type sniffing, OCR (eng + hin), PDF text
server/src/db.ts     SQLite or in-memory storage
client/src/          React + TypeScript + Tailwind (pages, components, lib)
tests/app.test.ts    engine and API tests
```

## Architecture
Browser → REST API → deterministic engine (the score) + optional services (domain age, threat list, AI explanation).
Without a backend the browser runs the same engine and shows **DEMO MODE**.

## REST API
| Method | Path | Purpose |
|---|---|---|
| GET | /api/health | which services are configured |
| POST | /api/scan | `{text, company, website, email, link, kind, aiConsent}` |
| POST | /api/upload | multipart `file` (PNG/JPG/WEBP/PDF, 5 MB), `aiConsent` |
| POST | /api/auth/register, /api/auth/login | `{email, password}` → token |
| GET, DELETE | /api/history | needs `Authorization: Bearer <token>` |

## API integrations (all optional, keys stay on the server)
| Service | Setting | Notes |
|---|---|---|
| Claude API | `ANTHROPIC_API_KEY`, `AI_MODEL` | Key from https://console.anthropic.com (paid usage). Structured JSON output. Runs only with user consent; adds explanations, never changes the score. Falls back to rules on any error. |
| Google Safe Browsing v4 | `SAFE_BROWSING_API_KEY` | Enable "Safe Browsing API" in Google Cloud. Non-commercial use only; commercial products need Google Web Risk. |
| RDAP (rdap.org) | `DOMAIN_LOOKUP=on` | No key. Some endings do not publish data; the UI then says age is unknown. |
| PhishTank | not integrated | Add in `services.ts` if you have an application key and your use is permitted. |

## Scoring model
Each finding has fixed points. Points are summed per category, capped, then totalled to at most 100.
Caps: money 40, personal data 30, identity 40, website 50, pressure/promises 25.
0–29 Low, 30–59 Medium, 60–100 High. A threat-database match forces at least 75.

Limitations: weights are hand-set and not validated on a labelled dataset; rules are keyword-based and can be
evaded or misfire; the brand list is small; the company check compares names and domains, not registry records;
email headers are not verified; a low score never means safe.

## Privacy and security
Files are held in memory, type-checked by content and never executed. Offer text is not stored; history keeps
a label, score and date. ID, card, account and phone numbers are masked before any AI call.

## Before real deployment
Set a strong `SESSION_SECRET`, use HTTPS, add a privacy policy, password reset and email verification,
move to a managed database, and have a Hindi speaker proofread the translations.
