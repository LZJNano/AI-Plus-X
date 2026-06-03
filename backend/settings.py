"""Settings API routes."""

from fastapi import APIRouter

from config import CONFIG
from schemas import AIConfigResponse, AIConfigUpdate, MQTTConfigResponse, MQTTConfigUpdate, GameAddRequest, GameDeleteRequest

router = APIRouter(prefix="/api/settings", tags=["settings"])


@router.get("/ai", response_model=AIConfigResponse)
async def get_ai_config():
    """Return current AI configuration (API key masked)."""
    return AIConfigResponse(
        base_url=CONFIG.AI_BASE_URL,
        api_key_masked="***" if CONFIG.AI_API_KEY else "",
        model=CONFIG.AI_MODEL,
        system_prompt_user=CONFIG.SYSTEM_PROMPT_USER,
    )


@router.post("/ai", response_model=AIConfigResponse)
async def update_ai_config(req: AIConfigUpdate):
    """Update AI configuration fields."""
    if req.base_url is not None:
        object.__setattr__(CONFIG, "AI_BASE_URL", req.base_url)

    if req.api_key is not None:
        object.__setattr__(CONFIG, "AI_API_KEY", req.api_key)

    if req.model is not None:
        object.__setattr__(CONFIG, "AI_MODEL", req.model)

    if req.system_prompt_user is not None:
        object.__setattr__(CONFIG, "SYSTEM_PROMPT_USER", req.system_prompt_user)

    return AIConfigResponse(
        base_url=CONFIG.AI_BASE_URL,
        api_key_masked="***",
        model=CONFIG.AI_MODEL,
        system_prompt_user=CONFIG.SYSTEM_PROMPT_USER,
    )


@router.get("/mqtt", response_model=MQTTConfigResponse)
async def get_mqtt_config():
    """Return current MQTT configuration."""
    return MQTTConfigResponse(
        simulate=CONFIG.SIMULATE_PLC,
        mqtt_broker=CONFIG.MQTT_BROKER,
        mqtt_port=CONFIG.MQTT_PORT,
        mqtt_username=CONFIG.MQTT_USERNAME,
        mqtt_password=CONFIG.MQTT_PASSWORD,
        plc_device_sn=CONFIG.PLC_DEVICE_SN,
        mqtt_topic_read=CONFIG.MQTT_TOPIC_READ,
        mqtt_topic_write=CONFIG.MQTT_TOPIC_WRITE,
        temp_base=CONFIG.TEMP_BASE,
        temp_noise=CONFIG.TEMP_NOISE,
    )


@router.post("/mqtt", response_model=MQTTConfigResponse)
async def update_mqtt_config(req: MQTTConfigUpdate):
    """Update MQTT configuration fields."""
    simple_fields = {
        "simulate": "SIMULATE_PLC",
        "mqtt_broker": "MQTT_BROKER",
        "mqtt_port": "MQTT_PORT",
        "mqtt_username": "MQTT_USERNAME",
        "mqtt_password": "MQTT_PASSWORD",
        "mqtt_topic_read": "MQTT_TOPIC_READ",
        "mqtt_topic_write": "MQTT_TOPIC_WRITE",
        "temp_base": "TEMP_BASE",
        "temp_noise": "TEMP_NOISE",
    }

    for field, config_key in simple_fields.items():
        value = getattr(req, field)
        if value is not None:
            object.__setattr__(CONFIG, config_key, value)

    # Check if MQTT connection settings changed -> reconnect
    mqtt_settings_changed = any([
        req.mqtt_broker is not None,
        req.mqtt_port is not None,
        req.mqtt_username is not None,
        req.mqtt_password is not None,
        req.mqtt_topic_write is not None,
        req.simulate is not None,
    ])
    if mqtt_settings_changed and not CONFIG.SIMULATE_PLC:
        from plc_client import PLC
        PLC.reinit_mqtt()

    # Check if simulate mode changed
    simulate_changed = req.simulate is not None and req.simulate != CONFIG.SIMULATE_PLC
    if simulate_changed:
        from plc_client import PLC
        PLC.reinit_mqtt()

    # PLC device SN: update and sync topics if changed
    if req.plc_device_sn is not None:
        sn = req.plc_device_sn.strip("/")
        old_sn = CONFIG.PLC_DEVICE_SN
        object.__setattr__(CONFIG, "PLC_DEVICE_SN", sn)
        if sn:
            # Update READ topic: bistu18/TagValues -> bistu19/TagValues
            object.__setattr__(
                CONFIG,
                "MQTT_TOPIC_READ",
                CONFIG.MQTT_TOPIC_READ.replace(old_sn, sn, 1),
            )
            # Update WRITE topic: bistu18/MQTTSetValueCommand -> bistu19/MQTTSetValueCommand
            object.__setattr__(
                CONFIG,
                "MQTT_TOPIC_WRITE",
                CONFIG.MQTT_TOPIC_WRITE.replace(old_sn, sn, 1),
            )
        # Reconnect with new device SN
        from plc_client import PLC
        PLC.reinit_mqtt()

    return MQTTConfigResponse(
        simulate=CONFIG.SIMULATE_PLC,
        mqtt_broker=CONFIG.MQTT_BROKER,
        mqtt_port=CONFIG.MQTT_PORT,
        mqtt_username=CONFIG.MQTT_USERNAME,
        mqtt_password=CONFIG.MQTT_PASSWORD,
        plc_device_sn=CONFIG.PLC_DEVICE_SN,
        mqtt_topic_read=CONFIG.MQTT_TOPIC_READ,
        mqtt_topic_write=CONFIG.MQTT_TOPIC_WRITE,
        temp_base=CONFIG.TEMP_BASE,
        temp_noise=CONFIG.TEMP_NOISE,
    )


@router.get("/mobile")
async def get_mobile_games():
    """Return the list of detected game packages."""
    from adb_monitor import GAME_PACKAGES

    return {"games": GAME_PACKAGES}


@router.post("/mobile/add")
async def add_mobile_game(req: GameAddRequest):
    """Add a game package."""
    import adb_monitor

    return adb_monitor.add_game(req.name, req.package)


@router.post("/mobile/delete")
async def delete_mobile_game(req: GameDeleteRequest):
    """Delete a game package."""
    import adb_monitor

    return adb_monitor.delete_game(req.package)
