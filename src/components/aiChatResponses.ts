// ─── AI chat rich-response model + sample data ──────────────────────
// Demonstrates the response variants from the design specs:
// plain rich text, data-insight cards, tables, and charts — each with
// an expandable step-by-step "thought process".

import type { Member } from '../types';
import { SAMPLE_ROLES } from '../types';

export interface ThoughtStep {
  header: string;
  desc: string;
}

// Inline span types for paragraph content
export type Span =
  | string                                  // plain text
  | { link: string; href?: string }         // underlined link
  | { mono: string }                        // monospace w/ background
  | { ref: string; href?: string };         // clickable reference chip e.g. "BitGo Docs +2"

// Icon keyword for action cards → an inline glyph (see AIResponse `actionIcon`).
export type ActionIcon = 'wallet' | 'deposit' | 'trade' | 'policy' | 'shield' | 'stake';

// A single proposed agent action: user approves it, it "runs", then leaves a receipt.
export interface ActionItem {
  id: string;
  icon?: ActionIcon;
  title: string;
  desc: string;
  cta: string;     // button label, e.g. "Create wallet"
  done: string;    // receipt line shown after it runs, e.g. "Hot wallet created"
}

// A recommended policy card. Each card supports Edit / Simulate / Preview / Apply.
export interface PolicyCard {
  id: string;
  name: string;
  desc: string;
  rules: string[];                                       // rule lines shown in the card
  detail?: { label: string; value: string }[];          // Preview: key/value policy detail
  sim?: { impact: string; tiles: { label: string; value: string }[] };  // Simulate: impact summary
}

export type Block =
  | { kind: 'heading'; text: string; underline?: boolean }
  | { kind: 'paragraph'; spans: Span[] }
  | { kind: 'bullets'; intro?: string; items: { bold: string; rest: string }[] }
  | { kind: 'dataCards'; cards: { label: string; value: string }[] }
  | { kind: 'table'; title?: string; columns: string[]; rows: string[][] }
  | { kind: 'chart'; title?: string; bars: { label: string; value: number }[] }
  | { kind: 'followup'; text: string }
  // ── Interactive (ideal mode only) ──
  // Agent actions the assistant can run on the user's behalf (approve → run → receipt + undo).
  | { kind: 'actions'; intro?: string; items: ActionItem[] }
  // Recommended policy cards, each with Edit / Simulate / Preview / Apply.
  | { kind: 'policyCards'; intro?: string; cards: PolicyCard[] }
  // An approval gate: pauses the response with a pinned decision card. On a
  // positive choice it streams `approvedThought` and continues; a `stop` button ends it.
  | {
      kind: 'approvalGate';
      title: string;
      subtext: string;
      buttons: { label: string; effect?: 'navigate' | 'navigateAdmin' | 'consolidateManual' | 'consolidateAuto' | 'assignManual' | 'assignAuto'; stop?: boolean }[];
      approvedThought: ThoughtStep[];
      notify?: string;   // notification to raise once the gate continues
      auto?: boolean;    // no pinned card — run `buttons[0].effect` immediately (the user's prompt was the approval)
    }
  // Clickable follow-up prompts that continue the conversation.
  | { kind: 'quickReplies'; replies: string[] };

// Block kinds that are interactive — rendered only in ideal mode.
export const INTERACTIVE_KINDS = ['actions', 'policyCards', 'approvalGate', 'quickReplies'] as const;
export function isInteractive(kind: Block['kind']): boolean {
  return (INTERACTIVE_KINDS as readonly string[]).includes(kind);
}

// A decision card shown once a response has concluded. Clicking a button
// auto-sends `prompt` as the user's next message.
export interface NextAction {
  title: string;
  subtext: string;
  buttons: { label: string; prompt: string }[];
}

export interface AIResponse {
  thought: ThoughtStep[];
  blocks: Block[];
  assign?: AssignTarget;     // assign-roles request this response is about (drives the Admin Console automation)
  nextAction?: NextAction;   // pinned above the composer after the response concludes
  thinkMs?: number;   // override the thinking-window duration (default 15000)
}

// Shared sample prompts — used by both the chat idle state and the search modal.
export const SAMPLE_PROMPTS = [
  'What can you do?',
  'How do I create a new wallet?',
  'Show me my recent transactions',
];

// Variant: capabilities overview — "What can you do?"
const RESPONSE_CAPABILITIES: AIResponse = {
  thought: [
    { header: 'Reviewing my capabilities', desc: 'Checking the tools and data I can access for your enterprise.' },
    { header: 'Organizing by category', desc: 'Grouping what I can help with into clear areas.' },
    { header: 'Preparing an overview', desc: 'Summarizing how I can assist you.' },
  ],
  blocks: [
    { kind: 'paragraph', spans: ['I am your BitGo enterprise assistant. I can answer questions, guide you through workflows, surface insights, and take actions on your behalf — all from this chat.'] },
    {
      kind: 'bullets',
      intro: 'Here is what I can do:',
      items: [
        { bold: 'Answer questions', rest: ' — ask anything about your enterprise, wallets, balances, or policies.' },
        { bold: 'Guide you step by step', rest: ' — walk through setup flows like creating a wallet or funding your account.' },
        { bold: 'Navigate instantly', rest: ' — jump straight to any workflow or page without hunting through menus.' },
        { bold: 'Surface insights', rest: ' — query your data and turn it into summaries, tables, and charts.' },
        { bold: 'Execute actions', rest: ' — start transfers, trades, or policy changes, always with your approval.' },
      ],
    },
    { kind: 'heading', text: 'Try Asking' },
    { kind: 'followup', text: 'What would you like to start with?' },
    { kind: 'quickReplies', replies: ['Show me my recent transactions', 'Recommend policies for my enterprise', 'Fund my Go Account', 'How do I create a wallet?'] },
  ],
};

// Variant: plain rich text — "How do I create a new wallet?"
const RESPONSE_TEXT: AIResponse = {
  thought: [
    { header: 'Reviewing your enterprise setup', desc: 'Checked your roles, enabled assets, and existing wallets.' },
    { header: 'Matching to wallet options', desc: 'Compared self-managed hot/cold wallets against qualified custody for your tier.' },
    { header: 'Preparing recommendations', desc: 'Drafted the fastest path to your first wallet.' },
  ],
  blocks: [
    { kind: 'heading', text: 'Creating Your First Wallet' },
    { kind: 'paragraph', spans: ['You can spin up a wallet in a few minutes. Start from ', { link: 'Wallets → Create Wallet' }, ' on the dashboard.'] },
    { kind: 'paragraph', spans: ['Most enterprises begin with a ', { mono: 'hot wallet' }, ' for everyday transfers and add cold storage later.'] },
    { kind: 'heading', text: 'Recommended Setup', underline: true },
    { kind: 'paragraph', spans: ['Based on your enterprise profile, a multi-signature hot wallet is the best fit.', { ref: 'BitGo Docs +2' }] },
    {
      kind: 'bullets',
      intro: 'Here is what you will configure:',
      items: [
        { bold: 'Key management', rest: ' — BitGo holds one key, you hold two, so you keep full control.' },
        { bold: 'Supported assets', rest: ' — BTC, ETH, and 700+ other coins and tokens.' },
        { bold: 'Spending policies', rest: ' — set approval thresholds before any funds can move.' },
      ],
    },
    {
      kind: 'actions',
      intro: 'I can set these up for you:',
      items: [
        { id: 'create-hot', icon: 'wallet', title: 'Create a hot wallet', desc: 'Multi-signature, ready for everyday transfers.', cta: 'Create wallet', done: 'Hot wallet created and ready to fund.' },
        { id: 'add-policy', icon: 'policy', title: 'Add a spending policy', desc: 'Require approvals above a threshold before funds move.', cta: 'Set policy', done: 'Spending policy added to the wallet.' },
      ],
    },
    { kind: 'quickReplies', replies: ['Recommend policies for my enterprise', 'What assets are supported?', 'Fund my Go Account'] },
  ],
};

// Variant: agent actions — "Fund my Go Account" / deposit
const RESPONSE_DEPOSIT: AIResponse = {
  thought: [
    { header: 'Checking your Go Account', desc: 'Confirmed your account is verified and ready to receive funds.' },
    { header: 'Preparing funding options', desc: 'Gathered the fastest cash and crypto deposit paths for your tier.' },
  ],
  blocks: [
    { kind: 'paragraph', spans: ['You can fund your Go Account in a couple of minutes. I can start a deposit for you now.'] },
    {
      kind: 'actions',
      items: [
        { id: 'deposit-cash', icon: 'deposit', title: 'Deposit cash', desc: 'Wire USD to your Go Account.', cta: 'Start deposit', done: 'Wire instructions generated — check your email.' },
        { id: 'deposit-crypto', icon: 'deposit', title: 'Deposit crypto', desc: 'Send BTC, ETH, or 700+ assets to a deposit address.', cta: 'Get address', done: 'Deposit address generated and copied.' },
      ],
    },
    { kind: 'followup', text: 'Once funds land, I can help you place your first trade.' },
    { kind: 'quickReplies', replies: ['What is the minimum deposit?', 'Show supported assets', 'Make my first trade'] },
  ],
};

// Variant: recommended policy cards — "Recommend policies"
const RESPONSE_POLICIES: AIResponse = {
  thought: [
    { header: 'Reviewing your activity', desc: 'Analyzed transfer patterns, counterparties, and approval history.' },
    { header: 'Matching to policy templates', desc: 'Compared your profile against common enterprise controls.' },
    { header: 'Ranking recommendations', desc: 'Prioritized the highest-impact policies for your enterprise.' },
  ],
  blocks: [
    { kind: 'paragraph', spans: ['Based on your enterprise profile, here are three policies I recommend. You can edit, simulate, preview, or apply each one.'] },
    {
      kind: 'policyCards',
      intro: 'Recommended policies',
      cards: [
        {
          id: 'p1',
          name: 'Withdrawal approval threshold',
          desc: 'Require multiple approvals for large withdrawals.',
          rules: ['Trigger: Withdrawal over $50,000', 'Require: 2 of 3 approvers'],
          detail: [
            { label: 'Trigger', value: 'Withdrawal over $50,000' },
            { label: 'Condition', value: 'Any asset, any wallet' },
            { label: 'Action', value: 'Require 2 of 3 approvers' },
            { label: 'Scope', value: 'All enterprise wallets' },
          ],
          sim: {
            impact: 'Adds an approval step to large withdrawals without blocking any legitimate transfers.',
            tiles: [
              { label: 'Transactions affected', value: '18' },
              { label: 'Would block', value: '0' },
              { label: 'Extra approvals', value: '18' },
              { label: 'Auto-approved', value: '96%' },
            ],
          },
        },
        {
          id: 'p2',
          name: 'Daily velocity limit',
          desc: 'Cap total outbound value per day.',
          rules: ['Trigger: Daily outbound over $250,000', 'Action: Block and notify admins'],
          detail: [
            { label: 'Trigger', value: 'Daily outbound over $250,000' },
            { label: 'Condition', value: 'Rolling 24-hour window' },
            { label: 'Action', value: 'Block and notify admins' },
            { label: 'Scope', value: 'All enterprise wallets' },
          ],
          sim: {
            impact: 'Would have flagged 2 high-volume days last month for manual review.',
            tiles: [
              { label: 'Transactions affected', value: '41' },
              { label: 'Would block', value: '3' },
              { label: 'Would flag', value: '2 days' },
              { label: 'Auto-approved', value: '92%' },
            ],
          },
        },
        {
          id: 'p3',
          name: 'Whitelist-only withdrawals',
          desc: 'Allow withdrawals only to approved addresses.',
          rules: ['Trigger: Withdrawal to a new address', 'Action: Require whitelist first'],
          detail: [
            { label: 'Trigger', value: 'Withdrawal to a new address' },
            { label: 'Condition', value: 'Address not on allowlist' },
            { label: 'Action', value: 'Require whitelist approval first' },
            { label: 'Scope', value: 'All enterprise wallets' },
          ],
          sim: {
            impact: 'Would have required whitelisting for 5 new destinations last month.',
            tiles: [
              { label: 'Transactions affected', value: '27' },
              { label: 'Would block', value: '5' },
              { label: 'New addresses', value: '5' },
              { label: 'Auto-approved', value: '81%' },
            ],
          },
        },
      ],
    },
    { kind: 'followup', text: 'Want me to simulate their impact on last month of activity?' },
    { kind: 'quickReplies', replies: ['Simulate the impact', 'Explain the velocity limit', 'Show my recent transactions'] },
  ],
};

// Whitelist flow — two turns.
// Turn 1: the permission ask is part of the AI's reasoning; approving opens the
// page, the AI continues thinking, shares the analysis and concludes with a
// "next action" card. Turn 2: clicking that card auto-sends a prompt and the AI
// runs the consolidation.
const RESPONSE_WHITELIST: AIResponse = {
  thinkMs: 2000,
  thought: [
    { header: 'Locating your whitelist destinations', desc: 'Your whitelisted withdrawal destinations live on the Whitelist Destinations page.' },
    { header: 'Requesting access to the page', desc: 'I need your approval to open it and review them with you.' },
  ],
  blocks: [
    {
      kind: 'approvalGate',
      title: 'Navigate to page: Whitelist Destinations',
      subtext: 'I need your approval to go to the target page. If you deny, I can still continue the analysis here in chat whenever you wish.',
      buttons: [
        { label: 'Approve', effect: 'navigate' },
        { label: 'Deny', stop: true },
      ],
      approvedThought: [
        { header: 'Permission granted from user', desc: 'You approved me to open the page — continuing your original request.' },
        { header: 'Opening Whitelist Destinations', desc: 'Loading your addresses and grouping them by label.' },
        { header: 'Analyzing destinations', desc: 'Checking status and comparing labels across all 18 addresses.' },
      ],
    },
    {
      kind: 'dataCards',
      cards: [
        { label: 'Total destinations', value: '18' },
        { label: 'Active', value: '18' },
        { label: 'Duplicate addresses', value: '3' },
      ],
    },
    { kind: 'heading', text: 'Status' },
    { kind: 'paragraph', spans: ['All 18 destinations are ', { mono: 'Active' }, ' — every address is ready to receive withdrawals.'] },
    { kind: 'heading', text: 'Worth noticing', underline: true },
    { kind: 'paragraph', spans: ['3 addresses are each saved under several different labels — for example, one USDC treasury address appears under 11 labels. During a withdrawal these show up as separate entries, so it is easy to pick the wrong one.'] },
  ],
  nextAction: {
    title: 'Consolidate duplicate addresses',
    subtext: 'Merge each duplicated address into one clear label.',
    buttons: [
      { label: 'Consolidate manually', prompt: 'Consolidate manually' },
      { label: 'Consolidate automatically', prompt: 'Consolidate automatically' },
    ],
  },
};

// Manual: the user takes over, so the AI-assisted workflow ends here — acknowledge it
// in the reasoning, then hand over a checklist. No page-completion wait, no summary.
const RESPONSE_CONSOLIDATE_MANUAL: AIResponse = {
  thinkMs: 1500,
  thought: [
    { header: 'Noting your decision', desc: 'You chose to consolidate the labels yourself, so I will stop making changes.' },
    { header: 'Handing over to you', desc: 'Ending the assisted workflow and preparing a short checklist.' },
  ],
  blocks: [
    {
      kind: 'approvalGate',
      auto: true,
      title: 'Consolidate duplicate addresses',
      subtext: '',
      buttons: [{ label: 'Consolidate', effect: 'consolidateManual' }],
      approvedThought: [],
    },
    { kind: 'paragraph', spans: ['Got it — you will consolidate the labels yourself. Here is a checklist for the 3 addresses:'] },
    {
      kind: 'bullets',
      items: [
        { bold: 'Open a flagged address', rest: ' — start with the one that has the most labels.' },
        { bold: 'Choose one label to keep', rest: ' — pick the clearest name, e.g. "Treasury – USDC".' },
        { bold: 'Remove the other labels', rest: ' — so only one entry remains for that address.' },
        { bold: 'Check the result', rest: ' — the address should now show a single label.' },
        { bold: 'Repeat for the rest', rest: ' — until all 3 addresses are done.' },
      ],
    },
    { kind: 'followup', text: 'Ask me anytime if you want me to take over.' },
  ],
};

const RESPONSE_CONSOLIDATE_AUTO: AIResponse = {
  thinkMs: 1500,
  thought: [
    { header: 'Reading your choice', desc: 'You asked me to consolidate the duplicate addresses automatically.' },
  ],
  blocks: [
    {
      kind: 'approvalGate',
      auto: true,
      title: 'Consolidate duplicate addresses',
      subtext: '',
      buttons: [{ label: 'Consolidate', effect: 'consolidateAuto' }],
      approvedThought: [
        { header: 'Consolidating addresses', desc: 'Merging duplicate labels across your whitelist destinations.' },
      ],
      notify: 'Consolidation completed.',
    },
    { kind: 'heading', text: 'Summary of this request' },
    {
      kind: 'bullets',
      items: [
        { bold: 'Opened Whitelist Destinations', rest: ' — reviewed 18 active addresses.' },
        { bold: 'Flagged duplicates', rest: ' — found 3 addresses saved under multiple labels.' },
        { bold: 'Consolidated labels', rest: ' — merged each address down to one clear label.' },
      ],
    },
    { kind: 'followup', text: 'Is there anything else you need?' },
  ],
};

// Variant: data-insight cards — "Summarize my key metrics"
const RESPONSE_DATA: AIResponse = {
  thought: [
    { header: 'Gathering account data', desc: 'Pulled balances across all wallets and your Go Account.' },
    { header: 'Calculating totals', desc: 'Aggregated holdings and 24-hour changes by asset.' },
    { header: 'Summarizing', desc: 'Highlighted the figures that matter most today.' },
  ],
  blocks: [
    {
      kind: 'dataCards',
      cards: [
        { label: 'Total balance', value: '$14.67M' },
        { label: 'Assets held', value: '12' },
        { label: '24h change', value: '+2.4%' },
      ],
    },
    { kind: 'heading', text: 'Portfolio Snapshot' },
    { kind: 'paragraph', spans: ['Your enterprise holds ', { mono: '$14.67M' }, ' across 12 assets, with BTC and ETH making up most of the portfolio.'] },
    { kind: 'paragraph', spans: ['See the full breakdown in ', { link: 'Portfolio' }, '.'] },
    { kind: 'heading', text: 'Notable Movements', underline: true },
    { kind: 'paragraph', spans: ['Ethereum is up 4.1% over the last 24 hours, leading your gains today.', { ref: 'Market data +1' }] },
    {
      kind: 'bullets',
      intro: 'Quick highlights:',
      items: [
        { bold: 'Largest holding', rest: ' — Bitcoin at $5.3M, about 36% of your portfolio.' },
        { bold: 'Best performer', rest: ' — Ethereum, up 4.1% today.' },
        { bold: 'Idle cash', rest: ' — $1.2M available to deploy or stake.' },
      ],
    },
    { kind: 'followup', text: 'Want me to suggest ways to put your idle cash to work?' },
  ],
};

// Variant: table — "Show me my recent transactions"
const RESPONSE_TABLE: AIResponse = {
  thought: [
    { header: 'Locating recent activity', desc: 'Queried transactions across all wallets from the last 7 days.' },
    { header: 'Sorting and filtering', desc: 'Ordered by date and removed pending dust transfers.' },
    { header: 'Formatting results', desc: 'Built a summary table of your latest transactions.' },
  ],
  blocks: [
    {
      kind: 'table',
      title: 'Recent Transactions',
      columns: ['Date', 'Type', 'Asset', 'Amount', 'Status'],
      rows: [
        ['May 27', 'Deposit', 'BTC', '+0.45 BTC', 'Confirmed'],
        ['May 26', 'Withdrawal', 'ETH', '−12.0 ETH', 'Confirmed'],
        ['May 24', 'Trade', 'USDC → BTC', '$250,000', 'Settled'],
        ['May 22', 'Deposit', 'USDC', '+$500,000', 'Confirmed'],
      ],
    },
    { kind: 'paragraph', spans: ['You had ', { mono: '4 transactions' }, ' in the past week, totaling roughly $1.1M in volume.'] },
    { kind: 'paragraph', spans: ['View the complete history in ', { link: 'Reports → Activity Log' }, '.'] },
    { kind: 'followup', text: 'Want me to export these to a CSV report?' },
  ],
};

// Variant: chart — "Show me the trend over time"
const RESPONSE_CHART: AIResponse = {
  thought: [
    { header: 'Pulling historical balances', desc: 'Retrieved monthly enterprise value for the past 6 months.' },
    { header: 'Computing the trend', desc: 'Calculated month-over-month change and overall growth rate.' },
    { header: 'Rendering the chart', desc: 'Plotted total enterprise value by month.' },
  ],
  blocks: [
    {
      kind: 'chart',
      title: 'Enterprise Value — Last 6 Months ($M)',
      bars: [
        { label: 'Dec', value: 9.2 },
        { label: 'Jan', value: 10.4 },
        { label: 'Feb', value: 11.1 },
        { label: 'Mar', value: 12.8 },
        { label: 'Apr', value: 13.5 },
        { label: 'May', value: 14.7 },
      ],
    },
    { kind: 'paragraph', spans: ['Your enterprise value grew from ', { mono: '$9.2M' }, ' to $14.7M over six months — a 60% increase.'] },
    { kind: 'paragraph', spans: ['Detailed reporting is available in ', { link: 'Reports' }, '.'] },
    { kind: 'followup', text: 'Want me to break this growth down by asset class?' },
  ],
};

// ─── Assign-roles flow ──────────────────────────────────────────────
// Built per request from the live member list so the name/email always match a real
// member. Turn 1: ask to open the Admin Console, find the member and the staged change,
// then offer "send manually / automatically". Turn 2: the AI walks the Manage Roles modal
// up to the final Save; automatically it also presses Save, manually the user does.
export interface AssignTarget { email: string; name: string; roleIds: string[]; inAdmin?: boolean }

export interface PickCtx {
  members: Member[];                    // live organization member list
  lastAssign?: AssignTarget | null;     // target of the most recent assign-roles request
  inAdminConsole?: boolean;             // the user is already on the Admin Console (skip the navigate step)
}

const roleNames = (ids: string[]) => ids.map(id => SAMPLE_ROLES.find(r => r.id === id)?.name ?? id);
const joinList = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const plainName = (n: string) => n.replace(/\s*\(.*\)/, '').trim().toLowerCase();

const ROLE_ALIASES: Record<string, string> = { 'org admin': 'org_admin' };

function assignRolesResponse(member: Member, toAdd: string[], inAdmin: boolean): AIResponse {
  const adding = roleNames(toAdd);
  const current = roleNames(member.roleIds);
  const target: AssignTarget = { email: member.email, name: member.name, roleIds: toAdd, inAdmin };
  return {
    thinkMs: 2000,
    assign: target,
    thought: [
      { header: 'Understanding your request', desc: `Assign ${member.email} the ${joinList(adding)} role${adding.length > 1 ? 's' : ''}.` },
      inAdmin
        ? { header: 'Checking current access', desc: `You are already in the Admin Console. ${member.name} currently has ${current.length ? joinList(current) : 'no roles'}.` }
        : { header: 'Requesting access to the page', desc: 'Roles are managed in the Admin Console, so I need your approval to open it.' },
    ],
    blocks: [
      ...(inAdmin ? [] : [{
        kind: 'approvalGate',
        title: 'Navigate to page: Admin Console',
        subtext: 'I need your approval to go to the target page. If you deny, I can still walk you through the steps here in chat.',
        buttons: [
          { label: 'Approve', effect: 'navigateAdmin' },
          { label: 'Deny', stop: true },
        ],
        approvedThought: [
          { header: 'Permission granted from user', desc: 'You approved me to open the Admin Console — continuing your request.' },
          { header: 'Opening Admin Console', desc: `Loading Members and looking up ${member.email}.` },
          { header: 'Checking current access', desc: `${member.name} currently has ${current.length ? joinList(current) : 'no roles'}.` },
        ],
      } satisfies Block]),
      { kind: 'heading', text: 'Role change' },
      {
        kind: 'bullets',
        items: [
          { bold: 'Member', rest: ` — ${member.name} (${member.email})` },
          { bold: 'Current roles', rest: ` — ${current.length ? current.join(', ') : 'None'}` },
          { bold: 'Adding', rest: ` — ${adding.join(', ')}` },
        ],
      },
      ...(toAdd.includes('org_admin')
        ? [{ kind: 'paragraph' as const, spans: ['Organization Admin can manage users, roles, and access permissions, so this change gives ' + member.name.split(' ')[0] + ' broad control. I can fill in the change up to the final Save.'] }]
        : [{ kind: 'paragraph' as const, spans: ['I can fill in the change up to the final Save.'] }]),
    ],
    nextAction: {
      title: `Assign roles to ${member.name}`,
      subtext: 'I will open Manage Roles and set everything up. Choose who presses the final Save Changes.',
      buttons: [
        { label: 'Send manually', prompt: 'Send manually' },
        { label: 'Send automatically', prompt: 'Send automatically' },
      ],
    },
  };
}

// Manual: the AI fills in the modal, the user presses Save Changes (the page confirms with a snackbar).
function assignManualResponse(t: AssignTarget): AIResponse {
  const names = roleNames(t.roleIds);
  const spans: Span[] = [];
  names.forEach((n, i) => { if (i) spans.push(i === names.length - 1 ? ' and ' : ', '); spans.push({ mono: n }); });
  return {
    thinkMs: 1500,
    assign: t,
    thought: [{ header: 'Noting your decision', desc: 'You will press the final Save Changes yourself.' }],
    blocks: [
      {
        kind: 'approvalGate', auto: true, title: 'Assign roles', subtext: '',
        buttons: [{ label: 'Assign', effect: 'assignManual' }],
        approvedThought: [
          { header: 'Opening Manage Roles', desc: `Selecting ${t.name} and opening their role assignments.` },
          { header: 'Staging the new roles', desc: `Adding ${joinList(names)}, stopping before Save Changes.` },
        ],
      },
      { kind: 'paragraph', spans: [`Everything is set up for ${t.name}: `, ...spans, ` ${names.length > 1 ? 'are' : 'is'} staged.`] },
      { kind: 'paragraph', spans: ['Review the list, then click ', { mono: 'Save Changes' }, ' to send it.'] },
      { kind: 'followup', text: 'Ask me anytime if you want me to take over.' },
    ],
  };
}

// Automatic: the AI also presses Save Changes; the confirmation shows in the chat.
function assignAutoResponse(t: AssignTarget): AIResponse {
  const names = roleNames(t.roleIds);
  return {
    thinkMs: 1500,
    assign: t,
    thought: [{ header: 'Reading your choice', desc: 'You asked me to send the role assignment for you.' }],
    blocks: [
      {
        kind: 'approvalGate', auto: true, title: 'Assign roles', subtext: '',
        buttons: [{ label: 'Assign', effect: 'assignAuto' }],
        approvedThought: [
          { header: 'Opening Manage Roles', desc: `Selecting ${t.name} and opening their role assignments.` },
          { header: 'Assigning roles', desc: `Adding ${joinList(names)}.` },
          { header: 'Saving changes', desc: 'Pressing Save Changes to send the update.' },
        ],
        notify: `Roles updated for ${t.name}.`,
      },
      { kind: 'heading', text: 'Summary of this request' },
      {
        kind: 'bullets',
        items: [
          t.inAdmin
            ? { bold: 'Found member', rest: ` — ${t.name} (${t.email}).` }
            : { bold: 'Opened Admin Console', rest: ` — found ${t.name} (${t.email}).` },
          { bold: 'Assigned roles', rest: ` — added ${joinList(names)}.` },
          { bold: 'Saved', rest: ' — the new access is active.' },
        ],
      },
      { kind: 'followup', text: 'Is there anything else you need?' },
    ],
  };
}

// The requested person isn't a member: say so and point to the invite flow.
function notInOrgResponse(who: string): AIResponse {
  return {
    thinkMs: 1500,
    thought: [
      { header: 'Understanding your request', desc: `You want to assign roles to ${who}.` },
      { header: 'Checking the member list', desc: `No member in your organization matches ${who}.` },
    ],
    blocks: [
      { kind: 'paragraph', spans: [{ mono: who }, ' is not in your organization. To assign them roles, you need to invite them first.'] },
    ],
  };
}

function askWhoResponse(): AIResponse {
  return {
    thinkMs: 1200,
    thought: [{ header: 'Understanding your request', desc: 'I need to know who to assign roles to and which roles to assign.' }],
    blocks: [
      { kind: 'paragraph', spans: ['Which member and which roles? For example: ', { mono: 'Assign jane.doe@yourorg.com to Wallet Admin' }, '.'] },
    ],
  };
}

/** Resolve an assign-roles request against the live member list. */
function resolveAssign(prompt: string, ctx: PickCtx): AIResponse {
  const p = prompt.toLowerCase();
  const email = prompt.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/)?.[0];
  let member: Member | undefined;
  let who: string | undefined;
  if (email) {
    who = email;
    member = ctx.members.find(m => m.email.toLowerCase() === email.toLowerCase());
  } else {
    member = ctx.members.find(m => p.includes(plainName(m.name)));
    if (!member) {
      who = prompt.match(/assign\s+(?:the\s+)?roles?\s+(?:to|for)\s+(.+?)(?:\s+(?:as|with)\b|[:.?!]|$)/i)?.[1]?.trim()
        ?? prompt.match(/assign\s+(?!roles?\b)(.+?)\s+(?:to|as|with)\b/i)?.[1]?.trim();
    }
  }
  if (!member) return who ? notInOrgResponse(who) : askWhoResponse();

  const wanted = SAMPLE_ROLES.filter(r => p.includes(r.name.toLowerCase())).map(r => r.id);
  Object.entries(ROLE_ALIASES).forEach(([alias, id]) => { if (p.includes(alias) && !wanted.includes(id)) wanted.push(id); });
  if (wanted.length === 0) return askWhoResponse();
  const toAdd = wanted.filter(id => !member!.roleIds.includes(id));
  if (toAdd.length === 0) {
    return {
      thinkMs: 1200,
      thought: [{ header: 'Checking current access', desc: `${member.name} already has ${joinList(roleNames(wanted))}.` }],
      blocks: [{ kind: 'paragraph', spans: [`${member.name} already has ${joinList(roleNames(wanted))}, so there is nothing to change.`] }],
    };
  }
  return assignRolesResponse(member, toAdd, !!ctx.inAdminConsole);
}

const VARIANTS: AIResponse[] = [RESPONSE_TEXT, RESPONSE_DATA, RESPONSE_TABLE, RESPONSE_CHART];

// Pick a response: keyword-driven when possible, else rotate through variants.
// Word boundaries prevent false matches (e.g. "growth" containing "row").
export function pickResponse(prompt: string, turn: number, ctx: PickCtx = { members: [] }): AIResponse {
  const p = prompt.toLowerCase();
  if (/what can you do|what do you do|capabilities|what can this|how can you help/.test(p)) return RESPONSE_CAPABILITIES;
  if (/^consolidate manually$/.test(p.trim())) return RESPONSE_CONSOLIDATE_MANUAL;
  if (/^consolidate automatically$/.test(p.trim())) return RESPONSE_CONSOLIDATE_AUTO;
  if (ctx.lastAssign && /^send manually$/.test(p.trim())) return assignManualResponse(ctx.lastAssign);
  if (ctx.lastAssign && /^send automatically$/.test(p.trim())) return assignAutoResponse(ctx.lastAssign);
  if (/\bassign\b.*\b(roles?|admin)\b|organization admin|wallet admin/.test(p)) return resolveAssign(prompt, ctx);
  if (/\bdestinations?\b|whitelist|consolidat|duplicate address/.test(p)) return RESPONSE_WHITELIST;
  if (/\b(deposit|deposits|fund|funding|add funds)\b/.test(p)) return RESPONSE_DEPOSIT;
  if (/\b(polic(y|ies)|recommend|recommendation|compliance|approval|whitelist|controls?)\b/.test(p)) return RESPONSE_POLICIES;
  if (/\b(chart|trend|trends|graph|growth|over time)\b/.test(p)) return RESPONSE_CHART;
  if (/\b(transactions?|history|activity|recent|table|rows?)\b/.test(p)) return RESPONSE_TABLE;
  if (/\b(data|insights?|metrics?|summary|balance|balances|portfolio|total|how much)\b/.test(p)) return RESPONSE_DATA;
  if (/\b(wallet|wallets|create|set ?up|get started|how do i)\b/.test(p)) return RESPONSE_TEXT;
  return VARIANTS[turn % VARIANTS.length];
}
