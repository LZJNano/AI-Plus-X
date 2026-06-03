"""Control API routes."""

from fastapi import APIRouter
from state import STATE
from plc_client import PLC
from schemas import (
    ControlStatusResponse,
    SetModeRequest,
    SetFanRequest,
)

router = APIRouter(prefix="/api/control", tags=["control"])


@router.get("/status", response_model=ControlStatusResponse)
async def get_control_status():
    return ControlStatusResponse(mode=STATE.mode, fan=STATE.fan)


@router.post("/mode")
async def set_mode(req: SetModeRequest):
    auto_mode = req.mode == "auto"
    await PLC.write_mode(auto_mode)
    STATE.set_mode(req.mode)
    return {"ok": True, "mode": req.mode}


@router.post("/fan")
async def set_fan(req: SetFanRequest):
    await PLC.write_fan(req.on)
    STATE.set_fan(req.on)
    return {"ok": True, "fan": req.on}
