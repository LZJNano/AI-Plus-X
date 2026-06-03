"""Backend configuration."""

import os
from dataclasses import dataclass


@dataclass
class Config:
    # PLC / device ports (mock values for now)
    PLC_TEMP_PORT: int = 1
    PLC_AUTO_MODE_PORT: int = 2
    PLC_FAN_PORT: int = 3

    # MQTT (physical PLC)
    MQTT_BROKER: str = "192.168.31.197"
    MQTT_PORT: int = 1883
    MQTT_USERNAME: str = "admin"
    MQTT_PASSWORD: str = "mmadmin@12345"
    PLC_DEVICE_SN: str = "bistu18"
    MQTT_TOPIC_READ: str = "bistu18/TagValues"
    MQTT_TOPIC_WRITE: str = "bistu18/MQTTSetValueCommand"
    MQTT_VERSION: str = "3.1.1"

    # Simulation
    SIMULATE_PLC: bool = True
    TEMP_BASE: float = 32.0
    TEMP_NOISE: float = 1.5

    # CORS
    CORS_ORIGINS: list[str] = None

    # AI Provider
    # In production, load from environment variables instead
    AI_API_KEY: str = ""
    AI_BASE_URL: str = "https://api.moonshot.cn/v1"
    AI_MODEL: str = "kimi-k2.5"

    # User-customizable system prompt (fixed part with device state is injected at runtime)
    SYSTEM_PROMPT_USER: str = (
        "你是 AI-Plus-X 智能助手的硬件控制大脑。你可以帮用户查看设备状态、"
        "控制风扇开关、切换自动/手动模式。\n\n"
        "注意：\n"
        "1. 如果用户要求你控制设备，请使用提供的工具函数执行。\n"
        "2. 请用中文回复，语气友好简洁。\n"
        "3. 如果用户只是闲聊，正常回应即可，不需要调用工具。"
    )

    def __post_init__(self):
        object.__setattr__(
            self,
            "CORS_ORIGINS",
            [
                # Vite dev server
                "http://localhost:5173",
                "http://localhost:5174",
                "http://localhost:5175",
                "http://localhost:5176",
                "http://localhost:5177",
                "http://localhost:5178",
                "http://localhost:5179",
                "http://localhost:5180",
                "http://localhost:5181",
                "http://localhost:5182",
                "http://localhost:5183",
                "http://localhost:5184",
                "http://localhost:5185",
                # Tauri dev server
                "http://localhost:1420",
                # Tauri v2 production (custom protocol)
                "tauri://localhost",
                "http://tauri.localhost",
            ],
        )


CONFIG = Config()
