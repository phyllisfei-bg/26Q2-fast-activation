# Policies & Security Center — Spec

## Purpose
Let enterprise admins see and change the rules that protect transactions and administrative actions. Two concepts are switchable in the prototype (`PolicyConceptSwitcher`, floating/draggable, same family as the Role Switcher): a **near-future** sentence-based Policies page and a **vision** Security Center that unifies protections, login settings, trusted resources, activity and insights.

## Design intent
> **TODO — needs design context.** Not yet documented: why this is designed the
> way it is. Add the brief / Figma link, the problem it solves, alternatives
> considered, and the success metric. See "Open items" in [`docs/README.md`](../README.md#open-items).

## Entry points
| Concept | Route | Component |
|---|---|---|
| **1 · Near future** — sentence-based Policies page | `#policies` | `src/pages/PoliciesPage.tsx` |
| **2 · Vision** — Security Center | `#policies` (concept = Vision) | `src/pages/SecurityCenterPage.tsx` |

Also reachable via the Security menu in both side navs, from the AI chat (policy recommendations), and from Fast Activation callouts.

## Behavior — Policies page (near future)
- Policies are stored as structured fields (`SentencePolicy`, `src/components/policies/policyData.ts`) and rendered as a plain-language **sentence** (`PolicySentence`) with inline editable dropdowns (scope, trigger, condition, action).
- Tabs: **Transactions** / **Administrative** (Security Center embeds it with an **All** tab). Search + filter chips; sticky filter + table header.
- `kind`: `transactions | administrative`. `setBy`: Your enterprise / Your organization / BitGo.
- **Status badges** (`PolicyStatusBadge`): only *Pending approval* is shown as a badge; an unlock icon appears only when the policy is unlocked (no lock icon, no "Default" label).
- **Read-only defaults**: a BitGo default policy with no `editableFields` shows every action disabled with tooltip "This policy is set by BitGo and can't be modified."
- **Row / drawer action menu** (`policyMenu.tsx`, identical in both): Edit · Copy to Other Enterprise · Archive. Pending-approval policies expose only **View Task** (others disabled).
- **Row click → `SentencePolicyDrawer`**: Overview / Activity Log tabs, no dividers between Trigger and Action.
- **Edit** → full-screen sentence edit (`PolicyEditFlow`); **Create** → `PolicyBuilderFlow` (sentence builder with inline event + wallet dropdowns). No modal/nested flow. Saving a change goes through `SentencePolicyUpdateModal` (approval) and shows a snackbar.
- The "user and role changes" policy is hidden (`VISIBLE_POLICIES`).
- `embedded` prop: render inside Security Center with no topbar/title; the parent can own the policy list (`policies` / `onPoliciesChange`) and receive `onEvent(title, meta)` for the activity log.

## Behavior — Security Center (vision)
Tabs: **Overview · Policies · Whitelist Destinations · Access Controls · Users · Activity · Insights**.
- **Overview** — summary cards (policies, destinations from `DESTINATION_SUMMARY`, members).
- **Policies** / **Whitelist Destinations** — embed `PoliciesPage` / `DestinationsPage` (changes there affect both surfaces).
- **Access Controls** (`baseline`) — sections: **Authentication** (login methods multi-select; empty = "No restriction (any method)"; passkey 2FA; email/password login is blocked once a login method restriction is set; draft until saved through an impact review), **Credential recovery** (who can reset a password / 2FA), **Sessions, tokens and users**, **Trusted IP addresses** (usable as policy conditions; log-only option).
- **Users** — reuses `MembersTable` + `MemberDrawer`.
- **Activity** — event feed; policy create/update/archive and access changes append events.
- **Insights** — per-policy, last-12-months table ("Always approved" flags possible noise).

## States
- Empty: policies table shows "No policies match your search." (when searching) or "No policies yet.".
- Pending approval: row is read-only except **View Task**.
- Loading / error: not modeled in the prototype (all data is local).

## Mocked vs real
Policies seed from `SENTENCE_POLICIES` in memory (edits reset on reload); Security Center users, activity events and insights are hardcoded arrays; approvals and "impact review" are simulated.

## Related
[`whitelist-destinations-spec.md`](./whitelist-destinations-spec.md) · [`../admin/members-roles-spec.md`](../admin/members-roles-spec.md) (Users tab) · [`../ai-chat/AI-chat-spec.md`](../ai-chat/AI-chat-spec.md) (policy cards) · [`../navigation/side-nav-holdings-spec.md`](../navigation/side-nav-holdings-spec.md)

## Files
`src/pages/PoliciesPage.tsx`, `src/pages/SecurityCenterPage.tsx`, `src/components/policies/*`, `src/components/PolicyConceptSwitcher.tsx`, `src/flows/PolicyBuilderFlow.tsx`, `PolicyEditFlow.tsx`, `PolicyDrawer.tsx`, `PolicyModal.tsx` (legacy builder, still used by AI chat Edit/Preview).
