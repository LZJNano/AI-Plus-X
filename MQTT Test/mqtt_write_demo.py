# -*- coding: utf-8 -*-
"""
MQTT PLC 控制 Demo
用于测试向 PLC 发送控制命令（MW20/MW21/MW22）

用法:
    python mqtt_write_demo.py

控制说明:
    MW20: 手动模式下控制插座通电/断电 (0=断电, 1=通电)
    MW21: 自动模式开关 (1=自动模式开启)
    MW22: 手动模式开关 (1=手动模式开启)

注意:
    - 设置手动模式前，需先将自动模式设为0
    - 设置自动模式前，需先将手动模式设为0
    - 控制插座前，需先设置手动模式
"""

import json
import signal
import sys
import time

import paho.mqtt.client as mqtt

# MQTT 配置
MQTT_BROKER = "192.168.31.197"
MQTT_PORT = 1883
MQTT_USERNAME = "admin"
MQTT_PASSWORD = "mmadmin@12345"
MQTT_COMMAND_TOPIC = "bistu19/MQTTSetValueCommand"  # 发送命令到 PLC
MQTT_VERSION = "3.1.1"

running = True
mqtt_client = None


def signal_handler(signum, frame):
    global running
    running = False
    print("\n收到停止信号，退出...")


def build_command_payload(register, value, device_sn="bistu19"):
    """生成 PLC 控制命令 payload。

    Args:
        register: 寄存器名，如 "MW20", "MW21", "MW22"
        value: 值 (0 或 1)
        device_sn: 设备序列号
    """
    payload = [{"DeviceSN": device_sn, "TagData": [{register: int(value)}]}]
    return json.dumps(payload, ensure_ascii=False, separators=(",", ":"))


def on_connect(client, userdata, flags, rc, properties=None):
    if rc == 0:
        print(f"[MQTT] 已连接到 {MQTT_BROKER}:{MQTT_PORT}")
    else:
        print(f"[MQTT] 连接失败，rc={rc}")


def on_disconnect(client, userdata, rc, properties=None):
    print(f"[MQTT] 连接断开，rc={rc}")


def on_publish(client, userdata, mid, properties=None):
    print(f"[MQTT] 消息发送成功，mid={mid}")


def send_command(register, value, device_sn="bistu19"):
    """发送控制命令到 PLC"""
    global mqtt_client
    payload = build_command_payload(register, value, device_sn)
    result = mqtt_client.publish(MQTT_COMMAND_TOPIC, payload, qos=0)
    if result.is_published():
        print(f"[发送成功] {payload}")
    else:
        print(f"[发送失败] {payload}")


def set_auto_mode():
    """设置为自动模式：MW21=1, MW22=0"""
    print("\n=== 设置为自动模式 ===")
    print("步骤1: MW21=1 (开启自动模式)")
    send_command("MW21", 1)
    time.sleep(0.5)
    print("步骤2: MW22=0 (关闭手动模式)")
    send_command("MW22", 0)


def set_manual_mode():
    """设置为手动模式：MW22=1, MW21=0"""
    print("\n=== 设置为手动模式 ===")
    print("步骤1: MW22=1 (开启手动模式)")
    send_command("MW22", 1)
    time.sleep(0.5)
    print("步骤2: MW21=0 (关闭自动模式)")
    send_command("MW21", 0)


def set_socket_power(on):
    """设置插座通断电（在手动模式下）：MW20=1 通电, MW20=0 断电"""
    print(f"\n=== 设置插座 {'通电' if on else '断电'} ===")
    send_command("MW20", 1 if on else 0)


def show_menu():
    print("\n" + "=" * 50)
    print("MQTT PLC 控制 Demo")
    print("=" * 50)
    print("1. 设置自动模式 (MW21=1, MW22=0)")
    print("2. 设置手动模式 (MW22=1, MW21=0)")
    print("3. 插座通电 (MW20=1)")
    print("4. 插座断电 (MW20=0)")
    print("5. 测试完整序列 (手动开->插座通->插座断->自动开)")
    print("0. 退出")
    print("=" * 50)


def main():
    global running, mqtt_client

    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)

    print("=" * 50)
    print("MQTT PLC 控制 Demo")
    print("=" * 50)
    print(f"Broker: {MQTT_BROKER}:{MQTT_PORT}")
    print(f"Command Topic: {MQTT_COMMAND_TOPIC}")
    print("=" * 50)

    # 根据 MQTT 版本选择协议
    if MQTT_VERSION == "3.1":
        protocol = mqtt.MQTTv31
    else:
        protocol = mqtt.MQTTv311

    # 创建 MQTT 客户端
    mqtt_client = mqtt.Client(protocol=protocol)
    mqtt_client.username_pw_set(MQTT_USERNAME, MQTT_PASSWORD)
    mqtt_client.on_connect = on_connect
    mqtt_client.on_disconnect = on_disconnect
    mqtt_client.on_publish = on_publish

    print(f"\n[启动] 正在连接到 {MQTT_BROKER}:{MQTT_PORT}...")
    mqtt_client.connect_async(MQTT_BROKER, MQTT_PORT, keepalive=60)
    mqtt_client.loop_start()

    # Wait for connection
    time.sleep(2)

    while running:
        show_menu()
        choice = input("请选择操作 (0-5): ").strip()

        if choice == "0":
            break
        elif choice == "1":
            set_auto_mode()
        elif choice == "2":
            set_manual_mode()
        elif choice == "3":
            set_socket_power(True)
        elif choice == "4":
            set_socket_power(False)
        elif choice == "5":
            print("\n=== 测试完整序列 ===")
            print("1. 先设置为手动模式")
            set_manual_mode()
            time.sleep(1)
            print("\n2. 插座通电")
            set_socket_power(True)
            time.sleep(1)
            print("\n3. 插座断电")
            set_socket_power(False)
            time.sleep(1)
            print("\n4. 切换到自动模式")
            set_auto_mode()
        else:
            print("无效选择，请重新输入")

    print("\n[退出] 断开 MQTT 连接...")
    mqtt_client.loop_stop()
    mqtt_client.disconnect()
    print("[完成]")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(f"[致命错误] {e}")
        sys.exit(1)