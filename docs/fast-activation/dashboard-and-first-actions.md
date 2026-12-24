# Dashboard & First-Action Flows — Spec

Prototype behavior for the dashboard components and the flows Get Started launches. Goals/UX rules: [`overview.md`](./overview.md); action selection: [`get-started-aggregation-spec.md`](./get-started-aggregation-spec.md); callouts: [`callouts.md`](./callouts.md).

## Flow overview page (`#flow`)
`src/pages/FlowPage.tsx` — a flowchart of the three stages with step lists and links:
- **KYB — Business Verification**: Fill in business details → Upload business docs → Answer asset questionnaire → Add authorized signer → Add people of interest (Platform Admin is added here; new, links `#kyb`) → Sign agreements → Review & submit.
- **KYC — User Verification**: Sign up via link in email → Answer "goal to achieve" (with bundled feature preview; new, `#kyc-3`) → Fill in personal info → Upload ID → Review info → Invite members (if permission allows; new, `#kyc-9`).
- **Dashboard — Getting Started**: Get Started action 1 → trigger callout / feature flow → action 1 complete → continue with actions 2 & 3.
Items marked `isNew` are the changes this initiative introduces. Stage cards link to the live pages and to their Figma frames (see Design sources in `overview.md`).

## Dashboard (`#`, `src/pages/Dashboard.tsx`)
Get Started card → (all done) For You; Balances; Portfolio; Trade card.
- **For You** (`ForYou.tsx`): the prototype ships **4 placeholder cards** ("Secondary Action 1–4", text "This action is related to user role(s) or BitGo strategy, description length 2-line max."). Cards are dismissible; real content/ordering is pending the role-based logic spec.

## Create wallet (`WalletCreationFlow.tsx`)
3-step modal: **Enter wallet details** (name, asset: BTC / ETH / USDC / SOL) → **Select key custody options** → **Review & confirm**. Default name "My Wallet" if blank. Completion → `markDone('createWallet')`, wallet detail panel opens, snackbar "Wallet created.", then the wallet callout tour ([`callouts.md`](./callouts.md)).

## Deposit (`DepositModal.tsx`)
Tabs **Cash** / **Crypto** (`initialTab`). Cash: pick or add a bank (ACH via Plaid-style "Add ACH", or "Add Wire"); funds "typically arrive within 1–3 business days via ACH". Crypto: choose asset (default BTC), show address + network, copy to clipboard. On success `onDeposited(msg, amount)` → Go Account marked funded, `fundGoAccount` (and legacy `deposit`/`transact`) marked done, snackbar.

## Trade card (`TradeCard.tsx`) / Go Account page (`#trade`)
Buy/Sell with amount → USD equivalent, payment selection (selecting a payment counts as funded and hides the deposit nudge), Deposit button when unfunded. Placing an order → snackbar "Order placed — …" and `markDone('goAccount')` + `markDone('firstTrade')` (on the Go Account page). `highlightVer` pulses the card for 1.6 s when Get Started's "Make first trade" is clicked. `GoAccountPage` hosts the card with tabs (Balances by Asset / Transactions / Orders) and its callouts.

## Walkthrough stepper (currently unused)
`WalkthroughStepper.tsx` and the `WALKTHROUGHS` definitions (`secure-assets`, `trade-earn`, `payments`, 3 steps each) exist but **no page renders them** — nothing passes a `goalKey`. KYC goals (screen 3) do not currently feed a walkthrough. Keep in mind when reading goals that cite the stepper.

## States
Get Started: per-action "Complete" badge; all done → "Setup Complete" + dismiss. Empty states: Balances/Portfolio show sample data. Loading/error: not modeled.

## Files
`src/pages/FlowPage.tsx`, `Dashboard.tsx`, `WalletDetailPage.tsx`, `GoAccountPage.tsx`, `src/flows/WalletCreationFlow.tsx`, `DepositModal.tsx`, `WalkthroughStepper.tsx`, `src/components/GetStarted.tsx`, `ForYou.tsx`, `TradeCard.tsx`, `Balances.tsx`, `Portfolio.tsx`, `PortfolioLineChart.tsx`, `Money.tsx`.
