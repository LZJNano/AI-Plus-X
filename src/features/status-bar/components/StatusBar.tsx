import { Monitor, Server, Smartphone, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { useAppStore } from "@/store";
import { useSettingsDialog } from "@/features/settings";

interface StatusIndicatorProps {
  connected: boolean;
}

function StatusIndicator({ connected }: StatusIndicatorProps) {
  return (
    <span
      className="inline-block size-2 rounded-full"
      style={{ backgroundColor: connected ? "#22c55e" : "#a3a3a3" }}
    />
  );
}

export function StatusBar() {
  const backendConnected = useAppStore((state) => state.backendConnected);
  const plcConnected = useAppStore((state) => state.plcConnected);
  const plcSimulate = useAppStore((state) => state.plcSimulate);
  const plcDeviceSn = useAppStore((state) => state.plcDeviceSn);
  const phoneConnected = useAppStore((state) => state.phoneConnected);
  const phoneDeviceId = useAppStore((state) => state.phoneDeviceId);
  const { setOpen, SettingsDialog } = useSettingsDialog();

  return (
    <>
      <div className="flex w-full items-center justify-between">
        {/* 左侧状态组 */}
        <ButtonGroup>
          <Button
            variant="secondary" //修改
            size="sm"
            className="shadow-sm gap-1.5 min-w-0"
          >
            <StatusIndicator connected={backendConnected} />
            <Monitor className="size-4 shrink-0" />
            <span className="status-text truncate">后端{backendConnected ? "已开启" : "未连接"}</span>
          </Button>
          <Button
            variant="secondary" //修改
            size="sm"
            className="shadow-sm gap-1.5 min-w-0"
          >
            <StatusIndicator connected={plcConnected} />
            <Server className="size-4 shrink-0" />
            <span className="status-text truncate">{plcSimulate ? "模拟模式" : plcConnected ? `${plcDeviceSn} 已连接` : "PLC 未连接"}</span>
          </Button>
          <Button
            variant="secondary" //修改
            size="sm"
            className="shadow-sm gap-1.5 min-w-0"
          >
            <StatusIndicator connected={phoneConnected} />
            <Smartphone className="size-4 shrink-0" />
            <span className="status-text truncate">{phoneConnected && phoneDeviceId ? `${phoneDeviceId} 已连接` : "手机未连接"}</span>
          </Button>
        </ButtonGroup>

        {/* 右侧设置 */}
        <ButtonGroup>
          <Button
            variant="secondary" //修改
            size="sm"
            className="shadow-sm gap-1.5"
            onClick={() => setOpen(true)}
          >
            <Settings className="size-4" />
            <span className="truncate">设置</span>
          </Button>
        </ButtonGroup>
      </div>

      <SettingsDialog />
    </>
  );
}
