"""ADB monitor: detect game launch and auto-control fan."""

import asyncio

try:
    import adbutils
except ImportError:
    adbutils = None

# 游戏包名列表，按需添加/修改
GAME_PACKAGES: list[dict] = [
    {"name": "和平精英", "package": "com.tencent.tmgp.pubgmhd"},
    {"name": "王者荣耀", "package": "com.tencent.tmgp.sgame"},
    {"name": "原神", "package": "com.miHoYo.Yuanshen"},
    {"name": "冈易我的世界", "package": "com.netease.x19"},
]

GAME_PACKAGE_NAMES: set[str] = {g["package"] for g in GAME_PACKAGES}


def add_game(name: str, package: str) -> dict:
    """Add a game to the list."""
    global GAME_PACKAGES, GAME_PACKAGE_NAMES
    if package in GAME_PACKAGE_NAMES:
        return {"ok": False, "message": "该包名已存在"}
    GAME_PACKAGES.append({"name": name, "package": package})
    GAME_PACKAGE_NAMES.add(package)
    return {"ok": True, "data": GAME_PACKAGES}


def delete_game(package: str) -> dict:
    """Remove a game from the list."""
    global GAME_PACKAGES, GAME_PACKAGE_NAMES
    GAME_PACKAGES = [g for g in GAME_PACKAGES if g["package"] != package]
    GAME_PACKAGE_NAMES.discard(package)
    return {"ok": True, "data": GAME_PACKAGES}


async def game_monitor_task():
    """Background task: poll phone foreground app, auto fan on when game detected.

    Only takes effect when the system is in 'game' mode.
    Skipped if adbutils is not available.
    """
    if adbutils is None:
        print("[ADB] adbutils not available, game monitor disabled")
        return
    adb = adbutils.AdbClient()

    while True:
        try:
            from state import STATE

            if STATE.mode != "game":
                await asyncio.sleep(3)
                continue

            devices = adb.device_list()
            if not devices:
                await asyncio.sleep(5)
                continue

            device = devices[0]

            try:
                app = device.app_current()
            except Exception:
                await asyncio.sleep(3)
                continue

            from plc_client import PLC

            is_game = app and app.package in GAME_PACKAGE_NAMES

            if is_game and not STATE.fan:
                print(f"[ADB] Game detected: {app.package}, fan ON")
                await PLC.write_fan(True)
                STATE.set_fan(True)
            elif not is_game and STATE.fan:
                print("[ADB] Game exited, fan OFF")
                await PLC.write_fan(False)
                STATE.set_fan(False)

        except asyncio.CancelledError:
            raise
        except Exception as e:
            print(f"[game_monitor] {e}")

        await asyncio.sleep(3)
