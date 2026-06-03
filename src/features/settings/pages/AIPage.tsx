import { useState, useEffect } from "react";
import { useAppStore } from "@/store";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AIPage() {
  const aiConfig = useAppStore((s) => s.aiConfig);
  const aiConfigLoading = useAppStore((s) => s.aiConfigLoading);
  const fetchAIConfig = useAppStore((s) => s.fetchAIConfig);
  const updateAIConfig = useAppStore((s) => s.updateAIConfig);

  const [baseUrl, setBaseUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAIConfig();
  }, [fetchAIConfig]);

  useEffect(() => {
    if (aiConfig) {
      setBaseUrl(aiConfig.base_url);
      setModel(aiConfig.model);
      setSystemPrompt(aiConfig.system_prompt_user);
      setApiKey("");
    }
  }, [aiConfig]);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await updateAIConfig({
        base_url: baseUrl || undefined,
        api_key: apiKey || undefined,
        model: model || undefined,
        system_prompt_user: systemPrompt || undefined,
      });
    } catch {
      setError("保存失败，请重试");
    } finally {
      setSaving(false);
    }
  };

  if (aiConfigLoading && !aiConfig) {
    return <div className="text-sm text-muted-foreground">加载中…</div>;
  }

  return (
    <div className="flex flex-col gap-4">
      <Card className="bg-muted ring-0">
        <CardContent className="flex flex-col gap-4 pt-0">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="baseUrl" className="text-sm font-medium">Base URL</label>
            <Input
              id="baseUrl"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://api.moonshot.cn/v1"
              className="bg-background"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="apiKey" className="text-sm font-medium">API Key</label>
            <Input
              id="apiKey"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="API Key"
              className="bg-background"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="model" className="text-sm font-medium">Model</label>
            <Input
              id="model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="kimi-k2.5"
              className="bg-background"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="systemPrompt" className="text-sm font-medium">System Prompt</label>
            <textarea
              id="systemPrompt"
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              rows={8}
              placeholder="你是 AI-Plus-X 智能助手..."
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex justify-end">
            <Button variant="outline" onClick={handleSave} disabled={saving}>
              {saving ? "保存中…" : "保存"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}