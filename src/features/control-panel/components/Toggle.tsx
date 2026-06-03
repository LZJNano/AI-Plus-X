import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

const isDark = () => document.documentElement.classList.contains("dark");

export function Toggle({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  const [dark, setDark] = useState(isDark);

  useEffect(() => {
    const observer = new MutationObserver(() => setDark(isDark()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={cn(
        "flex items-center justify-between rounded-2xl px-4 py-3",
        disabled ? "bg-muted/60" : "bg-muted"
      )}
    >
      <span className={cn("text-sm font-medium", disabled && "text-muted-foreground")}>
        {label}
      </span>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
          disabled
            ? "bg-muted-foreground/20 cursor-not-allowed"
            : checked
              ? dark ? "bg-black" : "bg-foreground"
              : dark ? "bg-muted-foreground/50" : "bg-muted-foreground/30"
        )}
      >
        <span
          className={cn(
            "inline-block size-4 rounded-full bg-white dark:bg-zinc-200 transition-transform",
            checked ? "translate-x-6" : "translate-x-1",
            disabled && "bg-muted-foreground/40"
          )}
        />
      </button>
    </div>
  );
}
