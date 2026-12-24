---
paths:
  - "src/pages/PoliciesPage.tsx"
  - "src/pages/SecurityCenterPage.tsx"
  - "src/pages/DestinationsPage.tsx"
  - "src/pages/ScreeningConfigPage.tsx"
  - "src/components/policies/**"
  - "src/flows/Policy*"
---

# Security (Policies, Security Center, Whitelist, KYT)

Specs in `docs/security/` — update the matching spec with the change:
- `policies-security-center-spec.md` (Policies page, Security Center tabs, policy menu/status rules)
- `whitelist-destinations-spec.md` (consolidation UX)
- `kyt-screening-spec.md`

Shared chrome: tables, badges, kebab `Menu` and drawers come from `components/membersRoles/shared.tsx`; keep table styling consistent across these pages. Security Center embeds Policies and Destinations, so changes there affect both.
