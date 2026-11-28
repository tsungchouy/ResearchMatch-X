# Demo guide — Alex’s research discovery journey

A student-centered walkthrough of **Demo · Sample data**. No API key is required. Everything labeled Sample is fictional.

## Before you start

1. Run the backend and frontend (see `README.md`).
2. Open <http://localhost:5173>.
3. By default the app is the live product workflow (upload/paste your own background). Sample students are hidden.
4. In the header, click **Demo version**. Confirm if asked. The header should show **Demo · Sample data**.

## Walkthrough (~8–10 minutes)

### 1. Research profile

1. After opening **Demo version**, Alex · Statistics & ML loads by default. Use **Switch sample student** if you want another sample.
2. Point out the origin legend: **From resume**, **AI-suggested, accepted by you**, **Added or edited by you**.
3. Optionally edit an interest or experience so viewers see student control.
4. Tick **I have reviewed my background and preferences.**
5. Click **Discover researchers**.

### 2. Discover

1. Note the sample-data banner: researchers, labs, publications and sources are fictional.
2. Open a card’s reasons: fit is explained in prose — there is **no match percentage**.
3. Optionally open **Refine** and change priority (interests / skills / student involvement). Say out loud: this only reorders results.
4. Save two researchers (e.g. Prof. Mira Okafor-Lind and Prof. Amara Lindqvist).
5. Check **Compare** on both, then **Compare side by side** from the tray.

### 3. Explore & compare

1. On Compare, stress the lede: there is **no overall winner**.
2. Pin **Student involvement**. For Amara, the cell should say exactly:  
   **No verified student involvement information available.**
3. Open Mira’s full profile. Walk sections A–G briefly:
   - **D** — documented student work only when sources support it  
   - **E** — tagged **AI-suggested**  
   - **F** — one of the four recruitment statuses, with sources/dates when present  
   - **G** — Verified source / AI interpretation / Information unavailable  
4. Click a source chip in Research; Section G should highlight that source.

### 4. Prepare outreach (highest priority)

1. Click **Prepare outreach**. Tick the human-review gate, then open the workspace.
2. **Research preparation** — mark topics to discuss / read; do not claim unread papers as read.
3. **Your motivation** — answer the four prompts in the student’s own words (needed for draft help).
4. **Write** — prefer **Start from my notes** (labeled scaffold from what Alex wrote). Point out **Checks on your text** (local) vs **Optional AI feedback**. Show **Need a first draft?** only as a secondary, optional path.
5. **Review** — authenticity checklist (no score, no detector). Copy / Download / Save to tracker stay disabled until all five items are checked. Remind: **ResearchMatch never sends email.**

### 5. Tracker (optional)

Open **Outreach tracker** from the workspace link. Status and notes stay in this browser only.

## What to emphasize for the critique

- Discovery and evidence come before writing help.  
- Uncertainty is visible (recruitment, missing student evidence).  
- AI assists passages; the student owns motivation and the final send decision.  
- Demo content is labeled Sample so it is never mistaken for live university pages.

## Offline / reproducible

The Demo service is deterministic. Playwright’s Alex journey (`frontend/tests/e2e/demo.spec.ts`) exercises the same path without a key. For Live wiring (not this narrative), see the README Live section and stub-backed e2e.
