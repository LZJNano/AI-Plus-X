import { useCallback, useRef, useEffect } from "react";
import { useAppStore } from "@/store";
import type { ChatMessage } from "./types";

export function useChat() {
  const messages = useAppStore((s) => s.chatMessages);
  const setMessages = useAppStore((s) => s.setChatMessages);
  const loading = useAppStore((s) => s.chatLoading);
  const setLoading = useAppStore((s) => s.setChatLoading);
  const bottomRef = useRef<HTMLDivElement>(null);

  const appendMessage = useCallback((m: ChatMessage) => {
    setMessages((prev: ChatMessage[]) => [...prev, m]);
  }, [setMessages]);

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  return {
    messages,
    setMessages,
    appendMessage,
    loading,
    setLoading,
    bottomRef,
  };
}