"""Status API: connection state for backend, PLC, and phone."""

from fastapi import APIRouter

from plc_client import PLC

router = APIRouter(prefix="/api/status", tags=["status"])


def _get_phone_status():
    """Check ADB device connection."""
    try:
        import adbutils

        adb = adbutils.AdbClient()
        devices = adb.device_list()
        if devices:
            return {"connected": True, "device_id": devices[0].serial}
        return {"connected": False, "device_id": None}
    except Exception:
        return {"connected": False, "device_id": None}


@router.get("")
async def get_status():
    """Return connection status of all subsystems."""
    from config import CONFIG

    phone = _get_phone_status()

    return {
        "backend": {"connected": True},
        "plc": {
            "connected": PLC.is_connected,
            "simulate": CONFIG.SIMULATE_PLC,
            "device_sn": CONFIG.PLC_DEVICE_SN,
        },
        "phone": phone,
    }
