import { useState, useEffect, useRef } from "react";
import { api, type MQTTConfig } from "@/api/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function InputRow({
  label,
  type = "text",
  value,
  onChange,
  placeholder,
}: {
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium">{label}</label>
      <Input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="bg-background"
      />
    </div>
  );
}

export function MQTTPage() {
  const [config, setConfig] = useState<MQTTConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadedRef = useRef(false);

  // form fields
  const [broker, setBroker] = useState("");
  const [port, setPort] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [deviceSn, setDeviceSn] = useState("");
  const [topicRead, setTopicRead] = useState("");
  const [topicWrite, setTopicWrite] = useState("");
  const [tempBase, setTempBase] = useState("");
  const [tempNoise, setTempNoise] = useState("");

  const loadConfig = async () => {
    setLoading(true);
    try {
      const data = await api.mqtt.get();
      setConfig(data);
    } catch {
      setError("加载失败");
    } finally {
      setLoading(false);
    }
  };

  // 只在首次挂载时加载
  useEffect(() => {
    if (!loadedRef.current) {
      loadedRef.current = true;
      loadConfig();
    }
  }, []);

  // 当 config 从 null 变为有值时，填充表单
  useEffect(() => {
    if (config) {
      setBroker(config.mqtt_broker);
      setPort(String(config.mqtt_port));
      setUsername(config.mqtt_username);
      setPassword(config.mqtt_password);
      setDeviceSn(config.plc_device_sn);
      setTopicRead(config.mqtt_topic_read);
      setTopicWrite(config.mqtt_topic_write);
      setTempBase(String(config.temp_base));
      setTempNoise(String(config.temp_noise));
    }
  }, [config]);

  const handleSave = async () => {
    if (!config) return;
    setSaving(true);
    setError(null);
    try {
      await api.mqtt.update({
        mqtt_broker: broker || undefined,
        mqtt_port: port ? parseInt(port) : undefined,
        mqtt_username: username || undefined,
        mqtt_password: password || undefined,
        plc_device_sn: deviceSn || undefined,
        mqtt_topic_read: topicRead || undefined,
        mqtt_topic_write: topicWrite || undefined,
        temp_base: tempBase ? parseFloat(tempBase) : undefined,
        temp_noise: tempNoise ? parseFloat(tempNoise) : undefined,
      });
      const data = await api.mqtt.get();
      setConfig(data);
    } catch {
      setError("保存失败，请重试");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (simulate: boolean) => {
    if (!config) return;
    try {
      // 更新后端配置，但不重置表单
      await api.mqtt.update({ simulate });
      // 只更新 config 中的 simulate 字段，不触发 useEffect 的表单填充
      setConfig((prev) => (prev ? { ...prev, simulate } : prev));
    } catch {
      setError("切换失败");
    }
  };

  if (loading && !config) {
    return <div className="text-sm text-muted-foreground">加载中…</div>;
  }

  const isMock = config?.simulate ?? true;

  return (
    <div className="flex flex-col gap-4">
      {/* 模式切换 */}
      <div className="flex gap-1 rounded-lg bg-muted p-1">
        <button
          onClick={() => handleToggle(true)}
          className={cn(
            "flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-all",
            isMock ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
          )}
        >
          Mock 模拟模式
        </button>
        <button
          onClick={() => handleToggle(false)}
          className={cn(
            "flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-all",
            !isMock ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
          )}
        >
          MQTT 模式
        </button>
      </div>

      {/* Mock 模式 */}
      {isMock && (
        <Card className="bg-muted ring-0">
          <CardContent className="flex flex-col gap-4 pt-0">
            <InputRow
              label="基准温度 (TEMP_BASE)"
              value={tempBase}
              onChange={setTempBase}
              placeholder="32.0"
            />
            <InputRow
              label="温度噪声 (TEMP_NOISE)"
              value={tempNoise}
              onChange={setTempNoise}
              placeholder="1.5"
            />
            <div className="flex justify-end">
              <Button variant="outline" onClick={handleSave} disabled={saving}>
                {saving ? "保存中…" : "保存"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* MQTT 模式 */}
      {!isMock && (
        <Card className="bg-muted ring-0">
          <CardContent className="flex flex-col gap-4 pt-0">
            <InputRow label="Broker" value={broker} onChange={setBroker} placeholder="192.168.31.197" />
            <InputRow label="Port" value={port} onChange={setPort} placeholder="1883" />
            <InputRow label="Username" value={username} onChange={setUsername} placeholder="admin" />
            <InputRow label="Password" type="text" value={password} onChange={setPassword} placeholder="mmadmin@12345" />
            <InputRow label="PLC 编号" value={deviceSn} onChange={setDeviceSn} placeholder="bistu18" />
            <InputRow label="Topic (读取)" value={topicRead} onChange={setTopicRead} placeholder="bistu18/TagValues" />
            <InputRow label="Topic (写入)" value={topicWrite} onChange={setTopicWrite} placeholder="bistu18/MQTTSet" />
            <div className="flex justify-end">
              <Button variant="outline" onClick={handleSave} disabled={saving}>
                {saving ? "保存中…" : "保存"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}