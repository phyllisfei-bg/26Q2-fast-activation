import React, { useMemo, useState } from 'react';
import { Money } from './Money';

type Range = '1w' | '1m' | '3m' | '1y' | 'all';
const RANGES: { id: Range; label: string; days: number }[] = [
  { id: '1w', label: '1 week', days: 7 },
  { id: '1m', label: '1 month', days: 30 },
  { id: '3m', label: '3 months', days: 90 },
  { id: '1y', label: '1 year', days: 365 },
  { id: 'all', label: 'All', days: 365 },
];

/* Illustrative enterprise-value history (placeholder until real balance history is wired in). */
const END = new Date(2026, 10, 18);
const ANCHORS: [number, number][] = [
  [0, 0], [0.03, 330], [0.05, 430], [0.12, 425], [0.18, 395], [0.24, 440], [0.34, 460], [0.42, 495], [0.5, 480],
  [0.54, 520], [0.58, 620], [0.65, 625], [0.72, 640], [0.74, 625], [0.8, 680], [0.85, 685], [0.9, 640],
  [0.94, 600], [0.965, 470], [0.98, 490], [1, 1056.53],
];
const DAILY: number[] = Array.from({ length: 365 }, (_, i) => {
  const t = i / 364;
  let k = 0;
  while (k < ANCHORS.length - 2 && t > ANCHORS[k + 1][0]) k++;
  const [t0, v0] = ANCHORS[k], [t1, v1] = ANCHORS[k + 1];
  const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
  return v0 + (v1 - v0) * ((1 - Math.cos(Math.PI * u)) / 2);
});

const W = 700, H = 200, Y_TICKS = 6;
const NICE = [50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 25000, 50000, 100000];
const kfmt = (v: number) => (v === 0 ? '$0' : v >= 1000 ? `$${+(v / 1000).toFixed(1)}K` : `$${v}`);
const fmtDay = (d: Date, long: boolean) =>
  d.toLocaleDateString('en-US', long ? { month: 'short', day: 'numeric', year: 'numeric' } : { month: 'short', day: 'numeric' });
const fmtMonth = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
const dateAt = (daysFromEnd: number) => new Date(END.getFullYear(), END.getMonth(), END.getDate() - daysFromEnd);
const usd = (v: number) => Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: 0 });

/** Catmull-Rom → cubic Bézier. */
function smoothPath(pts: [number, number][]) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
  }
  return d;
}

interface Props { chartToggle: React.ReactNode; }

export const PortfolioLineChart: React.FC<Props> = ({ chartToggle }) => {
  const [range, setRange] = useState<Range>('1y');
  const [hover, setHover] = useState<number | null>(null);

  const d = useMemo(() => {
    const days = RANGES.find(r => r.id === range)!.days;
    const vals = DAILY.slice(DAILY.length - days);
    const longRange = days >= 365;
    const max = Math.max(...vals);
    const step = NICE.find(n => n * (Y_TICKS - 1) >= max * 1.3) ?? NICE[NICE.length - 1];
    const top = step * (Y_TICKS - 1);
    const pts: [number, number][] = vals.map((v, i) => [(i / (vals.length - 1)) * W, H - (v / top) * H]);
    const l = smoothPath(pts);
    const ticks = Array.from({ length: Y_TICKS }, (_, i) => kfmt(top - i * step));
    const xs = Array.from({ length: 5 }, (_, i) => {
      const idx = Math.round((i / 4) * (vals.length - 1));
      const dt = dateAt(vals.length - 1 - idx);
      return longRange ? fmtMonth(dt) : fmtDay(dt, false);
    });
    return { vals, pts, line: l, area: `${l} L${W},${H} L0,${H} Z`, ticks, xs };
  }, [range]);

  const idx = hover ?? d.vals.length - 1;
  const value = d.vals[idx];
  const delta = value - d.vals[0];
  const dateLabel = hover == null ? 'Today' : fmtDay(dateAt(d.vals.length - 1 - idx), true);

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    setHover(Math.round(f * (d.vals.length - 1)));
  };

  return (
    <div className="lc">
      <div className="pf-top">
        <div className="pf-top-left">
          <div className="portfolio-label">Total Enterprise Value</div>
          <div className="pf-amount-row">
            <Money value={value} />
            <div className="pf-delta-block">
              <span className="pf-date">{dateLabel}</span>
              <span className={`pf-delta${delta < 0 ? ' neg' : ''}`}>{delta < 0 ? '-' : '+'}${usd(delta)}</span>
            </div>
          </div>
        </div>
        <div className="pf-top-right">
          {chartToggle}
          <span className="pf-updated">Last updated Nov 18, 4:00 PM</span>
        </div>
      </div>

      <div className="lc-plot">
        <div className="lc-yaxis">{d.ticks.map(t => <span key={t}>{t}</span>)}</div>
        <div className="lc-canvas" onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
          <svg className="lc-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Enterprise value over time (illustrative)">
            <defs>
              <linearGradient id="lcFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--brand-500)" stopOpacity="0.32" />
                <stop offset="100%" stopColor="var(--brand-500)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={d.area} fill="url(#lcFill)" />
            <path d={d.line} fill="none" stroke="var(--brand-500)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
          </svg>
          {hover != null && (
            <>
              <span className="lc-cross" style={{ left: `${(d.pts[idx][0] / W) * 100}%` }} />
              <span className="lc-dot" style={{ left: `${(d.pts[idx][0] / W) * 100}%`, top: `${(d.pts[idx][1] / H) * 100}%` }} />
            </>
          )}
        </div>
      </div>
      <div className="lc-xaxis">{d.xs.map((x, i) => <span key={i}>{x}</span>)}</div>

      <div className="lc-filters">
        {RANGES.map(r => (
          <button key={r.id} className={`lc-chip${range === r.id ? ' active' : ''}`} onClick={() => { setRange(r.id); setHover(null); }}>{r.label}</button>
        ))}
      </div>
    </div>
  );
};
