import { memo, useRef, useState, useEffect, useCallback } from "react";
import { useAppStore } from "@/store";

export const TempChart = memo(function TempChart() {
  const history = useAppStore((state) => state.tempHistory);
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let rafId = 0;
    const update = () => {
      const rect = el.getBoundingClientRect();
      setSize({ width: rect.width, height: rect.height });
    };

    update();

    const ro = new ResizeObserver((entries) => {
      if (!entries[0]) return;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    });
    ro.observe(el);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      if (!history.length || size.width === 0) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const padding = { left: 30, right: 10 };
      const chartW = size.width - padding.left - padding.right;
      const ratio = Math.max(0, Math.min(1, (x - padding.left) / chartW));
      const idx = Math.round(ratio * (history.length - 1));
      setHoverIdx(idx);
    },
    [history.length, size.width]
  );

  const handleMouseLeave = useCallback(() => setHoverIdx(null), []);

  if (!history.length || size.width === 0 || size.height === 0) {
    return (
      <div ref={containerRef} className="flex flex-1 min-h-0 items-center justify-center text-xs text-muted-foreground">
        等待数据…
      </div>
    );
  }

  const padding = { top: 10, right: 10, bottom: 24, left: 34 };
  const chartW = size.width - padding.left - padding.right;
  const chartH = size.height - padding.top - padding.bottom;

  const temps = history.map((d) => d.temp);
  const minTemp = 0;
  const maxTemp = Math.max(Math.ceil((Math.max(...temps) + 5) / 10) * 10, 40);
  const tempRange = maxTemp - minTemp || 1;

  const getX = (i: number) => padding.left + (i / (history.length - 1)) * chartW;
  const getY = (temp: number) => padding.top + chartH - ((temp - minTemp) / tempRange) * chartH;

  const pathD = history
    .map((d, i) => `${i === 0 ? "M" : "L"} ${getX(i)} ${getY(d.temp)}`)
    .join(" ");

  const areaD = `${pathD} L ${getX(history.length - 1)} ${getY(0)} L ${getX(0)} ${getY(0)} Z`;

  const yTickStep = Math.ceil(maxTemp / 5 / 10) * 10;
  const yTicks = Array.from({ length: Math.floor(maxTemp / yTickStep) + 1 }, (_, i) => i * yTickStep).filter(
    (t) => t <= maxTemp
  );

  const xLabelStep = Math.max(1, Math.ceil(history.length / 6));

  const gridLines = yTicks.map((t, i) => ({
    key: i,
    y: getY(t),
  }));

  return (
    <div ref={containerRef} className="flex flex-1 min-h-0">
      <svg
        width={size.width}
        height={size.height}
        className="overflow-visible"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <defs>
          <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.2" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {gridLines.map((g) => (
          <line
            key={g.key}
            x1={padding.left}
            y1={g.y}
            x2={size.width - padding.right}
            y2={g.y}
            stroke="#e5e5e5"
            strokeDasharray="3,3"
          />
        ))}

        <line
          x1={padding.left}
          y1={padding.top}
          x2={padding.left}
          y2={size.height - padding.bottom}
          stroke="#8E8E8E"
        />
        <line
          x1={padding.left}
          y1={size.height - padding.bottom}
          x2={size.width - padding.right}
          y2={size.height - padding.bottom}
          stroke="#8E8E8E"
        />

        {yTicks.map((t, i) => (
          <text
            key={i}
            x={padding.left - 6}
            y={getY(t)}
            textAnchor="end"
            dominantBaseline="middle"
            fontSize={11}
            fill="#737373"
          >
            {t.toFixed(0)}°C
          </text>
        ))}

        {history.map((d, i) =>
          i % xLabelStep === 0 ? (
            <text
              key={i}
              x={getX(i)}
              y={size.height - padding.bottom + 16}
              textAnchor="middle"
              fontSize={11}
              fill="#737373"
            >
              {d.time}
            </text>
          ) : null
        )}

        <path d={areaD} fill="url(#areaFill)" stroke="none" />
        <path d={pathD} fill="none" stroke="var(--primary)" strokeWidth={2} strokeLinejoin="round" />

        {history.map((d, i) => (
          <circle
            key={i}
            cx={getX(i)}
            cy={getY(d.temp)}
            r={hoverIdx === i ? 5 : 3}
            fill="var(--primary)"
            opacity={hoverIdx === null || hoverIdx === i ? 1 : 0.4}
            style={{ transition: "opacity 0.15s, r 0.15s" }}
          />
        ))}

        {hoverIdx !== null && (
          <g>
            <line
              x1={getX(hoverIdx)}
              y1={padding.top}
              x2={getX(hoverIdx)}
              y2={size.height - padding.bottom}
              stroke="#8E8E8E"
              strokeDasharray="4,4"
              opacity={0.5}
            />
            <rect
              x={Math.min(getX(hoverIdx) + 8, size.width - 90)}
              y={getY(history[hoverIdx].temp) - 32}
              width={82}
              height={24}
              rx={6}
              fill="rgba(0,0,0,0.75)"
            />
            <text
              x={Math.min(getX(hoverIdx) + 8, size.width - 90) + 41}
              y={getY(history[hoverIdx].temp) - 16}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={12}
              fill="#fff"
            >
              {history[hoverIdx].time} {history[hoverIdx].temp.toFixed(1)}°C
            </text>
          </g>
        )}
      </svg>
    </div>
  );
});
