---
paths:
  - "src/pages/MembersRolesPage.tsx"
  - "src/components/membersRoles/**"
  - "src/hooks/useMembersRoles.ts"
  - "src/flows/InviteMemberFlow.tsx"
  - "src/components/Sidebar*.tsx"
  - "src/hooks/useNavVersion.ts"
  - "src/components/holdings/**"
  - "src/pages/HoldingsPage.tsx"
  - "src/components/Portfolio.tsx"
  - "src/components/PortfolioLineChart.tsx"
  - "src/hooks/useWalletTypeFilter.ts"
---

# Admin Console, side nav, holdings

Specs: `docs/admin/members-roles-spec.md`, `docs/navigation/side-nav-holdings-spec.md` — update with the change.

Both navs (`Sidebar.tsx`, `SidebarV2.tsx`) must stay at parity: Security submenu from every page, KYT Screening, profile menu. The AI chat drives the Admin Console via the `assign` prop.
