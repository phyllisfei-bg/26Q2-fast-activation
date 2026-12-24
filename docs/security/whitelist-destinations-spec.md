# Whitelist Destinations — Spec (outside FA scope)

## Purpose
A separate prototype in the same repo: an allowlist of withdrawal addresses with per-wallet **scope** management, approval workflows and a **label consolidation** flow that merges duplicate labels on the same address.

## Design intent
> **TODO — needs design context.** Not yet documented: why this is designed the
> way it is. Add the brief / Figma link, the problem it solves, alternatives
> considered, and the success metric. See "Open items" in [`docs/README.md`](../README.md#open-items).

## Entry points
`#destinations` → `src/pages/DestinationsPage.tsx`. Also embedded as a tab in the Security Center; exports `DESTINATION_SUMMARY`. The AI chat can navigate here and run the consolidation.

## Behavior (UX notes)
- Consolidation flow is in-context (modal anchored to the active row group) — no full-page takeover
- Label animation (delete → type) communicates the transformation, not just the result
- Scope badges appear after duplicate rows collapse — causality is clear: merge first, result appears after
- Copy icon appears on row hover only — reduces visual noise in the default state
- Trash/delete action uses secondary ghost style in the action column
- Snackbar confirms when all groups are fully consolidated
- The "Consolidate" action card is hidden (`SHOW_CONSOLIDATE_CARD = false`); consolidation is started from the AI chat or the row group.
- Shared kebab menu; address in mono font; filter chips above the table.

## States
- Destination status: `active` / `pending`.
- Consolidated vs unconsolidated groups (`groupId`): groups with several labels on one address are the consolidation targets; once merged, the group collapses to one row with scope badges.
- Empty / loading / error: not modeled in the prototype.

## Mocked vs real
Destinations are a hardcoded `DESTINATIONS` array (BTC/ETH/USDC groups with multiple labels per address); consolidation changes live in component state only.

## AI chat integration
Prompt about whitelist addresses → assistant navigates to Destinations (approval gate), reports an insight (e.g. 3 addresses saved under multiple labels), then offers **consolidate manually** (checklist) or **automatically** (`consolidateReq` → `handleConsolidateComplete` in `App.tsx`). See [`../ai-chat/AI-chat-spec.md`](../ai-chat/AI-chat-spec.md).

## Related
[`policies-security-center-spec.md`](./policies-security-center-spec.md) (embedded as a tab; whitelist changes are an administrative policy) · [`kyt-screening-spec.md`](./kyt-screening-spec.md)

## Files
`src/pages/DestinationsPage.tsx`, shared table/menu chrome in `src/components/membersRoles/shared.tsx`, `FilterChips.tsx`.
