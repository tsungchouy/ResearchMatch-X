# ResearchMatch

A course prototype (CMU 05-318/518, Human-AI Interaction) that helps an undergraduate go from a resume to an informed research outreach decision:

**research profile → discover researchers → explore & compare → prepare outreach (student-written email)**

This is a **research discovery workspace**, not an AI email generator. Recommendations stay source-backed; recruitment uncertainty stays visible; a human review gate comes before the outreach workspace; the app never sends mail.

Two modes, always labeled in the header:

- **Demo · Sample data** — works with no API key. Uses clearly fictional people, labs and sources (every source says "Sample source — not a live university page"). No resume is analyzed and no live search runs.
- **Live** — the backend calls the OpenAI Responses API with the built-in `web_search` tool, restricted to one university domain per search (CMU `cmu.edu`, Stanford `stanford.edu`, UW `washington.edu`). If Live is not configured or fails, the UI says so; it never falls back to sample data silently.

The app never sends email or guesses professor addresses. The current workflow is saved in this browser so refreshes keep the profile, results, saved researchers, compare set and outreach notes. Uploaded PDF bytes are not saved; pasted text is stored locally with the workflow. The backend keeps session data only in memory.

## Human-centered experience (Phase 2)

- **Navigation:** Discover, Saved Researchers, Outreach Workspace, My Research Profile — plus a journey strip (Research profile → Discover → Explore & compare → Prepare outreach). State is preserved when switching pages.
- **Profile provenance:** labels distinguish resume-extracted, AI-suggested (accepted by you), and student-edited fields. Primary CTA: **Discover researchers**.
- **Discover:** curated cards with expandable explanations; no match percentage. Refine only reorders by interest / skills / student-involvement priorities.
- **Researcher profile (A–G):** overview, why-you, research & publications, student involvement (never assumes co-authors are students; empty copy is exact), AI-suggested contributions, recruitment status (four values only), sources & evidence.
- **Compare:** 2–3 researchers side by side; never declares a winner.
- **Outreach workspace:** (1) research prep, (2) motivation in the student’s own words, (3) guided writing with targeted assist actions — full draft only via an explicit secondary control that uses those notes, (4) authenticity checklist. No AI-text detector, no authenticity %, no auto-send, no mass outreach.

Visual direction: light academic canvas (`#F7F7F4`), ink / navy / teal accents, Newsreader (serif) headings and Geist body, glass only on chrome (nav, toolbar, trays, dialogs) with CSS fallbacks and reduced-motion support. See [FEEDBACK_RESPONSE.md](FEEDBACK_RESPONSE.md) and [DEMO_GUIDE.md](DEMO_GUIDE.md).

Existing Live/Demo adapters, source validation, draft protection and browser storage remain in place. Older notes in [docs/frontend-redesign.md](docs/frontend-redesign.md) describe a prior light-blue layout; the Phase 2 UI above is current.

## Repository layout

```
backend/            FastAPI app (Python)
  app/              routes, services (OpenAI gateway, profile, search, matching, draft, assist), in-memory store
  tests/            pytest suite, OpenAI response stub + stub server for e2e
frontend/           React + TypeScript + Vite (plain CSS tokens, no UI framework)
  src/              pages, components, state (Context + useReducer), live/demo service adapters
  tests/e2e/        Playwright specs
FEEDBACK_RESPONSE.md
DEMO_GUIDE.md
```

## Requirements

Verified with **Node 24.19.0** and **Python 3.12.14** on macOS. The current React Router dependency requires **Node ≥ 22.22.0**; use Node 24 LTS. Backend requirements specify Python ≥ 3.11. Scanned PDFs use Tesseract when it is installed (recommended for English resumes), with bundled RapidOCR models as a fallback.

## Install from a clean directory

```bash
git clone https://github.com/tsungchouy/ResearchMatch-X.git
cd researchmatch-x

# Backend
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt          # add -r requirements-dev.txt to run tests
cp .env.example .env                     # optional; leave the key empty for Demo only
cd ..

# Frontend
cd frontend
npm ci
cd ..
```

## Run (two processes)

Terminal 1 — API on port 8000:

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload --port 8000
```

Terminal 2 — web app on port 5173 (Vite proxies `/api` to `localhost:8000`):

```bash
cd frontend
npm run dev
```

Open <http://localhost:5173>.

## Environment variables (`backend/.env`)

| Variable | Required | Meaning |
| --- | --- | --- |
| `OPENAI_API_KEY` | Live only | Server-side key. Never sent to the browser. |
| `OPENAI_MODEL` | Live only | A model your account can use **with the `web_search` tool**. |
| `OPENAI_REASONING_EFFORT` | no | Reasoning effort for supported models; `low` saves latency and tokens. |
| `OPENAI_TIMEOUT_SECONDS` | no | Per-request timeout, default `180`. Provider calls are not retried implicitly. |
| `OPENAI_BASE_URL` | no | Alternative API base URL (used by the tests to point at a local stub). |
| `CORS_ORIGINS` | no | Comma-separated origins, only needed if the frontend is served from another origin. |

Live is enabled only when both `OPENAI_API_KEY` and `OPENAI_MODEL` are set. `GET /api/health` reports `{"status":"ok","liveConfigured":true|false}`.

Frontend: `API_PROXY_TARGET` (dev server only) proxies `/api` somewhere other than `http://localhost:8000`; `VITE_API_BASE_URL` (build time) makes the built app call an API on another origin.

## Using Demo mode

For a scripted student walkthrough, use [DEMO_GUIDE.md](DEMO_GUIDE.md). Short version:

1. On **My Research Profile**, choose a sample student (start with **Alex · Statistics & ML**).
2. Edit anything, tick "I have reviewed my background and preferences.", then **Discover researchers**.
3. Open profiles, save / compare researchers, then **Prepare outreach** (human review gate).
4. Complete research prep → own-words motivation → write (assist tools; optional draft from notes) → authenticity review.
5. **Copy email**, **Download .txt**, or **Save to tracker**. Open the tracker from Outreach Workspace when needed.

## Outreach tracker

`/tracker` keeps a list of emails you chose to save, so you can follow up later:

- Each record holds the professor or lab, university, first source link (Live only), the email subject and body, a status (Not sent yet, Sent, Replied, Meeting scheduled, Declined, No response), sent date, follow-up date and notes. Choosing **Sent** fills in today's date if none is set. Records past their follow-up date while still waiting for a reply are marked **Follow-up due**.
- Saving the same professor again updates the saved email but keeps status, dates and notes. Demo records are labeled **Sample** and kept apart from Live records.
- Records are stored **only in this browser's localStorage** (`researchmatch.tracker.v1`), including the email text. Nothing is sent to the backend. **Start over** does not clear them; use **Remove** or **Clear tracker**. **Download CSV** exports the list (cells starting with `=`, `+`, `-` or `@` are escaped so spreadsheets don't run them).
- If the browser refuses to store data (some private modes), the page says changes aren't being saved.

The active workflow is stored separately in localStorage (`researchmatch.session.v2`). **Start over** clears it. Uploaded PDF files must be selected again if the page is refreshed before extraction.

## Testing Live

1. Put a real key and a web-search-capable model in `backend/.env`, restart uvicorn and check `curl localhost:8000/api/health` shows `"liveConfigured":true`.
2. In the app, upload a text-based or scanned PDF resume (≤ 5 MB, ≤ 10 pages) or paste ≥ 100 characters of background.
3. Review the extracted profile (the name field is never sent to search), add interests, confirm and search.
4. For each researcher, open the source links and check by hand that the person, university and recruitment statement are really on the page.
5. In Outreach Workspace, write your own motivation before using draft help; edit any draft before copying.

How Live search works: each school is searched separately with `tool_choice="required"` and `allowed_domains=[domain]`. A second, tool-free call organizes the results into strict JSON that may only reference retrieved sources by id. The backend then drops any URL whose host is not the domain or a subdomain of it (so `cmu.edu.example.com` is rejected), drops candidates without sourced reasons, forces recruitment to `unknown` when there is no direct evidence, de-duplicates and keeps at most five. Source summaries are paraphrases, not verified quotes. Publications and student-involvement claims likewise require retrieved sources; unsourced student evidence is dropped.

## Tests

```bash
# Backend (from backend/, venv active, requirements-dev installed)
python -m pytest -q

# Frontend (from frontend/)
npm run lint
npm run build          # includes tsc type checking
npm test               # vitest
npx playwright install chromium   # first time only
npm run test:e2e       # Playwright
# Or use an installed Google Chrome:
PLAYWRIGHT_CHROMIUM_CHANNEL=chrome npm run test:e2e
```

`npm run test:e2e` starts everything it needs: a backend with **no** key on :8000 with Vite on :5173, and a second backend on :8001 whose OpenAI SDK points at a local stub (`backend/tests/stub_openai_server.py`, :8765) with Vite on :5174. The e2e config expects the backend virtualenv at `backend/.venv`. If servers are already running on those ports they are reused outside CI.

The specs live in `frontend/tests/e2e/` so they resolve the frontend's `node_modules`.

### Results (Phase 2 verification)

| Suite | Result |
| --- | --- |
| Backend pytest | 35 passed (URL/domain rules, sourced publications & student evidence, contribution checks, draft requires student motivation, assist returns only spans from the student’s text, session/profile guards, partial/failed/cancel/retry, PDF/OCR, gateway shape via mock transport) |
| Frontend lint (oxlint) | clean |
| TypeScript + Vite build | clean (chunk-size warning: main JS ~647 kB) |
| Vitest | 36 passed (reducer/session/tracker + writing helpers) |
| Playwright | 19 passed (Alex full journey without a key; draft/motivation gates; clipboard/draft failure honesty; partial failure + retry; cancel; profile edit / saved survival; validation focus; route guards + refresh; Live not configured; Live wiring against the OpenAI stub; mobile tab bar + upload validation; tracker save → status → reload; Start over keeps tracker; light theme under dark OS preference, screenshots, 320 px reflow, reduced motion) |

Desktop and mobile screens were captured by the appearance e2e suite under `frontend/test-results/`. No professor validation study was run for this redesign.

## Baseline Live verification

The following real-provider checks were recorded by the existing project before Phase 2. Phase 2 reverified Live wiring against the local OpenAI stub; it did not repeat real-provider accuracy checks.

- **Verified: text and scanned PDF extraction with `gpt-5-mini`.** On 2026-10-18 a real one-page resume was parsed locally and sent through the OpenAI Responses API. The structured profile preserved its education, majors/minor, six named experiences and quantitative achievements. A generated image-only PDF also passed local OCR.
- **Verified: real `web_search` and complete Live flow.** A CMU-only smoke test returned three sourced matches, including Haiyi Zhu, BIG Lab and CARE Lab, and generated an editable outreach draft. The cited CMU pages were opened manually and supported the displayed research-fit claims. Recruiting remained `unknown` because no cited page clearly stated a current undergraduate opening.
- `OPENAI_MODEL` has no repository default; configure a model after checking current availability and pricing.

## Limitations

- **Single-process backend.** Provider-side session records live in memory for 30 minutes, so run one uvicorn worker. Browser state survives refreshes and keeps completed results and drafts, but after a backend restart a new provider action may require starting a new session.
- Only three universities, at most three candidates per school and five overall.
- Recruitment status reflects what a page says at retrieval time; it can be stale.
- No login, server-side persistence, cross-device sync, or email sending — by design for this prototype.
- Liquid glass is CSS `backdrop-filter` with solid fallbacks — not optical refraction.
- Demo writing checks (generic language, references, structure) are rule-based; Live assist uses the model but still only suggests spans already present in the student’s text.
- Draft-from-notes needs a researcher still present in a current search job. Saved-only researchers get a clear message, Discover link, and full local outline/checks; Live AI draft is blocked until Discover is run again.
- Main frontend bundle may still exceed 500 kB minified after route code-splitting (build warning).
- No user evaluation or professor validation of this design was performed.
- Phase 2 Live wiring is verified against the local OpenAI stub. A real-provider CMU-only smoke was not re-run for the new publication / student-evidence / assist schemas in this pass.

## Deployment

Same origin (recommended): build the frontend and let FastAPI serve it.

```bash
cd frontend && npm run build && cd ../backend
uvicorn app.main:app --port 8000      # serves frontend/dist and /api on one port, one worker
```

Separate origins: build with `VITE_API_BASE_URL=https://api.example.edu npm run build`, host `frontend/dist` anywhere that rewrites unknown paths to `index.html`, and set `CORS_ORIGINS=https://app.example.edu` on the backend. Only listed origins receive CORS headers. This prototype has not been deployed.
