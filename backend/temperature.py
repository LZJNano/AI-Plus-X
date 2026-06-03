"""Temperature API routes."""

import time
from fastapi import APIRouter
from state import STATE
from schemas import TemperatureCurrentResponse, TemperatureHistoryResponse

router = APIRouter(prefix="/api/temperature", tags=["temperature"])


@router.get("/current", response_model=TemperatureCurrentResponse)
async def get_current_temperature():
    return TemperatureCurrentResponse(
        value=round(STATE.current_temp, 2) if STATE.current_temp is not None else None,
        timestamp=time.strftime("%H:%M:%S"),
    )


@router.get("/history", response_model=TemperatureHistoryResponse)
async def get_temperature_history():
    return TemperatureHistoryResponse(data=STATE.get_history())
