"""Screen mirroring service: capture phone screenshot via ADB."""

import asyncio
import io

try:
    import adbutils
except ImportError:
    adbutils = None
from fastapi import APIRouter, Response

router = APIRouter(prefix="/api/screen", tags=["screen"])

# Latest frame buffer (raw PNG bytes, None if unavailable)
_latest_frame: bytes | None = None


async def screenshot_polling_task():
    """Background task: capture phone screenshot every 150ms (~6.5fps)."""
    global _latest_frame

    if adbutils is None:
        print("[ADB] adbutils not available, screenshot polling disabled")
        return

    adb = adbutils.AdbClient()

    while True:
        try:
            devices = adb.device_list()
            if not devices:
                await asyncio.sleep(1)
                continue

            device = devices[0]
            # screencap -p outputs PNG in binary format
            png_bytes = device.shell("screencap -p", encoding=None)
            if png_bytes and len(png_bytes) > 100:
                _latest_frame = png_bytes

        except asyncio.CancelledError:
            raise
        except Exception:
            # Device disconnect or other error, keep last frame
            pass

        await asyncio.sleep(0.15)


@router.get("/latest")
async def get_latest_screenshot():
    """Return the latest screenshot as PNG."""
    if _latest_frame is None:
        return Response(status_code=204)
    return Response(content=_latest_frame, media_type="image/png")


@router.get("/battery")
async def get_battery_temperature():
    """Return phone battery temperature in Celsius."""
    try:
        adb = adbutils.AdbClient()
        devices = adb.device_list()
        if not devices:
            return {"temperature": None, "error": "no device"}

        device = devices[0]
        output = device.shell("dumpsys battery | grep temperature")
        # Output format: "  temperature: 390"
        temp_raw = int(output.strip().split(":")[-1].strip())
        temp_celsius = temp_raw / 10.0
        return {"temperature": temp_celsius}
    except Exception as e:
        return {"temperature": None, "error": str(e)}
