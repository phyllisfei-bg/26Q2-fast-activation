# Docs index

One spec per project. Repo-wide conventions are in the root [`CLAUDE.md`](../CLAUDE.md); per-project guardrails that load automatically are in [`.claude/rules/`](../.claude/rules/).

| Spec | Read it when you're… |
|---|---|
| [fast-activation/overview.md](./fast-activation/overview.md) | working on KYB, KYC, the dashboard, Get Started, callouts or For You |
| [fast-activation/kyb-kyc-flows.md](./fast-activation/kyb-kyc-flows.md) | changing KYB steps, KYC screens or `#kyc-N` deep links |
| [fast-activation/dashboard-and-first-actions.md](./fast-activation/dashboard-and-first-actions.md) | working on the Flow page, For You, wallet creation, deposit or trade card |
| [fast-activation/callouts.md](./fast-activation/callouts.md) | adding or reordering callouts |
| [fast-activation/prototype-controls.md](./fast-activation/prototype-controls.md) | demoing roles/scenarios with the Role Switcher |
| [fast-activation/get-started-aggregation-spec.md](./fast-activation/get-started-aggregation-spec.md) | changing which Get Started actions a role sees |
| [ai-chat/AI-chat-spec.md](./ai-chat/AI-chat-spec.md) | touching BitGo Assist chat, search, or its agentic flows |
| [security/policies-security-center-spec.md](./security/policies-security-center-spec.md) | changing Policies or the Security Center tabs |
| [security/whitelist-destinations-spec.md](./security/whitelist-destinations-spec.md) | working on address allowlists or label consolidation |
| [security/kyt-screening-spec.md](./security/kyt-screening-spec.md) | changing KYT provider, triggers or exceptions |
| [admin/members-roles-spec.md](./admin/members-roles-spec.md) | working on members, roles or invites |
| [navigation/side-nav-holdings-spec.md](./navigation/side-nav-holdings-spec.md) | changing the side nav versions or Home holdings |

## Spec template

New specs follow this shape (omit a section only if it truly doesn't apply): **Purpose · Entry points · Behavior · States** (empty / loading / error) **· Mocked vs real · AI chat integration · Related · Files**.

## Glossary

| Term | Meaning in this repo |
|---|---|
| **FA** | Fast Activation — the initiative to get new customers to value quickly |
| **KYB / KYC** | Business (entity) verification / individual verification flows |
| **KYT** | Know-Your-Transaction screening of transactions (see the KYT spec) |
| **Get Started** | Dashboard card with up to 3 role-based first actions |
| **Callout** | Anchored, individually dismissible tip shown on a surface to explain what to do next |
| **For You** | Horizontal, dismissible recommendation cards; unlocked when all Get Started actions are done |
| **Go Account** | BitGo's off-exchange settlement layer (per the in-product callout); funded by `fundGoAccount` and traded from the Trade card / `#trade` page |
| **Super user / Platform Admin** | Not a role; a user holding every role except Video ID User (org admin, enterprise admin, wallet admin/spender/viewer/trader, auditor) |
| **Sales-led / organic** | `onboardingType`: KYB/KYC already approved at first login vs not yet started |
| **Kintsugi** | BitGo's design system; this prototype uses its tokens but doesn't strictly follow it |
| **BitGo Assist** | The AI chat assistant |
| **Prototype controls** | Role Switcher, Policy Concept Switcher, Nav Version Toggle — floating scenario switchers, not product features |

## Open items

### Design intent ("why") is not yet documented
The specs describe what the prototype does, read from the code. They do not yet
explain why each design is the way it is. That needs the original briefs, Figma
files or decision notes from the design owner; it can't be inferred from code.

Each spec has a "Design intent" section marked TODO. Questions it should answer:
- What user problem or business goal does this solve?
- What alternatives were considered, and why were they rejected?
- What should success look like (the metric or behavior we expect to move)?
- Which parts are deliberate decisions, and which are placeholders?
- Link: Figma frames, brief or PRD, and who decided.

Known questions by spec:

| Spec | "Why" questions to answer |
|---|---|
| Policies & Security Center | Why two concepts (near-future vs vision)? Why seven Security Center tabs? Why sentence-based policies? |
| Whitelist Destinations | Why consolidate labels per address? |
| KYT Screening | *(to be filled in)* |
| Members & Roles | *(to be filled in)* |
| Side nav & holdings | What problem does the redesigned nav solve? Why pinning? |
| AI assistant | Why Ideal vs Current thinking styles? Why approval gates for agent actions? |
| Fast Activation | Why exactly 3 Get Started actions? |

