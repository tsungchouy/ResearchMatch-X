# Feedback → design change → implementation

ResearchMatch Phase 2 responds to HAI critique by shifting the product from an AI email generator to a research discovery workspace. Each row maps a piece of feedback to a concrete design decision and where it lives in the app. Nothing here claims that professors validated the design or that a user study was run.

| Feedback | Design change | Implementation |
| --- | --- | --- |
| Sauvik: avoid AI-generated outreach; less direct AI generation | Writing stays with the student. AI only acts on text the student already wrote, and a full draft is an optional secondary action that requires the student’s own notes. | Outreach Workspace steps 1–4 (`frontend/src/pages/OutreachPage.tsx`). Motivation must be filled before **Draft from my notes**. Assist tools quote spans from the student’s text (`backend/app/services/assist.py`, `frontend/src/lib/writing.ts`). No send, no mass outreach. |
| Faria: demo was too engineering-focused | Lead with a student journey and sample scenario, not API plumbing. | Alex · Statistics & ML demo path (`frontend/src/fixtures/demo.ts`). Journey chrome: Research profile → Discover → Explore & compare → Prepare outreach (`JourneyProgress`, nav). See `DEMO_GUIDE.md`. |
| Students: research fit is more than interests; show prior work with students and student projects | Researcher profiles surface publications, student involvement evidence, contribution suggestions, and recruitment status — with provenance — instead of a ranked “match list” alone. | Researcher page sections A–G (`frontend/src/pages/ResearcherPage.tsx`). Discover cards explain fit without match percentages (`DiscoverPage`, `ResearcherCard`). Backend schemas for publications, student evidence, contributions (`backend/app/schemas.py`); matching rejects unsourced student claims (`backend/tests/test_matching.py`). |
| Keep source-backed recommendations and transparent “why” | Every claim is tied to retrieved sources or labeled as interpretation / unavailable. | Source chips, evidence tags, Section G “Sources & evidence”. Labels: Verified source / AI interpretation / Information unavailable. Demo sources are labeled Sample. |
| Keep explicit uncertainty about recruitment | Four statuses only; never invent openings. | Confirmed opening / General student inquiries encouraged / Recruitment status unknown / Not currently recruiting (`RecruitmentBadge`). Unknown when sources don’t say. |
| Keep human review before outreach | Gate before the workspace. | `PrepareOutreach` confirm dialog: student must acknowledge evidence review and that availability may be unconfirmed. |
| Don’t assume co-authors are students | Student involvement only from verified kinds of evidence. | Section D: when empty, exact copy: “No verified student involvement information available.” |
| Help students decide, don’t declare a winner | Side-by-side compare of 2–3 researchers; no overall score or recommended choice. | `ComparePage` + comparison tray. Copy states there is no overall winner. |
| Profile provenance matters | Distinguish resume-extracted, AI-inferred (accepted), and student-edited fields. | `OriginTag` / legend on My Research Profile; suggested interests stay separate until the student accepts them. |
| Visual: modern academic, not neon / purple AI chrome | Editorial light canvas, navy/teal accents, serif headings + Geist body; glass only on chrome. | Tokens and glass fallbacks (`styles/tokens.css`, `components.css`, `pages.css`). Fonts: Newsreader Variable, Geist Variable (OFL). Motion respects `prefers-reduced-motion`. |
| Follow-up polish after Phase 2 critique prep | Clearer local vs AI writing tools; labeled note scaffolds; saved-only draft blocked with Discover path; lighter motion; mobile glance collapsed by default; route code-splitting. | `OutreachPage` tool groups + draft job gate; `buildOutline` section labels; `jobIdFor` / `draftJobAvailable`; `ResearcherCard` without list layout animation; lazy routes in `router.tsx` / `guards.tsx`. |
| Want Simplify-like match score + AI drafts with student double-check; UI stays sparse | Transparent 0–100 match from sourced signals (Why breakdown); Write leads with draft-from-direction; flagged claims must be Verified before copy. | `matchScore` + `MatchScoreBadge`; `findDraftClaims` + Review/Write claim box; shorter review copy; `.cursor/rules/sparse-ui.mdc`. |

## What we deliberately did not build

- AI text detectors or authenticity percentages  
- Automatic email sending or mass outreach  
- Browser extension, professor accounts, or university expansion beyond CMU / Stanford / UW  
- Fabricated academic findings or claims of professor validation / user-study results  
