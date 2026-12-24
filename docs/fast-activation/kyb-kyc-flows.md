# KYB & KYC Flows — Spec

## Purpose
Entity-level (KYB) and individual (KYC) verification, ahead of the dashboard. Principles (progress, back-navigation, inline validation, optimistic async UI) are in [`overview.md`](./overview.md); this file records what the prototype actually does.

## Entry points
`#kyb` → `src/flows/KYBFlow.tsx` (+ `src/styles/kyb.css`). `#kyc` → `src/flows/KYCFlow.tsx` (+ `src/styles/kyc.css`). `#kyc-N` deep-links to a screen (valid: 1, 3, 6, 7, 9, 5 — **not** `3b`). The [Flow overview](./dashboard-and-first-actions.md#flow-overview-page-flow) links to both.

## KYB — Business verification (8 steps)
Sidebar lists 8 steps; only **5–7 are interactive** in the prototype.

| # | Step | Prototype behavior |
|---|---|---|
| 1 | Business Details | Listed as already completed ("Step 1 is already completed." toast) |
| 2 | Business Documents | Same |
| 3 | Asset Questionnaire | Same |
| 4 | Authorized Signer | Same |
| 5 | People of Interest Information | Add / remove people (toasts "added successfully" / "Person removed."); required fields validated ("Please fill in all required fields.") |
| 6 | Platform Administrator | **Minimum 3 administrators** (`PA_MIN = 3`); each needs first name, last name, email and an **Identity Verification method**: "I will help verify" or "Person verifies on their own". Removing below 3 is blocked ("A minimum of 3 administrators is required.") |
| 7 | Agreements | Placeholder: agreements "will appear here for review and digital signature" |
| 8 | Review & Submit | Listed; not navigable ("Coming soon!") |

- Progress bar: 62% (step 5) → 75% → 88% → 100% (step 8).
- Navigation guards: earlier steps → "already completed"; skipping ahead → "Please complete the current step first."; non-interactive steps → "Coming soon!".
- Log out button shows a toast only.

## KYC — Individual verification (screens)
| Screen | Title | Notes |
|---|---|---|
| 1 | Create Your Account | Entry; continue → 3 |
| 3 | What do you hope to achieve with BitGo? (Your Goals) | "Step 1 of 6"; multi-select goals; hover overlay previews each goal's feature; progress 17% |
| 3b | What do you value most? | "Step 2 of 6"; follow-up to goals |
| 6 | Personal Information | "Step 3 of 6" |
| 7 | Upload Photo ID | "Step 4 of 6" |
| 9 | Invite Your Team | "Step 5"; email rows to invite members (needs permission, e.g. Platform Admin / Org Admin); **Skip** allowed; empty rows skip silently, filled rows toast "Invitations sent to N member(s)!" |
| 5 | Get the BitGo Mobile App | Final screen; completing toasts "Welcome to BitGo! Setting up your dashboard…" then clears the hash → **Dashboard** |

- Order: 1 → 3 → 3b → 6 → 7 → 9 → 5; every screen except the first has **Back**.
- The goals chosen are the "goal setting" that Fast Activation uses to personalize the experience (see `WALKTHROUGHS` in `src/types/index.ts`, currently not rendered — see the dashboard doc).
- Role list in the KYC invite UI: Organization Admin, Enterprise Admin, Wallet Admin, Wallet Spender, Wallet Viewer, Trader, Auditor, Video ID User.

## States
Validation errors are toasts, not inline messages (differs from the inline-validation principle in `overview.md`). Loading/async verification is not simulated.

## Mocked vs real
No backend. Steps 1–4 and 8 of KYB are non-interactive; ID upload and personal info don't persist.

## Related
[`overview.md`](./overview.md) · [`dashboard-and-first-actions.md`](./dashboard-and-first-actions.md) · [`get-started-aggregation-spec.md`](./get-started-aggregation-spec.md) (`completeKYB` / `completeKYC` actions for organic users)

## Files
`src/flows/KYBFlow.tsx`, `src/flows/KYCFlow.tsx`, `src/styles/kyb.css`, `src/styles/kyc.css`, `src/components/InviteRow.tsx`.
