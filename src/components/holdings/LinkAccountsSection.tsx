import React, { useState } from 'react';
import { LINK_ACCOUNTS, type LinkRole, linkTotal, linkHoldings, sum, byAsset, fmtUsd, type LinkAccount } from './holdingsData';
import { AssetStack, AssetsTable, SectionHeader, EmptyState, Chevron, DataTable, TD, UnderlineTabs, ListToolbar } from './parts';
import { FilterChips } from '../FilterChips';
import { Badge, Menu, TrashIcon } from '../membersRoles/shared';

const ALL_TYPES = 'All Types';
const ALL_ROLES = 'All Roles';
const TYPES = ['Main Account', 'Sub Account'];
const ROLES: LinkRole[] = ['Link Viewer', 'Link Transfer', 'Link Manager'];

const OVERVIEW_LIMIT = 4;

export const LinkAccountsSection: React.FC<{ variant: 'overview' | 'full' }> = ({ variant }) => {
  const full = variant === 'full';
  const [mode, setMode] = useState<'account' | 'asset'>('account');
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [q, setQ] = useState('');
  const [type, setType] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);

  const total = LINK_ACCOUNTS.reduce((s, a) => s + linkTotal(a), 0);
  const nameOk = (a: LinkAccount) => !q || a.name.toLowerCase().includes(q.toLowerCase());
  const roleOk = (a: LinkAccount) => !role || a.role === role;
  // Sub-account rows that pass the Role filter / search (the account's own totals stay unfiltered)
  const subVisible = (m: LinkAccount, x: LinkAccount) => roleOk(x) && (nameOk(x) || nameOk(m));
  const visibleSubs = (m: LinkAccount) => (m.subs ?? []).filter(x => subVisible(m, x));
  // Sub Account type → flat list of sub accounts; otherwise main accounts (kept if they or a sub account match)
  const filtered: LinkAccount[] = type === 'Sub Account'
    ? LINK_ACCOUNTS.flatMap(m => visibleSubs(m))
    : LINK_ACCOUNTS.filter(m => (nameOk(m) && roleOk(m)) || visibleSubs(m).length > 0);
  const rows = full ? filtered : filtered.slice(0, OVERVIEW_LIMIT);
  const toggle = (id: string) => setOpen(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const assetRows = byAsset(filtered.map(a => linkHoldings(a)));

  const renderRow = (a: LinkAccount, nested = false): React.ReactNode => {
    const flatSub = type === 'Sub Account';
    const sub = nested || flatSub;
    const hasSubs = !!a.subs?.length;
    const expanded = open.has(a.id);
    return (
      <React.Fragment key={a.id}>
        <tr
          className={`tbl-row-hover${hasSubs ? ' cursor-pointer' : ''}${nested ? ' bg-[var(--color-level2)]' : ''}`}
          onClick={hasSubs ? () => toggle(a.id) : undefined}
          aria-expanded={hasSubs ? expanded : undefined}
        >
          <td className={TD}>
            <div className={`flex items-center gap-2 min-w-0 ${nested ? 'pl-8' : ''}`}>
              <span className="w-4 shrink-0 flex justify-center text-[var(--color-text-secondary)]">{hasSubs && <Chevron open={expanded} />}</span>
              <div className="min-w-0">
                <div className="text-[16px] font-normal text-[var(--color-text)] truncate">{a.name}</div>
                <div className="text-[14px] text-[var(--color-text-secondary)] truncate">
                  {sub ? `Sub Account${flatSub ? ' · ' + LINK_ACCOUNTS.find(m => m.subs?.some(x => x.id === a.id))?.name : ''}` : hasSubs ? `Main Account · ${a.subs!.length} sub account${a.subs!.length === 1 ? '' : 's'}` : 'Main Account'}
                </div>
              </div>
            </div>
          </td>
          <td className={TD}><Badge tone="neutral">{a.role}</Badge></td>
          <td className={TD}><AssetStack symbols={[...new Set(linkHoldings(a).map(x => x.symbol))]} /></td>
          <td className={TD}>
            <div className="text-[16px] font-normal text-[var(--color-text)]">{fmtUsd(linkTotal(a))}</div>
            {hasSubs && !sub && <div className="text-[14px] text-[var(--color-text-secondary)]">{fmtUsd(sum(a.holdings))} main</div>}
          </td>
          <td className={`${TD} text-right`} onClick={e => e.stopPropagation()}>
            <Menu variant="kebab" items={[{ label: 'Unlink Account', danger: true, icon: <TrashIcon />, onClick: () => {} }]} />
          </td>
        </tr>
        {hasSubs && expanded && visibleSubs(a).map(s => renderRow(s, true))}
      </React.Fragment>
    );
  };

  return (
    <section className="mb-10" aria-label="Link Accounts">
      {!full && <SectionHeader title="Link Accounts" total={total} right={<Menu variant="actions" items={[{ label: 'Add New', onClick: () => {} }, { label: 'View All', onClick: () => { window.location.hash = 'link-accounts'; } }]} />} />}

      <UnderlineTabs value={mode} onChange={id => setMode(id as 'account' | 'asset')} options={[{ id: 'account', label: 'Accounts' }, { id: 'asset', label: 'Assets' }]} />
      <ListToolbar
        search={q} onSearch={setQ} placeholder="Search"
        filters={
          <FilterChips filters={[
            { label: 'Type', value: type, options: [ALL_TYPES, ...TYPES], onSelect: o => setType(o === ALL_TYPES ? null : o) },
            { label: 'Role', value: role, options: [ALL_ROLES, ...ROLES], onSelect: o => setRole(o === ALL_ROLES ? null : o) },
          ]} />
        }
      />

      {mode === 'asset' ? <AssetsTable rows={assetRows} sourceLabel="account" /> : rows.length === 0 ? (
        <EmptyState title="No linked accounts" desc={q || type || role ? 'Try clearing the search or filters.' : 'Link an exchange or bank account to see it here.'} />
      ) : (
        <>
          <DataTable head={[{ label: 'Account', width: '34%' }, { label: 'Your Role', width: '17%' }, { label: 'Assets', width: '17%' }, { label: 'Total Value', width: '20%' }, { width: '12%' }]}>
            {rows.map(a => renderRow(a))}
          </DataTable>
          {!full && filtered.length > OVERVIEW_LIMIT && (
            <div className="mt-2 text-[12px] text-[var(--color-text-muted)]">Showing {OVERVIEW_LIMIT} of {filtered.length} accounts</div>
          )}
        </>
      )}
    </section>
  );
};
