# BrewReads
Mood-inspired reading recommendations, a personal bookshelf, and reading sessions.

## Phase 1 upgrade
- Search by title, author, genre or all fields. Open Library is the default public metadata catalog. Google Books is optional with a configured key.
- AI suggestions are checked against catalog title and author; unverified suggestions are omitted. If no matches can be verified, mood-based catalog results are clearly labeled.
- Existing MongoDB documents and users are retained. New passwords require 12+ characters and no more than 72 UTF-8 bytes. Existing passwords can still be used. Old tokens will require a fresh sign-in; new tokens are stored in the browser tab and expire after 12 hours. Password changes invalidate earlier sessions.
- Authentication has per-process rate limiting; this is not distributed abuse protection. The browser tab token is still JavaScript-accessible, so it does not provide HttpOnly cookie protections.
- A database readiness endpoint is available at `/health`.

## Local checks
From the repository root:
```sh
(cd server && npm ci && npm test)
(cd client && npm ci && npm run build)
```
The tests use mocked catalog/database responses and do not require secrets or touch production data. The frontend has pre-existing lint findings.

## Deployment
Keep the current MongoDB URI and Groq key on Render. Verify `JWT_SECRET` is at least 32 characters (rotate if shorter, never share it). The backend must deploy before the upgraded frontend is tested. Existing production origin `https://brewreads.vercel.app` and localhost are allowed. If using a separate deployment/preview, add its exact HTTPS origin to the backend `CLIENT_ORIGINS` variable; do not use wildcards. No new paid API key is required, but the free catalog and AI providers may rate limit requests.
The frontend can use `VITE_API_URL` to point to a different backend. For this upgrade, keep the existing Render/Vercel projects and existing MongoDB collection. No database reset or migration is required.
