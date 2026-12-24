---
paths:
  - "src/pages/Dashboard.tsx"
  - "src/pages/WalletDetailPage.tsx"
  - "src/pages/GoAccountPage.tsx"
  - "src/pages/FlowPage.tsx"
  - "src/flows/KYBFlow.tsx"
  - "src/flows/KYCFlow.tsx"
  - "src/flows/WalletCreationFlow.tsx"
  - "src/flows/DepositModal.tsx"
  - "src/flows/WalkthroughStepper.tsx"
  - "src/components/GetStarted.tsx"
  - "src/components/ForYou.tsx"
  - "src/components/TradeCard.tsx"
  - "src/hooks/useGetStarted.ts"
  - "src/components/RoleSwitcher.tsx"
  - "src/styles/kyb.css"
  - "src/styles/kyc.css"
---

# Fast Activation

Goal: get new customers through KYB → KYC → Dashboard and to their first deposit, wallet and trade as fast as possible.

- Surface deposit entry points early; every workflow should create a path to funding
- Role-appropriate priorities; progressive disclosure; callouts educate, never block the UI
- Flow: Get Started action → workflow → callouts on the new surface → all actions done unlocks the full For You set
- KYB/KYC: show progress, allow back-navigation, validate inline, optimistic UI for async steps

Docs: `docs/fast-activation/` — `overview.md` (goals, UX, design sources), `kyb-kyc-flows.md`, `dashboard-and-first-actions.md`, `callouts.md`, `prototype-controls.md`.
Note: `WalkthroughStepper` is built but not rendered; For You cards are placeholders.

Full context: `docs/fast-activation/overview.md`. Action selection logic: `docs/fast-activation/get-started-aggregation-spec.md` (update it when changing role/action rules).
