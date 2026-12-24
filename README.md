# BitGo Prototypes — 26Q2

> ⚠️ **Prototype only.** Not built with Storybook components, not strictly following the Kintsugi design system, and may not reflect the latest product. Refer to the design files and BitGo app for current state.

React + Vite prototypes for several BitGo product projects in one app. They share the app shell (side nav, top bar, AI assistant), design tokens and hash-based routing, so each project can be opened by URL. The repo is named after its first project, **Fast Activation**.

---

## Projects

Each project has a standalone spec in `docs/`.

| Project | What it is | Live | Spec |
|---|---|---|---|
| **Fast Activation** | Gets new businesses through KYB → KYC → a role-based dashboard and to their first deposit, wallet and trade | [Dashboard](https://phyllisfei-bg.github.io/26Q2-fast-activation/) · [KYB](https://phyllisfei-bg.github.io/26Q2-fast-activation/#kyb) · [KYC](https://phyllisfei-bg.github.io/26Q2-fast-activation/#kyc) · [Flow](https://phyllisfei-bg.github.io/26Q2-fast-activation/#flow) · [Trade](https://phyllisfei-bg.github.io/26Q2-fast-activation/#trade) | [overview](./docs/fast-activation/overview.md), [Get Started logic](./docs/fast-activation/get-started-aggregation-spec.md) |
| **AI assistant** (BitGo Assist) | Chat panel and ⌘K search that overlay every page and can act on the app | any page (chat icon) | [spec](./docs/ai-chat/AI-chat-spec.md) |
| **Policies & Security Center** | Sentence-based policies and a Security Center concept | [#policies](https://phyllisfei-bg.github.io/26Q2-fast-activation/#policies) | [spec](./docs/security/policies-security-center-spec.md) |
| **Whitelist Destinations** | Withdrawal address allowlist, scopes, label consolidation | [#destinations](https://phyllisfei-bg.github.io/26Q2-fast-activation/#destinations) | [spec](./docs/security/whitelist-destinations-spec.md) |
| **KYT Screening** | Provider, global triggers and exceptions configuration | [#screening](https://phyllisfei-bg.github.io/26Q2-fast-activation/#screening) | [spec](./docs/security/kyt-screening-spec.md) |
| **Admin Console** | Members & roles management | [#roles](https://phyllisfei-bg.github.io/26Q2-fast-activation/#roles) | [spec](./docs/admin/members-roles-spec.md) |
| **Side nav & Home holdings** | Togglable redesigned side nav; wallets and link-accounts overview | [#wallets](https://phyllisfei-bg.github.io/26Q2-fast-activation/#wallets) · [#link-accounts](https://phyllisfei-bg.github.io/26Q2-fast-activation/#link-accounts) | [spec](./docs/navigation/side-nav-holdings-spec.md) |

Prototype-only controls (Role Switcher, Policy Concept Switcher, Nav Version Toggle) float over the UI to switch scenarios; they are not product features.

---

## Stack

- React 19, TypeScript, Vite
- Tailwind CSS v3 (inline PostCSS config)
- CSS design tokens (`src/styles/tokens.css`) with dark/light mode support
- Hash-based routing (no React Router)

---

## How to run locally

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

Deploys to GitHub Pages on push to `main` via `.github/workflows/deploy.yml`.

---

## Repo layout

| Path | Description |
|---|---|
| `src/pages/` | One file per route |
| `src/flows/` | Multi-step flows and modals |
| `src/components/` | Shared UI and feature folders (`holdings/`, `policies/`, `membersRoles/`) |
| `src/hooks/`, `src/types/` | State hooks; shared types and sample data |
| `src/styles/` | Design tokens and global styles |
| `docs/<project>/` | Standalone spec per project |
| `CLAUDE.md`, `.claude/rules/` | Conventions for working with Claude (repo-wide and per-project) |
| `archive/` | Original HTML prototypes — reference only |
