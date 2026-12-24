# Prototype Controls — Role Switcher & Scenarios

Floating, draggable controls that let you demo different customers. They are not product features. (Policy Concept Switcher and Nav Version Toggle are covered in [`../security/policies-security-center-spec.md`](../security/policies-security-center-spec.md) and [`../navigation/side-nav-holdings-spec.md`](../navigation/side-nav-holdings-spec.md).)

## Role Switcher (`src/components/RoleSwitcher.tsx`)
Rendered by `App.tsx` while Get Started has not been dismissed. Drag by the grip; dismiss hides it until refresh (not persisted).

It sets two things that drive the Get Started card ([aggregation spec](./get-started-aggregation-spec.md)):

1. **Roles** (`roles: UserRole[]`, multi-select): Super User or any combination of Org Admin, Enterprise Admin, Wallet Admin, Wallet Spender, Wallet Viewer, Wallet Trader, Video ID User, Auditor (`USER_ROLES`). The first role is the primary role (used e.g. for the callout sequence).
2. **Enterprise state** (`EnterpriseState`): `onboardingType` (`sales-led` / `organic`), `entityType` (`business` / `individual`), `bankAccountAdded`, `walletExists`. The trigger shows tags such as "Sales-led · Business · Bank ✓ · Wallet ✓".

Rules enforced by the switcher: choosing **organic** forces roles to Super User; **sales-led + individual** is corrected (an individual is organic-only).

Default prototype scenario: `super_user`, sales-led, business, no bank account, no wallet → Fund Go Account, Make first trade, Create first wallet.

## Related
[`get-started-aggregation-spec.md`](./get-started-aggregation-spec.md) · [`overview.md`](./overview.md)
