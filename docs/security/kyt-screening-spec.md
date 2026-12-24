# KYT Screening Configuration — Spec

## Purpose
Admin configuration surface (Phase 2) for Know-Your-Transaction screening: which provider(s) screen transactions, when screening triggers, and which assets/wallets are exempt. Source spec (external, not in this repo): `26Q3-KYT/KYT-Config-UX-Spec.md` v3.0 + low-fi mock (Jul 2026). Rule from that spec: a blank minimum amount means *screen all amounts*.

## Design intent
> **TODO — needs design context.** Not yet documented: why this is designed the
> way it is. Add the brief / Figma link, the problem it solves, alternatives
> considered, and the success metric. See "Open items" in [`docs/README.md`](../README.md#open-items).

## Entry points
`#screening` → `src/pages/ScreeningConfigPage.tsx`. Reachable from the Security menu in both navs, including from the Trade page.

## Behavior — sections
1. **Connected provider(s)** — multi-provider list with Add.
2. **Global screening triggers** — always-visible form (controls on the right): transaction type (`Withdrawal | Deposit | Both`), thresholds/amounts. Saving prompts a confirmation modal ("Save global screening triggers?").
3. **Screening exceptions** — coverage summary + flat list; two add flows: by asset (currency picker: BTC, ETH, USDC, USDT, SOL, AVAX, MATIC) and "Add exception to specific wallets".

Uses `Topbar` + `Snackbar` like other admin pages; confirmations are non-blocking snackbars except the save-triggers modal.

## States
- Warning banner when nothing is screened: "No wallets are currently being screened." (`screened === 0`).
- Currency picker empty search shows "No results".
- Unsaved trigger changes → confirmation modal before save.
- Loading / error: not modeled.

## Mocked vs real
Providers, triggers and exceptions are local component state; no persistence or real provider connection.

## Related
[`policies-security-center-spec.md`](./policies-security-center-spec.md) · [`whitelist-destinations-spec.md`](./whitelist-destinations-spec.md) (sibling Security pages)

## Files
`src/pages/ScreeningConfigPage.tsx`.
