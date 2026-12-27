"use client";

/**
 * Hand-rolled SVG / div charts for the administrator dashboard.
 * No chart dependency: the ledger aesthetic is flat fills + hard keylines,
 * so plain SVG polylines and proportional bars fit better than a stock
 * chart library anyway.
 */

export type ChartSeries = {
  key: string;
  label: string;
  color: string;
  values: number[];
};

/* --------------------------------------------------------------- activity */

export function ActivityChart({
  labels,
  series,
}: {
  labels: string[];
  series: ChartSeries[];
}) {
  const W = 740;
  const H = 280;
  const padL = 40;
  const padR = 14;
  const padT = 14;
  const padB = 30;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const max = Math.max(4, ...series.flatMap((s) => s.values));
  const niceMax = Math.ceil(max * 1.15);

  const x = (i: number) =>
    labels.length <= 1 ? padL + innerW / 2 : padL + (i / (labels.length - 1)) * innerW;
  const y = (v: number) => padT + innerH - (v / niceMax) * innerH;

  const ticks = [0, 0.5, 1].map((f) => ({ v: Math.round(niceMax * f), y: y(niceMax * f) }));

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      role="img"
      aria-label="Activity over time"
      preserveAspectRatio="xMidYMid meet"
    >
      {/* gridlines + y labels */}
      {ticks.map((t, i) => (
        <g key={i}>
          <line
            x1={padL}
            x2={W - padR}
            y1={t.y}
            y2={t.y}
            stroke="#1C1A17"
            strokeOpacity={i === 0 ? 0.55 : 0.18}
            strokeWidth={i === 0 ? 1.6 : 1}
            strokeDasharray={i === 0 ? undefined : "3 4"}
          />
          <text
            x={padL - 8}
            y={t.y + 4}
            textAnchor="end"
            fontSize="11"
            fill="#7A7266"
            fontFamily="JetBrains Mono, monospace"
          >
            {t.v}
          </text>
        </g>
      ))}

      {/* series */}
      {series.map((s) => {
        const points = s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
        const area = `${padL},${y(0)} ${points} ${x(s.values.length - 1)},${y(0)}`;
        return (
          <g key={s.key}>
            <polygon points={area} fill={s.color} opacity={0.1} stroke="none" />
            <polyline
              points={points}
              fill="none"
              stroke={s.color}
              strokeWidth="2.6"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {s.values.map((v, i) =>
              v > 0 ? (
                <circle key={i} cx={x(i)} cy={y(v)} r="3.2" fill={s.color} stroke="#FBF7EF" strokeWidth="1.4">
                  <title>{`${s.label} · ${labels[i]}: ${v}`}</title>
                </circle>
              ) : null,
            )}
          </g>
        );
      })}

      {/* x labels: first, middle, last */}
      {labels.length > 0 && (
        <>
          {[0, Math.floor((labels.length - 1) / 2), labels.length - 1]
            .filter((v, i, a) => a.indexOf(v) === i)
            .map((i) => (
              <text
                key={i}
                x={x(i)}
                y={H - 8}
                textAnchor="middle"
                fontSize="11"
                fill="#7A7266"
                fontFamily="JetBrains Mono, monospace"
              >
                {labels[i]}
              </text>
            ))}
        </>
      )}
    </svg>
  );
}

/* --------------------------------------------------------------- sparkline */

export function Sparkline({
  values,
  color,
  className = "",
}: {
  values: number[];
  color: string;
  className?: string;
}) {
  if (values.length === 0) return null;
  const W = 150;
  const H = 36;
  const max = Math.max(1, ...values);
  const x = (i: number) =>
    values.length <= 1 ? W / 2 : (i / (values.length - 1)) * (W - 4) + 2;
  const y = (v: number) => H - 3 - (v / max) * (H - 8);
  const points = values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const area = `2,${H} ${points} ${x(values.length - 1)},${H}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} aria-hidden="true" preserveAspectRatio="none">
      <polygon points={area} fill={color} opacity={0.18} stroke="none" />
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/* ------------------------------------------------------------------ h-bars */

export function HBar({
  label,
  value,
  max,
  color = "#0B6E4F",
  suffix = "",
}: {
  label: string;
  value: number;
  max: number;
  color?: string;
  suffix?: string;
}) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="w-36 shrink-0 truncate text-[0.82rem] font-medium" title={label}>
        {label}
      </span>
      <span className="h-3.5 flex-1 border border-ink/70 bg-paper">
        <span
          className="block h-full transition-[width] duration-500"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </span>
      <span className="num w-16 shrink-0 text-right text-[0.8rem]">
        {value}
        {suffix}
      </span>
    </div>
  );
}

/* -------------------------------------------------------------- stacked bar */

export function StackedBar({
  segments,
}: {
  segments: { label: string; value: number; color: string }[];
}) {
  const total = segments.reduce((a, s) => a + s.value, 0);
  if (total === 0) {
    return <p className="num text-[0.72rem] text-warm">NO DATA YET</p>;
  }
  return (
    <div>
      <div className="flex h-6 w-full border-2 border-ink">
        {segments
          .filter((s) => s.value > 0)
          .map((s) => (
            <span
              key={s.label}
              title={`${s.label}: ${s.value} (${Math.round((s.value / total) * 100)}%)`}
              className="block h-full border-r border-ink/60 last:border-r-0"
              style={{ width: `${(s.value / total) * 100}%`, backgroundColor: s.color }}
            />
          ))}
      </div>
      <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1">
        {segments.map((s) => (
          <span key={s.label} className="flex items-center gap-1.5 text-[0.76rem]">
            <span
              className="inline-block h-2.5 w-2.5 border border-ink"
              style={{ backgroundColor: s.color }}
            />
            <span className="capitalize">{s.label}</span>
            <span className="num text-warm">
              {s.value} · {Math.round((s.value / total) * 100)}%
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- stat delta */

export function Delta({
  current,
  previous,
  periodLabel,
}: {
  current: number;
  previous: number;
  periodLabel: string;
}) {
  if (previous === 0) {
    return (
      <span className="num text-[0.72rem] uppercase tracking-wide text-warm">
        {current > 0 ? `+${current} in ${periodLabel}` : `— none in ${periodLabel}`}
      </span>
    );
  }
  const pct = Math.round(((current - previous) / previous) * 100);
  const up = pct >= 0;
  return (
    <span
      className={`num text-[0.72rem] uppercase tracking-wide ${up ? "text-green" : "text-sienna"}`}
    >
      {up ? "▲" : "▼"} {Math.abs(pct)}% vs prev {periodLabel}
    </span>
  );
}
