import React, { useMemo, useState } from 'react';
import { WALLETS, TYPE_META, ASSET_META, sum, byAsset, fmtUsd, fmtAmt, type Wallet, type WalletType } from './holdingsData';
import { AssetIcon, AssetsTable, SectionHeader, EmptyState, Chevron, DataTable, TD, UnderlineTabs, ListToolbar } from './parts';
import { FilterChips } from '../FilterChips';
import { Badge, Menu, TrashIcon, EditIcon } from '../membersRoles/shared';
import { useWalletTypeFilter, setWalletTypeFilter } from '../../hooks/useWalletTypeFilter';

const OVERVIEW_LIMIT = 4;
const SUBTITLE: Record<WalletType, string> = { go: 'Go Account', custody: 'Custody', self: 'Self-Custody' };
const ALL_TYPES = 'All Types';
const ALL_ROLES = 'All Roles';

const TypeBadge: React.FC<{ type: WalletType }> = ({ type }) => (
  <span
    className="absolute -right-1 -bottom-1 w-[16px] h-[16px] rounded-full flex items-center justify-center bg-[var(--color-level1)] border border-[var(--color-border)]"
    style={{ color: TYPE_META[type].color }}
    aria-hidden
  >
    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      {type === 'custody' && <path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z" />}
      {type === 'self' && <polygon points="13 2 4 14 12 14 11 22 20 10 12 10" />}
      {type === 'go' && <><rect x="3" y="6" width="18" height="13" rx="3" /><path d="M16 12.5h2" /></>}
    </svg>
  </span>
);

const IconBtn: React.FC<{ label: string; disabled?: boolean; children: React.ReactNode }> = ({ label, disabled, children }) => (
  <button
    aria-label={label} title={label} disabled={disabled}
    onClick={e => e.stopPropagation()}
    className="w-9 h-9 rounded-full border-none bg-[var(--color-level3)] text-[var(--color-text)] flex items-center justify-center cursor-pointer hover:bg-[var(--color-level4)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
  >{children}</button>
);

const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
);

const WalletRow: React.FC<{ w: Wallet; open: boolean; onToggle: () => void }> = ({ w, open, onToggle }) => {
  const multi = w.holdings.length > 1;
  const one = w.holdings[0];
  const total = sum(w.holdings);
  return (
    <>
      <tr className={`tbl-row-hover${multi ? ' cursor-pointer' : ''}`} onClick={multi ? onToggle : undefined} aria-expanded={multi ? open : undefined}>
        <td className={TD}>
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-4 shrink-0 flex justify-center text-[var(--color-text-secondary)]">{multi && <Chevron open={open} />}</span>
            <span className="relative shrink-0">
              <AssetIcon symbol={one.symbol} size={36} />
              <TypeBadge type={w.type} />
            </span>
            <div className="min-w-0 ml-1">
              <div className="text-[16px] font-normal text-[var(--color-text)] truncate">{w.name}</div>
              <div className="text-[14px] text-[var(--color-text-secondary)] truncate">{SUBTITLE[w.type]}{multi && ` · ${w.holdings.length} assets`}</div>
            </div>
          </div>
        </td>
        <td className={TD}>
          {multi ? (
            <div className="text-[16px] font-normal text-[var(--color-text)]">{fmtUsd(total)} USD</div>
          ) : (
            <>
              <div className="text-[16px] font-normal text-[var(--color-text)] truncate">{fmtAmt(one.amount)} {one.symbol}</div>
              <div className="text-[14px] text-[var(--color-text-secondary)]">{fmtUsd(total)}</div>
            </>
          )}
        </td>
        <td className={TD}><Badge tone="neutral">{w.role}</Badge></td>
        <td className={`${TD} text-right`}>
          <div className="flex items-center justify-end gap-2">
            <IconBtn label="Deposit"><Svg><path d="M12 4v12" /><polyline points="7 11 12 16 17 11" /><line x1="5" y1="20" x2="19" y2="20" /></Svg></IconBtn>
            <IconBtn label="Withdraw" disabled={w.role === 'Viewer'}><Svg><path d="M12 20V8" /><polyline points="7 13 12 8 17 13" /><line x1="5" y1="4" x2="19" y2="4" /></Svg></IconBtn>
            <span onClick={e => e.stopPropagation()}>
              <Menu variant="kebab" items={[
                { label: 'Rename Wallet', icon: <EditIcon />, disabled: w.role === 'Viewer', onClick: () => {} },
                { label: 'Archive Wallet', danger: true, icon: <TrashIcon />, disabled: w.role === 'Viewer', onClick: () => {} },
              ]} />
            </span>
          </div>
        </td>
      </tr>
      {multi && open && w.holdings.map(x => (
        <tr key={x.symbol} className="bg-[var(--color-level2)]">
          <td className="px-4 h-14 align-middle">
            <div className="flex items-center gap-3 pl-[52px]">
              <AssetIcon symbol={x.symbol} size={28} />
              <span className="text-[14px] text-[var(--color-text)]">{ASSET_META[x.symbol]?.name ?? x.symbol}</span>
            </div>
          </td>
          <td className="px-4 h-14 align-middle">
            <div className="text-[14px] text-[var(--color-text)]">{fmtAmt(x.amount)} {x.symbol}</div>
            <div className="text-[14px] text-[var(--color-text-secondary)]">{fmtUsd(x.usd)}</div>
          </td>
          <td /><td />
        </tr>
      ))}
    </>
  );
};

export const WalletsSection: React.FC<{ variant: 'overview' | 'full' }> = ({ variant }) => {
  const full = variant === 'full';
  const [mode, setMode] = useState<'wallet' | 'asset'>('wallet');
  const type = useWalletTypeFilter();
  const [role, setRole] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [openIds, setOpenIds] = useState<string[]>([]);

  const total = sum(WALLETS.flatMap(w => w.holdings));
  const filtered = useMemo(() => WALLETS.filter(w =>
    (!type || w.type === type) && (!role || w.role === role) && (!q || w.name.toLowerCase().includes(q.toLowerCase()))), [type, role, q]);
  const rows = full ? filtered : filtered.slice(0, OVERVIEW_LIMIT);
  const assetRows = byAsset(filtered.map(w => w.holdings));
  const typeByLabel = Object.fromEntries((Object.keys(TYPE_META) as WalletType[]).map(t => [TYPE_META[t].label, t]));

  return (
    <section className="mb-10" aria-label="Wallets">
      {!full && <SectionHeader title="Wallets" total={total} right={<Menu variant="actions" items={[{ label: 'New Custody Wallet', onClick: () => {} }, { label: 'New Self-Custody Wallet', onClick: () => {} }, { label: 'View All', dividerBefore: true, onClick: () => { window.location.hash = 'wallets'; } }]} />} />}

      <UnderlineTabs value={mode} onChange={id => setMode(id as 'wallet' | 'asset')} options={[{ id: 'wallet', label: 'Wallets' }, { id: 'asset', label: 'Assets' }]} />
      <ListToolbar
        search={q} onSearch={setQ} placeholder="Search"
        filters={
          <FilterChips filters={[
            { label: 'Type', value: type ? TYPE_META[type].label : null, options: [ALL_TYPES, ...Object.keys(typeByLabel)], onSelect: o => setWalletTypeFilter(o === ALL_TYPES ? null : typeByLabel[o]) },
            { label: 'Role', value: role, options: [ALL_ROLES, 'Admin', 'Viewer'], onSelect: o => setRole(o === ALL_ROLES ? null : o) },
          ]} />
        }
      />

      {mode === 'asset' ? <AssetsTable rows={assetRows} sourceLabel="wallet" /> : rows.length === 0 ? (
        <EmptyState title="No wallets found" desc={q || type || role ? 'Try clearing the search or filters.' : 'Create a wallet to get started.'} />
      ) : (
        <>
          <DataTable head={[{ label: 'Wallet', width: '36%' }, { label: 'Total Confirmed', width: '22%' }, { label: 'Your Role', width: '17%' }, { width: '25%' }]}>
            {rows.map(w => (
              <WalletRow
                key={w.id} w={w} open={openIds.includes(w.id)}
                onToggle={() => setOpenIds(ids => ids.includes(w.id) ? ids.filter(i => i !== w.id) : [...ids, w.id])}
              />
            ))}
          </DataTable>
          {!full && filtered.length > OVERVIEW_LIMIT && (
            <div className="mt-2 text-[12px] text-[var(--color-text-muted)]">Showing {OVERVIEW_LIMIT} of {filtered.length} wallets</div>
          )}
        </>
      )}
    </section>
  );
};
