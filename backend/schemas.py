"""Pydantic request/response schemas."""

from pydantic import BaseModel
from typing import Literal


class TemperatureCurrentResponse(BaseModel):
    value: float | None
    timestamp: str


class TemperatureHistoryResponse(BaseModel):
    data: list[dict]


class ControlStatusResponse(BaseModel):
    mode: Literal["auto", "manual", "game"]
    fan: bool


class SetModeRequest(BaseModel):
    mode: Literal["auto", "manual", "game"]


class SetFanRequest(BaseModel):
    on: bool


class ChatRequest(BaseModel):
    message: str


class ChatResponse(BaseModel):
    reply: str | None
    actions: list[dict] = []
    error: str | None = None


class AIConfigResponse(BaseModel):
    base_url: str
    api_key_masked: str
    model: str
    system_prompt_user: str


class AIConfigUpdate(BaseModel):
    base_url: str | None = None
    api_key: str | None = None
    model: str | None = None
    system_prompt_user: str | None = None


class MQTTConfigResponse(BaseModel):
    simulate: bool
    mqtt_broker: str
    mqtt_port: int
    mqtt_username: str
    mqtt_password: str
    plc_device_sn: str
    mqtt_topic_read: str
    mqtt_topic_write: str
    temp_base: float
    temp_noise: float


class MQTTConfigUpdate(BaseModel):
    simulate: bool | None = None
    mqtt_broker: str | None = None
    mqtt_port: int | None = None
    mqtt_username: str | None = None
    mqtt_password: str | None = None
    plc_device_sn: str | None = None
    mqtt_topic_read: str | None = None
    mqtt_topic_write: str | None = None
    temp_base: float | None = None
    temp_noise: float | None = None


class GameItem(BaseModel):
    name: str
    package: str


class GameAddRequest(BaseModel):
    name: str
    package: str


class GameDeleteRequest(BaseModel):
    package: str
