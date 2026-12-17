import React, { useState } from 'react';
import { PortfolioLineChart } from './PortfolioLineChart';
import { Money } from './Money';
import { WALLETS, LINK_ACCOUNTS, TYPE_META, sum, linkTotal, fmtUsd, pct, type WalletType } from './holdings/holdingsData';
import { useNavVersion } from '../hooks/useNavVersion';
import { setWalletTypeFilter, useWalletTypeFilter } from '../hooks/useWalletTypeFilter';

interface PortfolioProps {
  onOpenDeposit?: (tab: 'cash' | 'crypto') => void;
}

// Sample balances — total matches the end of the line chart's history
const CASH = 0;
const CRYPTO = 1056.53;
const TOTAL = CASH + CRYPTO;

const R = 70, SW = 46, CIRC = 2 * Math.PI * R;

type Mode = 'trend' | 'asset' | 'allocation';
const MODES: { id: Mode; label: string }[] = [
  { id: 'trend', label: 'Trend' },
  { id: 'asset', label: 'Asset' },
  { id: 'allocation', label: 'Allocation' },
];
interface Slice { key: string; label: string; value: number; color: string; deposit?: 'cash' | 'crypto'; }

const typeTotal = (t: WalletType) => sum(WALLETS.filter(w => w.type === t).flatMap(w => w.holdings));
const SLICES: Record<'asset' | 'allocation', Slice[]> = {
  asset: [
    { key: 'cash', label: 'Cash', value: CASH, color: 'var(--brand-500)', deposit: 'cash' },
    { key: 'crypto', label: 'Crypto', value: CRYPTO, color: 'var(--color-gold)', deposit: 'crypto' },
  ],
  // Allocation = wallet type: Go Account + Custody + Self-Custody (+ Link Accounts so the slices add up to the total)
  allocation: [
    ...(['go', 'custody', 'self'] as WalletType[]).map(t => ({ key: t, label: TYPE_META[t].label, value: typeTotal(t), color: TYPE_META[t].color })),
    { key: 'link', label: 'Link Accounts', value: LINK_ACCOUNTS.reduce((s, a) => s + linkTotal(a), 0), color: 'var(--color-text-muted)' },
  ],
};

const ModeToggle: React.FC<{ mode: Mode; onChange: (m: Mode) => void }> = ({ mode, onChange }) => (
  <div className="chart-type-toggle text" role="group" aria-label="Chart view">
    {MODES.map(m => (
      <button key={m.id} className={mode === m.id ? 'active' : ''} aria-pressed={mode === m.id} onClick={() => onChange(m.id)}>{m.label}</button>
    ))}
  </div>
);

const scrollToSection = (label: string) =>
  document.querySelector(`section[aria-label="${label}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

export const Portfolio: React.FC<PortfolioProps> = ({ onOpenDeposit }) => {
  const [mode, setMode] = useState<Mode>('trend');
  const newNav = useNavVersion() === 'new';
  const activeType = useWalletTypeFilter();
  const toggle = <ModeToggle mode={mode} onChange={setMode} />;

  if (mode === 'trend') return <PortfolioLineChart chartToggle={toggle} />;

  const slices = SLICES[mode];
  const sliceTotal = slices.reduce((a, x) => a + x.value, 0);
  let offset = 0;
  const arcs = slices.filter(x => x.value > 0).map(x => {
    const len = (x.value / sliceTotal) * CIRC;
    const arc = { ...x, len, offset };
    offset += len;
    return arc;
  });

  // Allocation slices drive the Wallets list below (New nav only — Current nav has no wallet list)
  const linkable = newNav && mode === 'allocation';
  const onSlice = (key: string) => {
    if (!linkable) return;
    if (key === 'link') { setWalletTypeFilter(null); scrollToSection('Link Accounts'); return; }
    setWalletTypeFilter(activeType === key ? null : (key as WalletType));
    scrollToSection('Wallets');
  };
  const dim = (key: string) => linkable && activeType && activeType !== key;

  return (
    <>
      <div className="pf-top">
        <div className="pf-top-left">
          <div className="portfolio-label">Total Enterprise Value</div>
          <Money value={TOTAL} />
        </div>
        <div className="pf-top-right">{toggle}</div>
      </div>

      <div className="portfolio-body">
        <div className="donut-wrap">
          <svg width="200" height="200" viewBox="0 0 200 200" role="img" aria-label={`Allocation by ${mode === 'asset' ? 'asset' : 'wallet type'}`}>
            <g transform="rotate(-90 100 100)" fill="none" strokeWidth={SW}>
              <circle className="donut-ring-bg" cx="100" cy="100" r={R} stroke="var(--color-level3)" />
              {arcs.map(a => (
                <circle
                  key={a.key} cx="100" cy="100" r={R} stroke={a.color}
                  strokeDasharray={`${a.len} ${CIRC}`} strokeDashoffset={-a.offset}
                  style={{ cursor: linkable ? 'pointer' : undefined, opacity: dim(a.key) ? 0.3 : 1, transition: 'opacity .15s', pointerEvents: linkable ? 'stroke' : undefined }}
                  onClick={() => onSlice(a.key)}
                />
              ))}
            </g>
          </svg>
        </div>

        <div className="value-cards">
          {slices.map(x => {
            const clickable = !!x.deposit || linkable;
            return (
              <div
                key={x.key}
                className="value-card"
                role={clickable ? 'button' : undefined}
                aria-pressed={linkable && x.key !== 'link' ? activeType === x.key : undefined}
                onClick={x.deposit ? () => onOpenDeposit?.(x.deposit!) : () => onSlice(x.key)}
                title={x.deposit ? `Deposit ${x.label}` : linkable ? (x.key === 'link' ? 'Go to Link Accounts' : `Filter wallets by ${x.label}`) : undefined}
                style={{
                  cursor: clickable ? 'pointer' : 'default',
                  opacity: dim(x.key) ? 0.5 : 1,
                  borderColor: linkable && activeType === x.key ? 'var(--brand-500)' : undefined,
                }}
              >
                <div className="value-card-accent" style={{ background: x.color }} />
                <div className="value-card-body">
                  <div className="value-card-label">{x.label}{mode === 'allocation' && <span> · {pct(x.value, sliceTotal)}</span>}</div>
                  <div className="value-card-amount">{fmtUsd(x.value)}</div>
                </div>
                {x.deposit && (
                  <div className="value-card-deposit-hint">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 19 19 12"/></svg>
                    Deposit
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
};
