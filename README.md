# AI-Plus-X

<div align="center">
  <img src="./src/assets/app-icon.png" width="80" alt="AI Plus X" />
</div>

<div align="center">

[![MIT License](https://img.shields.io/badge/license-MIT-green.svg)](https://github.com/LZJNano/AI-Plus-X/blob/main/LICENSE)

</div>

一个融合 AI 大模型与硬件控制的全栈桌面应用，可通过自然语言对话实时控制 PLC 设备、监控温度、切换工作模式，并支持手机互联。

> 本项目为"AI + X"综合实践课程作业。

---

## 如何使用

找到页面右侧的 “ [Releases](https://github.com/1wpc/AIplusXController/releases)”，下载安装程序，程序安装后开箱即用。

![找到release](./docs/release1.png)
![下载发行版安装包](./docs/release2.png)

---

## 功能特性

### AI 智能控制

- 接入 Moonshot AI（Kimi）大模型，支持自然语言指令
- 自动理解并执行设备控制（风扇开关、自动/手动模式切换）
- 支持自定义 System Prompt，定制个性化回复

<img src="./docs/ChatPanel.png" width="300" />

### PLC 设备控制

- **温度监控**：实时从 PLC 读取传感器数据，支持历史曲线图表
- **模式切换**：自动模式 / 手动模式 / 游戏模式
- **风扇控制**：手动开关风扇
- 支持 PLC 模拟模式，无需真实硬件即可体验

<img src="./docs/PLCControl.png" width="300" />

### 手机互联

- 通过 ADB 连接 Android 手机
- 将手机画面投射到电脑上，并显示手机电池温度
- 在”游戏模式”下，检测到手机运行游戏自动开启风扇
- **前提条件**：电脑上已安装 ADB，手机开启开发者选项 → USB 调试，手机连接至电脑

<img src="./docs/PhoneControl.png" width="300" />

### 主题与 UI
- 支持浅色 / 深色模式，适配不同使用场景
- shadcn/ui + Tailwind CSS 构建的现代化界面
- 响应式布局，支持桌面与移动端

---

## 界面预览

![浅色模式](./docs/light-mode.png)
<p align="center">浅色模式</p>

![深色模式](./docs/dark-mode.png)
<p align="center">深色模式</p>

![AI 对话界面](./docs/chat.png)
<p align="center">AI 对话界面</p>

![设置页面](./docs/settings.png)
<p align="center">设置页面</p>

---

## 技术栈

### 前端
- **框架**：React 19 + TypeScript + Vite
- **UI 库**：shadcn/ui + Tailwind CSS v4
- **状态管理**：Zustand
- **桌面封装**：Tauri v2
- **Markdown 渲染**：react-markdown + remark-gfm

### 后端
- **框架**：FastAPI（Python）
- **PLC 通信**：MQTT（paho-mqtt）
- **AI 接入**：OpenAI SDK（兼容 Moonshot / Kimi API）
- **设备互联**：ADB（Android Debug Bridge）
- **异步任务**：asyncio + 后台轮询

---

## 项目结构

```
AI-Plus-X/
├── src/                        # React 前端源码
│   ├── api/                    # API 客户端（与后端通信）
│   ├── assets/                 # 静态资源（图标等）
│   ├── components/ui/          # shadcn/ui 组件
│   ├── features/
│   │   ├── chat/               # AI 对话面板
│   │   ├── control-panel/      # PLC 控制面板（温度 / 模式 / 风扇）
│   │   ├── settings/           # 设置弹窗（通用 / AI / MQTT / 手机 / 关于）
│   │   └── status-bar/         # 状态栏
│   ├── store.ts                # Zustand 全局状态
│   ├── App.tsx                 # 应用入口
│   └── main.tsx                # React DOM 渲染入口
│
├── backend/                    # FastAPI 后端源码
│   ├── main.py                 # 应用入口 & 路由注册
│   ├── chat.py                 # AI 对话路由
│   ├── control.py              # PLC 控制路由
│   ├── temperature.py         # 温度读取路由
│   ├── status.py              # 连接状态路由
│   ├── settings.py            # 配置读写路由
│   ├── plc_client.py          # PLC / MQTT 客户端封装
│   ├── adb_monitor.py         # ADB 手机连接监控
│   ├── screen_mirror.py       # 手机屏幕截图轮询
│   ├── config.py               # 全局配置（端口 / MQTT / AI）
│   ├── schemas.py              # Pydantic 请求/响应模型
│   └── state.py               # 应用运行时状态（内存）
│
├── public/                     # Tauri 静态资源
├── src-tauri/                  # Tauri 后端配置
├── docs/                       # 环境配置文档
│   ├── Tauri 环境配置.md
│   └── 常见问题与解决方案.md
├── MQTT Test/                  # MQTT 协议测试脚本（订阅者 & 发布者）
├── scripts/                     # 构建脚本
│   └── build-all.ps1           # 一键打包脚本（PyInstaller + Tauri）
├── package.json
└── README.md
```

---

## 快速开始

### 前提条件

- **Node.js** ≥ 18
- **Python** ≥ 3.10
- **Rust**（用于 Tauri 桌面打包，可选）

### 1. 克隆项目

```bash
git clone https://github.com/LZJNano/AI-Plus-X
cd AI-Plus-X
```

### 2. 启动后端

```bash
cd backend
pip install -r requirements.txt   # 或 pip install fastapi uvicorn paho-mqtt openai
python main.py
```

后端启动后运行在 `http://localhost:8000`。

### 3. 启动前端开发服务器

```bash
cd AI-Plus-X
npm install
npm run dev
```

前端开发服务器默认运行在 `http://localhost:5173`。

### 4. 配置 AI API（首次使用）

如果你直接从 Github 下载 release 发行版，那程序中会自带 Moonshot API Key，无需手动配置。
但如果你想从头开始构建，或想更换其他 AI 模型供应商，则需要手动配置 AI：

![AI设置](./docs/AISettings.png)
1. 点击右上角 **设置** 按钮
2. 切换到 **AI 设置** 标签页
3. 填写你的 Moonshot API **Base URL**、**API Key** 与 **模型名称**
   - Base URL：`https://api.moonshot.cn/v1`
   - 模型：`kimi-k2.5`
  除了 Moonshot，你也可以使用其他兼容 Open AI API 格式的大模型提供商。
4. 点击 **保存**

配置完成后即可在 AI 对话框中发送自然语言指令控制设备。

### 5. 设备调试（可选）

`MQTT Test/` 目录下有两个独立的 Python 脚本，用于在不启动主应用的情况下验证 MQTT 协议连接是否正常：

- **订阅者**：监听 PLC 设备发布的主题，查看实时数据
- **发布者**：向 PLC 设备写入指定主题，模拟控制指令

### 6. 打包桌面应用（可选）

打包前请先阅读 [Tauri 环境配置](./docs/Tauri%20环境配置.md) 文档，完成 Rust 与 Tauri CLI 的安装。

本项目提供了一键打包脚本，可同时完成 PyInstaller 后端打包、Tauri sidecar 部署与最终应用构建。

```powershell
# 在项目根目录执行（PowerShell）
.\scripts\build-all.ps1
```

脚本会自动完成以下步骤：
1. 用 PyInstaller 打包 Python 后端
2. 将生成的 exe 复制到 `src-tauri/sidecars/`
3. 执行 `npm run tauri build`

打包完成后，安装包输出在 `src-tauri/target/release/bundle/` 目录下。

> 遇到问题可参考 [常见问题与解决方案](./docs/常见问题与解决方案.md)。

---

## 致谢

感谢其他开源项目为完成 “AI+X 综合实践” 课程作业提供的支持：

- **[AIplusXController](https://github.com/1wpc/AIplusXController)** — 采用赛博朋克风格界面与 3D 手机模型的同类项目，界面更硬核炫酷，与本项目类似
- **[12w / dify工作流中转站](https://github.com/Hongwuwu/12w/tree/main)** — 提供了 MQTT 协议对接的格式参考，本项目在 PLC MQTT 部分借鉴了其请求格式