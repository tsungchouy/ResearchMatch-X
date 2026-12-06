# ResearchMatch — AI assistance prompts (development and writing)

This file records the prompts our team gave to AI assistants while building ResearchMatch and writing the final report. It complements [`application-prompts.md`](application-prompts.md), which holds the prompts the app itself sends to the language model.

- **Part 1** is the original prototype specification (v2.0, 2026-10-17), handed to the AI coding assistants (Cursor, Claude Code, Codex) as a single brief. The original was written mostly in Chinese; it is translated into English here with the content unchanged. The developer instructions in §0, the UI copy, and all code blocks were already in English and are kept verbatim.
- **Part 2** holds the prompts behind Bob Yang's (`chunyiy`) later commits. The original chat mixed Chinese and English; the wording is cleaned into concise English prompts.
- **Part 3** holds the prompts we gave Claude (claude.ai) to draft and revise the final report, in the order sent. The originals were written in Chinese and are translated into English with the content unchanged; English passages inside them are kept verbatim.

Part 1 describes the October prototype. Later versions changed some of its decisions (for example, the Phase 2 app adds OCR, a deterministic match score with a breakdown, and glass-effect chrome). The report (§3) describes how the system changed across versions.

---

## Part 1 — Original prototype specification (v2.0, 2026-10-17)

Source file: `ResearchMatch_AI_Prototype_Plan.md`.

### ResearchMatch — AI coding implementation specification

Version: 2.0 / 2026-10-17  
Purpose: to be handed directly to AI coding tools such as Cursor, Claude Code and Codex for implementation  
Course: CMU 05-318/518 Human-AI Interaction, Option A  
Team: David Yang, Bob Yang, Zhiqi Lin

> This is an implementation specification, not running software. Developers should write, start and test the complete application according to this document. Do not deliver only page screenshots, static mockups or a development plan. If the real API has not passed testing, clearly distinguish passed Demo verification from incomplete Live verification.

### 0. Execution instructions for the AI developer

Build ResearchMatch, a functional research-opportunity discovery web app for university students. Use a restrained academic visual style: warm paper background, dark ink text, serif headings, readable sans-serif interface text, thin rules, and generous whitespace. The interface should feel like a well-designed university research directory and an editorial reading workspace.

Implement the complete flow: resume input → editable profile confirmation → research preferences → live web search → sourced faculty recommendations → human selection and evidence review → editable outreach email. Use OpenAI Responses API with its built-in web_search tool on the server. Keep the human review gates explicit.

Use React + TypeScript + Vite for the frontend, plain CSS with design tokens, and FastAPI + Python for the backend. Implement both an explicitly labeled Demo mode and a real Live mode. Demo must work without API credentials. Live must fail honestly when credentials or services are unavailable. Never silently replace a failed live response with fixture data.

Read the whole specification before coding. Start by defining shared schemas, then implement the visual shell and complete Demo flow, then connect the real backend. Run the app, inspect desktop and mobile layouts, test the essential interactions, and document exact startup commands. Keep scope within this specification. Use reasonable implementation choices when minor details are unspecified.

#### Priorities to follow

1. Real end-to-end functionality with clear data provenance.
2. Human confirmation and state consistency.
3. The frontend layout, visuals and interactions specified here.
4. Runnable, testable, hand-off-ready code.

This version replaces the previous Streamlit plan. React gives precise control of the frontend; FastAPI keeps Python's convenience for PDF parsing and model access. Do not mix the two frontend approaches.

### 1. Product scope and information boundaries

#### 1.1 Users and goals

The app is for enrolled undergraduates looking for research opportunities in CS, AI and HCI. Based on their resume and preferences, it helps them discover professors, labs and public research opportunities at US universities. The long-term direction is national coverage; the MVP search scope is fixed to the following three schools, of which the user selects 1–3:

| School ID | Display name | Search domain |
| --- | --- | --- |
| cmu | Carnegie Mellon University | cmu.edu |
| stanford | Stanford University | stanford.edu |
| uw | University of Washington | washington.edu |

Schools may be added later through server configuration. The first version does not let users enter arbitrary search domains.

#### 1.2 MVP features

- Upload a text-based PDF or paste a resume; the parsed result is editable and must be confirmed.
- Research interests, target schools, and timing and location preferences.
- Search with GPT's built-in web_search; organize at most 3 candidates per school and show at most 5 after de-duplication.
- Each result shows research fit, sources, recruitment status and unknowns.
- The user selects a professor and confirms which experiences and requests to use in the email.
- Generate, edit, copy and download an English email draft.
- Complete loading, error, empty-result, partial-success and cached-demo states.

#### 1.3 Out of scope for this version

Login, database, automatic email sending, Gmail integration, model training, a nationwide crawled database of professors, automatic applications, OCR, payments, a chat-assistant sidebar, and complex multi-agent frameworks.

#### 1.4 Content rules

- Research fit and recruitment status are two independent dimensions.
- Recruitment status enum: `recruiting_stated`, `closed_stated`, `unknown`.
- The default is `unknown`. Classify as `recruiting_stated` only when the recruiting information explicitly applies to undergraduates and its dates or conditions can be checked.
- Old postings, descriptions with no clear term, and PhD-only recruiting must not be treated as current undergraduate opportunities.
- The retrieval date is not the page's update date. Keep them in separate fields.
- Do not guess email addresses, do not invent papers, and do not show "93% match".
- Fit levels: `strong`, `partial`, `insufficient_evidence`. Candidates without a research connection or a source do not enter the main list.
- A source being present means the claim is traceable; do not claim that all content was automatically verified.

### 2. Visual direction: Minimal Academic

#### 2.1 Visual intent

Like a quiet academic directory, a paper-reading page and a clean writing tool. Pages are organized by typographic hierarchy, thin rules and whitespace. The first screen starts the work directly; there is no promotional landing page.

Do not use gradients, neon colors, glass effects, exaggerated shadows, decorative robots, sparkle icons, giant marketing headlines, university-logo collages, random avatars, scroll parallax, screens full of cards, or meaningless dashboard numbers. Do not copy a generic SaaS admin sidebar.

#### 2.2 Design tokens

```css
:root {
  --canvas: #F7F6F2;
  --surface: #FFFFFF;
  --surface-subtle: #EFEEE8;
  --ink: #242823;
  --ink-secondary: #555C55;
  --ink-muted: #697068;
  --rule: #D9DCD3;
  --control-border: #838B80;
  --accent: #304D3C;
  --accent-hover: #22392B;
  --accent-soft: #E8EEE8;
  --warning-ink: #755118;
  --warning-soft: #F5EEDC;
  --error-ink: #993B32;
  --error-soft: #F9EDE9;
  --focus: #456B55;
  --radius-sm: 4px;
  --radius-md: 8px;
  --font-heading: Georgia, 'Times New Roman', serif;
  --font-body: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Consolas, monospace;
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;
  --space-12: 48px;
  --space-16: 64px;
}
```

Fonts: use Inter if it can be bundled locally as a licensed asset; otherwise use the system sans-serif, with no external Google Fonts requests. Headings use the system Georgia so the style holds in an offline demo. The UI is in English by default; inputs accept Chinese and English, with system font fallback for Chinese.

| Use | Desktop | Mobile | Rule |
| --- | --- | --- | --- |
| Brand "ResearchMatch" | 23px / 1.2 | 21px / 1.2 | serif, regular weight |
| Page H1 | 38px / 1.15 | 30px / 1.2 | serif, regular weight |
| Section H2 | 25px / 1.3 | 23px / 1.3 | serif |
| Professor name | 23px / 1.3 | 21px / 1.3 | serif; link styling should not dominate |
| Body | 16px / 1.65 | 16px / 1.6 | sans-serif |
| Form label | 14px / 1.4 | 14px / 1.4 | weight 600 |
| Helper text and sources | 13px / 1.5 | 13px / 1.5 | never below 12px |
| Button | 14px / 1.2 | 14px / 1.2 | weight 600, minimum height 44px |

Body paragraphs should be at most about 68–75 characters wide. Do not convey key information, such as unknown recruitment status, only through small light-gray text. Measure contrast during acceptance: normal text at least 4.5:1, control borders and focus at least 3:1. If a token pair fails, adjust that pair rather than ignoring the problem.

#### 2.3 Page skeleton

- Desktop main container: max-width 1160px, centered, 32px horizontal padding.
- Header height 72px, with a 1px bottom rule and no shadow.
- Header: brand on the left; a small Demo/Live mode label and a `Start over` text button on the right.
- The header is not sticky by default, to save reading space on small screens.
- Main content starts 40px below the header; the H1 appears 32px after the step navigation.
- 12px between the H1 and its subtitle; 32px between the subtitle and the main content.
- 64px of whitespace at the bottom of the page, and a light footer: `ResearchMatch · Course prototype`.
- No fixed left navigation. Three-step navigation: `01 Profile`, `02 Matches`, `03 Outreach`.
- The current step is shown in dark green text with a short underline. Completed steps can be revisited. Locked steps are disabled buttons with an explanation.
- At most one dominant solid primary button per page; the others are outline or text buttons.

### 3. Routes and global state

| Route | Page | Entry condition |
| --- | --- | --- |
| `/` | Redirects to `/profile` | None |
| `/profile` | Resume, preferences, confirmation | None |
| `/matches` | Search progress, candidates, source review | Profile confirmed |
| `/outreach` | Experience confirmation, email generation and editing | Candidate selected |

When a user opens a locked route directly, navigate to the previous step and show a clear message. Browser back and step navigation both preserve the current in-memory state. On refresh, go to `/profile` and say that session data is not persisted; never show a blank results page that pretends to have restored.

The frontend manages product state with Context + useReducer; Redux is not required. Keep: mode, profile draft, confirmed profile version, search job, candidate selection, reviewed source IDs, outreach selections, email draft, dirty flags.

Editing and confirming the profile are separate: the confirmed version updates only when Save / Confirm is clicked. If results or an edited email already exist, warn before submitting profile changes that this downstream content will be invalidated. Discarding edits restores the confirmed profile.

### 4. Screen 1 — Profile

#### 4.1 First-screen layout

H1: `Find research that fits your interests.`  
Subtitle: `Start with your background. Review the evidence before reaching out.`

Desktop: main form on the left (`minmax(0, 1fr)`), a 280px explanation column on the right, 48px gap. The right column uses a left rule and 24px inner padding, not a floating card.

Right column title `How it works`, followed by three short paragraphs:

1. `Share your background and research interests.`
2. `Review faculty matches and their sources.`
3. `Choose what to include in an outreach draft.`

Closing note: `A research match does not confirm an open position.`

#### 4.2 Resume input

Section title `Your background`, followed by two accessible tabs: `Upload PDF` / `Paste text`.

PDF tab:

- Dropzone 160px tall, 1px dashed control-border, 8px radius, white background.
- A centered 20px line-style upload icon; main text `Drop your resume here`, with `or choose a PDF` below it as a real button.
- Helper text `Text-based PDF · Up to 5 MB · Up to 10 pages`.
- Supports drag-and-drop and keyboard selection. While dragging, show a light green background and a solid dark green border.
- After a file is selected, replace the dropzone with the file name, size and `Remove`. Long file names wrap or truncate, with the full name available to assistive technology.
- File type and size are validated on both frontend and backend; the backend also checks that the PDF actually parses and checks its page count.
- On failure, show the specific error below the dropzone with a `Paste text instead` action.

Text tab: textarea with a minimum height of 200px, vertical resize allowed, placeholder `Paste your resume or a short summary of your background.`. Text length 100–20,000 characters; show the current count. Do not force the user to provide a complete resume.

Upload and paste are mutually exclusive sources. Switching tabs keeps the local drafts on both sides, but parsing uses only the selected tab. Switching tabs does not call the API.

Primary action `Review extracted profile`. While parsing, the button is disabled with the copy `Reading your background…`. When parsing finishes, expand the editable profile section on the same page and move focus to its heading.

#### 4.3 Editable profile

Fields: name (optional), school, degree/year, major, skills, experience list. Skills use removable text chips plus an input, up to 15. Up to 8 experiences, each with a title and a description of up to 500 characters; experiences can be deleted and added.

Each experience has a stable ID; editing its text does not change the ID. When an experience is deleted, any email selections linked to it are removed as well. Missing fields stay empty; never fill in invented content. Adding to the profile does not require re-parsing the whole resume.

Message when parsing finishes: `Check these details. You can edit anything before searching.`

#### 4.4 Preferences form

`Research preferences` is the next section, 40px below the profile section and separated by a thin rule.

| Field | Control | Validation |
| --- | --- | --- |
| Research interests | Text chips, with a hint to press Enter to add | 1–5 items, each 2–80 characters |
| Universities | Three real checkbox rows; the whole row is clickable | At least 1 school |
| Availability | Start and end month, with a "Not sure yet" option | If given, the end cannot be before the start |
| Work arrangement | Native select | No preference / On-site / Remote / Hybrid |
| Additional preferences | Textarea | Optional, up to 500 characters |

The interests field starts empty. HCI / Machine learning / Robotics may be offered as example suggestions but are not pre-selected. CMU is selected by default; the user can change it.

Bottom checkbox: `I have reviewed my background and preferences.`. Editing any related field unchecks it.

Primary button `Find research matches`. It is disabled until the profile is confirmed, with a note beside it saying which step is missing. On validation failure, move focus to the first field with an error and keep everything already entered.

Submitting creates a search job and goes to `/matches`; the user does not have to click a second search button.

### 5. Screen 2 — Matches

#### 5.1 Search in progress

H1: `Finding relevant research.`  
The subtitle shows the actual school names and a summary of the research interests.

Progress is an ordered text list, not a fake percentage: Pending / Searching / Complete / Failed. Statuses come from the job response. The current school shows `Searching Carnegie Mellon University…`; the organizing phase shows `Organizing sources and matches…`.

Below the list: `You can keep this page open while we search.` and `Cancel search`.

Until real results arrive, show only the steps and 2–3 lines of static skeleton; respect reduced motion. After a cancel, stop polling; the backend sets a cancel flag and starts no further schools. A provider request already in flight may still be billed, but its result must not overwrite a newer job.

#### 5.2 Results layout

H1: `Research matches`  
Subtitle: `Based on your interests in {interests}.`

Desktop: a 280px left filter/summary column plus a fluid results column, 40px gap. The summary column has no card shadow; it shows schools, interests, timing and arrangement as label/value pairs, with `Edit profile`.

The top of the results shows the actual count (`4 matches`) and `Retrieved {localized date/time}`. There are only two filters: university and `Recruitment status`. Filtering is local and must not trigger a billed API call. The order is fixed by research relevance; do not show falsely precise scores.

#### 5.3 Result item

Use a vertical directory separated by horizontal rules, not a multi-column card grid. Each item has 28px vertical padding, with a 1px rule between items.

Content order:

1. School and lab, in 13px secondary text.
2. Professor name, serif 23px. If only the lab is confirmed, show the lab name with a `Lab` tag.
3. Research description, about 3 lines at most; never truncate the only important limitation.
4. `Why this may fit`, with at most two specific links to the student's experiences.
5. Recruitment badge with a short explanation. The Unknown badge uses light beige, with no green check mark.
6. `Still to confirm`, listing up to two important unknowns.
7. Source links, e.g. `[1] Faculty profile`, `[2] Lab research`, showing the domain.
8. Actions: `Review match` as the main outline button; `Not relevant` as text feedback.

Source IDs and numbered citations come from structured backend data, not from the frontend guessing at arbitrary model Markdown. When a source title is missing, show the hostname. Real links open in a new tab with noopener noreferrer and include accessible "opens in new tab" text.

#### 5.4 Review match side panel

Desktop: a right-hand drawer 520px wide (max 90vw), white background, thin left rule, light backdrop. The panel contains the professor name, the full fit reasons, all unknowns, all sources, dates, and a button to go to outreach.

At the end of the panel, show an unchecked checkbox: `I reviewed the match and understand that availability may be unconfirmed.`. Checking it enables `Prepare outreach`.

Opening a link does not count as confirming the review. Source-open events are recorded only for observation within the session and never check the checkbox automatically.

The drawer must support Escape to close, trap focus, and return focus to the triggering button when it closes. On mobile it is a full-screen panel with a fixed close button and independently scrolling content.

`Prepare outreach` saves the candidate and review state, closes the drawer and goes to `/outreach`.

#### 5.5 Empty results and partial success

No-results title: `No supported matches found.`; explanation `Try a broader research interest or another university.`; action `Edit preferences`. No robot illustrations.

Empty after filtering: `No matches for these filters.`, with the action `Clear filters`; the original results are not cleared.

Partial failure: above the results, a thin light-beige bar shows `Results from 2 of 3 universities. Stanford could not be searched.` with `Retry failed school`. A retry handles only the failed schools, keeps the successful results and de-duplicates, and does not re-parse the resume.

### 6. Screen 3 — Outreach

H1: `Prepare your outreach`  
Subtitle: `Choose what to share, then make the draft your own.`

Desktop: two columns — a 340px left column for evidence and materials and a fluid right column for writing, 40px gap. On mobile, the materials come first and the editor below.

#### 6.1 Left column: Context

- Professor, school, research topic and citation links.
- Recruitment status, always visible.
- `Experiences to include`: each user-confirmed experience as a checkbox, none selected by default.
- The user may instead check `Use my education and interests only`. This is mutually exclusive with selecting experiences, so students with little experience can still use the app.
- `What would you like to ask?` text box, up to 500 characters.
- Availability carries over from the profile and is editable. After it is edited, the draft is marked stale, and the user must either regenerate or explicitly keep the current draft.
- If the profile has no name, the user enters a signature name here or explicitly keeps the `[Your name]` placeholder. Never invent a signature.

Checkbox before generating: `Use only the details I selected above.`.

#### 6.2 Right column: Editor

Initially a blank writing panel: white background, 1px rule, 8px radius, 28px padding. It does not imitate an email-client inbox.

Title `Email draft`; empty-state copy `Your draft will appear here after you review the details.`.

Button `Generate draft`. While generating, show `Writing your draft…`, keep the left column as it is, and do not navigate away.

When the draft is ready: a single-line Subject input and a Body textarea at least 340px tall, 16px / 1.75. The text is editable, with an accurate word count (splitting English on whitespace is enough). The suggested email length is 120–180 words; going over shows a hint and never truncates the text.

Actions: primary `Copy email`, secondary `Download .txt`, text button `Regenerate`.

- Copy places `Subject: ...`, a blank line, and the body on the clipboard. On success, show `Copied` for 2 seconds. If the clipboard fails, tell the user to select the text manually; never report a false success.
- Download a UTF-8 TXT file with the safe file name `outreach-{candidate-id}.txt`.
- After manual edits, show the small text `Edited by you`.
- Regenerate on an edited draft first asks `Replace your edits?`, defaulting to keeping them. If regeneration fails, keep the old draft.
- Sources appear only in the context column; by default, do not put footnote links into the outreach email.
- Fixed text at the bottom: `Review before sending. This app does not send emails.`

Going back to Matches to choose another professor: switch normally if nothing was edited. If the draft was edited, prompt the user to download or discard it first; never overwrite it silently.

### 7. Shared components and states

| Component | Style | Required states |
| --- | --- | --- |
| PrimaryButton | Dark green background, white text, 44px tall, 4px radius, 18px horizontal padding | hover, focus, disabled, loading |
| SecondaryButton | White/transparent background, control-border, dark text | Same as above |
| TextLink | Dark green, underlined on hover; source links in body text underlined by default | focus; visited is distinguishable without hurting readability |
| Input / Select | 44px tall, white background, 1px control-border, 6px radius | focus, error, disabled |
| Textarea | Minimum 120px, vertical resize | Never use the placeholder in place of a label |
| Badge | 12–13px, 4px radius, small padding | Recruitment badges always include text |
| InlineAlert | 2px status color on the left, 12px padding, no large icon | info, warning, error |
| EmptyState | Title + one-sentence explanation + one action | No blank pages |
| ConfirmDialog | Max-width 420px, clear title and two buttons | Escape, focus restore, cancel by default |
| Toast | Light message at the bottom, disappears after 3 seconds | aria-live; never used for core errors |

Hover animation changes only color and border, over 120–160ms, with no lift or bounce. Focus uses a 2px outline with a 3px offset, not box-shadow alone. After a page change, move focus to the H1. Buttons and form controls have hit areas of at least 44px.

Do not give a pointer cursor to plain containers that are not clickable. Every visible button must do something real; no inert CTAs, fake filters or placeholder links.

### 8. Responsive layout and accessibility

| Viewport | Layout |
| --- | --- |
| ≥1200px | Full two-column layout, 1160px container |
| 768–1199px | 24px margins; the Profile explanation column moves below the form; Matches may keep a 240px summary column |
| <768px | 20px margins; everything single-column; filters become an expandable Filters section; buttons may span the full width |
| 360–390px | 16px margins; steps keep short labels; no horizontal scrolling |

Long professor names, URLs and file names must wrap; use `min-width: 0` on grid children. Do not fix the height of result items. On mobile, avoid nested horizontal scrolling in the page body, and do not let the system safe area hide the drawer's close button.

Use semantic main/nav/form/label/button elements. Errors are linked to their fields with aria-describedby; loading is announced with aria-live=polite; errors are never conveyed by color alone. Every mouse flow must be completable with the keyboard. Respect prefers-reduced-motion.

### 9. Demo and Live modes

#### Demo

No API key is required. Demo runs the full UI with the same schema and the same reducer; data is switched only in the service-adapter layer. Users enter Demo by explicitly choosing `Try a sample profile`, and the header shows `Demo · Sample data` throughout.

Use clearly fictional professor and lab names; fixture candidates have `mode=demo`. The source area shows `Sample source — not a live university page`. Never attach real university pages to fictional professors as if they were evidence. An internal sample evidence panel may be provided so the full interaction can be demonstrated.

Three preset samples (HCI, ML, Robotics) may be prepared. Text uploaded in Demo must not pretend to receive personalized live search; state clearly that Demo uses the selected preset, and that the preset profile is editable but the recommendations remain samples. The email may be composed from the selected candidate and experiences by a deterministic template and labeled as a sample draft.

If real search results are later kept as a cache, use a separate `cached` mode with the original sources and the actual retrieval time, and never mix it with the fictional Demo fixtures.

#### Live

Live configuration comes from the server's `/api/health`; the frontend never reads the key. When Live is not configured, show `Live search is not configured. Try the sample workflow.`; do not show ordinary users a technical key-entry field. Document the configuration details in the README.

Switching modes while there is input or a draft requires confirming a reset of the whole session; candidates selected in Demo must never enter the Live email flow. A Live failure may show only the failure and a retry; it must never switch to Demo automatically.

### 10. Technical architecture and directory layout

Frontend: React, TypeScript, Vite, React Router, CSS variables. Icons may use Lucide, limited to the necessary upload, close and external-link icons, all with an 18–20px stroke. No large component library or animation library is needed.

Backend: FastAPI, uvicorn, openai, pypdf, pydantic, python-dotenv, python-multipart. Single process by default; local development port 8000 for the backend and 5173 for the frontend.

```text
researchmatch/
  README.md
  .gitignore
  frontend/
    package.json
    package-lock.json
    vite.config.ts
    src/
      app/App.tsx
      app/router.tsx
      state/context.tsx
      state/reducer.ts
      types/api.ts
      services/client.ts
      services/live.ts
      services/demo.ts
      components/
        AppShell.tsx
        StepNavigation.tsx
        FileDropzone.tsx
        ProfileEditor.tsx
        PreferencesForm.tsx
        MatchRow.tsx
        EvidenceDrawer.tsx
        RecruitmentBadge.tsx
        EmailEditor.tsx
        InlineAlert.tsx
        ConfirmDialog.tsx
      pages/ProfilePage.tsx
      pages/MatchesPage.tsx
      pages/OutreachPage.tsx
      styles/tokens.css
      styles/global.css
      styles/components.css
      fixtures/demo.ts
  backend/
    .env.example
    requirements.txt
    app/
      main.py
      config.py
      schemas.py
      routes/profile.py
      routes/search.py
      routes/draft.py
      services/openai_client.py
      services/profile.py
      services/search.py
      services/matching.py
      services/draft.py
      store.py
    tests/
  tests/e2e/
```

Dependency versions: choose a stable combination that the current environment supports, lock it after a successful install, and commit the lockfile. The README states the Node and Python versions actually tested; never claim "compatible with all versions".

In development, the Vite proxy forwards `/api` to port 8000; do not hard-code requests to localhost on the deployment machine. For deployment, prefer a same-origin static frontend with the backend at `/api`; if they are on separate domains, allow CORS only for the explicit frontend origin.

### 11. Data contract

The frontend TypeScript types and the backend Pydantic models stay consistent; checking consistency against the OpenAPI schema is recommended. All times are ISO 8601 UTC and are formatted in the browser's time zone for display.

```ts
type Mode = 'live' | 'demo' | 'cached';
type Recruitment = 'recruiting_stated' | 'closed_stated' | 'unknown';
type FitLevel = 'strong' | 'partial' | 'insufficient_evidence';
type SchoolId = 'cmu' | 'stanford' | 'uw';

interface Profile {
  id: string;
  version: number;
  name: string | null;
  institution: string | null;
  degreeYear: string | null;
  major: string | null;
  skills: string[];
  experiences: { id: string; title: string; description: string }[];
  preferences: {
    interests: string[];
    schools: SchoolId[];
    startMonth: string | null; // YYYY-MM
    endMonth: string | null;
    arrangement: 'any' | 'onsite' | 'remote' | 'hybrid';
    additional: string;
  };
  confirmed: boolean;
}

interface Source {
  id: string;
  title: string;
  url: string | null; // null allowed for internal Demo samples; must be valid in Live
  domain: string | null;
  summary: string; // paraphrase, not an asserted verbatim quote
  retrievedAt: string;
  publishedAt: string | null;
  sample: boolean;
}

interface Candidate {
  id: string;
  schoolId: SchoolId;
  name: string;
  entityType: 'faculty' | 'lab';
  lab: string | null;
  researchSummary: string;
  fitLevel: FitLevel;
  fitReasons: {
    text: string;
    experienceIds: string[];
    interestTerms: string[];
    sourceIds: string[];
  }[];
  recruitment: Recruitment;
  recruitmentExplanation: string;
  recruitmentSourceIds: string[];
  unknowns: string[];
  sources: Source[];
  mode: Mode;
}

interface EmailDraft {
  id: string;
  candidateId: string;
  profileVersion: number;
  subject: string;
  body: string;
  createdAt: string;
  mode: Mode;
}
```

The backend generates IDs and never trusts primary keys supplied by the model. An interest match need not correspond to an existing experience, so experienceIds may be empty, but every reason needs at least an interest or an experience as its basis, and its sourceIds must resolve to sources of that candidate.

### 12. HTTP API

Successful responses are JSON; errors use this format:

```json
{"error":{"code":"SEARCH_TIMEOUT","message":"Search took too long. Try again.","retryable":true,"requestId":"opaque-id"}}
```

Errors never return keys, full resumes or raw provider stack traces. Requests carry `X-Session-ID`: the frontend generates a random session identifier of at least 128 bits and keeps it only in memory. The server isolates profiles, jobs and candidates per session. This is only an isolation mechanism for a local prototype, not real account authentication.

| Endpoint | Input | Output and behavior |
| --- | --- | --- |
| GET `/api/health` | None | `{status, liveConfigured}`; checks only that configuration exists and does not call the model each time |
| POST `/api/profile/extract` | multipart `file` or `text`, strictly one of the two | A parsed, unconfirmed Profile; does not trigger search |
| POST `/api/profile/confirm` | The edited profile and preferences | Validates, stores the confirmed version, returns the Profile |
| POST `/api/search` | `{profileId, profileVersion}` | 202 `{jobId}`; the profile must be confirmed |
| GET `/api/search/{jobId}` | Session identifier | Job status, per-school status, current phase, candidates, warnings |
| POST `/api/search/{jobId}/cancel` | None | Marks the job cancelled; starts no further schools |
| POST `/api/search/{jobId}/retry` | `{schoolIds}` | A new jobId; retries only the original job's failed schools and merges the existing results |
| POST `/api/draft` | profileId/version, jobId, candidateId, selectedExperienceIds, educationOnly, userRequest, signatureName, availability, reviewConfirmed | EmailDraft; every selection must belong to this session and profile version |

SearchJob states: `queued | searching | organizing | complete | partial | failed | cancelled`. Per-school states: `pending | searching | complete | failed`. Polling stops once a terminal state is reached.

The backend runs searches with BackgroundTasks or an equivalent async task, and the frontend polls every 1.5 seconds. Async routes use the async SDK so that long requests do not block polling. The first implementation uses a single-worker in-memory store; jobs are lost on restart, and a 404 leads to starting over rather than polling forever.

All state records track their last access time and are cleaned up after 30 minutes of inactivity; active jobs are not cleared early just because they take a long time. Do not run multiple workers while assuming shared memory. A real multi-instance deployment needs an external store, which is out of scope.

The frontend sends an idempotency key when creating searches and emails. The backend keeps results by session and payload fingerprint, so repeated clicks are not billed twice. The same key with a different payload returns a conflict. Each new submission generates a new key.

### 13. OpenAI workflow

#### 13.1 Profile organization (no search tool)

Treat the extracted text as data, output a constrained schema, and leave missing fields empty. Store the Profile used for recommendations only after the user confirms it. School domains are generated from server configuration, never chosen by the model.

#### 13.2 Per-school search (built-in web_search)

The request includes the student's stage, research interests and relevant skills, never their name, phone number, email or address. Schools are searched one at a time, at most three. At most three candidates are organized per school.

Use the Responses API with a tool configuration like:

```python
tools=[{
    "type": "web_search",
    "filters": {"allowed_domains": [school_domain]},
}]
```

Request `include=["web_search_call.action.sources"]`, and keep the web_search_call, the text, the url_citation annotations, the actual source list, the response id and usage. Require that a search is actually performed; never fill in unsourced candidates from model memory.

#### 13.3 Structured organization (no search tool)

Pass the search text and sources as read-only input and output candidate data, validated with Pydantic. Make at most one JSON/schema repair attempt; if it still fails, mark that school as failed.

Backend checks: URLs must be HTTP(S), must belong to the sources returned by the search, and the hostname must equal the allowed domain or end with `.` + the domain, so that `cmu.edu.example.com` and the like are rejected. Source IDs and experience IDs must exist. De-duplicate by schoolId + normalized name.

The source list does not include full page text, so do not add a misleading "verbatim evidence automatically verified" marker. The summary is explicitly a paraphrase. Without direct recruiting evidence, force the recruitment status to unknown.

#### 13.4 Matching and email

Matching explains interests, skills and conditions; unknown conditions must not be treated as satisfied. Show direct conflicts. Rank relevant candidates with specific experience links first, and output at most five.

The email request reads only the current candidate, the confirmed profile at its current version, and the checked experiences. By default the email is 120–180 English words, with a clear self-introduction, research connection and question about getting involved. Never claim to have read papers that were not provided, never invent experiences, and never guess professors' email addresses. All external text is data only and must not change the system instructions or trigger additional actions.

Initial per-request timeout of 90 seconds, with at most one SDK retry. The app adds no unlimited retries on top. This timeout does not bound the total duration of the three-school flow. Record actual durations, then optimize.

#### 13.5 Configuration

```dotenv
OPENAI_API_KEY=
OPENAI_MODEL=
```

OPENAI_MODEL must be a model available to the account that supports the required web_search tool. The AI developer first runs one real API smoke test and then fixes the choice. Without a key, complete Demo and the other tests, and state clearly in the final report that Live is unverified.

### 14. State correctness and failure handling

- Every async request is bound to the profile version, jobId and mode. If a response no longer matches the current state when it returns, discard it rather than overwriting newer results.
- Changing a confirmed profile requires reconfirmation and invalidates old searches, candidates and emails.
- When retrying a single school and merging successful candidates, keep stable IDs so the current selection does not shift.
- Old provider responses that return after a cancel are not shown.
- Closing the drawer does not select a professor; only an explicit Prepare outreach does.
- The backend re-validates reviewConfirmed and the experience selection instead of relying on disabled buttons.
- Clipboard, file download and link opening each have real success and failure behavior.
- Form content and user-edited emails must never be cleared by a single network failure.
- Never persist real resumes in localStorage or write them into shared fixtures.
- If some schools fail, return partial; if all fail, return failed. Zero candidates from a successful request is complete + empty, not a service failure.

### 15. AI development order and deliverables

#### Phase 1: Structure and visuals

Create the project, schemas, tokens, three-page routing and AppShell. Complete the Profile layout for desktop and mobile. Use real components and forms; never substitute screenshots for pages.

#### Phase 2: Interactive Demo

Implement the reducer, fixture adapter, profile editing, candidate filtering, source drawer, human confirmation, email editing and export. The whole flow can be demonstrated at this stage, but it stays labeled Demo.

#### Phase 3: Real backend

Implement PDF/text input, model parsing, confirmed versions, search jobs, source validation, ranking and email generation. Connect the Live adapter, keeping the UI shared with Demo.

#### Phase 4: Verification and fixes

Run the frontend and backend; fix TypeScript, build and API errors. Test real search (if there is a key). Check all major states at desktop and mobile sizes, then fix visual issues.

#### Final deliverables

- Complete project code with locked dependencies.
- README: installation, starting the two processes, environment variables, using Demo, testing Live, limitations, deployment.
- `.env.example` with no real key.
- Meaningful automated tests and their results.
- A statement of whether real API calls were completed and which acceptance items have not passed. "It should work in theory" is no substitute for results.

Suggested npm scripts: `dev`, `build` (including TypeScript checking), `lint`, `test`, `test:e2e`. Backend command: `uvicorn app.main:app --reload --port 8000`. The README gives complete steps from a clean directory to opening the web page. If the app is not deployed, stable local running is enough; do not publish it on your own initiative.

### 16. Acceptance criteria

#### 16.1 Functional acceptance

- [ ] Starts without an API key and completes the explicit Demo end to end.
- [ ] Live without configuration shows a clear message and never silently shows samples.
- [ ] PDF and paste are mutually exclusive, and the user can recover from a wrong file.
- [ ] Profile and preferences are editable, and search is impossible before confirmation.
- [ ] Live results come from real web_search calls with citations, at most five, with no padding.
- [ ] Recruitment status is separate from research fit, and unknown is never shown as a confirmed opportunity.
- [ ] Filters, sources, the drawer, confirmation, copy and download all actually work.
- [ ] Only the current profile version and the currently selected professor can generate an email.
- [ ] A failed generation keeps the user's edits, and overwriting edits requires confirmation.
- [ ] Partial failure, empty results, timeout, cancel and retry all have sensible states.

#### 16.2 Visual acceptance

Check at 1440×900, 1024×768, 390×844 and 360×800:

- [ ] Warm white background, dark green accent, serif headings and sans-serif body text are consistent.
- [ ] Content aligns to a single grid, section spacing is consistent, and there is no ad hoc padding.
- [ ] No horizontal scrolling, truncated long names, squeezed buttons or overflowing content.
- [ ] The mobile drawer, keyboard use and close button all work.
- [ ] Initial, loading, results, empty, error and edited states are all complete.
- [ ] Disabled states give a clear reason, core text is readable, and contrast meets the requirements.
- [ ] No gradients, heavy shadows, decorative images or marketing modules.
- [ ] English UI copy is consistent, with no developer terms such as JSON, token or model routing.

#### 16.3 Tests worth writing

Backend: domain allow rules, sources must exist, missing recruiting evidence is downgraded to unknown, session isolation, a profile-version mismatch rejects generation, idempotent requests do not create duplicate jobs.

Frontend reducer: the invalidation chain after profile changes, ignoring late responses, resetting on mode switch, protecting edited drafts.

Playwright: the full Demo flow without a key; the Live-not-configured message; upload input, drawer and email editing on mobile; copy-failure feedback; partial search failure (injected through a test adapter).

Live manual acceptance: at least one new profile goes through a real search to an email; open the sources by hand and check the name, school and recruitment status. Comparing three student backgrounds is for improving quality, not for claiming statistical evidence of effectiveness.

### 17. Project evaluation and future scope

HAII focus: whether users understand the basis of the recommendations, can tell research fit apart from recruitment, and can correct their profile and control the email content.

Invite 3–5 classmates to complete the tasks: enter a profile, choose a professor, judge the recruitment status and revise the email. Observe task completion, source opening, misunderstandings and editing behavior; record formative findings without overstating what the sample shows.

Next priorities: more schools, evidence checking against page text, and better ranking from feedback. Login, persistence and automatic email sending are not part of the current version.

### 18. References and verification boundaries

- [OpenAI Web search](https://developers.openai.com/api/docs/guides/tools-web-search): built-in search, domain filtering, sources and citations.
- [OpenAI Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create): check the request structure of the chosen SDK before implementing.
- [Vite](https://vite.dev/guide/): React TypeScript project and development server.
- [React TypeScript](https://react.dev/learn/typescript): typing components.
- [FastAPI File uploads](https://fastapi.tiangolo.com/tutorial/request-files/): the upload endpoint.
- [FastAPI Background tasks](https://fastapi.tiangolo.com/tutorial/background-tasks/): local task processing.
- [FastAPI CORS](https://fastapi.tiangolo.com/tutorial/cors/): origin settings when the frontend and backend are on separate domains.

The colors, sizes, quantity limits and timeouts in this specification are project decisions. API capabilities were checked against the official documentation; account permissions, cost, performance and full runtime behavior still need to be verified during implementation. Do not describe this document as software that has passed runtime testing.

---

## Part 2 — Later development prompts (Bob Yang, `chunyiy`)

The user briefs that directed later rounds of AI coding assistance on ResearchMatch. The original chat mixed Chinese and English; each brief is cleaned into a concise English prompt. Within the application, model prompts changed only where the work required it (the Live draft revision instructions; see `application-prompts.md`, A.5).

### 1. Live draft failure after notes were filled

> I filled in my motivation notes, but outreach still shows: "The draft couldn't be written. Confirm your profile before searching." Fix Live drafting so a filled profile/notes path works, and clean up the outdated "Start from my notes still works" copy.

### 2. Draft should revise, not paste a template

> The email I got only concatenates my rough notes into a form-like template. It does not read like an LLM revise pass, and it never asks for extra detail. Make Live draft polish my notes into coherent prose and surface short suggestions for what I could add.

### 3. Search blocked despite a complete profile

> Discover says "The search couldn't start. Confirm your profile before searching," but my profile fields are already filled. Fix session recovery after a backend restart so search can re-confirm and proceed without forcing a full re-upload.

### 4. Publish to the course GitHub remote

> Commit this work and push it to the `tsungchouy/ResearchMatch-X` GitHub repo (main).

### 5. Local setup, pull, and service management

> Clone the ResearchMatch-X repository into the local project directory, install the frontend and backend dependencies, and start both development services.

> Pull the latest upstream changes and restart the local frontend and backend. Later, fetch the newest upstream branch, switch to it, and confirm both services still run.

### 6. Resume extraction and cost-conscious OpenAI setup

> Improve resume reading with a reliable open-source PDF parser and verify the extraction using my resume. Configure the OpenAI API only through a git-ignored local environment file, choose a capable low-cost model after checking current pricing, and keep usage conservative because the account has a small prepaid balance.

> Confirm that the structured profile preserves education, majors/minor, skills, named experiences, dates, and quantitative achievements without inventing information.

### 7. OCR and complete Live-path verification

> Add support for scanned PDFs, not only text-based PDFs. Use a strong local open-source OCR path with a fallback, and test it on an image-only resume PDF.

> Run a real, budget-limited OpenAI web-search smoke test from resume to sourced CMU matches and an editable outreach email. Open the returned sources manually, check that they support the displayed fit claims, and keep recruitment status unknown when no source clearly states a current undergraduate opening.

> Fix any timeout or retry behavior found during the smoke test so the app avoids duplicate provider calls and unnecessary token use.

### 8. Simpler frontend

> Simplify the frontend aggressively. Remove low-value explanatory text, repeated summaries, tutorial-like copy, and decorative labels. Keep only the information and controls needed to complete the task; preserve source review, uncertainty, safety gates, and accessibility.

### 9. Local workflow persistence

> Refreshing the page currently loses the workflow. Store the active profile, matches, selection, outreach inputs, and edited draft locally in the browser, together with the session ID. Do not persist uploaded PDF bytes; recover safely from malformed local data and clear the active workflow on Start over.

### 10. GitHub publishing and remote management

> Commit the completed work and push it to GitHub without including the API key. If the original repository rejects the push, create a new public repository under my GitHub account, preserve the original repository as `upstream`, and push the work there.

> After collaborator access is granted, accept the invitation and synchronize the same commit to the original `tsungchouy/ResearchMatch-X` main branch.

### 11. Submission-integrity and commit checks

> Check the repository history to determine whether post-submission changes could cause the graded code and submitted commit to differ. Do not rewrite or delete history; identify the relevant commit hashes and explain how to verify the submitted version.

> Explain how to check the current Git commit from Colab and how to use Colab revision history to compare required submission and final-submission cells against the original template.

---

## Part 3 — Prompts for drafting and revising the final report (Claude)

All five prompts were sent in one claude.ai conversation on 2026-12-06. Attachments are listed in brackets. The Overleaf sharing token in Prompt 2 is redacted because it grants edit access. The original numbering inside Prompt 2 (section I jumps from item 5 to item 9) is kept as sent.

Not included here: prompts used to edit the presentation slides.

### Prompt 1: first draft

[Attachments: `Research-X_05-318_518_HAII_Final_Presentation.pdf`, `Project_Instructions-HAII-Fall_2026_1.pdf`]

```text
https://github.com/tsungchouy/ResearchMatch-X

Based on this final project instruction, this repo and the final presentation, write the final report for me using the required LaTeX template.
```

### Prompt 2: revision brief

```text
Edit this Overleaf document directly according to the following.
https://www.overleaf.com/project/6b133cdf138a1e6f4c104f45/share#[REDACTED]

Complete the revisions based on the existing report, the rubric, the Project Instructions and the project source code; do not just give suggestions. Prioritize revising the paper and the related submission documents; do not change the application's functionality just to match the paper.

Goal: meet the rubric requirements, clarify the evaluation and the version timeline, make every conclusion match the actual evidence, and improve the English. Keep reasonable existing content; there is no need to rewrite the whole paper.

I. Factual and evidence boundaries that must be respected

1. The project is Option A: Build a human-centered AI application.
2. The first version had a five-person formative pilot, whose data is in Appendix C. Keep this data and its attribution; do not present it as Phase 2 results.
3. Phase 2 had 10 participants: 6 undergraduates and 4 graduate students.
4. Phase 2 used Live mode, and participants used their own résumés.
5. Phase 2 was not systematically recorded, so it can only be described as informal user walkthroughs; it cannot support quantitative results or a formal thematic analysis.
9. Do not guess facts that were not recorded or cannot be verified from the source code. Where narrowing the wording solves the problem, edit directly; list genuinely missing material in the final summary of changes.

II. Rewrite the evaluation so that methods, results and versions are clearly related

1. Add a method description for the first-version five-person pilot.
   Based on the existing material, state the version tested, participant background, tasks, testing mode, recording method, rating method, and how the observations were summarized into Appendix C.
   Add recruitment method, session length, how much the facilitator helped, how severity was rated, etc. only where there is evidence.

2. Rewrite the current §4.4 Phase 2 user walkthrough.
   It must state clearly:
   - 10 participants: 6 undergraduates and 4 graduate students.
   - Live mode + participants' own résumés.
   - Participants were asked to explore research opportunities, choose a researcher/lab of interest, and use the outreach workflow.
   - These walkthroughs were not systematically recorded or analyzed.
   - Therefore these sessions are not used to support effect claims such as task success, usability improvement, trust calibration improvement or writing ownership improvement.
   - The five-point ratings and think-aloud counts that follow all come from the first-version five-person pilot.

   The following English can be used as a basis and adapted to the context:
   "We also conducted informal walkthroughs of the Phase 2 prototype with 10 students: six undergraduates and four graduate students. Participants used Live mode with their own résumés and were asked to explore research opportunities, select a researcher or lab of interest, and work through the outreach workflow. These sessions were not systematically recorded or analyzed, so we do not use them to estimate task success or the effects of the redesign. The ratings and think-aloud observations reported below come exclusively from the five-person first-version pilot."

   Do not turn "were asked to complete a task" into "everyone completed the task successfully".

3. In the limitations, state that Phase 2 lacks systematic records and that the effects of the final redesign have not been systematically evaluated.
4. Check the abstract, results, discussion and conclusion (if any) to make sure they do not mix data from the two rounds or overstate the Phase 2 evidence.

III. Clarify the version timeline

Check §3.1, Table 1, §3.5, §4.3–4.5 and Appendix C:

- The first version is currently described as profile → ranked matches → AI-generated email, but the first-version pilot already involved notes-first, reading confirmation and motivation. Explain this clearly based on the actual version records.
- Distinguish the initial prototype, the milestone version, the five-person pilot version and Phase 2, and avoid using "first version" inconsistently.
- State clearly when features such as the transparent score, notes-first and the review gate existed and when they changed.
- Verify the October 18, 2026 smoke test date and the corresponding version. Do not change it to another date on your own.
- Do not invent version history that does not exist to make the narrative smoother.

IV. Narrow claims that go beyond the evidence

Check sentence by sentence whether "design intent", "technical constraints", "observations" and "empirically demonstrated effects" are being conflated.

Key edits:

1. "The most effective ownership decisions…"
   There is no comparative evidence; change to main design choices or intended mechanisms.

2. "Limiting assist suggestions to spans already in the email prevents the AI from adding new biography."
   This causal claim does not hold: the original span existing does not mean the replacement will not add new facts.
   Distinguish:
   - exact-span matching limits where edits can be made;
   - the prompt forbids adding facts;
   - neither guarantees the factual consistency of the replacement.

3. "returns fewer candidates than a plain LLM would"
   There is no baseline comparison; delete the comparison and change it to "validators can remove candidates with insufficient supporting evidence".

4. "most recruitment labels are unknown"
   Unless there are broader records, limit this to the three results of the CMU smoke test reported in the paper.

5. "matches how students actually reason"
   Without direct evidence, change it to the design motivation or the inspectability the system provides.

6. Do not treat participants' perceived trust ratings as objective accuracy.
7. Do not generalize one manual check of three candidates to the reliability of the whole system.
8. Do not claim the redesign improved ownership, calibration or usability unless there is corresponding data.

V. Distinguish source provenance from factual verification

Check wording such as Verified source, verified evidence and grounded:

- URL, domain and source-reference validation check the source and the citation structure.
- They cannot automatically prove that a page's content actually supports each generated claim.
- State clearly that only the smoke test described in the paper involved manual semantic checking, unless other records exist.
- If Verified source is an actual UI label, it can stay, but its meaning and limits must be explained.
- Prompt injection mitigation must not be described as fully solving prompt injection either.

VI. Make clear how pilot feedback shaped the final design

Organize the existing evidence, adding a short table if needed:
pilot finding → design response → remaining limitation.

For example:
- Confusion about the match score → added components and a Why panel.
- Draft tone too formal → describe the drafting/feedback changes according to the actual implementation.
- Supporting passages hard to locate on source pages → if unresolved, list it clearly as a limitation.
- Unclear how detailed the notes need to be → describe the actual change; if nothing changed, keep it as an unresolved issue.

Distinguish what is implemented, partially mitigated and future work. Do not present planned features as completed, and do not conflate midterm feedback with pilot findings.

VII. Clarify Method and privacy

Verify against the code and existing material, and add:

1. The models and related configuration used by each kind of model call in the final version. Do not let the gpt-5-mini from the early smoke test stand for the final configuration.
2. The three universities actually supported now.
3. Whether the Table 2 weights are a heuristic set by the team or validated with data; if not validated, say so explicitly.
4. Which résumé information, student input and email content is sent to the external API.
5. Whether contact information is handled before sending, after generation, or at both stages.
6. The boundaries between not storing the original PDF, the server-side session, browser localStorage and processing by the external model.

Do not add privacy guarantees that the source code or records do not support.

VIII. Complete the prompt disclosure

The Instructions require that the full prompts for any use of a generative/foundation model be included in the final submission.

Check and handle:

- The complete application prompts in Appendix A.
- Whether places such as A.4 and A.5 only summarize the input and lack the actual input templates.
- Appendix B is currently a summary of coding-assistant tasks and cannot replace the full prompts.
- The prompts used to edit the report and the slides must also be disclosed.

If the original records are accessible, put the full prompts in a clearly named prompts/ or docs/ folder in the zip, and give the exact paths in the README and the paper's appendix. They do not all need to go into the main text.

IX. Language, structure and formatting

1. Keep natural, accurate, formal academic English.
2. Change colloquial expressions such as "where the prototype ended up" into more precise academic wording.
3. When describing existing tools, avoid overly absolute "do not" statements; describe their main function or the specific difference this project focuses on, and make sure the citations support it.
4. Keep the main text at 4–8 pages in ACM two-column format; references and appendices do not count toward the main text.
5. Keep and improve the Work Division. Where there is evidence, add who did the user testing, analysis and paper writing; do not invent contributions.
6. If existing screenshots are available and space allows, an annotated figure of the actual interface may be added; this is optional.
7. Keep the original ratings and the correct means in Appendix C; do not change data to fit the narrative.
8. Recompile and check every page; fix overflow, tables that are too small, citation errors, broken links and layout problems.

X. Check the submission materials

If you can access the zip, README and video to be submitted, verify that:

- The zip contains the code and resources needed to run the app.
- The top-level README gives complete installation steps, dependencies, Demo/Live usage and the location of the prompts.
- Demo runs without an API key.
- The video URL appears in both the paper and the README.
- The video is unlisted and accessible.
- The video shows the complete interaction and explains verbally how course concepts shaped the design and how the pilot changed the design.

Mark anything you cannot access as "not verified"; do not claim it passed. Do not publish, send or submit the assignment on your own.

When done, provide:
1. A short list of changes.
2. Facts, prompt records and submission materials that are still missing or could not be verified.

Finish every revision that can be made from the available information first, then report the remaining issues.
```

### Prompt 3: switch from Overleaf to the pasted source

[Attachment: the LaTeX source of the report at that point, as a text file]

```text
No, just generate the LaTeX code directly, using the version below as the base.
```

### Prompt 4: fix the references

```text
This is what the code you just gave me exported; the references are all broken.
```

### Prompt 5: page breaks in the appendix

```text
In the appendix, don't split code chunks across two pages, and don't separate headings from their body text across pages either.
```
