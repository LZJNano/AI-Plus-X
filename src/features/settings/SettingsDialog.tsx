import { useState, useRef, useCallback } from "react";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { SettingsLayout } from "./SettingsLayout";
import { SettingsTab } from "./types";

function SettingsDialogContent({
  open,
  onOpenChange,
  activeTab,
  setActiveTab,
  showSidebar,
  setShowSidebar,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeTab: SettingsTab;
  setActiveTab: (tab: SettingsTab) => void;
  showSidebar: boolean;
  setShowSidebar: (show: boolean) => void;
}) {
  // 将 props 注入到 ref，供 SettingsLayout 读取
  const settingsContextRef = useRef({
    activeTab,
    setActiveTab,
    showSidebar,
    setShowSidebar,
  });
  settingsContextRef.current = {
    activeTab,
    setActiveTab,
    showSidebar,
    setShowSidebar,
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton
        className="!w-[94%] !h-[94%] !max-w-none !left-1/2 !top-1/2 !-translate-x-1/2 !-translate-y-1/2 rounded-2xl overflow-y-auto"
      >
        <SettingsLayout />
      </DialogContent>
    </Dialog>
  );
}

export function useSettingsDialog() {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [showSidebar, setShowSidebar] = useState(true);

  // 用 ref + 闭包创建一个稳定的 SettingsDialog 引用
  // 避免 StatusBar re-render 导致 Dialog remount
  const SettingsDialog = useCallback(() => {
    return (
      <SettingsDialogContent
        open={open}
        onOpenChange={setOpen}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        showSidebar={showSidebar}
        setShowSidebar={setShowSidebar}
      />
    );
  }, [open, activeTab, showSidebar, setOpen, setActiveTab, setShowSidebar]);

  return {
    open,
    setOpen,
    activeTab,
    setActiveTab,
    showSidebar,
    setShowSidebar,
    SettingsDialog,
  };
}