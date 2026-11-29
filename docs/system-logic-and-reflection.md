# ResearchMatch — System logic & HAI reflection

Course context: CMU 05-318/518 Human-AI Interaction.  
Product stance: a **research discovery workspace**, not an AI email generator. The student owns the decision and the final email; the app never sends mail.

This note maps **how the system works today** to the reflection prompts: course concepts, error types and asymmetric costs, explainability, trust calibration, appropriate reliance, privacy, fairness, limitations, and what another month would change.

---

## 1. End-to-end system logic

```text
Resume / sample student
        │
        ▼
 My Research Profile  ──confirm──►  Discover (sourced search)
        │                                │
        │                         Explore profile A–G
        │                         Save / Compare (no winner)
        │                                │
        │                         Prepare outreach (human gate)
        ▼                                ▼
   provenance tags              Outreach workspace
                               1 Prep → 2 Own-words notes
                               3 Write (optional AI revise)
                               4 Review claims + checklist
                                        │
                                        ▼
                               Copy / Download / Tracker
                               (never auto-send)
```

### Two modes (always labeled in the header)

| | **Demo · Sample data** | **Live** |
|---|---|---|
| Purpose | Walk the journey without an API key | Real resume extract + domain-restricted web search |
| Data | Fictional people/labs; sources say “Sample” | OpenAI Responses + `web_search` on one university domain per school |
| Failure behavior | Deterministic fixtures | Honest errors; **never** silently substitutes Demo data |

Schools in scope today: **CMU, Stanford, UW**.

### Where computation lives

| Step | Deterministic / local | Model-backed (Live) |
|---|---|---|
| Match score & Refine order | Yes (`ranking.ts`) | No |
| Source URL allowlisting, recruitment downgrades, unsourced drop | Yes (`matching.py`) | Model proposes; server validates |
| Outline, generic-language, reference checks, claim flags | Yes (`writing.ts`, `claims.ts`) | No |
| Resume → structured profile | — | Yes |
| Search + organize candidates | — | Yes + validation |
| Draft revise from student notes | — | Yes (optional) |
| Assist (clarity / concise / grammar / tone) | Fallback rules if AI down | Span suggestions only on text already in the email |

Shared hygiene: untrusted resume/page text is wrapped in `<data>`; prompts include a **DATA_GUARD** so the model must not follow instructions inside that content.

### State model (important for “why did my search fail?”)

- **Browser:** workflow in `localStorage` (`researchmatch.session.v2`); tracker separate (`researchmatch.tracker.v1`).
- **Backend:** in-memory sessions (~30 min TTL). A server restart forgets confirmed profiles and search jobs even if the UI still shows them.
- **Recovery:** starting Discover re-confirms the profile to the server when needed; Live AI draft requires a **current** Discover job (Outline-only still works locally).

---

## 2. Which course concepts shaped decisions

| Course concept | How it shaped ResearchMatch |
|---|---|
| **Human–AI complementarity** | AI finds and organizes *sourced* candidates and can revise notes into a draft; the student supplies motivation, verifies claims, and decides whom to contact. |
| **Appropriate reliance** | AI is optional and gated. Motivation must be the student’s own words before draft help. Assist may only rewrite **existing** spans, not invent new biography. |
| **Explainability** | Fit is shown as a transparent score + **Why** breakdown; cards/profile expose reasons, evidence tags, and **Sources**. Recruitment is separate from fit. |
| **Trust calibration** | Demo vs Live is never ambiguous. Labels distinguish Verified source / Sample / AI interpretation / unavailable. Empty student involvement uses exact honest copy. |
| **Error types & asymmetric costs** | False “openings,” false “I read this,” and sending a wrong email are treated as **high-cost** failures → conservative defaults, claim gates, **no send**. Missing a good lab is lower cost than a wrong outreach. |
| **Uncertainty display** | Four recruitment statuses only; unknown when sources don’t say; Prepare-outreach gate reminds that availability may be unconfirmed. |
| **Privacy by minimization** | No login, no long-term server user DB, API key server-side only, student **name omitted from search prompts**, contact PII stripped from extracts/drafts. |
| **Fairness (partial)** | Anti-assumption rules (e.g. co-authors ≠ students). Match score is **not** framed as admission odds. Broader demographic fairness is mostly an acknowledged **limitation** of school scope. |
| **Sparse / glanceable UI** | Numbers and tags first; explanations behind Why / Sources / Suggestions disclosures (see `.cursor/rules/sparse-ui.mdc`). |

Feedback → change mapping lives in `FEEDBACK_RESPONSE.md` (e.g. Sauvik: reduce direct AI generation of outreach; keep source-backed “why”).

---

## 3. Problems we discussed → how the system addresses them

### Error types and asymmetric costs

| Failure mode | Cost if wrong | System response |
|---|---|---|
| Invented researcher / URL | High (wasted trust, bad outreach) | Candidates without sourced reasons dropped; URLs must match allowed university domains |
| Invented “lab takes undergrads” | High (false hope / inappropriate ask) | `recruiting_stated` only with evidence; otherwise **unknown** or weaker statuses |
| Email claims “I read paper X” falsely | High (credibility with faculty) | Prep checkboxes; draft rules; local reference + claim checks; **Verified** before copy |
| AI invents experiences / openings in draft | High | Draft prompt: only provided notes; brackets/suggestions ask for detail instead of inventing |
| Assist adds new facts | High | `original` must be an exact substring of the student’s current email |
| Auto-sending a flawed email | Highest | **No send path** — only Copy / Download / Tracker |
| Miss a relevant lab | Lower (search again / refine) | Accept incomplete recall; cap candidates; student can refine interests/schools |

Design rule of thumb: **prefer false negatives and “unknown” over confident false positives** when the next action is contacting a person.

### Explainability

- **What:** match score (0–100) from sourced signals (interest overlap, experience link, student-involvement evidence, depth) — recruitment **excluded on purpose**.
- **Why:** expandable breakdown and card/profile reasons.
- **Where from:** Sources section; evidence tags; profile field provenance (resume / AI-accepted / added by you).
- **What AI did not decide:** Compare has **no overall winner**; tracker status is student-set.

### Trust calibration

- Header always shows **Demo** or **Live**.
- Demo entry confirms fictional data; Live failures stay Live failures.
- “AI interpretation” vs verified source prevents treating paraphrases as quotes.
- Prepare-outreach dialog: “AI summaries can be wrong.”
- After AI revise: **Suggestions** ask for missing detail; claim box forces student double-check of risky phrases.

### Appropriate reliance

| Student must do | AI may do |
|---|---|
| Confirm profile & preferences | Extract resume fields (Live) |
| Choose whom to open / save / compare | Propose sourced candidates |
| Write motivation notes | Revise notes into a draft (optional) |
| Verify flagged claims + checklist | Suggest span edits on existing text |
| Copy/send externally | Never send |

If Live session/job is gone, the UI does **not** pretend a local note-paste is an LLM revise; it asks for Discover again (Outline remains local).

### Privacy

- API key never in the browser.
- Tracker and workflow stay on-device.
- Search prompts use stage / interests / skills — **not** the student’s name.
- Drafts strip email-like strings; prompts forbid guessing faculty emails.
- Uploaded PDF bytes are not kept across refresh.

### Fairness

**What we did:** avoid fabricating student-friendliness; don’t conflate fit score with “you will get in”; same pipeline per school domain.

**What we did not solve:** only three elite universities; no audit for whose research is easier to retrieve via web search; no demographic fairness metrics. Treating that as a **product limitation** is more honest than claiming a fairness solution we did not build.

---

## 4. Limitations (today)

1. **Ephemeral server memory** — restart clears Live sessions; browser can look “fine” while search/draft fails until re-confirm + Discover.
2. **Narrow corpus** — 3 schools; few candidates per run; search quality depends on public pages the tool can see.
3. **Paraphrase ≠ quote** — source summaries can drift; we label interpretation but do not verify quotations.
4. **Recruitment staleness** — pages go out of date; we keep status conservative, not fresh-guaranteed.
5. **Draft quality** — Live revise still needs student edit; Demo drafts are deterministic rearrangements.
6. **No user study / faculty validation** of the Phase 2 UX (explicitly not claimed).
7. **Fairness & access** — geographic/institutional scope bias; not evaluated.
8. **Single-browser state** — no cross-device sync; private mode may refuse storage.

---

## 5. What we would do with another month

Prioritized against the same HAI costs:

1. **Persistent sessions** (or durable job store) so restart does not break confirmed profiles / in-flight search — removes a class of false “confirm your profile” failures.
2. **Lightweight user study** with undergrads on: score Understanding, over-trust of AI drafts, and whether claim gates reduce “I read X” errors (measure calibration, not just satisfaction).
3. **Search evaluation harness** — precision of sourced candidates, rate of recruitment overclaim before/after validators.
4. **Quote-level evidence** (short excerpts + URL) where pages allow, to tighten explainability beyond paraphrase summaries.
5. **Broader school set or student-chosen domains**, with the same allowlist + sourcing rules — addresses access/fairness of *who can be found*.
6. **Optional “gap interview” before draft** — 1–2 clarifying questions when notes are thin, instead of only post-hoc Suggestions.
7. **Fairness pass** — document retrieval bias; avoid ranking proxies that encode prestige beyond sourced fit signals.

We would **still** not add auto-send, authenticity %, or a declared “best professor” score — those raise asymmetric cost without clear benefit to appropriate reliance.

---

## 6. One-paragraph “system in a sentence”

ResearchMatch turns a reviewed student profile into a **source-constrained** shortlist, explains fit and uncertainty without declaring a winner, and only helps with outreach **after** a human gate and the student’s own notes—using local checks and optional LLM revise under claim verification—because false confidence toward a faculty inbox is more costly than an incomplete search.

---

## Pointers in the repo

| Artifact | Path |
|---|---|
| Product framing & limits | `README.md` |
| Feedback → design map | `FEEDBACK_RESPONSE.md` |
| Demo walkthrough | `DEMO_GUIDE.md` |
| Match score | `frontend/src/lib/ranking.ts` |
| Claim gates | `frontend/src/lib/claims.ts` |
| Draft revise rules | `backend/app/services/draft.py` |
| Source validation | `backend/app/services/matching.py` |
| Sparse UI rule | `.cursor/rules/sparse-ui.mdc` |
