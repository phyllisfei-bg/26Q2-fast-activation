/** Sample holdings for the Home overview. Totals add up to the $1,056.53 shown in Total Enterprise Value. */
export type WalletType = 'go' | 'custody' | 'self';

export interface Holding { symbol: string; amount: number; usd: number; }
export interface Wallet { id: string; name: string; type: WalletType; role: 'Admin' | 'Viewer'; holdings: Holding[]; }
export type LinkRole = 'Link Viewer' | 'Link Transfer' | 'Link Manager';
export interface LinkAccount { id: string; name: string; role: LinkRole; holdings: Holding[]; subs?: LinkAccount[]; }

const PRICE: Record<string, number> = { BTC: 103214, ETH: 3850, SOL: 168, USDC: 1 };
export const ASSET_META: Record<string, { name: string; color: string }> = {
  BTC: { name: 'Bitcoin', color: '#F7931A' },
  ETH: { name: 'Ethereum', color: '#627EEA' },
  SOL: { name: 'Solana', color: '#9945FF' },
  USDC: { name: 'USD Coin', color: '#2775CA' },
};
const h = (symbol: string, usd: number): Holding => ({ symbol, usd, amount: +(usd / PRICE[symbol]).toFixed(symbol === 'USDC' ? 2 : 6) });

export const TYPE_META: Record<WalletType, { label: string; color: string }> = {
  go: { label: 'Go Account', color: 'var(--brand-500)' },
  custody: { label: 'Custody', color: 'var(--color-gold)' },
  self: { label: 'Self-Custody', color: 'var(--color-success)' },
};

export const WALLETS: Wallet[] = [
  { id: 'w1', name: 'Go Account', type: 'go', role: 'Admin', holdings: [h('BTC', 150), h('USDC', 62.4)] },
  { id: 'w2', name: 'Treasury BTC', type: 'custody', role: 'Admin', holdings: [h('BTC', 380)] },
  { id: 'w3', name: 'Operations ETH', type: 'custody', role: 'Viewer', holdings: [h('ETH', 118.13)] },
  { id: 'w4', name: 'Cold Storage', type: 'self', role: 'Admin', holdings: [h('BTC', 100), h('SOL', 46)] },
];

export const LINK_ACCOUNTS: LinkAccount[] = [
  {
    id: 'l1', name: 'Coinbase Prime', role: 'Link Manager', holdings: [h('BTC', 50)],
    subs: [
      { id: 'l1a', name: 'Trading Desk', role: 'Link Transfer', holdings: [h('ETH', 40)] },
      { id: 'l1b', name: 'Treasury', role: 'Link Viewer', holdings: [h('USDC', 30)] },
    ],
  },
  { id: 'l2', name: 'Kraken', role: 'Link Viewer', holdings: [h('USDC', 50), h('ETH', 30)] },
];

export const sum = (hs: Holding[]) => hs.reduce((s, x) => s + x.usd, 0);
export const linkTotal = (a: LinkAccount): number => sum(a.holdings) + (a.subs ?? []).reduce((s, x) => s + linkTotal(x), 0);
export const linkHoldings = (a: LinkAccount): Holding[] => [...a.holdings, ...(a.subs ?? []).flatMap(linkHoldings)];

export interface AssetRow { symbol: string; amount: number; usd: number; sources: number; }
/** Aggregate holdings by asset; `sources` = number of wallets / accounts holding it. */
export function byAsset(groups: Holding[][]): AssetRow[] {
  const m = new Map<string, AssetRow>();
  groups.forEach(g => {
    const seen = new Set<string>();
    g.forEach(x => {
      const r = m.get(x.symbol) ?? { symbol: x.symbol, amount: 0, usd: 0, sources: 0 };
      r.amount += x.amount; r.usd += x.usd;
      if (!seen.has(x.symbol)) { r.sources++; seen.add(x.symbol); }
      m.set(x.symbol, r);
    });
  });
  return [...m.values()].sort((a, b) => b.usd - a.usd);
}

export const fmtUsd = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const fmtAmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 6 });
export const pct = (n: number, total: number) => (total ? `${((n / total) * 100).toFixed(1)}%` : '0%');
