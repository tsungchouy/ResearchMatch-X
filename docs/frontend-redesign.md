# Frontend design notes

Phase 2 replaced the earlier “light blue matches workspace” with a research discovery journey. Treat this file as historical context for the 2026-10 refresh; the current product is documented in the root [README.md](../README.md), [FEEDBACK_RESPONSE.md](../FEEDBACK_RESPONSE.md), and [DEMO_GUIDE.md](../DEMO_GUIDE.md).

## Current direction (Phase 2)

- Journey: Research profile → Discover → Explore & compare → Prepare outreach.
- Visual system: academic canvas `#F7F7F4`, navy/teal accents, Newsreader headings + Geist body; glass only on chrome with CSS fallbacks.
- Outreach is student-authored; AI assist is span-level; full draft-from-notes is secondary and requires a current search job.
- No match percentages, no winner on compare, no email send, no authenticity detector.

## Earlier refresh (kept for attribution)

The October light-blue refresh built on ResearchMatch-X at `2ab7f6e46efe9720e07d62802b2ac985d228c8f3` and used StudyConnect coursework as a visual reference (hierarchy and spacing only; no imported assets). External references included Carbon button guidelines, NN/g progressive disclosure, and Linear Peek.

## Screenshots

Demo screens are captured by the Playwright appearance suite under `frontend/test-results/` (and optionally copied into `docs/screenshots/`). All people and labs in Demo mode are fictional sample data.

## Verification

Vitest covers reducer, session, tracker and writing helpers. Playwright covers the Alex Demo journey, Live stub wiring, failure honesty, tracker, mobile reflow and reduced motion. Local-stub Live tests do not establish real-model accuracy or current recruiting availability. Re-run a CMU-only Live smoke against a real key before trusting Live demo claims for publications / student evidence / assist.
