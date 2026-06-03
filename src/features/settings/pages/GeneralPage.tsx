import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import lightImg from "@/assets/settings/Light_Mode.svg";
import darkImg from "@/assets/settings/Dark_Mode.svg";
import systemImg from "@/assets/settings/System_Mode.svg";

function getTheme(): string {
  return localStorage.getItem("theme") || "system";
}

function applyTheme(theme: string) {
  const root = document.documentElement;
  root.classList.remove("dark");

  if (theme === "dark") {
    root.classList.add("dark");
  } else if (theme === "system") {
    if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      root.classList.add("dark");
    }
  }
}

const options = [
  { value: "light", label: "浅色模式", img: lightImg },
  { value: "dark", label: "深色模式", img: darkImg },
  { value: "system", label: "跟随系统", img: systemImg },
] as const;

export function GeneralPage() {
  const [theme, setTheme] = useState(getTheme);

  useEffect(() => {
    applyTheme(theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <span className="text-sm font-medium">外观</span>
        <div className="grid grid-cols-3 gap-4">
          {options.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setTheme(opt.value)}
              className={cn(
                "flex flex-col items-center gap-3 rounded-2xl border-2 p-3 transition-all",
                theme === opt.value
                  ? "border-primary shadow-md"
                  : "border-transparent hover:border-muted-foreground/20"
              )}
            >
              <img
                src={opt.img}
                alt={opt.label}
                className="w-full"
                draggable={false}
              />
              <span className="text-sm font-medium">{opt.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}