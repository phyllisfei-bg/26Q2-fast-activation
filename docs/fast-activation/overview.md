# Fast Activation — Overview

Project context, goals and UX rules for the Fast Activation (FA) prototype. Repo-wide conventions live in the root `CLAUDE.md`.

## Design intent
> **TODO — needs design context.** Not yet documented: why this is designed the
> way it is. Add the brief / Figma link, the problem it solves, alternatives
> considered, and the success metric. See "Open items" in [`docs/README.md`](../README.md#open-items).

## Project context

Fast Activation (FA) gets businesses and their users through compliance verification and into their first meaningful platform actions as quickly as possible. Three sequential stages:
1. **KYB** — entity-level compliance (business verification)
2. **KYC** — individual user verification + goal setting
3. **Dashboard** — role-based getting-started experience with priority actions

## Project goal

- **Bring more users in as early as possible** — reduce friction in the onboarding funnel so users reach the platform faster
- **Encourage first deposit as soon as we can** — surface deposit entry points early and prominently; every workflow should create a natural path to funding
- **Help users complete first-class actions more easily** — wallet creation, trading, and policy setup should feel guided and achievable, not intimidating
- **Educate users about our products** — use callouts, For You recommendations, and contextual nudges to help users discover features relevant to their goals

## Design goals

- **Reduce time-to-value** — get users to their first meaningful action (wallet creation, trading, staking) as fast as possible after signup
- **Role-appropriate experience** — surface the right priorities per user type from day one; avoid overwhelming new users with everything at once
- **Progressive disclosure** — show complexity only when needed (e.g. walkthrough stepper reveals steps in-context; callouts reveal guidance in-context on each new surface)
- **Trust through clarity** — compliance flows (KYB/KYC) should feel structured and credible, not bureaucratic; every step has clear purpose
- **Consistency with BitGo platform** — uses Kintsugi design system tokens; dark/light mode parity throughout

## UX considerations

### General (see root CLAUDE.md for repo-wide rules)
- All flows support light and dark mode via CSS tokens — never hardcode colors, always use `var(--token)`
- Destructive or irreversible actions use confirmation patterns or animations that signal finality
- Empty states, loading states, and error states should always be handled — no raw spinners or blank panels

### Dashboard — Getting Started → Callouts → For You progression

The dashboard has a linear progression: action completion unlocks callouts, and completing all actions unlocks the full set of For You cards.

**Get Started actions** (`src/hooks/useGetStarted.ts`, `src/types/index.ts`):

Actions are role-based — the action set is computed from the user's assigned role(s) and enterprise state. See [`get-started-aggregation-spec.md`](./get-started-aggregation-spec.md) for the full aggregation algorithm.

The sample below reflects the **sales-led super user (Platform Admin)** scenario — the fixed 3-action set used in the prototype:

| Action ID | Action | Completes when |
|---|---|---|
| `fundGoAccount` | Fund Go Account | Deposit confirmed → `markDone('fundGoAccount')` |
| `firstTrade` | Make First Trade | User completes a trade in `TradeCard` → `markDone('firstTrade')` |
| `createWallet` | Create First Wallet | `WalletCreationFlow` completes → `markDone('createWallet')` |

**Get Started completed state:**
- Each completed action: "Start" button replaced by a "Complete" badge with a checkmark; card remains visible in place
- When `allDone === true`: card title changes to "Setup Complete", subtitle reads "All essentials are active — your enterprise is ready to go.", and a dismiss (×) button appears in the header

**Callout triggers — two scenarios:**

1. **Initiated from Get Started** — user clicks an action CTA, completes the workflow, and lands on a new surface (e.g. wallet detail page). Callouts fire contextually to educate them about what they can do next on that surface.
   - Example: `createWallet` → `WalletCreationFlow` completes → wallet detail panel opens + snackbar "Wallet created." → user dismisses snackbar → `walletCalloutReady = true` → 3-step callout tour starts on the wallet detail page (Deposit → Invite → Policies)

2. **First visit to a new page** — when a user lands on a feature page for the first time, callouts appear to explain the key functions available, even outside of a Get Started flow.

**Callout behaviour:**
- Anchored to specific UI elements (portal-rendered, float over the UI)
- Each callout is dismissed individually
- Sequence is linear — next callout appears after the current one is dismissed
- Never block the underlying UI; user can always interact around them

**For You section** (`src/pages/Dashboard.tsx`):
- `<ForYou />` is hidden until `allDone === true` (all Get Started actions complete)
- Once visible, shows the full card set — cards are horizontally scrollable and dismissible individually
- Card content and ordering are calculated based on the user's role(s) and BitGo product interest — detailed logic spec coming soon
- Once all actions are done, Get Started collapses and For You takes its place

**Snackbar** is used throughout for non-blocking confirmations — wallet created, order placed, deposit confirmed, policies published. Never blocking modals.

### KYB / KYC flows
- Multi-step flows show progress and allow back-navigation; users should never feel stuck
- Form fields validate inline where possible; submission errors appear inline, not as page-level alerts
- Verification steps that require async processing show optimistic UI first

## FA file map

| Path | What it is |
|---|---|
| `src/pages/Dashboard.tsx` | Main dashboard (Get Started, ForYou, Balances, Portfolio) |
| `src/pages/WalletDetailPage.tsx` | Wallet detail view (slide-in panel) |
| `src/pages/GoAccountPage.tsx` | Trade / Go Account page (`#trade`) with callouts |
| `src/pages/FlowPage.tsx` | Flowchart overview linking all stages |
| `src/flows/KYBFlow.tsx` | Business / entity verification (8 steps, 5–7 interactive) — see `kyb-kyc-flows.md` |
| `src/flows/KYCFlow.tsx` | Individual user verification (7 screens) — see `kyb-kyc-flows.md` |
| `src/flows/WalletCreationFlow.tsx` | Create wallet modal |
| `src/flows/DepositModal.tsx` | Deposit flow (cash + crypto tabs) |
| `src/flows/WalkthroughStepper.tsx` | In-context walkthrough stepper (built, **not currently rendered**) |
| `src/components/GetStarted.tsx` | Onboarding action list |
| `src/components/ForYou.tsx` | Horizontal-scroll recommendation cards (placeholder content) |
| `src/components/Balances.tsx` | Balance summary |
| `src/components/Portfolio.tsx` | Portfolio chart |
| `src/components/TradeCard.tsx` | Trade / Go Account panel |
| `src/hooks/useGetStarted.ts` | Get Started action state |
| `get-started-aggregation-spec.md` (this folder) | Role-based action selection algorithm — canonical spec for task selection |

## Design sources

| Source | Used for |
|---|---|
| Figma — *Onboarding-2026* (`figma.com/design/k0vZ1dbnAxGZwlOF4qckoB`) | KYB / KYC frames linked from the Flow overview page |
| Figma — *Fast-Activation* (`figma.com/design/fmcUJ0h2jBIdUZuQn29GWI`) | Dashboard / Getting Started frames linked from the Flow overview page |

(Both are linked in `src/pages/FlowPage.tsx`; open that page for the exact frame links.)

## Detail docs

- [`kyb-kyc-flows.md`](./kyb-kyc-flows.md) — KYB steps, KYC screens and deep links
- [`dashboard-and-first-actions.md`](./dashboard-and-first-actions.md) — Flow page, For You, wallet creation, deposit, trade card, walkthrough stepper status
- [`callouts.md`](./callouts.md) — callout catalog and per-role sequences
- [`prototype-controls.md`](./prototype-controls.md) — Role Switcher and demo scenarios
- [`get-started-aggregation-spec.md`](./get-started-aggregation-spec.md) — role-based action selection

## Related

- Callouts and Get Started nudges point at surfaces documented elsewhere: Policies ([`../security/policies-security-center-spec.md`](../security/policies-security-center-spec.md)), Members & Roles ([`../admin/members-roles-spec.md`](../admin/members-roles-spec.md)), Trade/Go Account and Home holdings ([`../navigation/side-nav-holdings-spec.md`](../navigation/side-nav-holdings-spec.md)).
- The AI assistant can launch FA actions (fund Go Account, create wallet) — see [`../ai-chat/AI-chat-spec.md`](../ai-chat/AI-chat-spec.md).

