import { create } from "zustand";
import { api, type AIConfig } from "@/api/client";
import type { ChatMessage } from "@/features/chat/types";

interface TempPoint {
  time: string;
  temp: number;
}

interface AppState {
  temperature: number | null;
  tempHistory: TempPoint[];
  mode: "auto" | "manual" | "game";
  fan: boolean;

  // Connection status
  backendConnected: boolean;
  plcConnected: boolean;
  plcSimulate: boolean;
  plcDeviceSn: string;
  phoneConnected: boolean;
  phoneDeviceId: string | null;

  // AI config
  aiConfig: AIConfig | null;
  aiConfigLoading: boolean;

  // UI state
  isFullscreen: boolean;

  // Chat state (shared between mobile and desktop views)
  chatMessages: ChatMessage[];
  chatLoading: boolean;

  setTemperature: (temp: number | null) => void;
  setTempHistory: (data: TempPoint[]) => void;
  setMode: (mode: "auto" | "manual" | "game") => void;
  setFan: (on: boolean) => void;
  setIsFullscreen: (v: boolean) => void;
  setChatMessages: (msgs: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => void;
  setChatLoading: (v: boolean) => void;

  fetchCurrentTemp: () => Promise<void>;
  fetchHistory: () => Promise<void>;
  fetchControlStatus: () => Promise<void>;
  fetchConnectionStatus: () => Promise<void>;
  fetchAIConfig: () => Promise<void>;
  changeMode: (mode: "auto" | "manual" | "game") => Promise<void>;
  changeFan: (on: boolean) => Promise<void>;
  updateAIConfig: (patch: { base_url?: string; api_key?: string; model?: string; system_prompt_user?: string }) => Promise<void>;
}

export const useAppStore = create<AppState>((set) => ({
  temperature: null,
  tempHistory: [],
  mode: "manual",
  fan: false,

  // Connection status defaults
  backendConnected: true,
  plcConnected: false,
  plcSimulate: true,
  plcDeviceSn: "bistu18",
  phoneConnected: false,
  phoneDeviceId: null,

  // AI config defaults
  aiConfig: null,
  aiConfigLoading: false,

  // UI state
  isFullscreen: false,
  setIsFullscreen: (v) => set({ isFullscreen: v }),

  // Chat state
  chatMessages: [],
  chatLoading: false,
  setChatMessages: (msgs) => set((s) => ({
    chatMessages: typeof msgs === "function" ? msgs(s.chatMessages) : msgs,
  })),
  setChatLoading: (v) => set({ chatLoading: v }),

  setTemperature: (temp) => set({ temperature: temp }),
  setTempHistory: (data) => set({ tempHistory: data }),
  setMode: (mode) => set({ mode }),
  setFan: (on) => set({ fan: on }),

  fetchCurrentTemp: async () => {
    try {
      const data = await api.temperature.current();
      set({ temperature: data.value });
    } catch (e) {
      console.error("fetchCurrentTemp failed", e);
    }
  },

  fetchHistory: async () => {
    try {
      const data = await api.temperature.history();
      set({ tempHistory: data.data });
    } catch (e) {
      console.error("fetchHistory failed", e);
    }
  },

  fetchControlStatus: async () => {
    try {
      const data = await api.control.status();
      set({ mode: data.mode, fan: data.fan });
    } catch (e) {
      console.error("fetchControlStatus failed", e);
    }
  },

  fetchConnectionStatus: async () => {
    try {
      const data = await api.status.get();
      set({
        backendConnected: data.backend.connected,
        plcConnected: data.plc.connected,
        plcSimulate: data.plc.simulate,
        plcDeviceSn: data.plc.device_sn,
        phoneConnected: data.phone.connected,
        phoneDeviceId: data.phone.device_id,
      });
    } catch (e) {
      console.error("fetchConnectionStatus failed", e);
      set({ backendConnected: false });
    }
  },

  fetchAIConfig: async () => {
    set({ aiConfigLoading: true });
    try {
      const data = await api.ai.get();
      set({ aiConfig: data });
    } catch (e) {
      console.error("fetchAIConfig failed", e);
    } finally {
      set({ aiConfigLoading: false });
    }
  },

  updateAIConfig: async (patch) => {
    try {
      const data = await api.ai.update(patch);
      set({ aiConfig: data });
    } catch (e) {
      console.error("updateAIConfig failed", e);
      throw e;
    }
  },

  changeMode: async (mode) => {
    try {
      await api.control.setMode(mode);
      set({ mode });
    } catch (e) {
      console.error("changeMode failed", e);
    }
  },

  changeFan: async (on) => {
    try {
      await api.control.setFan(on);
      set({ fan: on });
    } catch (e) {
      console.error("changeFan failed", e);
    }
  },
}));
