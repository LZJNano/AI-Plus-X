import { useState, useRef, useCallback, useEffect, memo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import { Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { api } from "@/api/client";
import { useAppStore } from "@/store";
import { useChat } from "../hooks";
import { useSettingsDialog } from "@/features/settings";
import appIcon from "@/assets/app-icon.png";

function preprocessThink(content: string): string {
  const thinkOpen = String.raw`<think>`;
  const thinkClose = String.raw`</think>`;
  const re = new RegExp(`${thinkOpen}([\\s\\S]*?)${thinkClose}`, "g");
  return content.replace(re, (_, think: string) => {
    const lines = think
      .trim()
      .split("\n")
      .map((l: string) => `> ${l}`)
      .join("\n");
    return `\n\n> 🧠 <details><summary>思考过程</summary>\n>\n${lines}\n>\n</details>\n\n`;
  });
}

const MarkdownContent = memo(function MarkdownContent({
  children,
}: {
  children: string;
}) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkBreaks]}
      components={{
        p: ({ children }) => <p className="m-0 py-0.5">{children}</p>,
        ul: ({ children }) => <ul className="my-1 list-disc pl-4">{children}</ul>,
        ol: ({ children }) => <ol className="my-1 list-decimal pl-4">{children}</ol>,
        li: ({ children }) => <li className="my-0.5">{children}</li>,
        code: ({ children, className }) => {
          const isInline = !className?.includes("language-");
          return (
            <code
              className={cn(
                isInline
                  ? "rounded bg-muted px-1 py-0.5 text-xs"
                  : "block rounded-lg bg-muted p-2 text-xs overflow-x-auto"
              )}
            >
              {children}
            </code>
          );
        },
        pre: ({ children }) => <pre className="m-0 my-1">{children}</pre>,
        a: ({ children, href }) => (
          <a href={href} target="_blank" rel="noreferrer" className="text-primary underline">
            {children}
          </a>
        ),
        h1: ({ children }) => <h1 className="my-1 text-sm font-semibold">{children}</h1>,
        h2: ({ children }) => <h2 className="my-1 text-xs font-semibold">{children}</h2>,
        h3: ({ children }) => <h3 className="my-0.5 text-xs font-medium">{children}</h3>,
        h4: ({ children }) => <h4 className="my-0.5 text-xs font-medium">{children}</h4>,
        blockquote: ({ children }) => (
          <blockquote className="my-1 border-l-2 border-muted-foreground/30 pl-3 text-muted-foreground">
            {children}
          </blockquote>
        ),
        img: ({ src, alt }) => <img src={src} alt={alt} className="my-1 max-w-full rounded-lg" />,
        hr: () => <hr className="my-2 border-border" />,
        table: ({ children }) => <table className="my-1 w-full border-collapse text-xs">{children}</table>,
        thead: ({ children }) => <thead className="bg-muted">{children}</thead>,
        th: ({ children }) => (
          <th className="border border-border px-2 py-1 text-left font-medium">{children}</th>
        ),
        td: ({ children }) => <td className="border border-border px-2 py-1">{children}</td>,
      }}
    >
      {children}
    </ReactMarkdown>
  );
});

export function ChatPanel() {
  const { messages, appendMessage, loading, setLoading, bottomRef } = useChat();
  const [text, setText] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const composingRef = useRef(false);
  const lastCompositionEndAtRef = useRef(0);

  const setMode = useAppStore((state) => state.setMode);
  const setFan = useAppStore((state) => state.setFan);

  const { setOpen, setActiveTab, SettingsDialog } = useSettingsDialog();

  const handleSend = useCallback(async () => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    if (composingRef.current) return;

    appendMessage({ role: "user", content: trimmed });
    setText("");
    setLoading(true);

    try {
      const data = await api.chat.send(trimmed);
      for (const action of data.actions) {
        if (action.type === "set_mode" && (action.value === "auto" || action.value === "manual")) {
          setMode(action.value);
        }
        if (action.type === "set_fan" && typeof action.value === "boolean") {
          setFan(action.value);
        }
      }
      if (data.error) {
        appendMessage({
          role: "assistant",
          content: "AI 请求失败，请检查 API 配置。",
          isError: true,
          needsSettings: true,
        });
      } else {
        appendMessage({ role: "assistant", content: data.reply ?? "收到。" });
      }
    } catch (e) {
      appendMessage({
        role: "assistant",
        content: "请求失败，请稍后重试。",
        isError: true,
        needsSettings: true,
      });
    } finally {
      setLoading(false);
    }
  }, [text, loading, appendMessage, setLoading, setMode, setFan]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      const justEndedComposition = Date.now() - lastCompositionEndAtRef.current < 80;
      if (composingRef.current || e.nativeEvent.isComposing || justEndedComposition) {
        return;
      }
      e.preventDefault();
      handleSend();
    }
  };

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const minHeight = 52;
    const maxHeight = 224;
    const nextHeight = Math.max(minHeight, Math.min(el.scrollHeight, maxHeight));
    el.style.height = `${nextHeight}px`;
  }, [text]);

  return (
    <div className="flex h-full flex-col bg-background">
      <div className="flex-1 overflow-y-auto px-4 py-6">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-muted-foreground gap-3">
            <img src={appIcon} alt="AI Plus X" className="size-16 rounded-xl" />
            <p className="text-sm">输入文字并发送，开始对话</p>
          </div>
        ) : (
          <div className="mx-auto max-w-4xl space-y-1">
            {messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={idx}
                  className={cn(
                    "w-full px-3 py-2 text-sm leading-relaxed",
                    isUser ? "bg-muted text-foreground rounded-md" : "text-foreground"
                  )}
                >
                  {msg.isError ? (
                    <div className="flex flex-col gap-2">
                      <span className="text-muted-foreground">{msg.content}</span>
                      {msg.needsSettings && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => { setActiveTab("ai"); setOpen(true); }}
                        >
                          前往 “设置”
                        </Button>
                      )}
                    </div>
                  ) : (
                    <MarkdownContent>{preprocessThink(msg.content)}</MarkdownContent>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                正在思考…
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <div className="px-4 pb-3 pt-2">
        <div className="mx-auto max-w-4xl">
          <div className="chat-input-shadow rounded-[20px] bg-card/95 p-1.5 shadow-[0_0_24px_rgba(15,23,42,0.12)] backdrop-blur md:p-2">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onCompositionStart={() => {
                composingRef.current = true;
              }}
              onCompositionEnd={() => {
                composingRef.current = false;
                lastCompositionEndAtRef.current = Date.now();
              }}
              onKeyDown={handleKeyDown}
              ref={textareaRef}
              placeholder="输入文字并发送"
              rows={1}
              className="max-h-48 min-h-[44px] w-full resize-none rounded-xl bg-background/70 px-3 py-1.5 text-sm leading-5 outline-none transition focus-visible:ring-2 focus-visible:ring-ring/40 placeholder:text-muted-foreground/90"
            />

            <div className="mt-1.5 flex items-end justify-end gap-1.5">

              <Button
                type="button"
                onClick={handleSend}
                disabled={loading || !text.trim()}
                className="size-8 rounded-xl bg-primary text-primary-foreground"
                title="发送"
              >
                <Send className="size-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <SettingsDialog />
    </div>
  );
}
