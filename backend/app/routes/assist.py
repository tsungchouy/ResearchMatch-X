from __future__ import annotations

from fastapi import APIRouter, Depends

from ..deps import get_gateway, get_session
from ..schemas import AssistRequest, AssistResponse
from ..services.assist import writing_feedback
from ..services.openai_client import Gateway
from ..store import Session

router = APIRouter(prefix="/api/assist", tags=["assist"])


@router.post("", response_model=AssistResponse)
async def assist(
    body: AssistRequest,
    _session: Session = Depends(get_session),
    gateway: Gateway = Depends(get_gateway),
) -> AssistResponse:
    return await writing_feedback(gateway, body)
