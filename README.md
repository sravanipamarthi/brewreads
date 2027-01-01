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

### BrewReads 2.0 café preview
The new UI introduces a unified café theme, a four-edition public-domain reading room, page turning with reduced-motion support, advanced Open Library search (ISBN, first publication year, language, page), verified AI book recommendations, and Jikan-powered anime/manhwa discovery. The media list is a new MongoDB collection scoped to the authenticated user; existing books remain unchanged. No new paid accounts or environment variables are required. Media detail links go to MyAnimeList, not a guaranteed streaming/reading provider. Ratings, catalog data and Spotify availability depend on external services. Spotify uses user-initiated official embeds, not OAuth or audio synchronization. Custom playlists and precise page positions are stored on this device per account; library progress can be saved to MongoDB. Four full Project Gutenberg plain-text editions are bundled locally (from the official file mirror, no runtime archive requests), US-verified; other jurisdictions may vary. The reader retains edition notices and licenses. Source IDs: 1342, 1260, 84, 11.

Preview checklist: confirm /health, sign in, search by title and ISBN, open a complete Read Free edition, turn pages and reload, save its progress, search Anime and Manhwa, track an episode/chapter, select a Spotify playlist and navigate without replacing the player. Do not merge to main until the preview is verified.

### Phase 3: Coffee Corner and responsiveness
Coffee Corner is accessible from the navigation and home page, including while signed out. Maps and delivery links work without an account or API key. For real café listings, create a Geoapify project and API key at https://myprojects.geoapify.com/ and set `GEOAPIFY_API_KEY` in the Render backend environment only. Never place this key in Vite variables, or commit it. Deploy the backend first and verify `/api/cafes/status` reports `{"enabled":true}` before testing the Vercel preview. Without a key, the app clearly offers external Maps search instead. Delivery links open DoorDash/Uber Eats; availability, merchant matching, prices and transactions are handled by those services. Café data may be incomplete or outdated. Approximate coordinates are rounded before lookup and cached in process for up to 15 minutes; no search location is stored in MongoDB. Directory requests have per-process rate limits, in-flight deduplication and a conservative 300-request/day upstream cap (not durable across service restarts). No new package or paid plan is required; verify provider quota before enabling live search.

The reader computes pagination in short batches; its word-offset bookmarks remain compatible. Routes load on demand, catalog reads use a bounded in-memory cache, and loading transitions honor reduced-motion preferences. Verify the live preview on desktop and mobile, including resizing, page turning, repeated searches, location denial, and café fallback behavior.

Additional local checks: `(cd client && node --test tests/*.test.mjs)` and `(cd server && npm test)`.

### Phase 4: Personal reading nook
Signed-in users can customize up to five favorite genres and a book-completion goal (1–500), browse matching catalog genres, filter their books/anime/manhwa library, favorite books, and keep private ratings and notes. The completion goal counts unique title/author pairs marked 100% in the current book shelf, including older entries; it is not an annual challenge or a timestamped reading log. Removing/completing shelf titles changes the count. No new services or environment variables are required.

Reader positions still save locally as before. The reader's bookmark button explicitly saves its word offset to the account and updates shelf progress, enabling "Continue reading" on another device. The latest explicit bookmark save for each title replaces that title's previous cloud bookmark; other titles are not changed. A separate local resume button preserves the current device's position until the user chooses to open the account bookmark. Bookmarks are bounded to the four bundled editions and version-checked. Users can remove a cloud bookmark without deleting the book. New optional database fields are added without migrations or resets. Journal notes, favorites, goals and bookmarks are account-scoped and are not shared publicly.

Test on preview after deploying the backend: sign in, customize a reading goal and genres, save a book, favorite/rate/note it, mark it complete, verify the goal updates, save a classic's bookmark, then use a different browser session to sign in and resume the account bookmark. Verify local bookmarks still work, including when account bookmark retrieval fails. Test other existing sections and mobile layout before merging.

### Phase 5: Mood-led discovery
The homepage offers nine reading atmospheres. Discovery is accessible to guests, with curated mood-linked suggestions from the four bundled editions; AI recommendations still require sign-in and use the existing rate-limited endpoint. Choose an atmosphere alone or add optional preferences, or describe a request without selecting one. The service verifies suggested titles/authors against the catalog; when AI or verification is unavailable, general genre results are labeled as fallback rather than fully personalized matches. A free collection suggestion is a broad atmosphere match, not a guarantee of suitability for specific text requests. The atmosphere controls the surrounding café and reader backdrop (not paper settings), and offers a suggested playlist from the existing Listening Room. It does not start or interrupt music. The selection lives only in the current app session and resets on reload or account change/sign-out; raw descriptions are not persisted in the profile, URL or local storage. Requests are sent to the existing AI provider if configured. No new package, database migration or paid integration.

### Phase 6 — expanded shelves and coffee shortcut
- The persistent coffee cup opens Coffee Corner from any other screen. From a book, the café offers a return-to-book link; existing bookmarks and listening controls are preserved.
- Read Free includes 13 complete US public-domain editions, searchable by title, author and genre. The nine added editions are Project Gutenberg IDs 158, 45, 514, 113, 1661, 120, 55, 35 and 2680. Source for each: `https://www.gutenberg.org/cache/epub/{id}/pg{id}.txt`. Text files preserve the full edition and Gutenberg notice/license; only line endings and trailing whitespace were normalized.
- Every mood has at least one readable recommendation. No changes to authentication, database configuration or external café ordering.
- Anime and Manhwa have separate curated starter collections, available even without a session or working Jikan feed. Their displayed covers and catalog links point to MyAnimeList; selected official links point to independent licensed providers. Sign in to save titles and browse the larger live catalog; no full protected chapters or video files are stored. Availability and provider fees may vary.

### Beta polish
- A persistent light/dark café preference is available from navigation and the reader toolbar; individual reader paper choices remain separate.
- The public-domain collection index is bundled in the client and tested against the server editions, so mood picks appear immediately even if a live catalog is cold or rate limited. Guests can request curated matches for a mood or an unambiguous description. Only signed-in users request AI suggestions. The full-text reader still needs the backend, and curated matches are not personalized AI results.
- Spotify offers retry, a standard embed option, a direct link and an optional smart-player auto-collapse preference. Full playback and skipping depend on Spotify access, browser and region; no stream is downloaded or proxied.
- Vercel shareable links may use a distinct deployment origin. Add that exact HTTPS origin to Render's existing CLIENT_ORIGINS (keep the current production and branch origins); do not add the URL query or share token or use a wildcard.
