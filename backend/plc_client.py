"""PLC communication client.

Supports two modes:
- Mock mode (SIMULATE_PLC=True): random temperature drift, console logging.
- MQTT mode (SIMULATE_PLC=False): connects to physical PLC via MQTT broker.
"""

import asyncio
import json
import random

from config import CONFIG


class PLCClient:
    """Client for PLC communication."""

    def __init__(self):
        self._simulated_temp = CONFIG.TEMP_BASE
        self._current_temp = CONFIG.TEMP_BASE
        self._mqtt_has_data = False
        self._mqtt_client = None

        if not CONFIG.SIMULATE_PLC:
            self._init_mqtt()

    def _init_mqtt(self):
        import paho.mqtt.client as mqtt

        # 根据 MQTT 版本选择协议
        if CONFIG.MQTT_VERSION == "3.1":
            protocol = mqtt.MQTTv31
        else:
            protocol = mqtt.MQTTv311

        client = mqtt.Client(protocol=protocol)
        client.on_connect = self._on_mqtt_connect
        client.on_message = self._on_mqtt_message
        client.username_pw_set(CONFIG.MQTT_USERNAME, CONFIG.MQTT_PASSWORD)
        client.reconnect_delay_set(min_delay=1, max_delay=30)
        client.connect_async(CONFIG.MQTT_BROKER, CONFIG.MQTT_PORT, keepalive=60)
        client.loop_start()
        self._mqtt_client = client

    def reinit_mqtt(self):
        """Reinitialize MQTT connection (call after config changes)."""
        import paho.mqtt.client as mqtt

        # Stop existing client
        if self._mqtt_client is not None:
            try:
                self._mqtt_client.disconnect()
                self._mqtt_client.loop_stop()
            except Exception as e:
                print(f"[MQTT] Disconnect error: {e}")
            self._mqtt_client = None

        # Reinitialize with current config
        self._mqtt_has_data = False
        if not CONFIG.SIMULATE_PLC:
            self._init_mqtt()
            print(f"[MQTT] Reconnected to {CONFIG.MQTT_BROKER}:{CONFIG.MQTT_PORT}")

    def _on_mqtt_connect(self, client, userdata, flags, rc, properties=None):
        if rc == 0:
            print(f"[MQTT] Connected to {CONFIG.MQTT_BROKER}:{CONFIG.MQTT_PORT}")
            client.subscribe(CONFIG.MQTT_TOPIC_READ, qos=0)
            print(f"[MQTT] Subscribed: {CONFIG.MQTT_TOPIC_READ}")
        else:
            print(f"[MQTT] Connect failed, rc={rc}")
            if rc == 1:
                print("  - Check username/password")
            elif rc == 2:
                print("  - Check MQTT version (try 3.1.1)")

    def _on_mqtt_message(self, client, userdata, msg):
        try:
            payload = msg.payload.decode("utf-8", errors="replace")
            # 解析格式: [{"DeviceSN":"bistu19","TagData":[{"Time":"...","MW0":2749}]}]
            data = json.loads(payload)

            # 支持 list 或 dict 格式
            if isinstance(data, list) and data:
                tag_data = data[0].get("TagData", [])
                device_sn = data[0].get("DeviceSN", "")
            elif isinstance(data, dict):
                tag_data = data.get("TagData", [])
                device_sn = data.get("DeviceSN", "")
            else:
                tag_data = []

            if tag_data and isinstance(tag_data[0], dict):
                mw0 = tag_data[0].get("MW0")
                if mw0 is not None:
                    self._current_temp = mw0 / 100.0
                    self._mqtt_has_data = True
                    print(f"[MQTT] Received MW0={mw0} (temp={self._current_temp:.2f}°C)")
        except Exception as e:
            print(f"[MQTT] Parse error: {e}")

    @property
    def is_connected(self) -> bool:
        """Return PLC connection status."""
        if CONFIG.SIMULATE_PLC:
            return True
        if self._mqtt_client is None:
            return False
        return self._mqtt_client.is_connected()

    async def read_temperature(self) -> float | None:
        """Read temperature from PLC. Returns None if no data available."""
        if CONFIG.SIMULATE_PLC:
            drift = random.uniform(-0.5, 0.5)
            self._simulated_temp += drift
            self._simulated_temp += (CONFIG.TEMP_BASE - self._simulated_temp) * 0.1
            return round(
                self._simulated_temp
                + random.uniform(-CONFIG.TEMP_NOISE / 2, CONFIG.TEMP_NOISE / 2),
                2,
            )
        # MQTT mode: only return if actually received data
        if not self._mqtt_has_data:
            return None
        return round(self._current_temp, 2)

    async def write_mode(self, auto_mode: bool) -> None:
        """Write mode to PLC.

        auto_mode=True  -> MW21=1 (开启自动模式), MW22=0 (关闭手动模式)
        auto_mode=False -> MW22=1 (开启手动模式), MW21=0 (关闭自动模式)
        """
        if CONFIG.SIMULATE_PLC:
            print(f"[PLC MOCK] Write auto_mode={auto_mode}")
            return

        import asyncio

        if auto_mode:
            # 自动模式: 先开自动(MW21=1)，再关手动(MW22=0)
            payloads = [
                ({"MW21": 1}, "开启自动"),
                ({"MW22": 0}, "关闭手动"),
            ]
        else:
            # 手动模式: 先开手动(MW22=1)，再关自动(MW21=0)
            payloads = [
                ({"MW22": 1}, "开启手动"),
                ({"MW21": 0}, "关闭自动"),
            ]

        for tag_data, desc in payloads:
            payload = json.dumps(
                [{"DeviceSN": CONFIG.PLC_DEVICE_SN, "TagData": [tag_data]}],
                ensure_ascii=False,
                separators=(",", ":"),
            )
            print(f"[MQTT] Topic: {CONFIG.MQTT_TOPIC_WRITE}")
            try:
                self._mqtt_client.publish(CONFIG.MQTT_TOPIC_WRITE, payload, qos=0)
                print(f"[MQTT] {desc}: {payload}")
            except Exception as e:
                print(f"[MQTT] {desc} 发送异常: {e}")
            await asyncio.sleep(0.3)

    async def write_fan(self, on: bool) -> None:
        """Write fan state to PLC port MW20."""
        if CONFIG.SIMULATE_PLC:
            print(f"[PLC MOCK] Write fan={on}")
            return

        payload = json.dumps(
            [{"DeviceSN": CONFIG.PLC_DEVICE_SN, "TagData": [{"MW20": 1 if on else 0}]}],
            ensure_ascii=False,
            separators=(",", ":"),
        )
        try:
            self._mqtt_client.publish(CONFIG.MQTT_TOPIC_WRITE, payload, qos=0)
            print(f"[MQTT] Fan {'ON' if on else 'OFF'}: {payload}")
        except Exception as e:
            print(f"[MQTT] Fan {'ON' if on else 'OFF'} 发送异常: {e}")


# Global singleton
PLC = PLCClient()
