# Side Nav (Current / New) & Home Holdings — Spec

## Purpose
Prototype a redesigned side navigation alongside the current one, and a richer Home overview of holdings (portfolio chart, wallets, linked accounts).

## Design intent
> **TODO — needs design context.** Not yet documented: why this is designed the
> way it is. Add the brief / Figma link, the problem it solves, alternatives
> considered, and the success metric. See "Open items" in [`docs/README.md`](../README.md#open-items).

## Entry points
Side nav on every page; Home (`/`); `#wallets`, `#link-accounts` (via "View all" on Home) → `src/pages/HoldingsPage.tsx`; `#trade` → `GoAccountPage.tsx`.

## Behavior — togglable side nav
- `useNavVersion` (`src/hooks/useNavVersion.ts`) — shared, persisted (`localStorage: fa-nav-version`) value `'classic' | 'new'`. `NavVersionToggle` is the prototype control (Current / New).
- **Current** — `Sidebar.tsx`. **New** — `SidebarV2.tsx`: leaves Home, Trade, Stake, Go Network, Policies, Whitelist Destinations, KYT Screening, Activity Log, Reports, Mint, DeFi, Borrow, Lend; a **Security** group and **More** menu; leaves can be **pinned/unpinned**; Search (⌘K) and Help at the bottom.
- Parity rules: Security submenu works from every page (incl. Trade); KYT Screening reachable from both navs; profile menu in both navs; org dropdown + official BitGo logo; 14px nav text.

## Behavior — Home holdings (lists in New nav only)
- `Portfolio.tsx` chart modes: **Trend**, **Asset**, **Allocation** (wallet type: Go Account + Custody + Self-Custody + Link Accounts so slices sum to total). Allocation slices drive the Wallets list below.
- `src/components/holdings/WalletsSection`, `LinkAccountsSection` (+ `holdingsData.ts`, `parts.tsx`): compact on Home, `variant="full"` on `HoldingsPage` ("← Home" back link).

## States
- Empty: Assets table "No assets yet — Assets appear here once you deposit."; Link Accounts "No linked accounts" (message differs when search/filters are active).
- Loading / error: not modeled.

## Mocked vs real
Holdings are sample data (`holdingsData.ts`; totals add up to the $1,056.53 shown as Total Enterprise Value). Only the nav version choice persists (localStorage).

## Related
[`../fast-activation/overview.md`](../fast-activation/overview.md) (Home/dashboard) · [`../security/kyt-screening-spec.md`](../security/kyt-screening-spec.md) and [`../security/policies-security-center-spec.md`](../security/policies-security-center-spec.md) (Security menu targets) · [`../ai-chat/AI-chat-spec.md`](../ai-chat/AI-chat-spec.md) (Search nav item)

## Files
`src/components/Sidebar.tsx`, `SidebarV2.tsx`, `NavVersionToggle.tsx`, `src/hooks/useNavVersion.ts`, `src/components/Portfolio.tsx`, `PortfolioLineChart.tsx`, `Money.tsx`, `src/hooks/useWalletTypeFilter.ts` (shared wallet-type filter: set by an Allocation slice click or the Wallets list Type filter), `src/components/holdings/*`, `src/pages/HoldingsPage.tsx`.
