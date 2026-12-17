import React, { useMemo, useRef, useState } from 'react';
import { Topbar } from '../components/Topbar';
import { Snackbar } from '../components/Snackbar';
import type { SnackbarHandle } from '../components/Snackbar';

/* ──────────────────────────────────────────────────────────────────────
   KYT Settings — Phase 2 admin configuration surface.
   Spec: 26Q3-KYT/KYT-Config-UX-Spec.md (v3.0) + low-fi mock (Jul 2026):
     1. Connected providers — multi-provider list + Add
     2. Global screening triggers — always-visible form, controls right
     3. Screening exceptions — coverage + flat list; two add flows
   ────────────────────────────────────────────────────────────────────── */

type TxType = 'withdrawal' | 'deposit' | 'both';

const TX_LABEL: Record<TxType, string> = { withdrawal: 'Withdrawal', deposit: 'Deposit', both: 'Both' };

interface Currency {
  ticker: string;
  name: string;
  color: string;
  bg: string;
}

const CURRENCIES: Currency[] = [
  { ticker: 'BTC',  name: 'Bitcoin',   color: '#F7931A', bg: 'rgba(247,147,26,.14)' },
  { ticker: 'ETH',  name: 'Ethereum',  color: '#627EEA', bg: 'rgba(98,126,234,.14)' },
  { ticker: 'USDC', name: 'USD Coin',  color: '#2775CA', bg: 'rgba(39,117,202,.14)' },
  { ticker: 'USDT', name: 'Tether',    color: '#26A17B', bg: 'rgba(38,161,123,.14)' },
  { ticker: 'SOL',  name: 'Solana',    color: '#9945FF', bg: 'rgba(153,69,255,.14)' },
  { ticker: 'AVAX', name: 'Avalanche', color: '#E84142', bg: 'rgba(232,65,66,.14)' },
  { ticker: 'MATIC', name: 'Polygon',  color: '#8247E5', bg: 'rgba(130,71,229,.14)' },
];

const findCurrency = (t: string) => CURRENCIES.find(c => c.ticker === t) ?? CURRENCIES[0];

const fmtAmount = (v: string) => {
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString() : v;
};

/* Blank amount = screen all amounts (per spec). */
const thresholdLabel = (amount: string, currency: string) =>
  amount.trim() ? `> ${fmtAmount(amount)} ${currency}` : 'All amounts';

/* Compact rule summary, mock style: "Withdrawal · min 12,000 USD" */
const ruleSummary = (r: Rule) =>
  !r.screening
    ? 'Screening off'
    : `${TX_LABEL[r.txType]} · ${r.amount.trim() ? `min ${fmtAmount(r.amount)} ${r.currency}` : 'all amounts'}`;

/* ── data model ────────────────────────────────────────────────────── */

const WALLET_TYPES = ['Go Account', 'Custody', 'Self-Custody', 'BitGo Offline Vault'] as const;
type WalletType = (typeof WALLET_TYPES)[number];

interface Wallet {
  id: string;
  hexId: string;   // BitGo wallet ID, shown truncated in the UI
  name: string;
  type: WalletType;
  assets: string[];
}

const shortId = (hexId: string) => `${hexId.slice(0, 8)}…${hexId.slice(-4)}`;

/* Screening rule shared by global config and exceptions. */
interface Rule {
  screening: boolean;
  txType: TxType;
  amount: string;   // '' = all amounts
  currency: string;
  autoScreenNew?: boolean; // group exceptions only
}

interface ExceptionRow {
  id: string;
  scope: 'group' | 'wallet';
  name: string;       // wallet type name, or wallet name
  walletId?: string;
  rule: Rule;
}

interface GlobalCfg {
  txType: TxType;
  amount: string;   // '' = no minimum
  currency: string;
  autoScreenNew: boolean;
}

const INITIAL_GLOBAL: GlobalCfg = { txType: 'both', amount: '', currency: 'USDC', autoScreenNew: true };

interface Provider {
  name: string;
  desc: string;
  status: 'connected' | 'disconnected';
}

/* Single provider for Phase 2 — multi-provider is later scope. */
const PROVIDERS: Provider[] = [
  { name: 'TRM Labs', desc: 'Screens transactions for sanctions and illicit-activity risk.', status: 'connected' },
];

const ENTERPRISE_WALLETS: Wallet[] = [
  { id: 'w1',  hexId: '64f1c9a2e8b3d47a91c05e12', name: 'Go Account',            type: 'Go Account',         assets: ['USDC'] },
  { id: 'w2',  hexId: '7a3b8e51d2c94f06ab17e934', name: 'Operations Hot Wallet', type: 'Custody',            assets: ['ETH', 'USDC'] },
  { id: 'w3',  hexId: '2e9d4c73f1a8b5209d63c481', name: 'Payroll Distribution',  type: 'Custody',            assets: ['USDC'] },
  { id: 'w4',  hexId: '91b5f2e604a7d83cc2481f57', name: 'Trading Desk',          type: 'Custody',            assets: ['ETH', 'SOL', 'AVAX'] },
  { id: 'w5',  hexId: '5c07a9d3e6b1f4828e59a026', name: 'Settlement Wallet',     type: 'Custody',            assets: ['USDC', 'USDT'] },
  { id: 'w6',  hexId: 'd84e2f1b9c63a705514b8c93', name: 'OTC Desk',              type: 'Custody',            assets: ['BTC', 'ETH'] },
  { id: 'w7',  hexId: '3f6a1d85c2e9b740f0a2d618', name: 'Client Funds Alpha',    type: 'Custody',            assets: ['BTC'] },
  { id: 'w8',  hexId: 'b29c7e40f5d1a86337c6e0b5', name: 'Client Funds Beta',     type: 'Custody',            assets: ['ETH'] },
  { id: 'w9',  hexId: '68d3b1f7a4c2e590862f4da9', name: 'Marketing Treasury',    type: 'Custody',            assets: ['USDC'] },
  { id: 'w10', hexId: 'e51f8c26d9a3b704b9e07153', name: 'Treasury Cold Storage', type: 'BitGo Offline Vault', assets: ['BTC'] },
  { id: 'w11', hexId: '4a9e6d02f8b5c1377d81b264', name: 'Corporate Vault',       type: 'BitGo Offline Vault', assets: ['BTC', 'ETH'] },
  { id: 'w12', hexId: 'c73b0f94e1d6a8525a34f7c0', name: 'Staking Rewards',       type: 'Self-Custody',       assets: ['SOL'] },
  { id: 'w13', hexId: '1d85e3a7b9f0c64248c95e1b', name: 'DeFi Operations',       type: 'Self-Custody',       assets: ['ETH'] },
  { id: 'w14', hexId: 'f0629b4dc8a1e57393d20a86', name: 'Validator Ops',         type: 'Self-Custody',       assets: ['ETH'] },
  { id: 'w15', hexId: '85c4f7e20b9d3a1660b7c3f2', name: 'Gas Station',           type: 'Self-Custody',       assets: ['MATIC'] },
  { id: 'w16', hexId: 'a1e0d6c39f74b285e48a90d7', name: 'Test Sandbox Wallet',   type: 'Self-Custody',       assets: ['SOL'] },
];

const INITIAL_EXCEPTIONS: ExceptionRow[] = [
  { id: 'e1', scope: 'group', name: 'BitGo Offline Vault',
    rule: { screening: true, txType: 'withdrawal', amount: '1', currency: 'BTC', autoScreenNew: true } },
  { id: 'e2', scope: 'wallet', name: 'Trading Desk', walletId: 'w4',
    rule: { screening: true, txType: 'deposit', amount: '5', currency: 'ETH' } },
  { id: 'e3', scope: 'wallet', name: 'Test Sandbox Wallet', walletId: 'w16',
    rule: { screening: false, txType: 'both', amount: '', currency: 'USDC' } },
  { id: 'e4', scope: 'wallet', name: 'Settlement Wallet', walletId: 'w5',
    rule: { screening: true, txType: 'both', amount: '10000', currency: 'USDT' } },
  { id: 'e5', scope: 'wallet', name: 'OTC Desk', walletId: 'w6',
    rule: { screening: true, txType: 'withdrawal', amount: '0.25', currency: 'BTC' } },
  { id: 'e6', scope: 'wallet', name: 'Staking Rewards', walletId: 'w12',
    rule: { screening: false, txType: 'both', amount: '', currency: 'USDC' } },
  { id: 'e7', scope: 'wallet', name: 'Gas Station', walletId: 'w15',
    rule: { screening: true, txType: 'deposit', amount: '', currency: 'MATIC' } },
];

const DEFAULT_RULE: Rule = { screening: true, txType: 'both', amount: '', currency: 'USDC' };

let idSeq = 100;
const nextId = () => `e${idSeq++}`;

/* Which rule governs a wallet: its own exception > its type's exception > global. */
const walletCoverage = (w: Wallet, exceptions: ExceptionRow[]): { kind: 'global' | 'custom' | 'off'; src?: ExceptionRow } => {
  const we = exceptions.find(e => e.scope === 'wallet' && e.walletId === w.id);
  if (we) return we.rule.screening ? { kind: 'custom', src: we } : { kind: 'off', src: we };
  const ge = exceptions.find(e => e.scope === 'group' && e.name === w.type);
  if (ge) return ge.rule.screening ? { kind: 'custom', src: ge } : { kind: 'off', src: ge };
  return { kind: 'global' };
};

/* ── small building blocks ─────────────────────────────────────────── */

const CoinDot: React.FC<{ ticker: string; size?: number }> = ({ ticker, size = 18 }) => {
  const c = findCurrency(ticker);
  return (
    <span
      className="inline-flex items-center justify-center rounded-full font-semibold shrink-0"
      style={{ width: size, height: size, background: c.bg, color: c.color, fontSize: size * 0.42 }}
    >
      {ticker.slice(0, 1)}
    </span>
  );
};

const StatusChip: React.FC<{ tone: 'on' | 'off' | 'connected' | 'disconnected'; children: React.ReactNode }> = ({ tone, children }) => {
  const map = {
    on:           { fg: 'var(--color-success)', bg: 'rgba(74,222,128,.14)' },
    connected:    { fg: 'var(--color-success)', bg: 'rgba(74,222,128,.14)' },
    off:          { fg: 'var(--color-danger)', bg: 'rgba(239,68,68,.12)' },
    disconnected: { fg: 'var(--color-gold)', bg: 'rgba(245,158,11,.14)' },
  }[tone];
  return (
    <span
      className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-xs font-semibold whitespace-nowrap"
      style={{ color: map.fg, background: map.bg }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: map.fg }} />
      {children}
    </span>
  );
};

const Toggle: React.FC<{ on: boolean; onChange: (v: boolean) => void }> = ({ on, onChange }) => (
  <button
    role="switch"
    aria-checked={on}
    onClick={() => onChange(!on)}
    className="relative w-10 h-6 rounded-full transition-colors shrink-0 border-none cursor-pointer"
    style={{ background: on ? 'var(--brand-500)' : 'var(--color-level4)' }}
  >
    <span
      className="absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all"
      style={{ left: on ? 18 : 2 }}
    />
  </button>
);

const Segmented: React.FC<{ value: TxType; onChange: (t: TxType) => void }> = ({ value, onChange }) => (
  <div className="inline-flex p-0.5 rounded-lg bg-[var(--color-level3)] gap-0.5">
    {(['withdrawal', 'deposit', 'both'] as TxType[]).map(t => (
      <button
        key={t}
        onClick={() => onChange(t)}
        className={`h-8 px-3.5 rounded-md text-[13px] font-medium border-none cursor-pointer transition-colors ${
          value === t
            ? 'bg-[var(--color-level1)] text-[var(--color-text)] shadow-sm'
            : 'bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text)]'
        }`}
      >
        {TX_LABEL[t]}
      </button>
    ))}
  </div>
);

/* Searchable currency select. */
const CurrencySelect: React.FC<{ value: string; onChange: (t: string) => void }> = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onClick);
    setTimeout(() => inputRef.current?.focus(), 0);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  const filtered = CURRENCIES.filter(
    c => c.name.toLowerCase().includes(q.toLowerCase()) || c.ticker.toLowerCase().includes(q.toLowerCase())
  );
  const sel = findCurrency(value);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2 h-10 px-3 min-w-[140px] rounded-lg border bg-[var(--color-level1)] cursor-pointer text-sm text-[var(--color-text)]"
        style={{ borderColor: 'var(--color-border-strong)' }}
      >
        <CoinDot ticker={sel.ticker} />
        <span className="font-medium">{sel.ticker}</span>
        <svg className="ml-auto" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && (
        <div
          className="absolute z-20 mt-1 w-64 rounded-xl border bg-[var(--color-level1)] shadow-xl overflow-hidden"
          style={{ borderColor: 'var(--color-border)' }}
        >
          <div className="p-2 border-b" style={{ borderColor: 'var(--color-border)' }}>
            <input
              ref={inputRef}
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="Search name or ticker"
              className="w-full h-9 px-3 rounded-lg bg-[var(--color-level2)] border-none outline-none text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-placeholder)]"
            />
          </div>
          <div className="max-h-56 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-sm text-[var(--color-text-muted)] text-center">No results</div>
            ) : filtered.map(c => (
              <button
                key={c.ticker}
                onClick={() => { onChange(c.ticker); setOpen(false); setQ(''); }}
                className={`flex items-center gap-2.5 w-full px-3 py-2 text-left cursor-pointer border-none bg-transparent hover:bg-[var(--color-level2)] ${c.ticker === value ? 'bg-[var(--color-level2)]' : ''}`}
              >
                <CoinDot ticker={c.ticker} size={22} />
                <span className="text-sm font-medium text-[var(--color-text)]">{c.name}</span>
                <span className="ml-auto text-xs text-[var(--color-text-muted)]">{c.ticker}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ⋯ overflow menu. */
const Kebab: React.FC<{ items: { label: string; danger?: boolean; onClick: () => void }[] }> = ({ items }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  return (
    <div className="relative inline-block" ref={ref}>
      <button
        onClick={() => setOpen(o => !o)}
        aria-label="More options"
        className="w-8 h-8 rounded-full flex items-center justify-center bg-transparent border-none cursor-pointer text-[var(--color-text-muted)] hover:bg-[var(--btn-ghost)] hover:text-[var(--color-text)] transition-colors"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
      </button>
      {open && (
        <div
          className="absolute right-0 top-9 z-20 w-48 rounded-xl border bg-[var(--color-level1)] shadow-xl py-1"
          style={{ borderColor: 'var(--color-border)' }}
        >
          {items.map(it => (
            <button
              key={it.label}
              onClick={() => { setOpen(false); it.onClick(); }}
              className={`block w-full px-3.5 py-2 text-left text-sm cursor-pointer border-none bg-transparent hover:bg-[var(--color-level2)] ${
                it.danger ? 'text-[var(--color-danger)]' : 'text-[var(--color-text)]'
              }`}
            >
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

/* ── Modal shell ───────────────────────────────────────────────────── */
const Modal: React.FC<{ onClose: () => void; children: React.ReactNode; wide?: boolean }> = ({ onClose, children, wide }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'var(--color-backdrop)' }} onClick={onClose}>
    <div
      className={`w-full ${wide ? 'max-w-[520px]' : 'max-w-[420px]'} rounded-2xl border bg-[var(--color-level1)] p-6 shadow-2xl`}
      style={{ borderColor: 'var(--color-border)' }}
      onClick={e => e.stopPropagation()}
    >
      {children}
    </div>
  </div>
);

const MODAL_SUBTITLE = 'Specify wallets that you wish to have their unique screening triggers. This will override the global screening triggers.';

/* Shared rule editor, mock field order:
   Screening toggle → Transaction type → Transaction threshold → (auto-screen, group only, last). */
const RuleFields: React.FC<{
  rule: Rule;
  onChange: (r: Rule) => void;
  showAutoScreen?: boolean; // group exceptions only
}> = ({ rule, onChange, showAutoScreen }) => (
  <div className="space-y-5">
    <div className="flex items-start justify-between gap-4">
      <div>
        <div className="text-sm font-medium text-[var(--color-text)]">Screening</div>
        <div className="text-xs text-[var(--color-text-muted)] mt-0.5">Turn on or off screening for your selected exceptions.</div>
      </div>
      <Toggle on={rule.screening} onChange={v => onChange({ ...rule, screening: v })} />
    </div>

    {rule.screening && (
      <>
        <div>
          <div className="text-sm font-medium text-[var(--color-text)]">Transaction type</div>
          <div className="text-xs text-[var(--color-text-muted)] mt-0.5 mb-2">Choose transaction types that trigger screening.</div>
          <Segmented value={rule.txType} onChange={t => onChange({ ...rule, txType: t })} />
        </div>

        <div>
          <div className="text-sm font-medium text-[var(--color-text)]">Transaction threshold</div>
          <div className="text-xs text-[var(--color-text-muted)] mt-0.5 mb-2">Set the minimum transaction amount that triggers screening. Leave blank to screen all amounts.</div>
          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              value={rule.amount}
              onChange={e => onChange({ ...rule, amount: e.target.value })}
              placeholder="Enter amount"
              className="h-10 flex-1 px-3 rounded-lg border bg-[var(--color-level1)] outline-none text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-placeholder)]"
              style={{ borderColor: 'var(--color-border-strong)' }}
            />
            <CurrencySelect value={rule.currency} onChange={t => onChange({ ...rule, currency: t })} />
          </div>
        </div>

        {showAutoScreen && (
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-[var(--color-text)]">Automatically screen new wallets under this type</div>
              <div className="text-xs text-[var(--color-text-muted)] mt-0.5">Once enabled, screening will be triggered for all newly created wallets under this type.</div>
            </div>
            <Toggle on={!!rule.autoScreenNew} onChange={v => onChange({ ...rule, autoScreenNew: v })} />
          </div>
        )}
      </>
    )}
  </div>
);

/* ── Add / edit wallet-type exception ──────────────────────────────── */
const TypeExceptionModal: React.FC<{
  existing?: ExceptionRow;              // edit mode when set
  exceptions: ExceptionRow[];
  walletCountFor: (t: WalletType) => number;
  onClose: () => void;
  onSave: (type: WalletType, rule: Rule) => void;
}> = ({ existing, exceptions, walletCountFor, onClose, onSave }) => {
  const [type, setType] = useState<WalletType | ''>((existing?.name as WalletType) ?? '');
  const [rule, setRule] = useState<Rule>(existing?.rule ?? { ...DEFAULT_RULE, autoScreenNew: false });
  const [typeOpen, setTypeOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!typeOpen) return;
    const onClick = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setTypeOpen(false); };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [typeOpen]);

  const conflict = type && !existing && exceptions.some(e => e.scope === 'group' && e.name === type);

  return (
    <Modal onClose={onClose} wide>
      <h2 className="text-lg font-semibold text-[var(--color-text)] mb-1">
        {existing ? 'Edit wallet type exception' : 'Add exception to wallet type'}
      </h2>
      <p className="text-xs text-[var(--color-text-muted)] mb-5">{MODAL_SUBTITLE}</p>

      {/* wallet type (single select) */}
      <div className="mb-5">
        <div className="text-sm font-medium text-[var(--color-text)] mb-2">Select wallet type</div>
        <div className="relative" ref={ref}>
          <button
            onClick={() => !existing && setTypeOpen(o => !o)}
            disabled={!!existing}
            className="flex items-center gap-2 h-10 px-3 w-full rounded-lg border bg-[var(--color-level1)] text-sm text-left"
            style={{
              borderColor: 'var(--color-border-strong)',
              cursor: existing ? 'default' : 'pointer',
              opacity: existing ? 0.7 : 1,
              color: type ? 'var(--color-text)' : 'var(--color-text-placeholder)',
            }}
          >
            {type || 'Select'}
            {!existing && <svg className="ml-auto" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>}
          </button>
          {typeOpen && (
            <div className="absolute z-20 mt-1 w-full rounded-xl border bg-[var(--color-level1)] shadow-xl py-1" style={{ borderColor: 'var(--color-border)' }}>
              {WALLET_TYPES.map(t => (
                <button
                  key={t}
                  onClick={() => { setType(t); setTypeOpen(false); }}
                  className={`flex items-center w-full px-3.5 py-2 text-left text-sm cursor-pointer border-none bg-transparent hover:bg-[var(--color-level2)] ${t === type ? 'bg-[var(--color-level2)]' : ''}`}
                >
                  <span className="text-[var(--color-text)] font-medium">{t}</span>
                  <span className="ml-auto text-xs text-[var(--color-text-muted)]">{walletCountFor(t)} wallet{walletCountFor(t) !== 1 ? 's' : ''}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        {conflict && (
          <div className="flex items-start gap-2 mt-2 p-2.5 rounded-lg text-xs" style={{ background: 'rgba(245,158,11,.12)', color: 'var(--color-text)' }}>
            <svg className="text-[var(--color-gold)] shrink-0 mt-px" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
            This type already has an exception. Saving will replace its current settings.
          </div>
        )}
      </div>

      {/* screening rules — divider then flat fields, per mock */}
      <div className="pt-5 mb-6 border-t" style={{ borderColor: 'var(--color-border)' }}>
        <RuleFields rule={rule} onChange={setRule} showAutoScreen />
      </div>

      <div className="flex justify-end gap-2.5">
        <button onClick={onClose} className="h-9 px-5 rounded-full bg-transparent text-[var(--color-text-secondary)] text-sm font-medium cursor-pointer hover:bg-[var(--btn-ghost)]" style={{ border: '1px solid var(--color-border-strong)' }}>Cancel</button>
        <button
          onClick={() => type && onSave(type as WalletType, rule)}
          disabled={!type}
          className="h-9 px-5 rounded-full text-white text-sm font-semibold border-none transition-colors"
          style={{ background: type ? 'var(--brand-500)' : 'var(--color-level4)', cursor: type ? 'pointer' : 'default' }}
        >
          Save
        </button>
      </div>
    </Modal>
  );
};

/* ── Add / edit specific-wallet exception(s) ───────────────────────────
   Mock flow: search dropdown adds wallets to a list; each row has
   "Set Screening Triggers" (→ per-wallet rule screen with back arrow),
   then shows a rule summary + "Update". Save commits all rows. */
const WalletExceptionModal: React.FC<{
  editWallet?: Wallet;                  // update flow: single wallet, straight to rules
  editRule?: Rule;
  wallets: Wallet[];
  exceptions: ExceptionRow[];
  onClose: () => void;
  onSave: (entries: { wallet: Wallet; rule: Rule }[]) => void;
}> = ({ editWallet, editRule, wallets, exceptions, onClose, onSave }) => {
  const [selected, setSelected] = useState<Wallet[]>(editWallet ? [editWallet] : []);
  const [rules, setRules] = useState<Record<string, Rule>>(
    editWallet && editRule ? { [editWallet.id]: editRule } : {}
  );
  const [configuring, setConfiguring] = useState<Wallet | null>(editWallet ?? null);
  const [draftRule, setDraftRule] = useState<Rule>(editRule ?? { ...DEFAULT_RULE });
  const [applyPrompt, setApplyPrompt] = useState<{ rule: Rule; remaining: Wallet[] } | null>(null);
  const [promptDismissed, setPromptDismissed] = useState(false); // "Set individually" chosen — don't ask again
  const [q, setQ] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!searchOpen) return;
    const onClick = (e: MouseEvent) => { if (!searchRef.current?.contains(e.target as Node)) setSearchOpen(false); };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [searchOpen]);

  /* Mutual exclusivity: a wallet already covered by any exception is not selectable. */
  const blockReason = (w: Wallet): string | null => {
    if (editWallet) return null;
    if (selected.some(s => s.id === w.id)) return 'Added';
    const we = exceptions.find(e => e.scope === 'wallet' && e.walletId === w.id);
    if (we) return 'Already has a wallet exception';
    const ge = exceptions.find(e => e.scope === 'group' && e.name === w.type);
    if (ge) return `Covered by ${ge.name} exception`;
    return null;
  };

  const results = wallets.filter(w =>
    w.name.toLowerCase().includes(q.toLowerCase()) || w.hexId.toLowerCase().includes(q.toLowerCase())
  );

  const addWallet = (w: Wallet) => {
    setSelected(sel => [...sel, w]);
    setQ('');
    setSearchOpen(false);
  };

  const removeWallet = (w: Wallet) => {
    setSelected(sel => sel.filter(s => s.id !== w.id));
    setRules(r => { const { [w.id]: _drop, ...rest } = r; return rest; });
  };

  const openRules = (w: Wallet) => {
    setDraftRule(rules[w.id] ?? { ...DEFAULT_RULE });
    setConfiguring(w);
  };

  const saveDraftRule = () => {
    if (!configuring) return;
    if (editWallet) {
      // update flow: single wallet, commit immediately
      onSave([{ wallet: editWallet, rule: draftRule }]);
      return;
    }
    setRules(r => ({ ...r, [configuring.id]: draftRule }));
    // Option C: offer to fan the first configured rule out to the rest
    const remaining = selected.filter(w => w.id !== configuring.id && !rules[w.id]);
    if (remaining.length > 0 && !promptDismissed) {
      setApplyPrompt({ rule: draftRule, remaining });
    }
    setConfiguring(null);
  };

  const applyToRemaining = () => {
    if (!applyPrompt) return;
    setRules(r => {
      const next = { ...r };
      for (const w of applyPrompt.remaining) next[w.id] = applyPrompt.rule;
      return next;
    });
    setApplyPrompt(null);
  };

  const allConfigured = selected.length > 0 && selected.every(w => rules[w.id]);

  /* ── apply-to-remaining prompt (after first wallet's rules are saved) ── */
  if (applyPrompt) {
    return (
      <Modal onClose={onClose} wide>
        <h2 className="text-lg font-semibold text-[var(--color-text)] mb-2">
          Apply these rules to the remaining {applyPrompt.remaining.length} wallet{applyPrompt.remaining.length !== 1 ? 's' : ''}?
        </h2>
        <p className="text-sm text-[var(--color-text-secondary)] mb-1">{ruleSummary(applyPrompt.rule)}</p>
        <p className="text-xs text-[var(--color-text-muted)] mb-5">
          {applyPrompt.remaining.map(w => w.name).join(' · ')}
        </p>
        <div className="flex justify-end gap-2.5">
          <button
            onClick={() => { setPromptDismissed(true); setApplyPrompt(null); }}
            className="h-9 px-5 rounded-full bg-transparent text-[var(--color-text-secondary)] text-sm font-medium cursor-pointer hover:bg-[var(--btn-ghost)]"
            style={{ border: '1px solid var(--color-border-strong)' }}
          >
            Set individually
          </button>
          <button
            onClick={applyToRemaining}
            className="h-9 px-5 rounded-full bg-[var(--brand-500)] text-white text-sm font-semibold border-none cursor-pointer hover:bg-[var(--brand-700)]"
          >
            Apply to all
          </button>
        </div>
      </Modal>
    );
  }

  /* ── per-wallet rule screen ── */
  if (configuring) {
    return (
      <Modal onClose={onClose} wide>
        <div className="flex items-center gap-2.5 mb-4">
          {/* back chevron only in the add flow — the edit/update flow has no list to return to */}
          {!editWallet && (
            <button
              onClick={() => setConfiguring(null)}
              aria-label="Back"
              className="w-8 h-8 rounded-full flex items-center justify-center bg-transparent border-none cursor-pointer text-[var(--color-text-secondary)] hover:bg-[var(--btn-ghost)] shrink-0"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><polyline points="15 18 9 12 15 6" /></svg>
            </button>
          )}
          <div>
            <div className="text-base font-semibold text-[var(--color-text)]">{configuring.name}</div>
            <div className="text-xs text-[var(--color-text-muted)] mt-0.5">Set screening triggers for this wallet.</div>
          </div>
        </div>

        <div className="pt-4 mb-6 border-t" style={{ borderColor: 'var(--color-border)' }}>
          <RuleFields rule={draftRule} onChange={setDraftRule} />
        </div>

        <div className={`flex items-center ${editWallet ? 'justify-end' : 'justify-between'}`}>
          {/* Back only exists in the add flow — edit-from-table has no prior step */}
          {!editWallet && (
            <button
              onClick={() => setConfiguring(null)}
              className="h-9 px-5 rounded-full bg-transparent text-[var(--color-text-secondary)] text-sm font-medium cursor-pointer hover:bg-[var(--btn-ghost)]"
              style={{ border: '1px solid var(--color-border-strong)' }}
            >
              Back
            </button>
          )}
          <div className="flex gap-2.5">
            <button onClick={onClose} className="h-9 px-5 rounded-full bg-transparent text-[var(--color-text-secondary)] text-sm font-medium cursor-pointer hover:bg-[var(--btn-ghost)]" style={{ border: '1px solid var(--color-border-strong)' }}>Cancel</button>
            <button onClick={saveDraftRule} className="h-9 px-5 rounded-full bg-[var(--brand-500)] text-white text-sm font-semibold border-none cursor-pointer hover:bg-[var(--brand-700)]">Save</button>
          </div>
        </div>
      </Modal>
    );
  }

  /* ── selection list screen ── */
  return (
    <Modal onClose={onClose} wide>
      <h2 className="text-lg font-semibold text-[var(--color-text)] mb-1">Add exception to specific wallets</h2>
      <p className="text-xs text-[var(--color-text-muted)] mb-4">{MODAL_SUBTITLE}</p>

      {/* search with dropdown results */}
      <div className="relative mb-4" ref={searchRef}>
        <div className="flex items-center gap-2 h-10 px-3 rounded-full bg-[var(--color-level2)]" style={{ border: '1px solid var(--color-border)' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-muted)] shrink-0"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
          <input
            value={q}
            onChange={e => { setQ(e.target.value); setSearchOpen(true); }}
            onFocus={() => setSearchOpen(true)}
            placeholder="Search by wallet name or ID"
            autoFocus
            className="bg-transparent border-none outline-none text-sm text-[var(--color-text)] flex-1 placeholder:text-[var(--color-text-placeholder)]"
          />
        </div>
        {searchOpen && (
          <div
            className="absolute z-20 mt-1 w-full rounded-xl border bg-[var(--color-level1)] shadow-xl max-h-56 overflow-y-auto py-1"
            style={{ borderColor: 'var(--color-border)' }}
          >
            {results.length === 0 ? (
              <div className="px-3 py-4 text-center text-sm text-[var(--color-text-muted)]">No wallets match</div>
            ) : results.map(w => {
              const blocked = blockReason(w);
              return (
                <button
                  key={w.id}
                  onClick={() => !blocked && addWallet(w)}
                  disabled={!!blocked}
                  title={blocked ?? undefined}
                  className="flex items-center gap-2.5 w-full px-3 py-2 text-left border-none bg-transparent hover:bg-[var(--color-level2)]"
                  style={{ opacity: blocked ? 0.45 : 1, cursor: blocked ? 'not-allowed' : 'pointer' }}
                >
                  <span className="text-sm font-medium text-[var(--color-text)]">{w.name}</span>
                  <span className="text-xs text-[var(--color-text-muted)]" title={w.hexId}>{shortId(w.hexId)}</span>
                  <span className="flex gap-1">{w.assets.map(a => <CoinDot key={a} ticker={a} size={15} />)}</span>
                  <span className="ml-auto text-xs text-[var(--color-text-muted)]">{blocked ?? w.type}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* selected wallets — each row configures its own triggers */}
      {selected.length === 0 ? (
        <div className="py-8 text-center text-sm text-[var(--color-text-muted)] mb-4">None added</div>
      ) : (
        <div className="mb-5">
          {selected.map((w, i) => {
            const r = rules[w.id];
            return (
              <div key={w.id} className={`flex items-center gap-3 py-3 ${i > 0 ? 'border-t' : ''}`} style={{ borderColor: 'var(--color-border)' }}>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-[var(--color-text)] truncate">{w.name}</span>
                    <span className="text-xs text-[var(--color-text-muted)] shrink-0" title={w.hexId}>{shortId(w.hexId)}</span>
                    <span className="flex gap-1 shrink-0">{w.assets.map(a => <CoinDot key={a} ticker={a} size={15} />)}</span>
                  </div>
                  {r && <div className="text-xs text-[var(--color-text-muted)] mt-0.5">{ruleSummary(r)}</div>}
                </div>
                <button
                  onClick={() => openRules(w)}
                  className="text-[13px] font-semibold text-[var(--brand-500)] hover:text-[var(--brand-700)] bg-transparent border-none cursor-pointer shrink-0"
                >
                  {r ? 'Update' : 'Set Screening Triggers'}
                </button>
                <button
                  onClick={() => removeWallet(w)}
                  aria-label={`Remove ${w.name}`}
                  className="w-7 h-7 rounded-full flex items-center justify-center bg-transparent border-none cursor-pointer text-[var(--color-text-muted)] hover:bg-[var(--btn-ghost)] hover:text-[var(--color-text)] shrink-0"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                </button>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex justify-end gap-2.5">
        <button onClick={onClose} className="h-9 px-5 rounded-full bg-transparent text-[var(--color-text-secondary)] text-sm font-medium cursor-pointer hover:bg-[var(--btn-ghost)]" style={{ border: '1px solid var(--color-border-strong)' }}>Cancel</button>
        <button
          onClick={() => onSave(selected.map(w => ({ wallet: w, rule: rules[w.id] })))}
          disabled={!allConfigured}
          title={!allConfigured && selected.length > 0 ? 'Set screening triggers for every wallet first' : undefined}
          className="h-9 px-5 rounded-full text-white text-sm font-semibold border-none transition-colors"
          style={{ background: allConfigured ? 'var(--brand-500)' : 'var(--color-level4)', cursor: allConfigured ? 'pointer' : 'default' }}
        >
          Save
        </button>
      </div>
    </Modal>
  );
};

/* ── main page ─────────────────────────────────────────────────────── */

interface Props {
  isLight: boolean;
  onThemeToggle: () => void;
}

export const ScreeningConfigPage: React.FC<Props> = ({ isLight, onThemeToggle }) => {
  const snackRef = useRef<SnackbarHandle>(null);

  const [saved, setSaved] = useState<GlobalCfg>(INITIAL_GLOBAL);
  const [draft, setDraft] = useState<GlobalCfg>(INITIAL_GLOBAL);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [exceptions, setExceptions] = useState<ExceptionRow[]>(INITIAL_EXCEPTIONS);
  const [showMigration, setShowMigration] = useState(true);
  const [typeModal, setTypeModal] = useState<{ existing?: ExceptionRow } | null>(null);
  const [walletModal, setWalletModal] = useState<{ editWallet?: Wallet; editRule?: Rule } | null>(null);
  const [page, setPage] = useState(0);

  const PAGE_SIZE = 5;
  const pageCount = Math.max(1, Math.ceil(exceptions.length / PAGE_SIZE));
  const curPage = Math.min(page, pageCount - 1);
  const pageRows = exceptions.slice(curPage * PAGE_SIZE, curPage * PAGE_SIZE + PAGE_SIZE);

  const dirty =
    saved.txType !== draft.txType ||
    saved.amount !== draft.amount ||
    saved.currency !== draft.currency ||
    saved.autoScreenNew !== draft.autoScreenNew;

  /* Coverage derived from exceptions over the enterprise wallet set. */
  const coverage = useMemo(() => {
    const per = ENTERPRISE_WALLETS.map(w => walletCoverage(w, exceptions));
    return {
      total: ENTERPRISE_WALLETS.length,
      global: per.filter(c => c.kind === 'global').length,
      custom: per.filter(c => c.kind === 'custom').length,
      off: per.filter(c => c.kind === 'off').length,
    };
  }, [exceptions]);
  const screened = coverage.total - coverage.off;
  const pct = Math.round((screened / coverage.total) * 100);

  const walletCountFor = (t: WalletType) => ENTERPRISE_WALLETS.filter(w => w.type === t).length;

  const commitSave = () => {
    setSaved(draft);
    setConfirmOpen(false);
    snackRef.current?.show('Global screening triggers saved.', false);
  };

  const handleDiscard = () => setDraft(saved);

  const lastPageFor = (len: number) => Math.max(0, Math.ceil(len / PAGE_SIZE) - 1);

  const saveTypeException = (type: WalletType, rule: Rule) => {
    setExceptions(ex => {
      const existing = typeModal?.existing;
      if (existing) return ex.map(e => (e.id === existing.id ? { ...e, name: type, rule } : e));
      const rest = ex.filter(e => !(e.scope === 'group' && e.name === type));
      const next = [...rest, { id: nextId(), scope: 'group' as const, name: type, rule }];
      setPage(lastPageFor(next.length));
      return next;
    });
    setTypeModal(null);
    snackRef.current?.show(`Exception saved for ${type} wallets.`, false);
  };

  const saveWalletExceptions = (entries: { wallet: Wallet; rule: Rule }[]) => {
    setExceptions(ex => {
      const next = [...ex];
      let added = false;
      for (const { wallet, rule } of entries) {
        const row: ExceptionRow = { id: nextId(), scope: 'wallet', name: wallet.name, walletId: wallet.id, rule };
        const i = next.findIndex(e => e.scope === 'wallet' && e.walletId === wallet.id);
        if (i >= 0) next[i] = { ...row, id: next[i].id };
        else { next.push(row); added = true; }
      }
      if (added) setPage(lastPageFor(next.length));
      return next;
    });
    setWalletModal(null);
    snackRef.current?.show(
      entries.length === 1 ? `Exception saved for ${entries[0].wallet.name}.` : `Exceptions saved for ${entries.length} wallets.`,
      false
    );
  };

  const removeException = (row: ExceptionRow) => {
    setExceptions(ex => ex.filter(e => e.id !== row.id));
    snackRef.current?.show(`Exception removed — ${row.name} now uses the global default.`, false);
  };

  const editException = (row: ExceptionRow) => {
    if (row.scope === 'group') {
      setTypeModal({ existing: row });
    } else {
      const w = ENTERPRISE_WALLETS.find(x => x.id === row.walletId);
      if (w) setWalletModal({ editWallet: w, editRule: row.rule });
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[var(--color-level1)]">
      <Topbar isLight={isLight} onThemeToggle={onThemeToggle} />

      {/* px-7 py-7 matches DestinationsPage — keep page padding identical across pages
          so headers and content share the same left edge; content fills the pane */}
      <div className="flex-1 overflow-y-auto px-7 py-7">
        <div>
          {/* Page header */}
          <div className="mb-4">
            <h1 className="text-[22px] font-semibold text-[var(--color-text)]">KYT Settings</h1>
            <p className="text-sm text-[var(--color-text-secondary)] mt-1">
              Configure how transactions are screened.
            </p>
          </div>

          {/* Coverage summary — outlined card, same shell as the Get Started action card */}
          <div className="gs-card" style={{ marginBottom: 24 }}>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-base font-semibold text-[var(--color-text)]">{screened} of {coverage.total}</span>
              <span className="text-sm text-[var(--color-text-secondary)]">wallets being screened</span>
              <div className="ml-auto flex items-center gap-4 flex-wrap text-xs">
                <span className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)]">
                  <span className="w-2 h-2 rounded-full" style={{ background: 'var(--color-text-muted)' }} />
                  {coverage.global} global default
                </span>
                <span className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)]">
                  <span className="w-2 h-2 rounded-full" style={{ background: 'var(--color-gold)' }} />
                  {coverage.custom} custom rule{coverage.custom !== 1 ? 's' : ''}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)]">
                  <span className="w-2 h-2 rounded-full" style={{ background: 'var(--color-danger)' }} />
                  {coverage.off} screening off
                </span>
                <span className="text-xs font-semibold text-[var(--color-text)]">{pct}%</span>
              </div>
            </div>
            <div className="h-1.5 rounded-full mt-2.5 overflow-hidden" style={{ background: 'var(--color-level4)' }}>
              <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: 'var(--color-success)' }} />
            </div>
          </div>

          {/* Migration banner (one-time, dismissible) — only while no exceptions exist,
              since its claim is false once any wallet/type has been overridden */}
          {showMigration && exceptions.length === 0 && (
            <div
              className="flex items-start gap-3 p-4 mb-5 rounded-xl"
              style={{ background: 'var(--brand-a100)', border: '1px solid var(--brand-a200)' }}
            >
              <svg className="text-[var(--brand-500)] shrink-0 mt-0.5" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
              <div className="flex-1 text-sm text-[var(--color-text)]">
                All wallets are now using <strong>global default settings</strong>. Add exceptions below to customise coverage.
              </div>
              <button
                onClick={() => setShowMigration(false)}
                className="text-[var(--color-text-muted)] hover:text-[var(--color-text)] bg-transparent border-none cursor-pointer shrink-0"
                aria-label="Dismiss"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
          )}

          {/* Warning: nothing screened */}
          {screened === 0 && (
            <div className="flex items-center gap-3 p-4 mb-5 rounded-xl" style={{ background: 'rgba(245,158,11,.12)', border: '1px solid rgba(245,158,11,.3)' }}>
              <svg className="text-[var(--color-gold)] shrink-0" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
              <div className="text-sm text-[var(--color-text)]">No wallets are currently being screened.</div>
            </div>
          )}

          {/* ── 1 · Connected provider ──────────────────────────────── */}
          <section className="pt-6 mb-8 border-t" style={{ borderColor: 'var(--color-border)' }}>
            <h2 className="text-base font-semibold text-[var(--color-text)]">Connected provider</h2>
            <p className="text-xs text-[var(--color-text-muted)] mt-0.5 mb-2">The screening provider connected to your enterprise.</p>

            {PROVIDERS.map((p, i) => (
              <div key={p.name} className={`flex items-center gap-3 py-3.5 ${i > 0 ? 'border-t' : ''}`} style={{ borderColor: 'var(--color-border)' }}>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-[var(--color-text)]">{p.name}</div>
                  <div className="text-xs text-[var(--color-text-muted)] mt-0.5">{p.desc}</div>
                </div>
                <StatusChip tone={p.status}>{p.status === 'connected' ? 'Connected' : 'Disconnected'}</StatusChip>
                <Kebab
                  items={
                    p.status === 'connected'
                      ? [
                          { label: 'Rotate API key', onClick: () => snackRef.current?.show(`Key rotation for ${p.name} opens in KYT settings.`, false) },
                          { label: 'View connection details', onClick: () => snackRef.current?.show(`${p.name} — last validated 14 Jul 2026, 09:12.`, false) },
                        ]
                      : [
                          { label: 'Reconnect', onClick: () => snackRef.current?.show(`Reconnect flow for ${p.name} not in prototype.`, false) },
                          { label: 'View connection details', onClick: () => snackRef.current?.show(`${p.name} — connection lost 12 Jul 2026.`, false) },
                        ]
                  }
                />
              </div>
            ))}
          </section>

          {/* ── 2 · Global screening triggers ───────────────────────── */}
          <section className="pt-6 mb-8 border-t" style={{ borderColor: 'var(--color-border)' }}>
            <h2 className="text-base font-semibold text-[var(--color-text)]">Global screening triggers</h2>
            <p className="text-xs text-[var(--color-text-muted)] mt-0.5 mb-2">
              Inherited by all transactions of all wallets by default, unless uniquely specified in the exceptions below.
            </p>

            {/* Transaction type */}
            <div className="flex items-center justify-between gap-4 py-3.5 border-t" style={{ borderColor: 'var(--color-border)' }}>
              <div>
                <div className="text-sm font-medium text-[var(--color-text)]">Transaction type</div>
                <div className="text-xs text-[var(--color-text-muted)] mt-0.5">Choose transaction types that trigger screening.</div>
              </div>
              <Segmented value={draft.txType} onChange={t => setDraft(d => ({ ...d, txType: t }))} />
            </div>

            {/* Transaction threshold */}
            <div className="flex items-center justify-between gap-4 py-3.5 border-t" style={{ borderColor: 'var(--color-border)' }}>
              <div>
                <div className="text-sm font-medium text-[var(--color-text)]">Transaction threshold</div>
                <div className="text-xs text-[var(--color-text-muted)] mt-0.5">Set the minimum transaction amount that triggers screening. Leave blank to screen all amounts.</div>
              </div>
              <div className="flex gap-2 shrink-0">
                <input
                  type="number"
                  min="0"
                  value={draft.amount}
                  onChange={e => setDraft(d => ({ ...d, amount: e.target.value }))}
                  placeholder="Enter amount"
                  className="h-10 w-36 px-3 rounded-lg border bg-[var(--color-level1)] outline-none text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-placeholder)]"
                  style={{ borderColor: 'var(--color-border-strong)' }}
                />
                <CurrencySelect value={draft.currency} onChange={t => setDraft(d => ({ ...d, currency: t }))} />
              </div>
            </div>

            {/* Auto-screen new wallets */}
            <div className="flex items-center justify-between gap-4 py-3.5 border-t" style={{ borderColor: 'var(--color-border)' }}>
              <div>
                <div className="text-sm font-medium text-[var(--color-text)]">Automatically screen transactions on new wallets</div>
                <div className="text-xs text-[var(--color-text-muted)] mt-0.5">Once enabled, screening will be triggered for all transactions on newly created wallets.</div>
              </div>
              <Toggle on={draft.autoScreenNew} onChange={v => setDraft(d => ({ ...d, autoScreenNew: v }))} />
            </div>

            {/* Save / Discard — only on pending change */}
            {dirty && (
              <div className="flex items-center gap-2.5 pt-4 border-t" style={{ borderColor: 'var(--color-border)' }}>
                <button
                  onClick={() => setConfirmOpen(true)}
                  className="h-9 px-5 rounded-full bg-[var(--brand-500)] text-white text-sm font-semibold border-none cursor-pointer hover:bg-[var(--brand-700)] transition-colors"
                >
                  Save
                </button>
                <button
                  onClick={handleDiscard}
                  className="h-9 px-5 rounded-full bg-transparent text-[var(--color-text-secondary)] text-sm font-medium cursor-pointer hover:bg-[var(--btn-ghost)] transition-colors"
                  style={{ border: '1px solid var(--color-border-strong)' }}
                >
                  Discard
                </button>
                <span className="text-xs text-[var(--color-text-muted)] ml-1">You have unsaved changes</span>
              </div>
            )}
          </section>

          {/* ── 3 · Screening exceptions — primary surface ──────────── */}
          <section className="pt-6 border-t" style={{ borderColor: 'var(--color-border)' }}>
            <h2 className="text-base font-semibold text-[var(--color-text)]">Screening exceptions</h2>
            <p className="text-xs text-[var(--color-text-muted)] mt-0.5 mb-4">
              Specify wallets that you wish to have their unique screening triggers. This will override the global screening triggers.
            </p>

            {/* Exceptions list */}
            {exceptions.length === 0 ? (
              <div className="rounded-xl border px-4 py-10 text-center" style={{ borderColor: 'var(--color-border)' }}>
                <div className="text-sm font-medium text-[var(--color-text)]">No exceptions added.</div>
                <div className="text-xs text-[var(--color-text-muted)] mt-1">All wallets are screened using global default settings.</div>
              </div>
            ) : (
              <div className="rounded-xl border" style={{ borderColor: 'var(--color-border)' }}>
                <table className="w-full border-collapse">
                  <thead>
                    <tr>
                      {['Name', 'Screening', 'Tx type', 'Tx threshold', 'Auto-screen new wallets', ''].map((h, i) => (
                        <th
                          key={i}
                          className={`text-left text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)] px-4 py-2.5 bg-[var(--color-level2)] border-b ${i === 0 ? 'rounded-tl-xl' : ''} ${i === 5 ? 'w-14 rounded-tr-xl' : ''}`}
                          style={{ borderColor: 'var(--color-border)' }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.map((e, i) => {
                      const off = !e.rule.screening;
                      return (
                        <tr key={e.id} className={i > 0 ? 'border-t' : ''} style={{ borderColor: 'var(--color-border)' }}>
                          <td className="px-4 py-3.5 align-middle">
                            <div className={`text-sm font-medium ${off ? 'text-[var(--color-text-muted)]' : 'text-[var(--color-text)]'}`}>{e.name}</div>
                            <div className="text-xs text-[var(--color-text-muted)] mt-0.5">
                              {e.scope === 'group' ? (
                                `Wallet type · ${walletCountFor(e.name as WalletType)} wallet${walletCountFor(e.name as WalletType) !== 1 ? 's' : ''}`
                              ) : (
                                <span title={ENTERPRISE_WALLETS.find(w => w.id === e.walletId)?.hexId}>
                                  Wallet · {shortId(ENTERPRISE_WALLETS.find(w => w.id === e.walletId)?.hexId ?? '')}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 align-middle">
                            <StatusChip tone={off ? 'off' : 'on'}>{off ? 'Off' : 'On'}</StatusChip>
                          </td>
                          <td className="px-4 py-3.5 align-middle">
                            <span className={`text-sm ${off ? 'text-[var(--color-text-muted)]' : 'text-[var(--color-text)]'}`}>
                              {off ? '—' : TX_LABEL[e.rule.txType]}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 align-middle">
                            <span className={`text-sm ${off ? 'text-[var(--color-text-muted)]' : 'text-[var(--color-text)]'}`}>
                              {off ? '—' : thresholdLabel(e.rule.amount, e.rule.currency)}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 align-middle">
                            {e.scope === 'group' && !off ? (
                              e.rule.autoScreenNew ? (
                                <span className="inline-flex items-center gap-1.5 text-sm text-[var(--color-text)]">
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--color-success)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                                  On
                                </span>
                              ) : (
                                <span className="text-sm text-[var(--color-text-muted)]">Off</span>
                              )
                            ) : (
                              /* individual wallets: not applicable — new-wallet inheritance only exists at type level */
                              <span className="text-sm text-[var(--color-text-muted)]" title={e.scope === 'wallet' ? 'Applies to wallet types only' : undefined}>—</span>
                            )}
                          </td>
                          <td className="px-2 py-3.5 align-middle text-right">
                            <Kebab
                              items={[
                                { label: 'Edit', onClick: () => editException(e) },
                                { label: 'Remove', danger: true, onClick: () => removeException(e) },
                              ]}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* Pagination — 5 rows per page */}
                {pageCount > 1 && (
                  <div className="flex items-center justify-between px-4 py-2.5 border-t" style={{ borderColor: 'var(--color-border)' }}>
                    <span className="text-xs text-[var(--color-text-muted)]">
                      Showing {curPage * PAGE_SIZE + 1}–{Math.min((curPage + 1) * PAGE_SIZE, exceptions.length)} of {exceptions.length}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setPage(Math.max(0, curPage - 1))}
                        disabled={curPage === 0}
                        aria-label="Previous page"
                        className="w-7 h-7 rounded-full flex items-center justify-center bg-transparent border-none text-[var(--color-text-secondary)] hover:bg-[var(--btn-ghost)] transition-colors"
                        style={{ cursor: curPage === 0 ? 'default' : 'pointer', opacity: curPage === 0 ? 0.4 : 1 }}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><polyline points="15 18 9 12 15 6" /></svg>
                      </button>
                      {Array.from({ length: pageCount }, (_, i) => (
                        <button
                          key={i}
                          onClick={() => setPage(i)}
                          className="w-7 h-7 rounded-full text-xs font-medium border-none cursor-pointer transition-colors"
                          style={
                            i === curPage
                              ? { background: 'var(--brand-a100)', color: 'var(--brand-500)' }
                              : { background: 'transparent', color: 'var(--color-text-secondary)' }
                          }
                        >
                          {i + 1}
                        </button>
                      ))}
                      <button
                        onClick={() => setPage(Math.min(pageCount - 1, curPage + 1))}
                        disabled={curPage === pageCount - 1}
                        aria-label="Next page"
                        className="w-7 h-7 rounded-full flex items-center justify-center bg-transparent border-none text-[var(--color-text-secondary)] hover:bg-[var(--btn-ghost)] transition-colors"
                        style={{ cursor: curPage === pageCount - 1 ? 'default' : 'pointer', opacity: curPage === pageCount - 1 ? 0.4 : 1 }}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><polyline points="9 18 15 12 9 6" /></svg>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* entry points — below the table */}
            <div className="flex items-center gap-5 mt-4">
              <button
                onClick={() => setTypeModal({})}
                className="text-[13px] font-semibold text-[var(--brand-500)] hover:text-[var(--brand-700)] bg-transparent border-none cursor-pointer p-0"
              >
                + Add a wallet type
              </button>
              <button
                onClick={() => setWalletModal({})}
                className="text-[13px] font-semibold text-[var(--brand-500)] hover:text-[var(--brand-700)] bg-transparent border-none cursor-pointer p-0"
              >
                + Add a specific wallet
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Global save confirmation */}
      {confirmOpen && (
        <Modal onClose={() => setConfirmOpen(false)}>
          <h2 className="text-lg font-semibold text-[var(--color-text)] mb-2">Save global screening triggers?</h2>
          <p className="text-sm text-[var(--color-text-secondary)] mb-5">
            These settings will apply to <strong className="text-[var(--color-text)]">{coverage.global} wallet{coverage.global !== 1 ? 's' : ''}</strong> on global default.
            {coverage.total - coverage.global > 0 && (
              <> <strong className="text-[var(--color-text)]">{coverage.total - coverage.global} wallet{coverage.total - coverage.global !== 1 ? 's' : ''}</strong> with exceptions are unaffected.</>
            )}
          </p>
          <div className="flex justify-end gap-2.5">
            <button onClick={() => setConfirmOpen(false)} className="h-9 px-5 rounded-full bg-transparent text-[var(--color-text-secondary)] text-sm font-medium cursor-pointer hover:bg-[var(--btn-ghost)]" style={{ border: '1px solid var(--color-border-strong)' }}>Cancel</button>
            <button onClick={commitSave} className="h-9 px-5 rounded-full bg-[var(--brand-500)] text-white text-sm font-semibold border-none cursor-pointer hover:bg-[var(--brand-700)]">Save</button>
          </div>
        </Modal>
      )}

      {/* Add / edit wallet-type exception */}
      {typeModal && (
        <TypeExceptionModal
          existing={typeModal.existing}
          exceptions={exceptions}
          walletCountFor={walletCountFor}
          onClose={() => setTypeModal(null)}
          onSave={saveTypeException}
        />
      )}

      {/* Add / edit specific-wallet exception(s) */}
      {walletModal && (
        <WalletExceptionModal
          editWallet={walletModal.editWallet}
          editRule={walletModal.editRule}
          wallets={ENTERPRISE_WALLETS}
          exceptions={exceptions}
          onClose={() => setWalletModal(null)}
          onSave={saveWalletExceptions}
        />
      )}

      <Snackbar ref={snackRef} />
    </div>
  );
};
