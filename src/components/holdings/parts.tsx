import React from 'react';
import { SearchField } from '../SearchField';
import { ASSET_META, fmtAmt, fmtUsd, pct, type AssetRow } from './holdingsData';

export const AssetIcon: React.FC<{ symbol: string; size?: number }> = ({ symbol, size = 24 }) => (
  <span
    title={ASSET_META[symbol]?.name ?? symbol}
    className="inline-flex items-center justify-center rounded-full text-white font-semibold shrink-0 border-2 border-[var(--color-level1)]"
    style={{ width: size, height: size, background: ASSET_META[symbol]?.color ?? 'var(--color-level4)', fontSize: size * 0.4 }}
  >
    {symbol[0]}
  </span>
);

export const AssetStack: React.FC<{ symbols: string[] }> = ({ symbols }) => (
  <div className="flex items-center -space-x-1.5">
    {symbols.slice(0, 4).map(s => <AssetIcon key={s} symbol={s} size={22} />)}
    {symbols.length > 4 && <span className="text-[12px] text-[var(--color-text-muted)] pl-3">+{symbols.length - 4}</span>}
  </div>
);

export const Segmented: React.FC<{ value: string; options: { id: string; label: string }[]; onChange: (id: string) => void }> = ({ value, options, onChange }) => (
  <div className="inline-flex p-[3px] rounded-full bg-[var(--color-level3)]">
    {options.map(o => (
      <button
        key={o.id}
        onClick={() => onChange(o.id)}
        className={`px-3.5 py-1 rounded-full text-[13px] font-medium border-none cursor-pointer transition-colors ${
          value === o.id ? 'bg-[var(--color-level1)] text-[var(--color-text)] shadow-sm' : 'bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text)]'
        }`}
      >{o.label}</button>
    ))}
  </div>
);

export const SectionHeader: React.FC<{ title: string; total: number; right?: React.ReactNode }> = ({ title, total, right }) => (
  <div className="flex items-end justify-between gap-4 mb-4 flex-wrap">
    <div>
      <h2 className="text-[30px] font-normal text-[var(--color-text)] m-0">{title}</h2>
      <div className="text-[13px] text-[var(--color-text-secondary)] mt-0.5">{fmtUsd(total)} total</div>
    </div>
    <div className="flex items-center gap-3">{right}</div>
  </div>
);

export const ViewAll: React.FC<{ href: string; label: string }> = ({ href, label }) => (
  <a href={href} className="text-[13px] font-medium text-[var(--brand-500)] no-underline hover:underline whitespace-nowrap">{label} →</a>
);

export const Chevron: React.FC<{ open?: boolean }> = ({ open }) => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    style={{ transform: open ? 'rotate(90deg)' : 'none', transition: 'transform .15s' }}><polyline points="9 18 15 12 9 6" /></svg>
);

export const EmptyState: React.FC<{ title: string; desc: string }> = ({ title, desc }) => (
  <div className="flex flex-col items-center text-center py-10 px-6 border border-dashed border-[var(--color-border-strong)] rounded-xl">
    <div className="text-[15px] font-semibold text-[var(--color-text)]">{title}</div>
    <div className="text-[13px] text-[var(--color-text-secondary)] mt-1">{desc}</div>
  </div>
);

/* ── Table chrome — same classes as DestinationsPage / MembersTable ── */
export const TH = 'px-4 py-3 text-left text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-secondary)] bg-[#F5F6F7] border-b border-[var(--color-border)]';
export const TD = 'px-4 h-16 align-middle';

export const DataTable: React.FC<{ head: { label?: string; width?: string; right?: boolean }[]; children: React.ReactNode }> = ({ head, children }) => (
  <div className="rounded-xl border border-[var(--color-border)] holdings-table">
    <table className="w-full table-fixed border-separate border-spacing-0">
      <thead>
        <tr>
          {head.map((h, i) => (
            <th
              key={i}
              style={h.width ? { width: h.width } : undefined}
              className={`${TH}${i === 0 ? ' rounded-tl-[11px]' : ''}${i === head.length - 1 ? ' rounded-tr-[11px]' : ''}${h.right ? ' text-right' : ''}`}
            >{h.label}</th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);

/** Underline tabs (same look as the member/role drawer tabs). */
export const UnderlineTabs: React.FC<{ value: string; options: { id: string; label: string }[]; onChange: (id: string) => void }> = ({ value, options, onChange }) => (
  <div className="flex gap-6 border-b border-[var(--color-border)] mb-1" role="tablist">
    {options.map(o => (
      <button
        key={o.id} role="tab" aria-selected={value === o.id} onClick={() => onChange(o.id)}
        className={`mr-drawer-tab bg-transparent border-0 border-b-2 border-solid font-[inherit]${value === o.id ? ' active' : ''}`}
        style={{ borderBottomColor: value === o.id ? undefined : 'transparent' }}
      >{o.label}</button>
    ))}
  </div>
);

/** Filter chips (left) + search (right) — same row as Members / Destinations. */
export const ListToolbar: React.FC<{ filters?: React.ReactNode; search: string; onSearch: (v: string) => void; placeholder?: string }> = ({ filters, search, onSearch, placeholder = 'Search' }) => (
  <div className="flex items-center justify-between gap-4 h-14">
    <div>{filters}</div>
    <div className="w-[220px] shrink-0"><SearchField value={search} onChange={onSearch} placeholder={placeholder} /></div>
  </div>
);

/** Aggregate-by-asset table shared by wallets and link accounts. */
export const AssetsTable: React.FC<{ rows: AssetRow[]; sourceLabel: string }> = ({ rows, sourceLabel }) => {
  const total = rows.reduce((s, r) => s + r.usd, 0);
  if (!rows.length) return <EmptyState title="No assets yet" desc="Assets appear here once you deposit." />;
  return (
    <DataTable head={[{ label: 'Asset', width: '34%' }, { label: 'Balance' }, { label: 'Value' }, { label: 'Share', width: '12%' }]}>
      {rows.map(r => (
        <tr key={r.symbol} className="tbl-row-hover">
          <td className={TD}>
            <div className="flex items-center gap-3 min-w-0">
              <AssetIcon symbol={r.symbol} size={32} />
              <div className="min-w-0">
                <div className="text-[16px] font-normal text-[var(--color-text)]">{ASSET_META[r.symbol]?.name ?? r.symbol}</div>
                <div className="text-[14px] text-[var(--color-text-secondary)]">{r.symbol} · in {r.sources} {sourceLabel}{r.sources === 1 ? '' : 's'}</div>
              </div>
            </div>
          </td>
          <td className={`${TD} text-[14px] text-[var(--color-text-secondary)]`}>{fmtAmt(r.amount)} {r.symbol}</td>
          <td className={`${TD} text-[16px] font-normal text-[var(--color-text)]`}>{fmtUsd(r.usd)}</td>
          <td className={`${TD} text-[14px] text-[var(--color-text-secondary)]`}>{pct(r.usd, total)}</td>
        </tr>
      ))}
    </DataTable>
  );
};
