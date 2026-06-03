import { useState, useCallback, useRef, useEffect } from "react";
import { ControlPanel } from "@/features/control-panel";
import { DevicePreview } from "@/features/device-preview";
import { ChatPanel } from "@/features/chat";
import { StatusBar } from "@/features/status-bar";
import { useAppStore } from "@/store";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Gauge, Monitor, MessageCircle } from "lucide-react";
import "./App.css";

const MIN_WIDTH_PX = 280;

function Resizer({
  onResize,
}: {
  onResize: (delta: number) => void;
}) {
  const resizingRef = useRef(false);

  const handleMouseDown = useCallback(() => {
    resizingRef.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!resizingRef.current) return;
      onResize(e.movementX);
    };

    const handleMouseUp = () => {
      if (resizingRef.current) {
        resizingRef.current = false;
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [onResize]);

  return (
    <div
      className="resizer"
      onMouseDown={handleMouseDown}
    />
  );
}

function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [leftWidth, setLeftWidth] = useState(33.33);
  const [centerWidth, setCenterWidth] = useState(33.33);

  const fetchCurrentTemp = useAppStore((state) => state.fetchCurrentTemp);
  const fetchControlStatus = useAppStore((state) => state.fetchControlStatus);
  const fetchHistory = useAppStore((state) => state.fetchHistory);
  const fetchConnectionStatus = useAppStore((state) => state.fetchConnectionStatus);
  const isFullscreen = useAppStore((state) => state.isFullscreen);

  // Poll all backend state on a single interval
  useEffect(() => {
    const poll = () => {
      fetchCurrentTemp();
      fetchControlStatus();
      fetchHistory();
      fetchConnectionStatus();
    };
    poll();
    const id = setInterval(poll, 1000);
    return () => clearInterval(id);
  }, [fetchCurrentTemp, fetchControlStatus, fetchHistory, fetchConnectionStatus]);

  const handleResizeLeft = useCallback(
    (delta: number) => {
      const container = containerRef.current;
      if (!container) return;
      const total = container.clientWidth;
      const deltaPercent = (delta / total) * 100;

      setLeftWidth((prev) => {
        const next = Math.max(
          (MIN_WIDTH_PX / total) * 100,
          Math.min(100 - (MIN_WIDTH_PX / total) * 100 * 2, prev + deltaPercent)
        );
        // adjust center to keep right from collapsing
        setCenterWidth((c) => {
          const remaining = 100 - next;
          if (c > remaining - (MIN_WIDTH_PX / total) * 100) {
            return remaining - (MIN_WIDTH_PX / total) * 100;
          }
          return c;
        });
        return next;
      });
    },
    []
  );

  const handleResizeCenter = useCallback(
    (delta: number) => {
      const container = containerRef.current;
      if (!container) return;
      const total = container.clientWidth;
      const deltaPercent = (delta / total) * 100;

      setCenterWidth((prev) => {
        const next = Math.max(
          (MIN_WIDTH_PX / total) * 100,
          Math.min(
            100 - leftWidth - (MIN_WIDTH_PX / total) * 100,
            prev + deltaPercent
          )
        );
        return next;
      });
    },
    [leftWidth]
  );

  const rightWidth = Math.max(
    0,
    100 - leftWidth - centerWidth
  );

  return (
    <div className="app-wrapper">
      {/* 顶部状态栏 */}
      {!isFullscreen && (
        <div className="top-bar">
          <div className="top-bar-inner">
            <StatusBar />
          </div>
        </div>
      )}

      {/* 桌面端三列 */}
      <div ref={containerRef} className="app-container">
        <div className="column" style={{ width: `${leftWidth}%`, minWidth: MIN_WIDTH_PX }}>
          <ControlPanel />
        </div>

        <Resizer onResize={handleResizeLeft} />

        <div className="column" style={{ width: `${centerWidth}%`, minWidth: MIN_WIDTH_PX }}>
          <DevicePreview />
        </div>

        <Resizer onResize={handleResizeCenter} />

        <div className="column" style={{ width: `${rightWidth}%`, minWidth: MIN_WIDTH_PX }}>
          <ChatPanel />
        </div>
      </div>

      {/* 移动端底部 Tab 切换 */}
      <div className="mobile-tabs">
        <Tabs defaultValue="control" className="mobile-tab-root">
          <div className="mobile-tab-content">
            <TabsContent value="control">
              <ControlPanel />
            </TabsContent>
            <TabsContent value="preview">
              <DevicePreview />
            </TabsContent>
            <TabsContent value="chat">
              <ChatPanel />
            </TabsContent>
          </div>
          {!isFullscreen && (
            <div className="mobile-tab-bar">
              <TabsList className="mobile-tab-list">
                <TabsTrigger value="control">
                  <Gauge className="size-5" />
                  <span>控制</span>
                </TabsTrigger>
                <TabsTrigger value="preview">
                  <Monitor className="size-5" />
                  <span>预览</span>
                </TabsTrigger>
                <TabsTrigger value="chat">
                  <MessageCircle className="size-5" />
                  <span>聊天</span>
                </TabsTrigger>
              </TabsList>
            </div>
          )}
        </Tabs>
      </div>
    </div>
  );
}

export default App;
