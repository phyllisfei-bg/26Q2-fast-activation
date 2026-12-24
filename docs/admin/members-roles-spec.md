# Members & Roles (Admin Console) — Spec

## Purpose
Manage who is in the organization and what they can do: view/invite members, view roles, and assign roles to members.

## Design intent
> **TODO — needs design context.** Not yet documented: why this is designed the
> way it is. Add the brief / Figma link, the problem it solves, alternatives
> considered, and the success metric. See "Open items" in [`docs/README.md`](../README.md#open-items).

## Entry points
`#roles` → `src/pages/MembersRolesPage.tsx`. Reached from Security → Roles in either nav; `App.tsx` remembers where you came from (`rolesReturn`) so "return to enterprise" goes back. Also the Users tab of the Security Center and the AI chat's assign-role flow.

## Behavior
- Two tabs: **Members** / **Roles** (`adminTab`). Search (`SearchField`), exposed filter chips (`FilterChips`), sticky filter + header, shared table chrome (rounded headers, circular kebab, row hover, regular-weight primary text).
- State lives in `useMembersRoles` (`MembersRolesApi`): members, roles, invite, status roll-ups (`rollupText`).
- **Members table** → `MemberDrawer`; **Roles table** → `RoleDrawer`. Default roles (Organization Admin, Enterprise Admin, Wallet Admin/Spender/Viewer, Auditor, Trader, Video ID User) vs Custom roles (e.g. External Auditor, pending) — `SAMPLE_ROLES` in `src/types/index.ts`.
- **Manage Roles** (`ManageRolesModal`) assigns roles to a member; **Manage Members** (`ManageMembersModal`) edits a role's members. Pending changes show as `pending` status until approved.
- **Invite member** → `src/flows/InviteMemberFlow.tsx` (multi-row email + role picker via `InviteRow`), snackbar on send.

## States
- Entity status (`EntityStatus`): `active` · `pending` · `inactive` · `invited` (roles can carry a per-role status override).
- Empty: modals show "No matching members." / "No matching roles."; the main tables have no dedicated empty state in the prototype.
- Loading / error: not modeled.

## Mocked vs real
Members and roles seed from `SAMPLE_MEMBERS` / `SAMPLE_ROLES` into local state; invites and role changes live in memory only.

## AI chat integration
The assistant can drive this page: "assign <role> to <member>" → navigate to Admin Console (approval gate) → the page types the email, opens Manage Roles and runs the modal. **Automatic** also presses Save; **manual** stops at Save for the user. Wired via the `assign` prop (`{ email, roleIds, mode, ver }`) and `onAssignComplete`. See [`../ai-chat/AI-chat-spec.md`](../ai-chat/AI-chat-spec.md).

## Related
[`../security/policies-security-center-spec.md`](../security/policies-security-center-spec.md) (Users tab; "user and role changes" policy) · [`../fast-activation/overview.md`](../fast-activation/overview.md) (Get Started `viewMembersRoles` callouts)

## Files
`src/pages/MembersRolesPage.tsx`, `src/components/membersRoles/*` (incl. `MembersTable`, `RolesTable`, drawers, modals), `src/hooks/useMembersRoles.ts`, `src/flows/InviteMemberFlow.tsx`.
