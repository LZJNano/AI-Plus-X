const API_BASE = "http://127.0.0.1:8000";

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export interface CurrentTemp {
  value: number;
  timestamp: string;
}

export interface TempHistory {
  data: { time: string; temp: number }[];
}

export interface ControlStatus {
  mode: "auto" | "manual" | "game";
  fan: boolean;
}

export interface ChatResponse {
  reply: string | null;
  actions: { type: string; value: unknown }[];
  error?: string;
}

export interface ConnectionStatus {
  backend: { connected: boolean };
  plc: { connected: boolean; simulate: boolean; device_sn: string };
  phone: { connected: boolean; device_id: string | null };
}

export interface AIConfig {
  base_url: string;
  api_key_masked: string;
  model: string;
  system_prompt_user: string;
}

export interface MQTTConfig {
  simulate: boolean;
  mqtt_broker: string;
  mqtt_port: number;
  mqtt_username: string;
  mqtt_password: string;
  plc_device_sn: string;
  mqtt_topic_read: string;
  mqtt_topic_write: string;
  temp_base: number;
  temp_noise: number;
}

export const api = {
  temperature: {
    current: () => request<CurrentTemp>("/api/temperature/current"),
    history: () => request<TempHistory>("/api/temperature/history"),
  },
  control: {
    status: () => request<ControlStatus>("/api/control/status"),
    setMode: (mode: "auto" | "manual" | "game") =>
      request<{ ok: boolean; mode: string }>("/api/control/mode", {
        method: "POST",
        body: JSON.stringify({ mode }),
      }),
    setFan: (on: boolean) =>
      request<{ ok: boolean; fan: boolean }>("/api/control/fan", {
        method: "POST",
        body: JSON.stringify({ on }),
      }),
  },
  chat: {
    send: (message: string) =>
      request<ChatResponse>("/api/chat", {
        method: "POST",
        body: JSON.stringify({ message }),
      }),
  },
  screen: {
    latest: async () => {
      const res = await fetch(`${API_BASE}/api/screen/latest`);
      if (res.status === 204) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.blob();
    },
    battery: () => request<{ temperature: number | null; error?: string }>("/api/screen/battery"),
  },
  status: {
    get: () => request<ConnectionStatus>("/api/status"),
  },
  ai: {
    get: () => request<AIConfig>("/api/settings/ai"),
    update: (body: { base_url?: string; api_key?: string; model?: string; system_prompt_user?: string }) =>
      request<AIConfig>("/api/settings/ai", {
        method: "POST",
        body: JSON.stringify(body),
      }),
  },
  mqtt: {
    get: () => request<MQTTConfig>("/api/settings/mqtt"),
    update: (body: Partial<MQTTConfig>) =>
      request<MQTTConfig>("/api/settings/mqtt", {
        method: "POST",
        body: JSON.stringify(body),
      }),
  },
  mobile: {
    getGames: () => request<{ games: { name: string; package: string }[] }>("/api/settings/mobile"),
    addGame: (name: string, packageName: string) =>
      request<{ ok: boolean; data?: { name: string; package: string }[]; message?: string }>("/api/settings/mobile/add", {
        method: "POST",
        body: JSON.stringify({ name, package: packageName }),
      }),
    deleteGame: (packageName: string) =>
      request<{ ok: boolean; data: { name: string; package: string }[] }>("/api/settings/mobile/delete", {
        method: "POST",
        body: JSON.stringify({ package: packageName }),
      }),
  },
};
