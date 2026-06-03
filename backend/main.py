"""FastAPI application entry point."""

import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import CONFIG
from state import STATE
from plc_client import PLC
import temperature
import control
import chat
import adb_monitor
import screen_mirror
import status
import settings


async def temperature_polling_task():
    """Background task: read temperature every second."""
    while True:
        try:
            temp = await PLC.read_temperature()
            if temp is not None:
                STATE.add_temperature(temp)
        except Exception as e:
            print(f"[temperature_polling_task] error: {e}")
        await asyncio.sleep(1)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    task_temp = asyncio.create_task(temperature_polling_task())
    task_adb = asyncio.create_task(adb_monitor.game_monitor_task())
    task_screen = asyncio.create_task(screen_mirror.screenshot_polling_task())
    yield
    # Shutdown
    task_temp.cancel()
    task_adb.cancel()
    task_screen.cancel()
    try:
        await task_adb
    except asyncio.CancelledError:
        pass
    try:
        await task_screen
    except asyncio.CancelledError:
        pass


app = FastAPI(title="AI-Plus-X Backend", version="0.1.0", lifespan=lifespan)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=CONFIG.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(temperature.router)
app.include_router(control.router)
app.include_router(chat.router)
app.include_router(screen_mirror.router)
app.include_router(status.router)
app.include_router(settings.router)


@app.get("/health")
async def health():
    return {"status": "ok"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
