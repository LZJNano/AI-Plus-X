import { Thermometer } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAppStore } from "@/store";
import { Toggle } from "./Toggle";
import { TempChart } from "./TempChart";

export function ControlPanel() {
  const mode = useAppStore((state) => state.mode);
  const fan = useAppStore((state) => state.fan);
  const temperature = useAppStore((state) => state.temperature);
  const plcConnected = useAppStore((state) => state.plcConnected);
  const changeMode = useAppStore((state) => state.changeMode);
  const changeFan = useAppStore((state) => state.changeFan);

  const isManual = mode === "manual";
  const disabled = !plcConnected;

  return (
    <div className="relative flex h-full flex-col p-4">
      {/* PLC 未连接时整体灰化 */}
      {disabled && (
        <div
          className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-background/60 cursor-not-allowed"
          title="PLC 未连接"
        >
          <span className="rounded-full bg-background px-4 py-1.5 text-sm font-medium text-muted-foreground">PLC 未连接</span>
        </div>
      )}

      {/* Tabs 模式切换 */}
      <Tabs value={mode} onValueChange={(v) => changeMode(v as "auto" | "manual" | "game")}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="auto" disabled={disabled}>自动</TabsTrigger>
          <TabsTrigger value="manual" disabled={disabled}>手动</TabsTrigger>
          <TabsTrigger value="game" disabled={disabled}>游戏</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* 控制开关 */}
      <div className="mt-4 flex flex-col gap-3">
        <Toggle label="风扇" checked={fan} onChange={changeFan} disabled={disabled || !isManual} />
      </div>

      {/* 温度监控 */}
      <div className="mt-4 flex flex-1 flex-col min-h-0">
        <TempChart />
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-muted px-4 py-3">
          <div className="flex items-center gap-2">
            <Thermometer className="size-4 text-primary" />
            <span className="text-sm font-medium">传感器温度</span>
          </div>
          <span className="text-sm font-semibold">
            {temperature !== null ? `${temperature.toFixed(2)}°C` : "获取失败"}
          </span>
        </div>
      </div>
    </div>
  );
}