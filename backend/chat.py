"""Chat / AI Agent API routes."""

import json
from fastapi import APIRouter
from openai import AsyncOpenAI
from state import STATE
from plc_client import PLC
from schemas import ChatRequest, ChatResponse
from config import CONFIG

router = APIRouter(prefix="/api/chat", tags=["chat"])

# Tools available to the AI
_TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "set_fan",
            "description": "打开或关闭风扇",
            "parameters": {
                "type": "object",
                "properties": {
                    "on": {"type": "boolean", "description": "true为打开，false为关闭"}
                },
                "required": ["on"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "set_mode",
            "description": "切换设备控制模式（自动/手动）",
            "parameters": {
                "type": "object",
                "properties": {
                    "mode": {
                        "type": "string",
                        "enum": ["auto", "manual"],
                        "description": "auto为自动模式，manual为手动模式",
                    }
                },
                "required": ["mode"],
            },
        },
    },
]


def _get_ai_client() -> AsyncOpenAI:
    """Return an AI client using current runtime config."""
    return AsyncOpenAI(
        api_key=CONFIG.AI_API_KEY,
        base_url=CONFIG.AI_BASE_URL,
    )


def _build_system_prompt() -> str:
    """Build system prompt: user-customizable part + dynamic device state."""
    mode_text = "自动模式" if STATE.mode == "auto" else "手动模式"
    fan_text = "开启" if STATE.fan else "关闭"
    return (
        f"{CONFIG.SYSTEM_PROMPT_USER}\n\n"
        f"当前设备状态：\n"
        f"- 温度：{STATE.current_temp:.2f}°C\n"
        f"- 控制模式：{mode_text}\n"
        f"- 风扇状态：{fan_text}\n"
    )


async def _execute_tool(name: str, arguments: dict) -> dict:
    """Execute a tool call asynchronously."""
    if name == "set_fan":
        on = arguments.get("on", False)
        await PLC.write_fan(on)
        STATE.set_fan(on)
        return {"success": True, "message": f"风扇已{'打开' if on else '关闭'}"}
    elif name == "set_mode":
        mode = arguments.get("mode", "manual")
        await PLC.write_mode(mode == "auto")
        STATE.set_mode(mode)
        return {"success": True, "message": f"已切换到{'自动' if mode == 'auto' else '手动'}模式"}
    return {"success": False, "message": "未知工具"}


async def _process_with_ai(message: str) -> ChatResponse:
    messages = [
        {"role": "system", "content": _build_system_prompt()},
        {"role": "user", "content": message},
    ]

    client = _get_ai_client()
    completion = await client.chat.completions.create(
        model=CONFIG.AI_MODEL,
        messages=messages,
        tools=_TOOLS,
        tool_choice="auto",
    )

    response_message = completion.choices[0].message
    actions = []

    if response_message.tool_calls:
        messages.append(response_message.model_dump())

        for tool_call in response_message.tool_calls:
            name = tool_call.function.name
            args = json.loads(tool_call.function.arguments)
            result = await _execute_tool(name, args)

            if result["success"]:
                if name == "set_fan":
                    actions.append({"type": "set_fan", "value": args.get("on", False)})
                elif name == "set_mode":
                    actions.append({"type": "set_mode", "value": args.get("mode", "manual")})

            messages.append({
                "role": "tool",
                "tool_call_id": tool_call.id,
                "content": json.dumps(result),
            })

        final_completion = await client.chat.completions.create(
            model=CONFIG.AI_MODEL,
            messages=messages,
        )
        reply = final_completion.choices[0].message.content or "已完成操作。"
    else:
        reply = response_message.content or "收到。"

    return ChatResponse(reply=reply, actions=actions)


def _process_with_keywords(message: str) -> ChatResponse:
    msg = message.strip().lower()
    actions = []

    if any(k in msg for k in ["风扇", "打开风扇", "开风扇", "开启风扇"]):
        STATE.set_fan(True)
        actions.append({"type": "set_fan", "value": True})
        return ChatResponse(reply="已打开风扇。", actions=actions)

    if any(k in msg for k in ["关闭风扇", "关风扇", "停风扇"]):
        STATE.set_fan(False)
        actions.append({"type": "set_fan", "value": False})
        return ChatResponse(reply="已关闭风扇。", actions=actions)

    if any(k in msg for k in ["自动模式", "切换到自动", "自动"]):
        STATE.set_mode("auto")
        actions.append({"type": "set_mode", "value": "auto"})
        return ChatResponse(reply="已切换到自动模式。", actions=actions)

    if any(k in msg for k in ["手动模式", "切换到手动", "手动"]):
        STATE.set_mode("manual")
        actions.append({"type": "set_mode", "value": "manual"})
        return ChatResponse(reply="已切换到手动模式。", actions=actions)

    if any(k in msg for k in ["温度", "多少度", "现在温度"]):
        return ChatResponse(
            reply=f"当前温度为 {STATE.current_temp:.2f}°C。",
            actions=actions,
        )

    return ChatResponse(
        reply=f"收到：{message}。你可以让我帮你查看温度、控制风扇或切换模式。",
        actions=actions,
    )


@router.post("", response_model=ChatResponse)
async def chat(req: ChatRequest):
    try:
        return await _process_with_ai(req.message)
    except Exception as e:
        print(f"[AI] error: {e}")
        return ChatResponse(reply=None, actions=[], error="AI request failed")
