import { Settings, Bot, Radio, Smartphone, Info } from "lucide-react";
import { SettingsTab } from "./types";
import { useSettingsDialog } from "./SettingsDialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { GeneralPage } from "./pages/GeneralPage";
import { AIPage } from "./pages/AIPage";
import { MQTTPage } from "./pages/MQTTPage";
import { MobilePage } from "./pages/MobilePage";
import { AboutPage } from "./pages/AboutPage";

const NAV_ITEMS: { id: SettingsTab; label: string; icon: React.ElementType }[] = [
  { id: "general", label: "通用", icon: Settings },
  { id: "ai", label: "AI设置", icon: Bot },
  { id: "mqtt", label: "MQTT设置", icon: Radio },
  { id: "mobile", label: "移动端设置", icon: Smartphone },
  { id: "about", label: "关于AI + X", icon: Info },
];

const PAGE_MAP: Record<SettingsTab, React.ReactNode> = {
  general: <GeneralPage />,
  ai: <AIPage />,
  mqtt: <MQTTPage />,
  mobile: <MobilePage />,
  about: <AboutPage />,
};

export function SettingsLayout() {
  const { activeTab, setActiveTab } = useSettingsDialog();

  return (
    <div className="flex h-full">
      {/* 左 Container - 导航栏 */}
      <div className="flex w-48 shrink-0 flex-col gap-4 rounded-2xl bg-muted p-4">
        <span className="text-lg font-bold">设置</span>
        <div className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => (
            <Button
              key={item.id}
              variant="ghost"
              size="sm"
              className={cn(
                "w-full justify-start gap-2",
                activeTab === item.id ? "bg-background font-medium shadow-sm" : ""
              )}
              onClick={() => setActiveTab(item.id)}
            >
              <item.icon className="size-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Button>
          ))}
        </div>
      </div>

      {/* 右 Container - 内容栏 */}
      <div className="flex flex-1 flex-col overflow-hidden rounded-2xl bg-background">
        {/* 内容区 - 标题 + 内嵌 Container */}
        <div className="m-4 flex flex-1 flex-col overflow-hidden rounded-lg">
          <div className="p-4 text-lg font-bold">
            {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
          </div>
          <div className="flex-1 overflow-y-auto px-4 pb-4">
            {PAGE_MAP[activeTab]}
          </div>
        </div>
      </div>
    </div>
  );
}