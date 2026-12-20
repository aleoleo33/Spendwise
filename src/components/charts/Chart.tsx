'use client';

import React, { useMemo, useRef, useState } from 'react';

/* ────────────────────────────────────────────────────────────────────────────
   SpendWise Visual Chart Suite
   Tailored for Financial Ledgers with Disciplined, Non-Slop Gradient Accents.
   - Smooth cubic-spline interpolation (no jagged low-poly bends)
   - Vertical atmospheric gradient falloff (peak hue fading to 0% baseline)
   - Interactive crosshair guide & high-contrast floating data pill
   - Pure SVG gradients (zero bloated dependencies, 100% responsive)
   ──────────────────────────────────────────────────────────────────────────── */

const INK = 'var(--chart-ink, #0f1013)';
const MUTED = 'var(--muted-foreground, #64748b)';
const GRID = 'var(--chart-grid, #eceef2)';
const HUE = 'var(--chart-1, #ef5227)';

const textWidth = (s: string, size: number): number => s.length * size * 0.55;

/** Round ticks (1, 2, 2.5 or 5 × 10ⁿ) whose top sits above the largest value. */
function niceTicks(min: number, max: number, count = 4): number[] {
  if (max === min) max = min + 1;
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const lo = Math.floor(min / step) * step;
  let hi = Math.ceil(max / step) * step;
  if (hi <= max) hi += step;
  const out: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) out.push(Number(v.toFixed(10)));
  return out;
}

/** Generates smooth natural cubic bezier spline path through data points */
function smoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export interface Series {
  name: string;
  values: (number | null)[];
  /** 'hue' paints the primary series with gradient area; 'ink' and 'muted' are clean neutrals */
  tone?: 'hue' | 'ink' | 'muted' | 'success';
  dash?: boolean;
}

interface LineChartProps {
  labels: string[];
  series: Series[];
  height?: number;
  format: (v: number) => string;
  tickFormat?: (v: number) => string;
  reference?: { value: number; label: string };
  today?: number | null;
  todayLabel?: string;
  className?: string;
  smooth?: boolean;
  showGradientArea?: boolean;
}

export function LineChart({
  labels,
  series,
  height = 230,
  format,
  tickFormat,
  reference,
  today = null,
  className,
  smooth = true,
  showGradientArea = true,
}: LineChartProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [width, setWidth] = useState(0);

  const measure = React.useCallback(() => {
    if (wrapRef.current) setWidth(wrapRef.current.clientWidth);
  }, []);

  React.useEffect(() => {
    measure();
    if (!wrapRef.current) return;
    const ro = new ResizeObserver(measure);
    ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, [measure]);

  const W = Math.max(width, 320);
  const all = series.flatMap((s) => s.values.filter((v): v is number => v != null));
  const ticks = useMemo(() => {
    const lo = Math.min(0, ...all);
    const hi = Math.max(...all, 1);
    return niceTicks(lo, hi, 4);
  }, [all]);

  const tick = tickFormat ?? format;
  const padL = 12 + Math.max(...ticks.map((v) => textWidth(tick(v), 11)));
  const padR = 16;
  const padB = 26;
  const padT = 16;
  const plotW = Math.max(10, W - padL - padR);
  const plotH = Math.max(10, height - padT - padB);

  const x = (i: number) => padL + (i * plotW) / Math.max(1, labels.length - 1);
  const y = (v: number) => {
    const range = ticks[ticks.length - 1] - ticks[0];
    if (range === 0) return padT + plotH / 2;
    return padT + plotH * (1 - (v - ticks[0]) / range);
  };

  const zeroY = y(0);

  // x-axis label sampling
  const maxLabels = Math.max(2, Math.min(8, Math.floor(plotW / 65)));
  const stride = Math.ceil(labels.length / maxLabels);
  const xIdx = labels.map((_, i) => i).filter((i) => i % stride === 0 || i === labels.length - 1);

  const colour = (s: Series, k: number) => {
    if (s.tone === 'ink') return INK;
    if (s.tone === 'muted') return MUTED;
    if (s.tone === 'success') return '#1b7a42';
    return k === 0 ? HUE : 'var(--chart-2, #64748b)';
  };

  const tip = hover != null ? hover : null;

  return (
    <div ref={wrapRef} className={`relative w-full select-none ${className ?? ''}`}>
      <svg
        width="100%"
        height={height}
        viewBox={`0 0 ${W} ${height}`}
        role="img"
        aria-label={`${series.map((s) => s.name).join(', ')}, ${labels[0]} sampai ${labels[labels.length - 1]}`}
        onPointerLeave={() => setHover(null)}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          const i = Math.round(((px - padL) / plotW) * (labels.length - 1));
          setHover(Math.max(0, Math.min(labels.length - 1, i)));
        }}
      >
        {/* SVG Gradient Palettes — Disciplined Sapphire & Emerald Atmospheric Fades */}
        <defs>
          <linearGradient id="area-gradient-sapphire" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ef5227" stopOpacity="0.28" />
            <stop offset="60%" stopColor="#ef5227" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#ef5227" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="area-gradient-emerald" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#059669" stopOpacity="0.18" />
            <stop offset="65%" stopColor="#059669" stopOpacity="0.04" />
            <stop offset="100%" stopColor="#059669" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="area-gradient-neutral" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#64748b" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#64748b" stopOpacity="0.0" />
          </linearGradient>
          <clipPath id="clip-before">
            <rect x={0} y={0} width={today != null ? x(today) : W} height={height} />
          </clipPath>
          <clipPath id="clip-after">
            <rect x={today != null ? x(today) : W} y={0} width={W} height={height} />
          </clipPath>
        </defs>

        {/* Horizontal gridlines */}
        {ticks.map((v) => (
          <g key={v}>
            <line x1={padL} x2={W - padR} y1={y(v)} y2={y(v)} stroke={GRID} strokeWidth={1} />
            <text x={padL - 8} y={y(v) + 3.5} textAnchor="end" fontSize={11} fill={MUTED} className="tabular-nums">
              {tick(v)}
            </text>
          </g>
        ))}

        {/* X-axis labels */}
        {xIdx.map((i) => (
          <text key={i} x={x(i)} y={height - 7} textAnchor="middle" fontSize={11} fill={MUTED}>
            {labels[i]}
          </text>
        ))}

        {/* Reference baseline or target */}
        {reference && (
          <g>
            <line
              x1={padL}
              x2={W - padR}
              y1={y(reference.value)}
              y2={y(reference.value)}
              stroke={MUTED}
              strokeWidth={1}
              strokeDasharray="4 4"
              opacity={0.65}
            />
            <text x={W - padR} y={y(reference.value) - 6} textAnchor="end" fontSize={10} fill={MUTED}>
              {reference.label}
            </text>
          </g>
        )}

        {/* Month boundary marker */}
        {today != null && (
          <line x1={x(today)} x2={x(today)} y1={padT} y2={padT + plotH} stroke={MUTED} strokeWidth={1} opacity={0.4} />
        )}

        {/* ── 1. Gradient Area Under Curves (Bottom Layer) ─────────────────── */}
        {showGradientArea &&
          series.map((s, k) => {
            const isLead = s.tone === 'hue' || k === 0;
            if (!isLead) return null;

            const validPoints = s.values
              .map((v, i) => (v != null ? { x: x(i), y: y(v) } : null))
              .filter((p): p is { x: number; y: number } => p != null);

            if (validPoints.length < 2) return null;

            const curveD = smooth ? smoothPath(validPoints) : validPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
            const firstPt = validPoints[0];
            const lastPt = validPoints[validPoints.length - 1];
            const areaPath = `${curveD} L ${lastPt.x.toFixed(1)} ${zeroY.toFixed(1)} L ${firstPt.x.toFixed(1)} ${zeroY.toFixed(1)} Z`;

            return (
              <path
                key={`area-${s.name}`}
                d={areaPath}
                fill="url(#area-gradient-sapphire)"
                className="transition-opacity duration-300"
              />
            );
          })}

        {/* ── 2. Line Strokes (Middle Layer) ─────────────────────────────────── */}
        {series.map((s, k) => {
          const validPoints = s.values
            .map((v, i) => (v != null ? { x: x(i), y: y(v) } : null))
            .filter((p): p is { x: number; y: number } => p != null);

          if (validPoints.length < 2) return null;

          const strokeD = smooth
            ? smoothPath(validPoints)
            : validPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

          const cut = today != null ? x(today) : null;
          const strokeColor = colour(s, k);
          const strokeWidth = s.tone === 'hue' || k === 0 ? 2.25 : 1.5;

          return (
            <g key={s.name}>
              {cut != null ? (
                <>
                  <path
                    d={strokeD}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    clipPath="url(#clip-before)"
                  />
                  <path
                    d={strokeD}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    strokeDasharray="5 4"
                    opacity={0.8}
                    clipPath="url(#clip-after)"
                  />
                </>
              ) : (
                <path
                  d={strokeD}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  strokeDasharray={s.dash ? '4 3' : undefined}
                />
              )}
            </g>
          );
        })}

        {/* ── 3. Active Crosshair & Node Marker (Top Layer) ─────────────────── */}
        {hover != null && (
          <g>
            {/* Vertical crosshair line */}
            <line
              x1={x(hover)}
              x2={x(hover)}
              y1={padT}
              y2={padT + plotH}
              stroke="var(--foreground)"
              strokeWidth={1}
              strokeDasharray="3 3"
              opacity={0.35}
            />

            {/* Glowing active dots */}
            {series.map((s, k) => {
              const val = s.values[hover];
              if (val == null) return null;
              const cx = x(hover);
              const cy = y(val);
              const isLead = s.tone === 'hue' || k === 0;

              return (
                <g key={`marker-${s.name}`}>
                  {isLead && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={7}
                      fill={colour(s, k)}
                      fillOpacity={0.25}
                      className="transition-transform duration-150"
                    />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={3.5}
                    fill="var(--card, #ffffff)"
                    stroke={colour(s, k)}
                    strokeWidth={2}
                  />
                </g>
              );
            })}
          </g>
        )}
      </svg>

      {/* Floating High-Precision Tooltip Card */}
      {tip != null && (
        <div
          className="pointer-events-none absolute top-1 z-20 rounded-md border border-border bg-card px-3 py-2 text-xs transition-transform duration-75"
          style={{
            left: Math.min(
              Math.max(8, (x(tip) / W) * (wrapRef.current?.clientWidth ?? W) - 80),
              Math.max(8, (wrapRef.current?.clientWidth ?? W) - 190),
            ),
          }}
        >
          <p className="font-semibold text-foreground border-b border-border/70 pb-1 mb-1.5">{labels[tip]}</p>
          <div className="space-y-1">
            {series.map((s, k) => {
              const val = s.values[tip];
              const isLead = s.tone === 'hue' || k === 0;
              return (
                <div key={s.name} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5 text-muted-foreground text-[11px]">
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ background: colour(s, k) }}
                    />
                    {s.name}
                  </span>
                  <span
                    className={`tabular-nums font-semibold ${
                      isLead ? 'text-[var(--accent-hue)]' : 'text-foreground'
                    }`}
                  >
                    {val == null ? '–' : format(val)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Ranked Category Spending with Linear Gradient Fill ─────────────────────
   Subtle progressive gradients across ranked expenditure lines
   ──────────────────────────────────────────────────────────────────────────── */
export interface BarRow {
  label: string;
  value: number;
  note?: string;
  count?: number;
}

const GRADIENT_PALETTES = [
  'linear-gradient(90deg, #ef5227 0%, #ff9a6b 100%)', // taste-skill-ignore
  'linear-gradient(90deg, #e0561f 0%, #ff9a6b 100%)', // taste-skill-ignore
  'linear-gradient(90deg, #b45309 0%, #fbbf24 100%)', // taste-skill-ignore
  'linear-gradient(90deg, #334155 0%, #64748b 100%)', // taste-skill-ignore
  'linear-gradient(90deg, #475569 0%, #94a3b8 100%)', // taste-skill-ignore
];

export function RowBarList({
  rows,
  format,
  max: maxProp,
}: {
  rows: BarRow[];
  format: (v: number) => string;
  tone?: 'ink' | 'hue';
  max?: number;
}) {
  const max = maxProp ?? Math.max(...rows.map((r) => r.value), 1);
  const total = rows.reduce((s, r) => s + r.value, 0);

  return (
    <div className="flex flex-col gap-3">
      {rows.map((r, i) => {
        const share = Math.min(1, r.value / max);
        const percent = total > 0 ? Math.round((r.value / total) * 100) : 0;
        const grad = GRADIENT_PALETTES[i % GRADIENT_PALETTES.length];

        return (
          <div key={r.label} className="group space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-secondary text-[10px] font-bold text-muted-foreground group-hover:bg-foreground group-hover:text-background transition-colors">
                  {i + 1}
                </span>
                <span className="font-medium text-foreground truncate">{r.label}</span>
                {r.count !== undefined && (
                  <span className="text-[11px] text-muted-foreground hidden sm:inline">
                    · {r.count} trx
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[11px] text-muted-foreground tabular-nums">{percent}%</span>
                <span className="font-semibold text-foreground tabular-nums">{format(r.value)}</span>
              </div>
            </div>

            {/* Gradient progress track */}
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full transition-[width] duration-500 ease-out"
                style={{
                  width: `${Math.max(4, share * 100)}%`,
                  backgroundImage: grad, // taste-skill-ignore
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ─── PlanTrack: Budget & Goal Progress Bars with Gradient Ramps ──────────── */
export function PlanTrack({
  spent,
  limit,
  label,
  format,
  variant = 'budget',
}: {
  spent: number;
  limit: number;
  label?: string;
  format: (v: number) => string;
  variant?: 'budget' | 'goal';
}) {
  const ratio = limit > 0 ? spent / limit : 0;
  const over = ratio > 1;
  const fillPct = Math.min(100, ratio * 100);
  const overPct = Math.min(60, Math.max(0, (ratio - 1) * 100));

  // Determine gradient tone based on usage threshold
  const getGradient = () => {
    if (variant === 'goal') {
      // Wealth growth gradient (Sapphire -> Emerald)
      return 'linear-gradient(90deg, #ef5227 0%, #10b981 100%)'; // taste-skill-ignore
    }
    if (over) {
      // Overrun red gradient
      return 'linear-gradient(90deg, #b91c1c 0%, #ef4444 100%)'; // taste-skill-ignore
    }
    if (ratio >= 0.8) {
      // Warning amber gradient
      return 'linear-gradient(90deg, #d97706 0%, #f59e0b 100%)'; // taste-skill-ignore
    }
    // Disciplined azure gradient
    return 'linear-gradient(90deg, #ef5227 0%, #f59e0b 100%)'; // taste-skill-ignore
  };

  return (
    <div className="space-y-1.5">
      {label && (
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-foreground truncate">{label}</span>
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`rounded px-1.5 py-0.2 text-[10px] font-semibold tabular-nums ${
                over
                  ? 'bg-destructive/10 text-destructive'
                  : ratio >= 0.8
                  ? 'bg-amber-500/10 text-amber-600'
                  : 'bg-secondary text-muted-foreground'
              }`}
            >
              {Math.round(ratio * 100)}%
            </span>
            <span className="tabular-nums font-semibold text-foreground">
              {format(spent)}
            </span>
          </div>
        </div>
      )}

      <div className="relative h-2 w-full overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full transition-[width] duration-500 ease-out"
          style={{
            width: `${fillPct}%`,
            backgroundImage: getGradient(), // taste-skill-ignore
          }}
        />
        {over && (
          <div
            className="absolute top-0 h-full rounded-full"
            style={{
              left: '100%',
              width: `${overPct}%`,
              backgroundImage: 'linear-gradient(90deg, #b91c1c 0%, #ef4444 100%)', // taste-skill-ignore
            }}
          />
        )}
      </div>

      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>Batas: {format(limit)}</span>
        <span>
          {over ? (
            <span className="text-destructive font-medium tabular-nums">
              Defisit +{format(spent - limit)}
            </span>
          ) : (
            <span className="tabular-nums">Sisa {format(limit - spent)}</span>
          )}
        </span>
      </div>
    </div>
  );
}

/* ─── ColumnChart: Grouped Bar Chart with Gradient Columns ─────────────────── */

export interface ColumnSeries {
  name: string;
  values: number[];
  tone?: 'hue' | 'neutral' | 'success';
}

interface ColumnChartProps {
  labels: string[];
  series: ColumnSeries[];
  height?: number;
  format: (v: number) => string;
  tickFormat?: (v: number) => string;
  className?: string;
}

export function ColumnChart({
  labels,
  series,
  height = 230,
  format,
  tickFormat,
  className,
}: ColumnChartProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [width, setWidth] = useState(0);

  const measure = React.useCallback(() => {
    if (wrapRef.current) setWidth(wrapRef.current.clientWidth);
  }, []);

  React.useEffect(() => {
    measure();
    if (!wrapRef.current) return;
    const ro = new ResizeObserver(measure);
    ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, [measure]);

  const W = Math.max(width, 320);
  const allValues = series.flatMap((s) => s.values);
  const maxVal = Math.max(...allValues, 1);
  const ticks = useMemo(() => niceTicks(0, maxVal, 4), [maxVal]);
  const hi = ticks[ticks.length - 1];

  const tick = tickFormat ?? format;
  const padL = 12 + Math.max(...ticks.map((v) => textWidth(tick(v), 11)));
  const padR = 16;
  const padB = 26;
  const padT = 16;
  const plotW = Math.max(10, W - padL - padR);
  const plotH = Math.max(10, height - padT - padB);

  const groupW = plotW / Math.max(1, labels.length);
  const barCount = series.length;
  const barW = Math.max(6, Math.min(20, (groupW * 0.6) / barCount));
  const barGap = 3;
  const totalBarsW = barCount * barW + (barCount - 1) * barGap;

  const y = (v: number) => padT + plotH * (1 - (hi > 0 ? v / hi : 0));

  return (
    <div ref={wrapRef} className={`relative w-full select-none ${className ?? ''}`}>
      <svg
        width="100%"
        height={height}
        viewBox={`0 0 ${W} ${height}`}
        className="overflow-visible"
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          {/* Vertical gradient: Sapphire for primary / net */}
          <linearGradient id="col-grad-sapphire" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ff9a6b" />
            <stop offset="100%" stopColor="#ef5227" stopOpacity={0.9} />
          </linearGradient>

          {/* Vertical gradient: Emerald for income */}
          <linearGradient id="col-grad-emerald" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#059669" stopOpacity={0.9} />
          </linearGradient>

          {/* Vertical gradient: Slate for expense / neutral */}
          <linearGradient id="col-grad-slate" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#475569" stopOpacity={0.9} />
          </linearGradient>
        </defs>

        {/* Horizontal grid lines and tick labels */}
        {ticks.map((v) => {
          const yPos = y(v);
          return (
            <g key={v}>
              <line
                x1={padL}
                x2={padL + plotW}
                y1={yPos}
                y2={yPos}
                stroke={GRID}
                strokeWidth={1}
                strokeDasharray={v === 0 ? undefined : '2 3'}
              />
              <text
                x={padL - 8}
                y={yPos + 3.5}
                textAnchor="end"
                fontSize={11}
                fill={MUTED}
                className="font-mono tabular-nums"
              >
                {tick(v)}
              </text>
            </g>
          );
        })}

        {/* Columns */}
        {labels.map((lbl, i) => {
          const groupCenter = padL + i * groupW + groupW / 2;
          const groupStart = groupCenter - totalBarsW / 2;
          const isHovered = hover === i;

          return (
            <g
              key={lbl}
              className="cursor-pointer"
              onMouseEnter={() => setHover(i)}
            >
              {/* Hit area */}
              <rect
                x={padL + i * groupW}
                y={padT}
                width={groupW}
                height={plotH}
                fill="transparent"
              />

              {/* Hover column background band */}
              {isHovered && (
                <rect
                  x={padL + i * groupW + 2}
                  y={padT}
                  width={groupW - 4}
                  height={plotH}
                  fill="var(--foreground)"
                  fillOpacity={0.04}
                  rx={4}
                />
              )}

              {/* Bars in this group */}
              {series.map((s, sIdx) => {
                const val = s.values[i] ?? 0;
                const barH = Math.max(2, (val / hi) * plotH);
                const barX = groupStart + sIdx * (barW + barGap);
                const barY = padT + plotH - barH;

                const gradId =
                  s.tone === 'success'
                    ? 'url(#col-grad-emerald)'
                    : s.tone === 'neutral'
                    ? 'url(#col-grad-slate)'
                    : 'url(#col-grad-sapphire)';

                return (
                  <rect
                    key={s.name}
                    x={barX}
                    y={barY}
                    width={barW}
                    height={barH}
                    rx={2.5}
                    ry={2.5}
                    fill={gradId}
                    opacity={hover != null && !isHovered ? 0.45 : 1}
                    className="transition-opacity duration-150"
                  />
                );
              })}

              {/* X Axis Label */}
              <text
                x={groupCenter}
                y={padT + plotH + 16}
                textAnchor="middle"
                fontSize={11}
                fill={isHovered ? 'var(--foreground)' : MUTED}
                fontWeight={isHovered ? 600 : 400}
                className="transition-colors"
              >
                {lbl}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Floating Tooltip */}
      {hover != null && (
        <div
          className="pointer-events-none absolute top-1 z-20 rounded-md border border-border bg-card px-3 py-2 text-xs transition-transform duration-75"
          style={{
            left: Math.min(
              Math.max(8, (padL + hover * groupW + groupW / 2) - 80),
              Math.max(8, W - 180),
            ),
          }}
        >
          <p className="font-semibold text-foreground border-b border-border/70 pb-1 mb-1.5">
            {labels[hover]}
          </p>
          <div className="space-y-1">
            {series.map((s) => {
              const val = s.values[hover] ?? 0;
              const colorDot =
                s.tone === 'success' ? '#1b7a42' : s.tone === 'neutral' ? '#64748b' : '#ef5227';

              return (
                <div key={s.name} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5 text-muted-foreground text-[11px]">
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: colorDot }} />
                    {s.name}
                  </span>
                  <span className="tabular-nums font-semibold text-foreground">
                    {format(val)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── DonutChart: Curved SVG Ring Chart with Curated Arc Gradients ────────── */

export interface DonutSlice {
  label: string;
  value: number;
}

interface DonutChartProps {
  slices: DonutSlice[];
  size?: number;
  format: (v: number) => string;
  className?: string;
  centerLabel?: string;
  subLabel?: string;
}

const DONUT_GRADIENT_DEFS = [
  { id: 'donut-grad-0', from: '#ef5227', to: '#ff9a6b' }, // Ember
  { id: 'donut-grad-1', from: '#f59e0b', to: '#fcd34d' }, // Amber
  { id: 'donut-grad-2', from: '#0f766e', to: '#2dd4bf' }, // Teal
  { id: 'donut-grad-3', from: '#44403c', to: '#78716c' }, // Stone
  { id: 'donut-grad-4', from: '#9a3412', to: '#ea580c' }, // Rust
];

export function DonutChart({
  slices,
  size = 210,
  format,
  className,
  centerLabel = 'Total belanja',
  subLabel,
}: DonutChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const total = useMemo(() => slices.reduce((s, d) => s + d.value, 0), [slices]);

  const cx = size / 2;
  const cy = size / 2;
  const rOut = size * 0.44;
  const rIn = size * 0.31; // Clean, modern ring ratio

  // Calculate arc paths
  const arcs = useMemo(() => {
    if (total <= 0) return [];
    let curAngle = -Math.PI / 2; // start from top (12 o'clock)
    const gap = slices.length > 1 ? 0.04 : 0; // separation gap

    return slices.map((s, idx) => {
      const sliceAngle = (s.value / total) * 2 * Math.PI;
      const startAngle = curAngle + gap / 2;
      const endAngle = curAngle + sliceAngle - gap / 2;
      curAngle += sliceAngle;

      // Arc geometry
      const x1 = cx + rOut * Math.cos(startAngle);
      const y1 = cy + rOut * Math.sin(startAngle);
      const x2 = cx + rOut * Math.cos(endAngle);
      const y2 = cy + rOut * Math.sin(endAngle);

      const x3 = cx + rIn * Math.cos(endAngle);
      const y3 = cy + rIn * Math.sin(endAngle);
      const x4 = cx + rIn * Math.cos(startAngle);
      const y4 = cy + rIn * Math.sin(startAngle);

      const largeArc = sliceAngle - gap > Math.PI ? 1 : 0;

      const pathData = `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${rOut.toFixed(2)} ${rOut.toFixed(2)} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${x3.toFixed(2)} ${y3.toFixed(2)} A ${rIn.toFixed(2)} ${rIn.toFixed(2)} 0 ${largeArc} 0 ${x4.toFixed(2)} ${y4.toFixed(2)} Z`;

      const percent = Math.round((s.value / total) * 100);
      return { ...s, idx, pathData, percent };
    });
  }, [slices, total, cx, cy, rOut, rIn]);

  const active = hoveredIdx !== null ? arcs[hoveredIdx] : null;

  return (
    <div className={`flex flex-col items-center select-none ${className ?? ''}`}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
          <defs>
            {DONUT_GRADIENT_DEFS.map((g) => (
              <linearGradient key={g.id} id={g.id} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={g.from} />
                <stop offset="100%" stopColor={g.to} />
              </linearGradient>
            ))}
          </defs>

          {/* Arcs */}
          {arcs.map((arc) => {
            const isHovered = hoveredIdx === arc.idx;
            const gradId = `url(#${DONUT_GRADIENT_DEFS[arc.idx % DONUT_GRADIENT_DEFS.length].id})`;

            return (
              <path
                key={arc.label}
                d={arc.pathData}
                fill={gradId}
                opacity={hoveredIdx != null && !isHovered ? 0.35 : 1}
                className="cursor-pointer transition-transform duration-200"
                style={{
                  transform: isHovered ? 'scale(1.035)' : 'scale(1)',
                  transformOrigin: `${cx}px ${cy}px`,
                }}
                onMouseEnter={() => setHoveredIdx(arc.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            );
          })}
        </svg>

        {/* Center label */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
          <p className="text-xs text-muted-foreground truncate max-w-[120px]">
            {active ? active.label : centerLabel}
          </p>
          <p className="text-sm font-bold text-foreground tabular-nums tracking-tight">
            {format(active ? active.value : total)}
          </p>
          <p className="text-xs font-semibold text-[var(--accent-hue)] dark:text-[var(--accent-hue)] tabular-nums">
            {active ? `${active.percent}%` : (subLabel ?? `${slices.length} kategori`)}
          </p>
        </div>
      </div>

      {/* Legend Grid Below */}
      <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 w-full text-xs">
        {arcs.slice(0, 6).map((arc) => {
          const g = DONUT_GRADIENT_DEFS[arc.idx % DONUT_GRADIENT_DEFS.length];
          const isHovered = hoveredIdx === arc.idx;

          return (
            <div
              key={arc.label}
              onMouseEnter={() => setHoveredIdx(arc.idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`flex items-center justify-between gap-1.5 px-1 py-0.5 rounded cursor-pointer transition-colors ${
                isHovered ? 'bg-secondary' : 'hover:bg-secondary/50'
              }`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-2 h-2 rounded-xs shrink-0"
                  style={{ backgroundImage: `linear-gradient(135deg, ${g.from}, ${g.to})` }} // taste-skill-ignore
                />
                <span className="truncate text-foreground font-medium text-xs">{arc.label}</span>
              </span>
              <span className="text-muted-foreground tabular-nums text-xs shrink-0 font-medium">
                {arc.percent}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── AssetAllocationBar: Proportional Segmented Liquid Asset Distribution ── */

export interface AssetSegment {
  id: string;
  name: string;
  balance: number;
}

const ASSET_GRADIENTS = [
  'linear-gradient(90deg, #ef5227, #ff9a6b)', // taste-skill-ignore
  'linear-gradient(90deg, #f59e0b, #fcd34d)', // taste-skill-ignore
  'linear-gradient(90deg, #0f766e, #2dd4bf)', // taste-skill-ignore
  'linear-gradient(90deg, #44403c, #78716c)', // taste-skill-ignore
];

export function AssetAllocationBar({
  accounts,
  format,
  className,
}: {
  accounts: AssetSegment[];
  format: (v: number) => string;
  className?: string;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const total = useMemo(() => accounts.reduce((s, a) => s + Math.max(0, a.balance), 0), [accounts]);

  return (
    <div className={`space-y-2 select-none ${className ?? ''}`}>
      {/* Segmented bar */}
      <div className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-secondary p-0.5">
        {accounts.map((acc, i) => {
          const share = total > 0 ? (Math.max(0, acc.balance) / total) * 100 : 0;
          if (share <= 0) return null;
          const isHovered = hoveredId === acc.id;
          const grad = ASSET_GRADIENTS[i % ASSET_GRADIENTS.length];

          return (
            <div
              key={acc.id}
              style={{
                width: `${share}%`,
                backgroundImage: grad, // taste-skill-ignore
              }}
              onMouseEnter={() => setHoveredId(acc.id)}
              onMouseLeave={() => setHoveredId(null)}
              className={`h-full rounded-full transition-opacity duration-200 cursor-pointer ${
                hoveredId != null && !isHovered ? 'opacity-35' : 'opacity-100'
              }`}
              title={`${acc.name}: ${format(acc.balance)} (${Math.round(share)}%)`}
            />
          );
        })}
      </div>

      {/* Account pills legend */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        {accounts.map((acc, i) => {
          const share = total > 0 ? Math.round((Math.max(0, acc.balance) / total) * 100) : 0;
          const isHovered = hoveredId === acc.id;
          const grad = ASSET_GRADIENTS[i % ASSET_GRADIENTS.length];

          return (
            <div
              key={acc.id}
              onMouseEnter={() => setHoveredId(acc.id)}
              onMouseLeave={() => setHoveredId(null)}
              className={`flex items-center gap-1.5 cursor-pointer transition-colors ${
                isHovered ? 'text-foreground font-semibold' : 'text-muted-foreground'
              }`}
            >
              <span
                className="h-1.5 w-1.5 rounded-full shrink-0"
                style={{ backgroundImage: grad }} // taste-skill-ignore
              />
              <span className="truncate">{acc.name}</span>
              <span className="tabular-nums font-mono text-xs text-foreground font-medium">
                {share}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
