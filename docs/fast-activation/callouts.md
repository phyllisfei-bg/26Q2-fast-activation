# Callouts — Spec

## Purpose
Anchored, individually dismissible tips that explain what a surface offers after a user lands on it (from a Get Started action or a first visit). Behavior rules (portal-rendered, linear, never block the UI) are in [`overview.md`](./overview.md); this file lists the actual callouts.

## Catalog (`CALLOUT_CONFIGS`, `src/types/index.ts`)
| ID | Anchor | Title | Type | CTAs |
|---|---|---|---|---|
| `deposit` | deposit button | Fund your wallet | workflow | Deposit Now / Learn More |
| `invite` | avatar | Invite your team | workflow | Invite Members / Learn More |
| `policies` | wallet name | Secured by default policies | workflow | Configure Policies / Learn More |
| `staking` | wallet name | Earn yield on this wallet | info | Explore Staking |
| `explore` | deposit button | Your wallet is ready | info | Got it |
| `ga_whatsGoAccount` | icon | What's Go Account? ("BitGo's off-exchange settlement layer") | info | Got it |
| `ga_invite` | avatar | View members here | workflow | View / Learn More |
| `ga_policies` | wallet name | Secured by 2 default policies | workflow | View Policies / Learn More |

`workflow` callouts have a primary action that continues into a flow; `info` callouts only educate.

## Sequences
- **Wallet detail page** (`WalletDetailPage`, after `createWallet` completes → snackbar dismissed → `walletCalloutReady`): sequence comes from the user's role (`ROLE_CALLOUT_SEQUENCE`):

| Role | Sequence |
|---|---|
| super_user | deposit → invite → policies |
| org_admin, ent_admin | invite → policies |
| wallet_admin | policies → invite |
| wallet_spender, wallet_trader | deposit → staking |
| wallet_viewer, video_id_user | explore |

- **Go Account / Trade page** (`GoAccountPage`, `explorePortfolio`): `ga_whatsGoAccount` → `ga_policies` → `ga_invite`.
- Primary CTAs on invite/policies callouts call `onCalloutInvite` / `onCalloutPolicies`.
- Between callouts there is a 300 ms delay; dismissing the last ends the tour.

## Related
[`overview.md`](./overview.md) · [`get-started-aggregation-spec.md`](./get-started-aggregation-spec.md) (each action lists its callout order) · [`../security/policies-security-center-spec.md`](../security/policies-security-center-spec.md) · [`../admin/members-roles-spec.md`](../admin/members-roles-spec.md)

## Files
`src/types/index.ts` (`CALLOUT_CONFIGS`, `ROLE_CALLOUT_SEQUENCE`), `src/pages/WalletDetailPage.tsx`, `src/pages/GoAccountPage.tsx`.
