from __future__ import annotations

import re
import uuid

from pydantic import BaseModel

from ..config import SCHOOLS
from ..schemas import Candidate, DraftRequest, EmailDraft, Profile
from .openai_client import DATA_GUARD, Gateway
from .search import now_iso

EMAIL_PATTERN = re.compile(r"[\w.+-]+@[\w-]+(\.[\w-]+)+")
PLACEHOLDER = "[Your name]"


class DraftOut(BaseModel):
    subject: str
    body: str
    suggestions: list[str] = []


DRAFT_INSTRUCTIONS = f"""You help an undergraduate turn rough personal notes into a polished first-draft
outreach email. Rewrite telegraphic notes into clear, connected prose — this is a revise pass, not a
fill-in-the-blank paste of their fragments.
{DATA_GUARD}
Rules:
- English, 120-180 words in the body, plain text, polite and specific. No markdown, no links, no footnotes.
- Structure: brief self-intro → specific interest in their work → how it connects to the student → what they
  hope to learn/contribute → a clear question → availability (if given) → short thank-you → signature.
- Revise for grammar, flow, and readability. Connect short notes into full sentences and smooth paragraphs.
  Keep the student's meaning, specificity, and concrete details. Do not replace them with generic praise
  ("I am deeply passionate", "your groundbreaking work", etc.).
- Use only the details provided. Never invent experiences, skills, courses, results, paper claims, or motives.
- Education intro: write a natural line from the structured degree / major / institution fields (e.g.
  "a third-year Statistics and Machine Learning student at Carnegie Mellon"). Do not dump raw field text
  verbatim if it reads like a form dump.
- Mention only research topics the student chose to discuss. Say they have read a paper only if it is in the
  "papers the student says they have read" list; otherwise say they are interested in the topic.
- Prefer a fluent complete draft. Use at most one short [bracket] only when a whole section is missing and
  you cannot honestly write that part from the notes.
- Do not state that the faculty member is recruiting unless the recruiting status says so; ask instead.
- Do not include any email address or phone number.
- Sign off with exactly the signature name provided. If it is "{PLACEHOLDER}", keep that placeholder literally.
- Address the recipient as "Professor <last name>" for faculty, or "Dear <lab name> team" for a lab.
- Also return 0–3 short `suggestions`: concrete prompts for extra detail the student could add later
  (e.g. "Name one method or result from the paper that stuck with you"). Never invent the answers —
  only ask. Skip suggestions when the notes are already specific enough."""


def draft_input(profile: Profile, candidate: Candidate, request: DraftRequest) -> str:
    selected = [exp for exp in profile.experiences if exp.id in set(request.selected_experience_ids)]
    experiences = "\n".join(f"- {exp.title}: {exp.description}" for exp in selected) or "(none — education only)"
    school = SCHOOLS[candidate.school_id].name
    recruitment = {
        "recruiting_stated": "A source states undergraduate recruiting.",
        "inquiries_welcome": "A source invites undergraduates to get in touch, but names no specific opening.",
        "closed_stated": "A source states positions are closed.",
        "unknown": "Recruiting status is unknown.",
    }[candidate.recruitment]
    motivation = request.motivation
    question = motivation.question or request.user_request or "(not provided — ask politely about undergraduate involvement)"
    return (
        f"Recipient: {candidate.name} ({candidate.entity_type}), {candidate.lab or ''} at {school}\n"
        f"Research summary: <data>{candidate.research_summary}</data>\n"
        f"Recruiting status: {recruitment}\n"
        f"Student education (structured — rewrite into a natural intro, do not paste raw):\n"
        f"- Degree / year field: {profile.degree_year or '(empty)'}\n"
        f"- Major field: {profile.major or '(empty)'}\n"
        f"- Institution field: {profile.institution or '(empty)'}\n"
        f"Student interests: {', '.join(profile.preferences.interests)}\n"
        f"Research topics the student chose to discuss: <data>{'; '.join(request.discuss_titles) or '(none)'}</data>\n"
        f"Papers the student says they have read: <data>{'; '.join(request.read_titles) or '(none)'}</data>\n"
        f"Student's rough notes (revise into fluent prose; keep their meaning):\n<data>\n"
        f"- What interests me: {motivation.interest or '(not provided)'}\n"
        f"- How it connects to my experience or goals: {motivation.connection or '(not provided)'}\n"
        f"- What I hope to learn or contribute: {motivation.contribute or '(not provided)'}\n"
        f"</data>\n"
        f"Selected experiences:\n<data>\n{experiences}\n</data>\n"
        f"Student's question: <data>{question}</data>\n"
        f"Availability: {request.availability or 'not specified'}\n"
        f"Signature name: {request.signature_name or PLACEHOLDER}"
    )


async def generate_draft(gateway: Gateway, profile: Profile, candidate: Candidate, request: DraftRequest) -> EmailDraft:
    out = await gateway.structured(
        instructions=DRAFT_INSTRUCTIONS,
        input=draft_input(profile, candidate, request),
        model=DraftOut,
        name="outreach_email",
    )
    subject = EMAIL_PATTERN.sub("[email]", out.subject.strip())[:200]
    body = EMAIL_PATTERN.sub("[email]", out.body.strip())
    if not request.signature_name and PLACEHOLDER not in body:
        body = f"{body}\n\n{PLACEHOLDER}"
    suggestions = [item.strip() for item in out.suggestions if item.strip()][:3]
    return EmailDraft(
        id=f"draft-{uuid.uuid4().hex[:12]}",
        candidate_id=candidate.id,
        profile_version=profile.version,
        subject=subject,
        body=body,
        created_at=now_iso(),
        mode="live",
        suggestions=suggestions,
    )
