import { useState, useEffect, useRef } from "react";
import { Monitor, RotateCw, Maximize } from "lucide-react";
import { invoke } from "@tauri-apps/api/core";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { cn } from "@/lib/utils";
import { api } from "@/api/client";
import { useAppStore } from "@/store";
import xiaomiImg from "@/assets/XiaomiMiracle.png";

const ROTATION_CLASSES: Record<number, string> = {
  0: "rotate-0",
  90: "rotate-90",
  180: "rotate-180",
  270: "rotate-270",
};

export function DevicePreview() {
  const phoneConnected = useAppStore((state) => state.phoneConnected);
  const [rotation, setRotation] = useState(0);
  const [view, setView] = useState<"back" | "front">("back");
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null);
  const prevUrlRef = useRef<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  const handleToggleScrcpy = () => {
    if (view === "back") {
      invoke("start_scrcpy").catch(console.error);
      setView("front");
    } else {
      setView("back");
    }
  };

  const handleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      el.requestFullscreen().catch(console.error);
    }
  };

  // Phone battery temperature polling
  const [phoneTemp, setPhoneTemp] = useState<number | null>(null);
  useEffect(() => {
    let running = true;

    const poll = async () => {
      while (running) {
        try {
          const data = await api.screen.battery();
          if (data.temperature !== null) {
            setPhoneTemp(data.temperature);
          } else {
            setPhoneTemp(null);
          }
        } catch {
          setPhoneTemp(null);
        }
        await new Promise((r) => setTimeout(r, 3000));
      }
    };

    poll();
    return () => { running = false; };
  }, []);

  // Screenshot polling: only active when front view is visible
  useEffect(() => {
    if (view !== "front") return;

    let running = true;

    const poll = async () => {
      while (running) {
        try {
          const blob = await api.screen.latest();
          if (blob) {
            const url = URL.createObjectURL(blob);
            if (prevUrlRef.current) {
              URL.revokeObjectURL(prevUrlRef.current);
            }
            prevUrlRef.current = url;
            setScreenshotUrl(url);
          }
        } catch {
          // Ignore fetch errors, keep last frame
        }
        await new Promise((r) => setTimeout(r, 150));
      }
    };

    poll();

    return () => {
      running = false;
      if (prevUrlRef.current) {
        URL.revokeObjectURL(prevUrlRef.current);
        prevUrlRef.current = null;
      }
      setScreenshotUrl(null);
    };
  }, [view]);

  return (
    <div ref={containerRef} className="flex h-full flex-col p-6 gap-4">
      {/* 设备预览 */}
      <div className="relative flex-1 flex items-center justify-center min-h-0">
        {/* 投屏模式下手机未连接遮罩 */}
        {view === "front" && !phoneConnected && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-background/60 cursor-not-allowed">
            <span className="rounded-full bg-[#FFFFFF] px-4 py-1.5 text-sm font-medium text-muted-foreground">手机未连接</span>
          </div>
        )}
        <div
          className={cn(
            "relative transition-transform duration-300",
            ROTATION_CLASSES[rotation]
          )}
        >
          {view === "back" ? (
            <img
              src={xiaomiImg}
              alt="Xiaomi Miracle"
              className="max-h-[60vh] w-auto object-contain"
              draggable={false}
            />
          ) : screenshotUrl ? (
            <div className="rounded-2xl overflow-hidden border-2 border-gray-200">
              <img
                src={screenshotUrl}
                alt="Phone Screen"
                className="max-h-[60vh] w-auto object-contain"
                draggable={false}
              />
            </div>
          ) : (
            <div className="h-[60vh] aspect-[9/19.5] rounded-3xl border-2 border-black bg-transparent flex items-center justify-center">
              <span className="text-xs text-muted-foreground">等待截图…</span>
            </div>
          )}
          {view === "back" && phoneTemp !== null && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center pt-4">
              <span className="text-lg font-mono font-bold tabular-nums text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]">
                {phoneTemp.toFixed(1)}°C
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 底部：温度 + 按钮组 */}
      <div className="flex w-full flex-col gap-2 shrink-0">
        {phoneTemp !== null && (
          <div className="flex items-center justify-center gap-2 rounded-2xl bg-muted px-4 py-3">
            <span className="text-sm font-medium text-muted-foreground">手机温度</span>
            <span className="text-sm font-semibold">{phoneTemp.toFixed(1)}°C</span>
          </div>
        )}

        <div className="device-preview-toolbar flex items-center justify-between gap-2 rounded-2xl bg-muted p-2">
          <ButtonGroup>
            <Button
              variant="secondary" //修改
              size="sm"
              onClick={handleToggleScrcpy}
              className="shadow-sm"
            >
              <Monitor className="size-4" />
              <span className="device-btn-text">{view === "back" ? "手机投屏" : "散热器背面"}</span>
            </Button>
          </ButtonGroup>
          <ButtonGroup>
            <Button
              variant="secondary" //修改
              size="sm"
              onClick={handleRotate}
              className="shadow-sm"
            >
              <RotateCw className="size-4" />
              <span className="device-btn-text">旋转</span>
            </Button>
            <Button
              variant="secondary" //修改
              size="sm"
              onClick={handleFullscreen}
              className="shadow-sm fullscreen-disabled"
            >
              <Maximize className="size-4" />
              <span className="device-btn-text">全屏</span>
            </Button>
          </ButtonGroup>
        </div>
      </div>
    </div>
  );
}
