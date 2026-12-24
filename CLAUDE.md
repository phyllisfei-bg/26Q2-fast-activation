# Prototype playground — BitGo (repo `26Q2-fast-activation`)

React + Vite prototypes for several BitGo product projects in one app. **Fast Activation (FA)** is the original project; the rest are separate features that share the shell, design tokens and routing.

## Projects

| Project | Routes | Docs |
|---|---|---|
| Fast Activation — KYB, KYC, Dashboard, Get Started, callouts, For You | `#flow` `#kyb` `#kyc` *(none)* `#trade` | [`docs/fast-activation/overview.md`](./docs/fast-activation/overview.md), [`get-started-aggregation-spec.md`](./docs/fast-activation/get-started-aggregation-spec.md) |
| AI assistant (BitGo Assist chat + search) — chat panel (topbar icon) and search palette (Search nav / ⌘K) overlay any page | overlay on all pages | [`docs/ai-chat/AI-chat-spec.md`](./docs/ai-chat/AI-chat-spec.md) |
| Policies & Security Center | `#policies` | [`docs/security/policies-security-center-spec.md`](./docs/security/policies-security-center-spec.md) |
| Whitelist Destinations | `#destinations` | [`docs/security/whitelist-destinations-spec.md`](./docs/security/whitelist-destinations-spec.md) |
| KYT Screening | `#screening` | [`docs/security/kyt-screening-spec.md`](./docs/security/kyt-screening-spec.md) |
| Admin Console (Members & Roles) | `#roles` | [`docs/admin/members-roles-spec.md`](./docs/admin/members-roles-spec.md) |
| Side nav versions & Home holdings | `#wallets` `#link-accounts` | [`docs/navigation/side-nav-holdings-spec.md`](./docs/navigation/side-nav-holdings-spec.md) |

Full doc index, spec template and glossary: [`docs/README.md`](./docs/README.md). Project-specific goals and UX rules load automatically from `.claude/rules/` when you touch that project's files. Each feature keeps its own standalone spec in `docs/` — update that spec when you change the feature.

## Stack

- React 19, TypeScript, Vite
- Tailwind CSS v3 (inline PostCSS via `vite.config.ts`)
- CSS design tokens (`src/styles/tokens.css`) — dark/light mode aware
- Hash-based routing (no React Router) via `window.location.hash`

## Repo-wide conventions

- All UI supports light and dark mode via CSS tokens — never hardcode colors; use `var(--token)`. Tokens: `--color-primary` `--color-level1/2/3/4` `--color-text` `--color-text-secondary` `--color-text-muted` `--color-border` `--color-border-strong` `--brand-500` `--brand-700` `--brand-a100` `--brand-a200`
- Styling: Tailwind utility classes in JSX; avoid new CSS classes unless for animations
- All pages share the same content padding so headers align: `px-7` on the scrolling content wrapper (copy it from an existing page), content fills the pane width, no `mx-auto` centering or max-width on the page
- Always handle empty, loading and error states — no raw spinners or blank panels
- Non-blocking confirmations use the Snackbar (`src/components/Snackbar.tsx`), never blocking modals
- Destructive or irreversible actions use confirmation patterns or animations that signal finality
- Hash-based routing keeps the app self-contained without a server; all routes are deep-linkable and bookmarkable
- Navigating away from a flow resets its local state; no stale data persists across visits
- Theme toggle is wired via the `useTheme` hook (`src/hooks/useTheme.ts`) and toggled from `Topbar`
- Prototype-only controls (Role Switcher, Policy Concept Switcher, Nav Version Toggle) float over the UI and are not product features

## Routing

Hash-based; all routes are deep-linkable. Add a page under `src/pages/` and a case in `getTopPage()` in `src/App.tsx`.

| Hash | Page |
|---|---|
| *(none)* | Dashboard (Home) |
| `#flow` | Flow overview |
| `#kyb` | KYB flow |
| `#kyc` (`#kyc-1/3/6/7/9/5`) | KYC flow (optional screen deep-link) |
| `#trade` | Trade / Go Account |
| `#wallets` · `#link-accounts` | Holdings full lists |
| `#policies` | Policies / Security Center |
| `#destinations` | Whitelist Destinations |
| `#screening` | KYT Screening |
| `#roles` | Admin Console |

## Shared file map

| Path | What it is |
|---|---|
| `src/App.tsx` | Root — hash routing, global state, modal orchestration; renders the AI chat, search and snackbar globally |
| `src/pages/` | One file per route |
| `src/flows/` | Multi-step flows and modals (`KYBFlow`, `KYCFlow`, `WalletCreationFlow`, `DepositModal` — cash + crypto tabs, `PolicyModal`, `WalkthroughStepper` — built but not rendered, …) |
| `src/components/Sidebar.tsx` | Left nav with security submenu + Search command palette trigger (redesigned nav: `SidebarV2.tsx`) |
| `src/components/Topbar.tsx` | Top bar with theme toggle, AI chat trigger, and profile icon |
| `src/components/Snackbar.tsx` | Toast notification (imperative via ref) |
| `src/components/` | Shared UI + feature folders (`holdings/`, `policies/`, `membersRoles/`) |
| `src/hooks/useTheme.ts` | Light/dark theme toggle |
| `src/types/index.ts` | Shared types, constants, trade pairs, walkthrough definitions |
| `src/styles/tokens.css` | CSS custom properties (design tokens) |
| `src/styles/globals.css` | Global styles + animations |
| `archive/` | Original HTML prototypes — reference only, do not edit |

## How to run

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Working in this repo

- **Change a component**: tell Claude which file + which screen/state
- **Add a new flow**: add a new file under `src/flows/` and wire it up in `App.tsx`
- **Add a new page**: add under `src/pages/`, add hash case to `getTopPage()` in `App.tsx`
- **Styling**: use Tailwind utility classes in JSX; use `var(--token)` for design tokens; avoid new CSS classes unless for animations
- Keep each feature's spec in `docs/<project>/` current
- Ship through pull requests: commit on a feature branch, push it and open a PR into `main`. Never commit or push to `main` directly, even for quick fixes (a push to `main` deploys the live site)

## GitHub + deployment

- Repo: `https://github.com/phyllisfei-bg/26Q2-fast-activation`
- Live: `https://phyllisfei-bg.github.io/26Q2-fast-activation/`
- Deploys automatically to GitHub Pages on push to `main` via `.github/workflows/deploy.yml`
