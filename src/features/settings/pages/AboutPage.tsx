import appIcon from "@/assets/app-icon.png";
import { Button } from "@/components/ui/button";

export function AboutPage() {
  return (
    <div className="flex flex-col items-center gap-4 py-8">
      <img src={appIcon} alt="AI Plus X" className="size-20 rounded-2xl" />

      <div className="text-center">
        <h2 className="text-lg font-bold">AI Plus X</h2>
        <p className="text-xs text-muted-foreground">v0.1.0</p>
      </div>

      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => window.open("https://github.com/LZJNano/AI-Plus-X", "_blank")}
        >
          GitHub 仓库
        </Button>
      </div>

      <p className="max-w-md text-center text-sm leading-relaxed text-muted-foreground">
        AI Plus X 是一款基于 PLC 智能控制的手机散热器桌面应用。
        通过实时温度监测、自动风扇控制和 AI
        智能助手，为手机游戏和高负载场景提供高效的散热管理方案。
      </p>

      <div className="w-full max-w-md rounded-xl bg-muted p-4">
        <h3 className="mb-3 text-sm font-medium">技术栈</h3>
        <div className="flex flex-col gap-2 text-xs text-muted-foreground">
          <div className="flex justify-between">
            <span>桌面框架</span>
            <span className="text-foreground">Tauri v2</span>
          </div>
          <div className="flex justify-between">
            <span>前端</span>
            <span className="text-foreground">React 19 + Vite + Tailwind</span>
          </div>
          <div className="flex justify-between">
            <span>后端</span>
            <span className="text-foreground">Python FastAPI</span>
          </div>
          <div className="flex justify-between">
            <span>PLC 通信</span>
            <span className="text-foreground">MQTT</span>
          </div>
          <div className="flex justify-between">
            <span>手机管理</span>
            <span className="text-foreground">ADB + scrcpy</span>
          </div>
          <div className="flex justify-between">
            <span>AI 对话</span>
            <span className="text-foreground">OpenAI Compatible API</span>
          </div>
        </div>
      </div>

      <div className="w-full max-w-md rounded-xl bg-muted p-4">
        <h3 className="mb-3 text-sm font-medium">主要功能</h3>
        <div className="flex flex-col gap-2 text-xs text-muted-foreground">
          <p>• 实时温度监控与历史折线图</p>
          <p>• PLC 风扇自动 / 手动控制</p>
          <p>• ADB 游戏检测自动散热</p>
          <p>• 手机屏幕投屏与电池温度显示</p>
          <p>• AI 智能助手对话与设备控制</p>
        </div>
      </div>
    </div>
  );
}