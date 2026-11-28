"""Targeted writing feedback. Suggestions are sentence-level and must quote the student's own text."""

from __future__ import annotations

import uuid

from pydantic import BaseModel

from ..schemas import AssistAction, AssistRequest, AssistResponse, AssistSuggestion
from .draft import EMAIL_PATTERN
from .openai_client import DATA_GUARD, Gateway

MAX_SUGGESTIONS = 6

ACTION_GOALS: dict[str, str] = {
    "clarity": "Point out sentences that are hard to follow and suggest a clearer version of each.",
    "concise": "Point out wordy or repetitive phrases and suggest a shorter version of each.",
    "grammar": "Point out grammar, spelling and punctuation errors and suggest a corrected version of each.",
    "professionalism": (
        "Point out phrases that may read as too casual, too demanding or overly flattering for a first email to a "
        "professor, and suggest a more respectful version. Also note if the request is unclear."
    ),
}


class FeedbackItem(BaseModel):
    original: str
    replacement: str | None
    reason: str


class FeedbackOut(BaseModel):
    summary: str
    suggestions: list[FeedbackItem]


def assist_instructions(action: AssistAction) -> str:
    return f"""You give writing feedback on an undergraduate's outreach email to a professor.
{DATA_GUARD}
Task: {ACTION_GOALS[action]}
Rules:
- Return at most {MAX_SUGGESTIONS} suggestions. Fewer is better when the writing is already fine.
- "original" must be copied exactly, character for character, from the email. Keep it to one sentence or phrase.
- "replacement" is your suggested wording for that span only, or null when the note is a comment without a rewrite.
- Keep the student's voice and meaning. Never add new facts, experiences, skills, motivations or claims.
- Never rewrite the whole email. Never add email addresses or links.
- "reason" is one short sentence explaining the suggestion.
- "summary" is one sentence of overall feedback for this check."""


async def writing_feedback(gateway: Gateway, request: AssistRequest) -> AssistResponse:
    out = await gateway.structured(
        instructions=assist_instructions(request.action),
        input=f"Subject: <data>{request.subject}</data>\n\nBody:\n<data>\n{request.body}\n</data>",
        model=FeedbackOut,
        name="writing_feedback",
    )
    text = f"{request.subject}\n{request.body}"
    suggestions: list[AssistSuggestion] = []
    seen: set[str] = set()
    for item in out.suggestions:
        original = item.original.strip()
        if not original or original not in text or original in seen:
            continue
        replacement = (item.replacement or "").strip() or None
        if replacement and (EMAIL_PATTERN.search(replacement) or replacement == original):
            replacement = None
        seen.add(original)
        suggestions.append(
            AssistSuggestion(
                id=f"sug-{uuid.uuid4().hex[:10]}",
                original=original,
                replacement=replacement,
                reason=item.reason.strip()[:300],
            )
        )
        if len(suggestions) >= MAX_SUGGESTIONS:
            break
    return AssistResponse(
        action=request.action, summary=out.summary.strip()[:300], suggestions=suggestions, mode="live"
    )
