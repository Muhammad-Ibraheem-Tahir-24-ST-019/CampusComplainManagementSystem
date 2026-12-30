# MeetingToJira

A simulated full-stack agile prototype for turning standup and planning notes into Jira-ready issues across Scrum, Feature-Driven Development (FDD), and Extreme Programming (XP).

## Run both services

Install dependencies once in each folder, then use two terminals:

**Terminal 1 — Express API**

```powershell
cd backend
npm install
npm run dev
```

The API listens on `http://localhost:3001` and stores its demo workspace in `backend/data/meetingtojira.json`. If Express is unavailable, the frontend automatically switches to the same simulated workflow in browser storage.

**Terminal 2 — React/Vite frontend**

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL (usually `http://localhost:5173`). Vite proxies `/api` requests to Express.

## Agile workflows

- **Scrum Sprint Board & Backlog**: Interactive Kanban columns (To Do, In Progress, In Review, Done) with story points, team avatars, capacity tracking, and sprint planning.
- **FDD Parking Lot**: Feature set progress cards with completion percentages, domain class ownership, and 6-stage milestone tracking (Domain Walkthrough through Promote to Build).
- **XP Iteration & Pairing**: Synchronous Driver and Navigator pair allocations, test-driven development (TDD) acceptance criteria pass/fail tracking, and architectural spike trackers.
- **Ceremony-aware transcript capture**: Paste notes, use pre-seeded ceremony samples, or record speech using microphone speech-to-text. Browser text-to-speech can read transcripts before processing.
- **Jira sync**: Review local suggestions, adjust story points, owners, and types, and push to the simulated Jira project under the `MTJ` issue key prefix.

## Project structure

- `frontend/` — React 18, Vite, and React Router application
- `backend/` — Node.js, Express, and LowDB demo API

## Verify the review workflow

After installing both sets of dependencies, run `npm test` in backend. The tests use temporary data and do not require a running server.

For the browser test, install Google Chrome and run these commands in frontend. Playwright is optional and only needed for this test.

```powershell
npm install --no-save --package-lock=false playwright@1.62.1
npm run build
node --test test/review.cjs
```

The browser test supplies simulated speech events and deliberately drops two server responses. It checks that retrying in the same review preserves the approved issues. If the API disconnects during review, reconnect and send again without refreshing. A refresh discards unsaved edits. A meeting created in browser storage stays in that storage during review.

For a microphone check, record a short commitment such as "Sara will test signup" on localhost. The first confirmed phrase replaces untouched sample notes. Dictation appends to custom notes. Stop recording, verify the transcript and select Find action items. The prototype uses keyword rules and a local Jira simulator.

## Week 8 review and summaries

Use Search drafts to find a task or owner. Filter by issue type and priority, choose a new priority, and apply it to the shown rows. Clear filters to inspect all drafts before sending. Changes stay in the review until you send.

Open a saved server meeting and click Generate summary. With no credentials the server creates a local recap. For optional Gemini access set GEMINI_API_KEY and GEMINI_MODEL in the backend process environment before starting Node. Use a model ID supported by your account, without a models/ prefix. The server loads an optional root or backend .env file; existing process variables take precedence. Keep the key outside the frontend and repository. Use only authorized notes because clicking Generate or Refresh with both variables configured sends the transcript to Google. Run this unauthenticated prototype locally only.

The API accepts POST /api/meetings/:id/summary and reports progress through GET on the same path. The server limits active jobs to four and reuses an active job for the same meeting. Completed results persist with the meeting. Restarting the process interrupts unfinished jobs. Generate again if needed.

Run both browser suites from frontend after building with Playwright available:
```powershell
node --test test/review.cjs test/secondary.cjs
```

## Week 9 admin portal

From the backend folder on Windows, run `npm run portal` instead of `npm start`. Choose two different private keys of at least 16 characters when prompted. The first is for the administrator, the second for a read-only auditor. Start the frontend normally and open http://localhost:5173/admin. Use the key for the intended role. The keys last for that backend process. Alternatively, configure MTJ_ADMIN_KEY and optionally MTJ_AUDITOR_KEY as environment variables before starting Node. A missing admin key disables portal login.

The main meeting workspace is still a shared demo. Only the admin API, analytics and server reset require portal credentials. The administrator can replace all meetings and tickets with the sample dataset by typing RESET and confirming. Use disposable data for demonstrations. The audit log holds the last 50 access events in memory. Counts and sessions reset with the server. Sessions also expire after 30 minutes. Sign out before leaving the page. The client discards the token when you navigate away.

Run npm test in backend. After building frontend, run `node --test test/review.cjs test/secondary.cjs test/portal.cjs` there with Chrome and Playwright installed.

## Week 10 quality checks

Use Node 24. In backend run npm ci, npm run coverage, npm run scan and npm audit. The coverage command fails below 70 percent for aggregate line, branch or function coverage. It measures the backend modules exercised by the tests. It does not count the React UI or old, unmounted route modules. The scan covers JS, JSX and MJS under both src trees. The single rule exception in database.js is for the server-controlled storage path.

In frontend run npm ci, npm audit, npm run build and node --test test/*.cjs with Chrome and Playwright installed as described above. Restart the development servers after upgrading dependencies. Backend development now uses Node watch mode. Browser and API checks use temporary data.

The shared validator in backend/src/validation.mjs accepts plain text, restricts supported fields and validates identifiers, types, enumerations, lists and lengths. Keep the backend and frontend in this project layout. The API checks workspace references and rejects non-JSON payloads and bodies over 128 KiB. Title, transcript and ticket summary limits are 180, 24000 and 500 JavaScript string units. Render meeting text through React text nodes. Keep this shared demo local. Only portal and reset routes enforce privileged roles.
## Vercel demo

Import this repository from its root. The Vercel configuration builds the frontend with Vite in hosted mode and rewrites application routes to index.html. The public demo uses browser storage, built-in sample records, local recaps and simulated Jira issue creation. Keep sensitive notes out of the demo. The Express service, administrator portal and optional Gemini integration run only in the local full-stack setup.


## Hostinger full-stack deployment

The live Node.js deployment must build both folders from the **repository root**. Do not deploy only `backend/` or build Vite with `--mode hosted` for the full-stack site.

| hPanel build setting | Value |
| --- | --- |
| Framework | Express (Node.js backend, not a static frontend preset) |
| Root directory | Repository root (`.`) |
| Node.js version | 24.x |
| Package manager | npm |
| Build command | `npm run build` |
| Entry file | `server.js` |
| Start command (where supported) | `npm start` |

The root build installs the backend runtime dependencies and all frontend build dependencies, then compiles Vite into `frontend/dist`. Express serves that folder and returns its index for React Router page URLs. Real API routes and API errors remain under `/api`. Both use the same origin: there is no separate API URL, proxy service, or frontend environment secret to configure. Keep the backend project tree in the deployed app; do not select a static-only output directory that discards `backend/`.

### Environment variables

Set `NODE_ENV=production` and `MTJ_PUBLIC_ORIGIN=https://complainportal.relaxora.tech` in hPanel. Let Hostinger provide `PORT`; the standalone default is 3001. See `.env.example` for local configuration and optional server-only settings. Keep any existing keys unchanged, and never commit a populated .env file.

For durable data across deployments, set `MTJ_DATA_DIR` to an absolute writable directory outside Hostinger's versioned build and public web directories. **Before changing the data directory or redeploying, back up any existing `backend/data/meetingtojira.json` and copy it to the chosen persistent directory.** Do not create a replacement if an existing workspace must be retained. This LowDB prototype needs one Node process for reliable file persistence. Do not put real complaint records, private notes, or credentials into the shared demo: ordinary workspace endpoints are not authenticated. The UI's simulated user is not a security boundary. If this is intended for real users, implement server-side authentication, authorization and per-user data isolation first.

The production frontend does not switch silently to browser storage when the Express API is unavailable. For a public browser-only sample demo, the existing Vercel configuration still builds in hosted mode, with no private server data.

### Verify locally before redeploying

```sh
npm ci
npm run build
npm test
npm run test:deployment
npm start
```

Open http://localhost:3001/. The production smoke test checks the actual built React index, assets, deep links, API health, workspace JSON, API 404 behavior and configured CORS. After deployment, verify the equivalent paths on the public domain.
