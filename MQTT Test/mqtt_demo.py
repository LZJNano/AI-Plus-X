# -*- coding: utf-8 -*-
"""
MQTT PLC 连接测试 Demo
用于测试与 PLC 的 MQTT 连接，接收 MW01 值

用法:
    python mqtt_demo.py
"""

import json
import signal
import sys
import time

import paho.mqtt.client as mqtt

# MQTT 配置 (参考同学的成功配置)
MQTT_BROKER = "192.168.31.197"
MQTT_PORT = 1883
MQTT_USERNAME = "admin"
MQTT_PASSWORD = "mmadmin@12345"
MQTT_INPUT_TOPIC = "bistu19/TagValues"  # 订阅 PLC 上报数据
MQTT_VERSION = "3.1.1"  # 关键：需要指定 MQTT 版本

running = True


def signal_handler(signum, frame):
    global running
    running = False
    print("\n收到停止信号，退出...")


def parse_plc_payload(payload_text):
    """
    解析 PLC 上报的 payload，提取 MW01 等值。

    期望格式: [{"DeviceSN":"bistu18","TagData":[{"Time":"...","MW0":3500,"MW1":1234}]}]
    返回 (parsed_data, mw0, mw1) 元组
    """
    try:
        data = json.loads(payload_text)
        if not isinstance(data, list) or not data:
            return None, None, None
        tag_data = data[0].get("TagData") or []
        if not tag_data or not isinstance(tag_data[0], dict):
            return None, None, None
        return data, tag_data[0].get("MW0"), tag_data[0].get("MW1")
    except Exception as e:
        print(f"[解析错误] {e}")
        return None, None, None


def on_connect(client, userdata, flags, rc, properties=None):
    if rc == 0:
        print(f"[MQTT] 已连接到 {MQTT_BROKER}:{MQTT_PORT}")
        client.subscribe(MQTT_INPUT_TOPIC, qos=0)
        print(f"[MQTT] 已订阅主题: {MQTT_INPUT_TOPIC}")
    else:
        print(f"[MQTT] 连接失败，rc={rc}")
        if rc == 1:
            print("  - 请检查用户名/密码是否正确")
        elif rc == 2:
            print("  - 请检查 MQTT 版本配置")


def on_disconnect(client, userdata, rc, properties=None):
    print(f"[MQTT] 连接断开，rc={rc}")


def on_message(client, userdata, msg):
    global running
    payload_text = msg.payload.decode("utf-8", errors="replace")
    print(f"\n[收到消息] 主题: {msg.topic}")
    print(f"[原始数据] {payload_text}")

    data, mw0, mw1 = parse_plc_payload(payload_text)

    if mw0 is not None:
        temp = mw0 / 100.0
        print(f"[解析成功] MW0={mw0} (温度: {temp:.2f}°C)")
    else:
        print("[解析失败] 未找到 MW0 数据")

    if mw1 is not None:
        print(f"[解析成功] MW1={mw1}")


def main():
    global running

    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)

    print("=" * 50)
    print("MQTT PLC 连接测试 Demo")
    print("=" * 50)
    print(f"Broker: {MQTT_BROKER}:{MQTT_PORT}")
    print(f"Username: {MQTT_USERNAME}")
    print(f"Subscribe Topic: {MQTT_INPUT_TOPIC}")
    print(f"MQTT Version: {MQTT_VERSION}")
    print("=" * 50)

    # 根据 MQTT 版本选择协议
    if MQTT_VERSION == "3.1":
        protocol = mqtt.MQTTv31
    else:
        protocol = mqtt.MQTTv311

    # 创建 MQTT 客户端
    client = mqtt.Client(
        client_id=f"mqtt_demo_{int(time.time())}",
        protocol=protocol,
    )
    client.username_pw_set(MQTT_USERNAME, MQTT_PASSWORD)

    # 设置回调
    client.on_connect = on_connect
    client.on_disconnect = on_disconnect
    client.on_message = on_message

    print(f"\n[启动] 正在连接到 {MQTT_BROKER}:{MQTT_PORT}...")

    # 使用 connect_async 非阻塞连接
    client.connect_async(MQTT_BROKER, MQTT_PORT, keepalive=60)
    client.loop_start()

    print("[提示] 按 Ctrl+C 退出\n")

    try:
        while running:
            time.sleep(0.5)
    except KeyboardInterrupt:
        pass

    print("\n[退出] 断开 MQTT 连接...")
    client.loop_stop()
    client.disconnect()
    print("[完成]")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(f"[致命错误] {e}")
        sys.exit(1)