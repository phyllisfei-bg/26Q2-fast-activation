import React, { useState, useRef, useLayoutEffect } from 'react';
import ReactDOM from 'react-dom';
import { Topbar } from '../components/Topbar';
import { Snackbar } from '../components/Snackbar';
import type { SnackbarHandle } from '../components/Snackbar';
import { SearchField } from '../components/SearchField';
import { Badge, Menu, TrashIcon } from '../components/membersRoles/shared';
import type { BadgeTone } from '../components/membersRoles/shared';
import { PoliciesPage } from './PoliciesPage';
import { DestinationsPage, DESTINATION_SUMMARY } from './DestinationsPage';
import { MembersTable } from '../components/membersRoles/MembersTable';
import { MemberDrawer } from '../components/membersRoles/MemberDrawer';
import { FilterChips } from '../components/FilterChips';
import { VISIBLE_POLICIES } from '../components/policies/policyData';
import type { SentencePolicy } from '../components/policies/policyData';
import type { MembersRolesApi } from '../hooks/useMembersRoles';
import type { Member } from '../types';

/* ── Vision concept: Security Center ─────────────────────────────────
   One home for protections (policies), login settings, trusted resources,
   activity and insights. Built from the same table / badge / drawer / modal
   chrome as the rest of the app. */

type Tab = 'overview' | 'policies' | 'destinations' | 'baseline' | 'users' | 'activity' | 'insights';
const TABS: [Tab, string][] = [
  ['overview', 'Overview'], ['policies', 'Policies'], ['destinations', 'Whitelist Destinations'], ['baseline', 'Access Controls'],
  ['users', 'Users'], ['activity', 'Activity'], ['insights', 'Insights'],
];

const TH = 'px-4 py-3 text-left text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-secondary)] bg-[#F5F6F7] border-b border-[var(--color-border)]';
const TD = 'px-4 py-[14px] align-middle text-[14px] text-[var(--color-text-secondary)]';
const TDP = 'px-4 py-[14px] align-middle text-[16px] font-normal text-[var(--color-text)]';
const CARD = 'rounded-xl border border-solid border-[color:var(--color-border-strong)] bg-[var(--color-level1)] p-5';
const PILL = 'inline-flex items-center gap-2 h-8 px-3.5 rounded-full border-none text-[13px] font-semibold cursor-pointer transition-colors bg-[var(--color-level2)] text-[var(--color-text)] hover:bg-[var(--color-level3)] disabled:opacity-45 disabled:cursor-default';
const PRIMARY = 'inline-flex items-center gap-2 h-8 px-3.5 rounded-full border-none text-[13px] font-semibold cursor-pointer transition-colors bg-[var(--brand-500)] text-white hover:bg-[var(--brand-700)] disabled:opacity-45 disabled:cursor-default';
const MUTED = 'text-[var(--color-text-secondary)]';

/* ── Data ── */
const USERS: [string, string, number][] = [['Priya N.', 'Admin', 12], ['Marcus T.', 'Approver', 64], ['Dana K.', 'Admin', 131], ['d.kim', 'Approver', 203], ['j.alvarez', 'Viewer', 94], ['a.osei', 'Viewer', 27], ['m.rossi', 'Viewer', 340]];

type Event = { time: string; title: string; meta: string };
const INITIAL_ACTIVITY: Event[] = [
  { time: 'Oct 20, 2:41 PM', title: 'Password reset requested for j.alvarez', meta: 'Priya N. · pending 2nd admin' },
  { time: 'Oct 20, 1:58 PM', title: 'Policy edited: Withdrawals over $250k', meta: 'Priya N.' },
  { time: 'Oct 20, 1:12 PM', title: 'Login methods changed: No restriction → Google, Passkey', meta: 'Marcus T.' },
  { time: 'Oct 20, 12:40 PM', title: 'Step-up challenge passed: j.alvarez verified with a passkey', meta: 'j.alvarez' },
  { time: 'Oct 20, 12:31 PM', title: 'Access denied: email and password login is blocked', meta: 'm.rossi' },
  { time: 'Oct 20, 11:30 AM', title: 'API token created: Reconciliation service', meta: 'Marcus T. · expires in 90 days' },
  { time: 'Oct 20, 10:02 AM', title: 'Login from new device', meta: 'd.kim · San Jose, US' },
  { time: 'Oct 19, 4:15 PM', title: 'Trusted IP added: Treasury VPN (log-only)', meta: 'Priya N.' },
  { time: 'Oct 19, 11:08 AM', title: 'Role changed: Approver → Admin', meta: 'Dana K.' },
];

const IPS = [['Office, SF', '203.0.113.0/28', 'UI login', 'Priya N.', 'Never', 'Active'], ['CI runner', '198.51.100.24', 'API tokens', 'Marcus T.', 'Jan 31, 2027', 'Active'], ['Treasury VPN', '192.0.2.0/27', 'Withdrawals', 'Priya N.', 'Never', 'Log-only']];

const nowStr = () => new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

/* ── Small shared pieces ── */
const Seg: React.FC<{ value: string; options: [string, string][]; onChange: (v: string) => void }> = ({ value, options, onChange }) => (
  <div className="rs-segment-control" style={{ margin: 0, flexWrap: 'wrap' }}>
    {options.map(([v, l]) => <button key={v} className={`rs-segment-btn${value === v ? ' active' : ''}`} style={{ flex: 'none', padding: '6px 12px', fontSize: 13 }} onClick={() => onChange(v)}>{l}</button>)}
  </div>
);
const Toggle: React.FC<{ on: boolean; onClick: () => void; label: string; disabled?: boolean }> = ({ on, onClick, label, disabled }) => (
  <div role="switch" aria-checked={on} aria-disabled={disabled} aria-label={label} tabIndex={disabled ? -1 : 0} className={`rs-toggle-track${on ? ' on' : ''}`} style={{ width: 40, height: 22, ...(disabled ? { opacity: 0.55, cursor: 'not-allowed' } : {}) }} onClick={() => { if (!disabled) onClick(); }} onKeyDown={e => { if (!disabled && (e.key === 'Enter' || e.key === ' ')) onClick(); }}>
    <div className="rs-toggle-thumb" style={{ width: 17, height: 17, top: 2.5, left: on ? 20.5 : 2.5 }} />
  </div>
);
/** Checkbox dropdown: the trigger always shows what's chosen, the list explains each option. */
const MultiSelect: React.FC<{ value: string[]; options: { id: string; label: string; help: string }[]; onChange: (v: string[]) => void; empty: string }> = ({ value, options, onChange, empty }) => {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0 });
  const btn = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (!open) return;
    const update = () => { const r = btn.current?.getBoundingClientRect(); if (r) { const w = Math.max(r.width, 360); setPos({ top: r.bottom + 8, left: Math.max(16, Math.min(r.left, window.innerWidth - w - 16)), width: w }); } };
    update();
    const close = (e: globalThis.Event) => { if (!(e.target as HTMLElement)?.closest?.(".ms-list")) setOpen(false); };
    window.addEventListener('resize', update); window.addEventListener('scroll', close, true);
    return () => { window.removeEventListener('resize', update); window.removeEventListener('scroll', close, true); };
  }, [open]);
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter(x => x !== id) : [...value, id]);
  return (
    <>
      <button ref={btn} type="button" className="kyc-form-select text-left" style={{ width: 300 }} onClick={() => setOpen(o => !o)}>
        {value.length === 0 ? <span className="text-[var(--color-text-muted)]">{empty}</span> : value.map(v => options.find(o => o.id === v)?.label).join(', ')}
      </button>
      {open && ReactDOM.createPortal(
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 999 }} onClick={() => setOpen(false)} />
          <div className="mr-rm-dropdown ms-list" style={{ position: 'fixed', top: pos.top, left: pos.left, width: pos.width, right: 'auto', zIndex: 1000 }}>
            {options.map(o => (
              <label key={o.id} className={`mr-rm-role${value.includes(o.id) ? ' selected' : ''}`} style={{ gap: 14 }}>
                <input type="checkbox" className="mr-check" checked={value.includes(o.id)} onChange={() => toggle(o.id)} />
                <div className="mr-rm-role-main flex-1">
                  <div className="mr-rm-role-name" style={{ fontWeight: 400 }}>{o.label}</div>
                  {o.help && <div className="mr-rm-role-meta">{o.help}</div>}
                </div>
              </label>
            ))}
          </div>
        </>,
        document.body,
      )}
    </>
  );
};

const Callout: React.FC<{ tone: 'info' | 'warn' | 'bad'; children: React.ReactNode }> = ({ tone, children }) => (
  <div className="flex items-start gap-3 rounded-xl px-4 py-3 text-[14px] leading-relaxed text-[var(--color-text)]"
    style={{ background: tone === 'bad' ? 'rgba(248,113,113,.10)' : tone === 'warn' ? 'rgba(235,197,94,.12)' : 'var(--brand-a100)', border: `1px solid ${tone === 'bad' ? 'var(--color-danger)' : tone === 'warn' ? 'rgba(235,197,94,.5)' : 'var(--brand-a200)'}` }}>
    <svg className="shrink-0 mt-0.5" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" style={{ color: tone === 'bad' ? 'var(--color-danger)' : tone === 'warn' ? '#ff9c11' : 'var(--brand-500)' }}>
      <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
    <div className="min-w-0 flex-1">{children}</div>
  </div>
);
const Plain: React.FC<{ children: React.ReactNode }> = ({ children }) => <p className={`text-[14px] ${MUTED}`}>{children}</p>;
const Divider = () => <div className="my-4" style={{ borderTop: '1px solid var(--color-border)' }} />;
const Card: React.FC<{ title?: string; hint?: string; children: React.ReactNode; className?: string }> = ({ title, hint, children, className }) => (
  <div className={`${CARD} ${className ?? ''}`}>
    {title && <h2 className="text-[18px] font-normal text-[var(--color-text)]">{title}</h2>}
    {hint && <p className={`text-[14px] ${MUTED} mt-0.5 mb-3`}>{hint}</p>}
    {children}
  </div>
);
/** Un-carded group: heading + hint, content below. Dividers live between settings inside the group only. */
const Section: React.FC<{ title: string; hint?: string; action?: React.ReactNode; children: React.ReactNode }> = ({ title, hint, action, children }) => (
  <section>
    <div className={`flex items-start justify-between gap-4 ${hint ? 'mb-4' : 'mb-4'}`}>
      <div>
        <h2 className="text-[20px] font-normal text-[var(--color-text)]">{title}</h2>
        {hint && <p className={`text-[14px] ${MUTED} mt-0.5`}>{hint}</p>}
      </div>
      {action}
    </div>
    <div>{children}</div>
  </section>
);
const Row: React.FC<{ title: string; desc?: string; right?: React.ReactNode; first?: boolean }> = ({ title, desc, right }) => (
  <div className="flex items-center gap-3 py-2.5">
    <div className="flex-1 min-w-0"><div className="text-[15px] text-[var(--color-text)]">{title}</div>{desc && <div className={`text-[13px] ${MUTED}`}>{desc}</div>}</div>
    {right}
  </div>
);

const Setting: React.FC<{ title: string; desc: string; counts?: boolean; control: React.ReactNode; panel?: React.ReactNode }> = ({ title, desc, counts, control, panel }) => (
  <div className="py-8 border-solid [border-width:1px_0_0_0] border-[color:var(--color-border)] first:[border-width:0] first:pt-0">
    <div className="flex items-start justify-between gap-6">
      <div className="min-w-0">
        <div className="text-[16px] font-medium text-[var(--color-text)]">{title} {counts && <span className="text-[12px] font-medium text-[var(--brand-500)] ml-1">Counts toward score</span>}</div>
        <div className={`text-[14px] ${MUTED} max-w-[62ch]`}>{desc}</div>
      </div>
      <div className="shrink-0">{control}</div>
    </div>
    {panel && <div className="mt-4 flex flex-col gap-3">{panel}</div>}
  </div>
);
const TableWrap: React.FC<{ head: string[]; widths?: string[]; sticky?: boolean; children: React.ReactNode }> = ({ head, widths, sticky, children }) => (
  <div>
    <table className="w-full table-fixed border-separate border-spacing-0">
      {widths && <colgroup>{widths.map((w, i) => <col key={i} style={{ width: w }} />)}</colgroup>}
      <thead>
        <tr>{head.map((h, i) => <th key={h + i} className={`${TH}${sticky ? ' sticky top-14 z-10' : ''} ${i === 0 ? 'rounded-l-[11px]' : ''} ${i === head.length - 1 ? 'rounded-r-[11px]' : ''}`}>{h}</th>)}</tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);

/** First column of every table: primary label with a secondary line beneath, like the Whitelist Destinations table. */
const TwoLine: React.FC<{ title: string; sub?: string }> = ({ title, sub }) => (
  <>
    <div className="text-[16px] font-normal text-[var(--color-text)] mb-0.5">{title}</div>
    {sub && <div className="text-[14px] text-[var(--color-text-secondary)]">{sub}</div>}
  </>
);

/* Modal — every modal ends in Cancel + Confirm */
const Dialog: React.FC<{ title: string; onClose: () => void; onConfirm: () => void; confirmLabel?: string; danger?: boolean; disabled?: boolean; children: React.ReactNode }> = ({ title, onClose, onConfirm, confirmLabel = 'Confirm', danger, disabled, children }) => (
  <div className="wf-overlay open" style={{ zIndex: 900 }} onClick={onClose}>
    <div className="mr-rm-modal" style={{ height: 'auto', width: 560 }} onClick={e => e.stopPropagation()}>
      <div className="mr-rm-header">
        <span className="mr-rm-title">{title}</span>
        <button className="mr-rm-close" onClick={onClose}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg></button>
      </div>
      <div className="px-7 pt-5 flex flex-col gap-4 text-left overflow-y-auto">{children}</div>
      <div className="mr-rm-footer" style={{ marginTop: 24 }}>
        <button className="mr-rm-btn-cancel" onClick={onClose}>Cancel</button>
        <button className="mr-rm-btn-save" disabled={disabled} style={danger ? { background: 'var(--color-danger)' } : undefined} onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </div>
  </div>
);

/** Who is looking at this page, for the lockout guard. */
const ME = { method: 'Google', hasPasskey: true };
const LOGIN_OPTIONS = [
  { id: 'Google', label: 'Google', help: '' },
  { id: 'Enterprise SSO', label: 'Enterprise SSO', help: '' },
  { id: 'Passkey', label: 'Passkey', help: '' },
];
const PEOPLE = ['Priya N.', 'Dana K.', 'Marcus T.', 'd.kim'];
type Recovery = { twofa: 'self' | 'admin'; pw: 'self' | 'admin'; cooling: boolean; delay: string };
const RESET_REQUESTS = [
  { id: 'r1', who: 'j.alvarez', kind: 'Password reset', when: '12 min ago' },
  { id: 'r2', who: 'd.kim', kind: '2FA reset', when: '1 hour ago' },
];
// Sample population (40 people) used for the impact preview.
const POP = { email: 24, Google: 12, 'Enterprise SSO': 3, Passkey: 1, passkeyEnrolled: 9 };

type ModalState = { kind: 'recovery' } | { kind: 'holders' } | { kind: 'resetReq'; req: typeof RESET_REQUESTS[number] } | { kind: 'login' } | { kind: 'ip' } | null;

interface Props { isLight: boolean; onThemeToggle: () => void; membersApi: MembersRolesApi; onChatOpen?: () => void }

export const SecurityCenterPage: React.FC<Props> = ({ isLight, onThemeToggle, membersApi, onChatOpen }) => {
  const [tab, setTab] = useState<Tab>('overview');
  const [modal, setModal] = useState<ModalState>(null);
  const [policies, setPolicies] = useState<SentencePolicy[]>(VISIBLE_POLICIES);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [activity, setActivity] = useState<Event[]>(INITIAL_ACTIVITY);
  const [ips, setIps] = useState(IPS);
  const [search, setSearch] = useState('');
  const snack = useRef<SnackbarHandle>(null);
  const toast = (m: string) => snack.current?.show(m, false);

  // Login settings
  // Login methods (empty = no restriction) and passkey-only 2FA. Draft until saved through the impact review.
  const [login, setLogin] = useState<string[]>([]);
  const [passkey2fa, setPasskey2fa] = useState(false);
  const [savedLogin, setSavedLogin] = useState<string[]>([]);
  const [savedPasskey2fa, setSavedPasskey2fa] = useState(false);
  // Credential recovery (POL-1353): applied settings, a draft being edited, and a change waiting on a second holder.
  const [holders, setHolders] = useState<string[]>(['Priya N.']);
  const [holdersDraft, setHoldersDraft] = useState<string[]>([]);
  const [rec, setRec] = useState<Recovery>({ twofa: 'self', pw: 'self', cooling: false, delay: '24' });
  const [recDraft, setRecDraft] = useState<Recovery>({ twofa: 'self', pw: 'self', cooling: false, delay: '24' });
  const [pendingRec, setPendingRec] = useState<Recovery | null>(null);
  const [requests, setRequests] = useState(RESET_REQUESTS);
  const [pwAge, setPwAge] = useState('never');
  const [pwWarn, setPwWarn] = useState('7');
  const [toggles, setToggles] = useState({ notif: true });
  const [timeout_, setTimeout_] = useState('30');
  const [expiry, setExpiry] = useState('90');
  const [domains, setDomains] = useState('bitgo.com');
  const flip = (k: keyof typeof toggles) => setToggles(t => ({ ...t, [k]: !t[k] }));

  // Modal form fields
  const [ipForm, setIpForm] = useState({ label: '', cidr: '' });
  const openModal = (m: ModalState) => setModal(m);
  const log = (title: string, meta: string) => setActivity(a => [{ time: nowStr(), title, meta }, ...a]);
  const close = () => setModal(null);


  /* ── Tabs ── */
  const activeN = policies.filter(p => p.status === 'Active' && p.policyState !== 'Pending approval').length;
  const pendingN = policies.filter(p => p.status === 'Active' && p.policyState === 'Pending approval').length;
  const archivedN = policies.filter(p => p.status === 'Archived').length;
  const Stat: React.FC<{ n: number | string; label: string }> = ({ n, label }) => (
    <div><div className="text-[28px] leading-none text-[var(--color-text)]">{n}</div><div className={`text-[13px] ${MUTED} mt-1.5`}>{label}</div></div>
  );
  const overview = (
    <div className="grid gap-6" style={{ gridTemplateColumns: 'repeat(6, minmax(0, 1fr))' }}>
      {/* AI summary — across the whole Security Center */}
      <div className="rounded-xl p-5 border border-dashed border-[color:var(--brand-500)] bg-[var(--color-level1)]" style={{ gridColumn: 'span 6' }}>
        <div className="flex items-center gap-6">
          <div className="shrink-0 text-center">
            <svg width="112" height="112" viewBox="0 0 112 112">
              <circle cx="56" cy="56" r="46" fill="none" stroke="var(--color-border)" strokeWidth="10" />
              <circle cx="56" cy="56" r="46" fill="none" stroke="var(--brand-500)" strokeWidth="10" strokeLinecap="round" strokeDasharray={2 * Math.PI * 46} strokeDashoffset={2 * Math.PI * 46 * 0.18} transform="rotate(-90 56 56)" />
              <text x="56" y="63" textAnchor="middle" fontSize="28" fontWeight="500" fill="var(--color-text)">82</text>
            </svg>
            <div className={`text-[12px] ${MUTED} -mt-1`}>Security score</div>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-2"><Badge tone="brand">AI summary</Badge><span className={`text-[13px] ${MUTED}`}>Across your whole Security Center · 6 of 8 recommended protections in place</span></div>
            <p className="text-[15px] leading-relaxed text-[var(--color-text)] max-w-[90ch] mb-3">
              Your security score is <b>82</b>. Policies blocked <b>18</b> withdrawals in the last 7 days, and <b>{activeN}</b> policies are active{pendingN > 0 ? <> with <b>{pendingN}</b> waiting on approval</> : null}. The biggest gaps are <b>3 wallets with no policy</b> and <b>passkey-only 2FA isn’t required</b>. You have <b>{DESTINATION_SUMMARY.pending}</b> whitelist destinations pending approval, and <b>2 withdrawals</b> are waiting for you to review.
            </p>
            <div className="flex gap-2"><button className={PRIMARY} onClick={() => setTab('policies')}>Close policy gaps</button><button className={PILL} onClick={() => setTab('baseline')}>Review access controls</button></div>
          </div>
        </div>
      </div>

      {/* Row 1 */}
      <Card className="col-span-3" title="Policy overview" hint="Where your policies stand today">
        <div className="grid grid-cols-3 gap-4 mb-4"><Stat n={activeN} label="Active" /><Stat n={pendingN} label="Pending" /><Stat n={archivedN} label="Archived" /></div>
        <Divider />
        <div className={`text-[12px] font-semibold uppercase tracking-[0.06em] ${MUTED}`}>Frequently triggered · 30 days</div>
        {[['Video ID', 'Withdrawals over $250,000 from custody wallets', '14'], ['Unverified address', 'Withdrawals to unverified addresses', '9']].map(r => (
          <Row key={r[0]} title={r[0]} desc={r[1]} right={<span className={`text-[13px] ${MUTED} whitespace-nowrap`}>{r[2]} triggers</span>} />
        ))}
        <button className={`${PILL} mt-2`} onClick={() => setTab('policies')}>View policies</button>
      </Card>
      <Card className="col-span-3" title="Blocked by policy" hint="Impact on withdrawals · last 7 days">
        <div className="grid grid-cols-3 gap-4 mb-4"><Stat n={18} label="Blocked" /><Stat n="$2.4M" label="Value stopped" /><Stat n={3} label="Wallets affected" /></div>
        <Divider />
        <div className={`text-[12px] font-semibold uppercase tracking-[0.06em] ${MUTED}`}>Most blocked wallets · 7 days</div>
        {[['Treasury Hot', 'Mostly non-whitelisted destinations', '11 blocked'], ['Ops Hot Wallet', 'Mostly fiat limits exceeded', '5 blocked'], ['Staking Ops', 'Mostly unverified addresses', '2 blocked']].map(r => (
          <Row key={r[0]} title={r[0]} desc={r[1]} right={<span className={`text-[13px] ${MUTED} whitespace-nowrap`}>{r[2]}</span>} />
        ))}
      </Card>
      <Card className="col-span-3" title="Whitelist destinations" hint="Addresses and wallets funds can be sent to">
        <div className="grid grid-cols-3 gap-4 mb-4"><Stat n={DESTINATION_SUMMARY.total} label="Destinations" /><Stat n={DESTINATION_SUMMARY.pending} label="Pending" /><Stat n={DESTINATION_SUMMARY.multiLabel} label="Multi-label" /></div>
        <Divider />
        <div className={`text-[12px] font-semibold uppercase tracking-[0.06em] ${MUTED}`}>Frequently used · 30 days</div>
        {[['Cold Storage Main', 'bc1qxy2kgd…hx0wlh · BTC', '42'], ['ETH Operating Wallet', '0x71C7656E…d8976F · ETH', '31']].map(r => (
          <Row key={r[0]} title={r[0]} desc={r[1]} right={<span className={`text-[13px] ${MUTED} whitespace-nowrap`}>{r[2]} sends</span>} />
        ))}
        <button className={`${PILL} mt-2`} onClick={() => setTab('destinations')}>View destinations</button>
      </Card>
      <Card className="col-span-3" title="User changes" hint="People added, changed or removed">
        <div className="grid grid-cols-3 gap-4 mb-4"><Stat n={3} label="Invited" /><Stat n={2} label="Role changes" /><Stat n={1} label="Removed" /></div>
        <Divider />
        <div className={`text-[12px] font-semibold uppercase tracking-[0.06em] ${MUTED}`}>Recent changes · 30 days</div>
        {[['Role changed: Approver → Admin', 'Dana K.', 'Oct 19'], ['Invited m.rossi', 'Priya N.', 'Oct 12']].map(r => (
          <Row key={r[0]} title={r[0]} desc={r[1]} right={<span className={`text-[13px] ${MUTED} whitespace-nowrap`}>{r[2]}</span>} />
        ))}
        <button className={`${PILL} mt-2`} onClick={() => setTab('users')}>View users</button>
      </Card>


      <Card className="col-span-3" title="Needs attention" hint="What needs you to act, and gaps in your setup">
        {([['2 withdrawals waiting for approval', 'Treasury Hot · oldest 41 min', 'Review', 'warning', 'policies'], ['KYT alert: deposit from flagged address', '0.42 BTC · Treasury Cold', 'High', 'danger', 'activity'], ['Gap: passkey-only 2FA isn’t required', 'Access Controls · Authentication', 'Enable', 'danger', 'baseline'], ['Gap: 3 wallets have no policy', 'Staking Ops, Test Wallet 2, Legacy BTC', 'Add policy', 'warning', 'policies'], ['Gap: no trusted IPs for API tokens', 'Access Controls · Trusted IPs', 'Review', 'warning', 'baseline'], ['API token expires in 6 days', 'Reconciliation service', 'Rotate', 'warning', 'baseline'], ['Dormant user: 94 days', 'j.alvarez@acme.example', 'Review', 'neutral', 'users']] as [string, string, string, BadgeTone, Tab][]).map((r, i) => (
          <Row key={r[0]} first={i === 0} title={r[0]} desc={r[1]} right={<button className={PILL} onClick={() => setTab(r[4])}>{r[2]}</button>} />
        ))}
      </Card>
      <Card className="col-span-3" title="Recent activity" hint="Last 5 events">
        {activity.slice(0, 5).map((a, i) => <Row key={i} first={i === 0} title={a.title} desc={a.meta} right={<span className={`text-[13px] ${MUTED}`}>{a.time}</span>} />)}
        <button className={`${PILL} mt-2`} onClick={() => setTab('activity')}>View all</button>
      </Card>
    </div>
  );

  const q = search.trim().toLowerCase();
  const policiesTab = (
    <PoliciesPage
      embedded isLight={isLight} onThemeToggle={onThemeToggle}
      policies={policies} onPoliciesChange={setPolicies} onEvent={log}
    />
  );

  const destinationsTab = <DestinationsPage embedded isLight={isLight} onThemeToggle={onThemeToggle} />;

  const onlyPasskey = login.length === 1 && login[0] === 'Passkey';
  const loginDirty = [...login].sort().join() !== [...savedLogin].sort().join() || passkey2fa !== savedPasskey2fa;
    // Impact + lockout guard for the review modal
  const passkeyOnly = passkey2fa || onlyPasskey;
  const blockedLogin = login.length === 0 ? 0 : POP.email + (login.includes('Google') ? 0 : POP.Google) + (login.includes('Enterprise SSO') ? 0 : POP['Enterprise SSO']) + (login.includes('Passkey') ? 0 : POP.Passkey);
  const stepUp = passkeyOnly ? ((login.length === 0 || login.includes('Google') ? POP.Google : 0) + (login.length === 0 || login.includes('Enterprise SSO') ? POP['Enterprise SSO'] : 0) + (login.length === 0 ? POP.email : 0)) : 0;
  const notEnrolled = passkeyOnly ? 40 - POP.passkeyEnrolled : 0;
  const meMethodBlocked = login.length > 0 && !login.includes(ME.method);
  const meLockedOut = meMethodBlocked && !(login.includes('Passkey') && ME.hasPasskey);
  const meNoPasskey = passkeyOnly && !ME.hasPasskey;
  const recDirty = JSON.stringify(recDraft) !== JSON.stringify(pendingRec ?? rec);
  const adminOnlyDraft = recDraft.twofa === 'admin' || recDraft.pw === 'admin';
  const needsHolders = adminOnlyDraft && holders.length < 2;
  const holdersOk = holders.length >= 2;
  const enforcing = rec.twofa === 'admin' || rec.pw === 'admin';
  const modeLabel = (m: 'self' | 'admin') => m === 'admin' ? 'Admin-only' : 'Self-service via BitGo Support';
  const baseline = (
    <div className="flex flex-col gap-14">
      <Section title="Authentication">
        <Setting title="Login methods" counts desc="Choose how people can log in to this enterprise. Email and password login is blocked once a login method is selected. Leave empty for no restriction."
          control={<MultiSelect value={login} onChange={setLogin} options={LOGIN_OPTIONS} empty="No restriction (any method)" />} />
        <Setting title="Two-factor authentication" counts desc="Require passkeys only. People who log in with a passkey are already verified and won't be asked again."
          control={<Toggle on={passkey2fa || onlyPasskey} disabled={onlyPasskey} onClick={() => setPasskey2fa(v => !v)} label="Require passkeys only" />}
          panel={onlyPasskey
            ? <Plain>Passkey is the only allowed login method, so every login already satisfies this.</Plain>
            : passkey2fa ? <Plain>People who log in with Google or Enterprise SSO verify with a passkey right after logging in. Codes from an authenticator app don't work.</Plain> : undefined} />
        {loginDirty && (
          <div className="flex gap-2 pb-4">
            <button className={PRIMARY} onClick={() => openModal({ kind: 'login' })}>Review impact and save</button>
            <button className={PILL} onClick={() => { setLogin(savedLogin); setPasskey2fa(savedPasskey2fa); }}>Discard changes</button>
          </div>
        )}
        <Setting title="Password expiration" counts desc="Require everyone to change their password on a schedule. This is separate from a reset, because they use their current password to do it."
          control={<Seg value={pwAge} onChange={setPwAge} options={[['never', 'Never'], ['30', '30 days'], ['60', '60 days'], ['90', '90 days'], ['180', '180 days']]} />}
          panel={savedLogin.length > 0 ? <Plain>Doesn't apply while Login methods blocks email and password login. Change it above to use password expiration.</Plain> : pwAge === 'never' ? <Plain>No expiration is set.</Plain> : <>
            <Plain>{USERS.filter(u => u[2] >= +pwAge).length} of {USERS.length} users already exceed {pwAge} days and will be asked to change their password at next login.</Plain>
            <div><div className={`text-[13px] ${MUTED} mb-1.5`}>Remind people before it expires</div><Seg value={pwWarn} onChange={setPwWarn} options={[['3', '3 days'], ['7', '7 days'], ['14', '14 days']]} /></div>
            <div><button className={PRIMARY} onClick={() => { log(`Password expiration changed: Never → ${pwAge} days`, 'You'); toast('Password expiration saved and logged'); }}>Save expiration</button></div>
          </>} />
      </Section>
      <Section title="Credential recovery" hint="Decide who can reset a password or 2FA when someone loses access.">
        <Setting title="Credential recovery holders" desc="People with the credential recovery permission. They approve resets for the people in this enterprise, and can't reset their own. Admins don't get this permission by default."
          control={<button className={PILL} onClick={() => { setHoldersDraft(holders); openModal({ kind: 'holders' }); }}>Manage holders</button>}
          panel={<>
            <div className="flex flex-wrap items-center gap-2">
              {holders.map(h => <span key={h} className="mr-badge neutral">{h}</span>)}
              <Badge tone={holdersOk ? 'success' : 'warning'}>{holdersOk ? `${holders.length} holders` : `${holders.length} of 2 required`}</Badge>
            </div>
            {!holdersOk && <Plain>Admin-only resets need at least 2 active holders. The last holder can't be removed while it's on.</Plain>}
          </>} />
        <Setting title="2FA resets" desc="Who can reset someone's two-factor authentication."
          control={<Seg value={recDraft.twofa} onChange={v => setRecDraft(d => ({ ...d, twofa: v as 'self' | 'admin' }))} options={[['self', 'Self-service via BitGo Support'], ['admin', 'Admin-only']]} />}
          panel={recDraft.twofa === 'admin' ? <>
            <Plain>Requests go to the credential recovery holders instead of BitGo Support. People see the same confirmation either way, so nothing about this setting is revealed to them.</Plain>
            <div className="flex items-center gap-3">
              <Toggle on={recDraft.cooling} onClick={() => setRecDraft(d => ({ ...d, cooling: !d.cooling }))} label="Cooling-off delay" />
              <span className="text-[14px] text-[var(--color-text)]">Cooling-off delay before a 2FA reset takes effect</span>
              {recDraft.cooling && <Seg value={recDraft.delay} onChange={v => setRecDraft(d => ({ ...d, delay: v }))} options={[['24', '24 hours'], ['48', '48 hours'], ['72', '72 hours']]} />}
            </div>
            {recDraft.cooling && <Plain>The person and the other holders are notified and can cancel during the delay.</Plain>}
          </> : undefined} />
        <Setting title="Password resets" desc="Who can reset someone's password."
          control={<Seg value={recDraft.pw} onChange={v => setRecDraft(d => ({ ...d, pw: v as 'self' | 'admin' }))} options={[['self', 'Self-service via BitGo Support'], ['admin', 'Admin-only']]} />}
          panel={recDraft.pw === 'admin' ? <Plain>Requests go to the credential recovery holders. Holders never see or set the password. On approval, the person gets a reset link.</Plain> : undefined} />
        {pendingRec && (
          <div className="flex flex-wrap items-center gap-3 pb-4">
            <Badge tone="warning">Pending approval</Badge>
            <span className={`text-[14px] ${MUTED}`}>A second credential recovery holder needs to approve: 2FA resets {modeLabel(pendingRec.twofa)}, password resets {modeLabel(pendingRec.pw)}.</span>
            <button className={PILL} onClick={() => { setRec(pendingRec); setPendingRec(null); log(`Credential recovery changed: 2FA resets ${modeLabel(pendingRec.twofa)}, password resets ${modeLabel(pendingRec.pw)}`, 'Dana K. approved'); toast('Change approved by Dana K. (simulated)'); }}>Approve as second holder (prototype)</button>
          </div>
        )}
        {recDirty && (
          <div className="flex gap-2 pb-4">
            <button className={PRIMARY} onClick={() => openModal({ kind: 'recovery' })}>Review and request approval</button>
            <button className={PILL} onClick={() => setRecDraft(pendingRec ?? rec)}>Discard changes</button>
          </div>
        )}
        {enforcing && (
          <div className="pt-4">
            <div className="text-[16px] font-medium text-[var(--color-text)] mb-3">Reset requests</div>
            <TableWrap head={['Person', 'Request', 'Requested', '']} widths={['35%', '25%', '25%', '15%']}>
              {requests.length === 0 && <tr><td colSpan={4} className={`${TD} text-center`}>No pending requests.</td></tr>}
              {requests.map(r => (
                <tr key={r.id} className="tbl-row-hover">
                  <td className="px-4 py-[14px] align-middle"><TwoLine title={r.who} /></td>
                  <td className={TD}>{r.kind}</td>
                  <td className={TD}>{r.when}</td>
                  <td className="px-4 py-[14px] align-middle text-right">
                    <Menu variant="kebab" items={[
                      { label: 'Approve', onClick: () => openModal({ kind: 'resetReq', req: r }) },
                      { label: 'Deny', danger: true, icon: <TrashIcon />, onClick: () => { setRequests(l => l.filter(x => x.id !== r.id)); log(`${r.kind} denied for ${r.who}`, 'You'); toast('Request denied'); } },
                    ]} />
                  </td>
                </tr>
              ))}
            </TableWrap>
          </div>
        )}
      </Section>
      <Section title="Sessions, tokens and users">
        <Setting title="Session timeout" desc="Sign people out after inactivity." control={<Seg value={timeout_} onChange={setTimeout_} options={[['15', '15 min'], ['30', '30 min'], ['60', '1 hour']]} />} />
        <Setting title="Default API token expiry" desc="Applies to newly created tokens." control={<Seg value={expiry} onChange={setExpiry} options={[['30', '30 days'], ['90', '90 days'], ['180', '180 days']]} />} />
        <Setting title="Allowed email domains for invites" desc="Only these domains can be invited." control={<input className="kyc-form-input" style={{ width: 240 }} value={domains} onChange={e => setDomains(e.target.value)} aria-label="Allowed domains" />} />
        <Setting title="Security alert routing" desc="Send security events to email and your webhook." control={<Toggle on={toggles.notif} onClick={() => flip('notif')} label="Security alert routing" />} />
      </Section>
      <Section title="Trusted IP addresses" hint="Policies and settings can use these lists as conditions."
        action={<button className={PRIMARY} onClick={() => { setIpForm({ label: '', cidr: '' }); openModal({ kind: 'ip' }); }}>Add IP</button>}>
        <div className="mb-4"><Plain>Your current IP, 203.0.113.77, is not on the list. Enforcing now could lock you out. Keep a second admin and the break-glass path ready.</Plain></div>
        <TableWrap head={['Label', 'Scope', 'Added by', 'Expiry', 'Status', '']} widths={['30%', '18%', '14%', '14%', '14%', '10%']}>
          {ips.map(r => (
            <tr key={r[0] + r[1]} className="tbl-row-hover">
              <td className="px-4 py-[14px] align-middle"><TwoLine title={r[0]} sub={r[1]} /></td>
              <td className="px-4 py-[14px] align-middle"><span className="mr-badge neutral">{r[2]}</span></td>
              <td className={TD}>{r[3]}</td>
              <td className={TD}>{r[4]}</td>
              <td className="px-4 py-[14px] align-middle"><Badge tone={r[5] === 'Active' ? 'success' : 'warning'}>{r[5]}</Badge></td>
              <td className="px-4 py-[14px] align-middle text-right">
                <Menu variant="kebab" items={[{ label: 'Edit Scope', onClick: () => toast('Edit scope (prototype)') }, { label: 'Remove', danger: true, icon: <TrashIcon />, onClick: () => { setIps(l => l.filter(x => x !== r)); toast('Trusted IP removed'); } }]} />
              </td>
            </tr>
          ))}
        </TableWrap>
      </Section>
    </div>
  );

  const [usersSearch, setUsersSearch] = useState('');
  const uq = usersSearch.trim().toLowerCase();
  const shownMembers = membersApi.members.filter(m => !uq || m.name.toLowerCase().includes(uq) || m.email.toLowerCase().includes(uq));
  const usersTab = (
    <>
      <div className="sticky top-0 z-20 bg-[var(--color-level1)] flex items-center gap-3 h-14">
        <FilterChips filters={['Status']} />
        <div className="w-[220px] shrink-0"><SearchField value={usersSearch} onChange={setUsersSearch} placeholder="Search" /></div>
      </div>
      <MembersTable members={shownMembers} api={membersApi} onRowClick={setSelectedMember} readOnly />
    </>
  );

  const activityTab = (
    <>
      <div className="sticky top-0 z-20 bg-[var(--color-level1)] flex items-center gap-3 h-14">
        <FilterChips filters={[{ label: 'Event Type', options: ['All event types', 'Policy changes', 'Settings', 'Logins'] }, { label: 'Date', options: ['Last 7 days', 'Last 30 days'] }]} />
        <div className="w-[220px] shrink-0"><SearchField value={search} onChange={setSearch} placeholder="Search events" /></div>
        <div className="flex-1" />
        <button className={PILL} onClick={() => toast('Export started (prototype)')}>Export CSV</button>
      </div>
      <TableWrap sticky head={['Event', 'Type', 'Date']} widths={['50%', '20%', '30%']}>
        {activity.filter(a => !q || a.title.toLowerCase().includes(q)).map((a, i) => {
          const type = a.title.startsWith('Policy') ? 'Policy' : /Login/.test(a.title) ? 'Login' : /Role|Invited/.test(a.title) ? 'Users' : 'Settings';
          return (
            <tr key={i} className="tbl-row-hover">
              <td className="px-4 py-[14px] align-middle"><TwoLine title={a.title} sub={a.meta} /></td>
              <td className="px-4 py-[14px] align-middle"><span className="mr-badge neutral">{type}</span></td>
              <td className={TD}>{a.time}</td>
            </tr>
          );
        })}
      </TableWrap>
    </>
  );

  const insights = (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl p-5 border border-dashed border-[color:var(--brand-500)]">
        <div className="flex items-center gap-2 mb-2"><Badge tone="brand">AI summary</Badge><span className={`text-[13px] ${MUTED}`}>Based on 1,284 withdrawals, Oct 2025 to Oct 2026. Numbers below are computed, not generated.</span></div>
        <p className="text-[15px] text-[var(--color-text)] max-w-[72ch] mb-3">Two of your six policies account for 91% of holds. “After-hours withdrawals” never triggered in log-only mode, and 14 withdrawals matched no policy, all from Staking Ops. Raising the $250k threshold to $400k would have released 22 holds and added no unreviewed withdrawals above $1M.</p>
        <div className="flex gap-2"><button className={PRIMARY} onClick={() => toast('Saved as a draft policy for review')}>Apply suggestion as draft</button><button className={PILL}>Edit</button><button className={PILL}>Discard</button></div>
      </div>
      <div className="grid grid-cols-3 gap-4">{[['1,284', 'Withdrawals replayed'], ['6m 12s', 'Median added approval time'], ['14', 'Matched no policy']].map(s => <div key={s[1]} className={CARD}><div className="text-[28px] text-[var(--color-text)]">{s[0]}</div><div className={`text-[14px] ${MUTED}`}>{s[1]}</div></div>)}</div>
      <Card title="Per policy, last 12 months" hint="“Always approved” means every hold ended in approval, so the rule may be noise.">
        <TableWrap head={['Policy', 'Fired', 'Approved', 'Rejected', 'Added time', 'Signal']}>
          {([['Withdrawals over $250k need 2 approvers', 212, 210, 2, '9m 40s', 'Useful', 'success'], ['New address cooling-off, 24h', 64, 61, 3, '24h', 'Useful', 'success'], ['Block non-whitelisted (Treasury Hot)', 31, 0, 31, 'n/a', 'Useful', 'success'], ['Stablecoin velocity, $1M / 24h', 48, 48, 0, '4m 05s', 'Always approved', 'warning'], ['After-hours withdrawals', 0, 0, 0, 'n/a', 'Never fired', 'neutral']] as [string, number, number, number, string, string, BadgeTone][]).map(r => (
            <tr key={r[0]}><td className={`${TDP}`}>{r[0]}</td><td className={TD}>{r[1]}</td><td className={TD}>{r[2]}</td><td className={TD}>{r[3]}</td><td className={TD}>{r[4]}</td><td className={TD}><Badge tone={r[6]}>{r[5]}</Badge></td></tr>))}
        </TableWrap>
      </Card>
    </div>
  );

  const body = { overview, policies: policiesTab, destinations: destinationsTab, baseline, users: usersTab, activity: activityTab, insights }[tab];

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[var(--color-level1)]">
      <Topbar isLight={isLight} onThemeToggle={onThemeToggle} onChatOpen={onChatOpen} />
      <div className="flex-1 overflow-y-auto px-7 pb-7">
        <div className="pt-7 mb-4">
          <div>
          <h1 className="text-[30px] font-normal text-[var(--color-text)]">Security Center</h1>
          <p className="text-[16px] font-normal text-[var(--color-text-secondary)] mt-1 max-w-[80ch]">Your protections, the decisions they make, and who changed what. Policies decide what happens to an action. Access controls define how every account signs in.</p>
          </div>
        </div>
        <div className="mr-drawer-tabs !mx-0 mb-5 overflow-x-auto">
          {TABS.map(([id, label]) => <div key={id} className={`mr-drawer-tab${tab === id ? ' active' : ''}`} onClick={() => { setTab(id); setSearch(''); }}>{label}</div>)}
        </div>
        <div className={tab === 'overview' || tab === 'baseline' || tab === 'insights' ? 'mt-[11px]' : ''}>{body}</div>
      </div>

      {modal?.kind === 'login' && (
        <Dialog title="Review impact" onClose={close} confirmLabel="Confirm" disabled={meLockedOut || meNoPasskey}
          onConfirm={() => {
            const fmt = (l: string[]) => l.length ? l.join(', ') : 'No restriction';
            if ([...login].sort().join() !== [...savedLogin].sort().join()) log(`Login methods changed: ${fmt(savedLogin)} → ${fmt(login)}`, 'You');
            if (passkey2fa !== savedPasskey2fa) log(`Passkey-only 2FA ${passkey2fa ? 'enabled' : 'disabled'}`, 'You');
            setSavedLogin(login); setSavedPasskey2fa(passkey2fa); close(); toast('Login settings saved and logged');
          }}>
          {meLockedOut && <Callout tone="bad"><b>You'd lock yourself out.</b> You're logged in with {ME.method}, which this setting would block, and you have no other allowed way in. Add {ME.method} to the list, or set up a passkey first.</Callout>}
          {!meLockedOut && meMethodBlocked && <Callout tone="warn">You're logged in with {ME.method}, which isn't allowed. After saving you'll be asked to verify with a passkey.</Callout>}
          {meNoPasskey && <Callout tone="bad">Add a passkey to your own account before requiring passkeys.</Callout>}
          <p className="text-[14px] text-[var(--color-text)]">
            {blockedLogin > 0 && <><b>{blockedLogin} of 40 people</b> will need to log in another way. </>}
            {stepUp > 0 && <><b>{stepUp}</b> will be asked to verify with a passkey after logging in. </>}
            {notEnrolled > 0 && <><b>{notEnrolled}</b> haven't set up a passkey yet. </>}
            {blockedLogin === 0 && stepUp === 0 && 'No one is affected.'}
          </p>
          <TableWrap head={['User', 'Role', 'Logs in with', 'What happens']}>
            {[['Marcus T.', 'Approver', 'Email + password'], ['Dana K.', 'Admin', 'Email + password'], ['d.kim', 'Approver', 'Google'], ['j.alvarez', 'Viewer', 'Email + password']].map(r => {
              const allowed = login.length === 0 || login.includes(r[2]);
              const what = !allowed ? 'Must log in another way' : passkeyOnly && r[2] !== 'Passkey' ? 'Passkey verification after login' : 'No change';
              return <tr key={r[0]}><td className={TD}>{r[0]}</td><td className={TD}>{r[1]}</td><td className={TD}>{r[2]}</td><td className={TD}>{what}</td></tr>;
            })}
          </TableWrap>
          <Plain>People with an active session are challenged on their next request. They can't keep going in place.</Plain>
        </Dialog>
      )}
      {modal?.kind === 'recovery' && (
        <Dialog title="Request approval" onClose={close} confirmLabel="Confirm" disabled={needsHolders}
          onConfirm={() => { setPendingRec(recDraft); log(`Credential recovery change requested: 2FA resets ${modeLabel(recDraft.twofa)}, password resets ${modeLabel(recDraft.pw)}`, 'You · waiting for a second holder'); close(); toast('Sent to a second credential recovery holder for approval'); }}>
          {needsHolders && <Callout tone="bad"><b>Add another holder first.</b> Admin-only resets need at least 2 active credential recovery holders, and you have {holders.length}.</Callout>}
          <p className="text-[14px] text-[var(--color-text)]">This change affects every person in this enterprise:</p>
          <ul className="list-disc pl-5 text-[14px] text-[var(--color-text)] flex flex-col gap-1">
            <li>2FA resets: {modeLabel(recDraft.twofa)}{recDraft.twofa === 'admin' && recDraft.cooling ? `, with a ${recDraft.delay}-hour cooling-off delay` : ''}</li>
            <li>Password resets: {modeLabel(recDraft.pw)}</li>
          </ul>
          <Plain>A second credential recovery holder has to approve it. Until they do, the current setting stays in place. BitGo Support won't be able to reset covered people's credentials once it takes effect.</Plain>
        </Dialog>
      )}
      {modal?.kind === 'holders' && (
        <Dialog title="Manage holders" onClose={close} confirmLabel="Confirm"
          disabled={JSON.stringify([...holdersDraft].sort()) === JSON.stringify([...holders].sort()) || (enforcing && holdersDraft.length < 2)}
          onConfirm={() => { setHolders(holdersDraft); log('Credential recovery holders changed', `You · ${holdersDraft.join(', ')}`); close(); toast('Holders updated'); }}>
          <p className="text-[14px] text-[var(--color-text-secondary)]">Choose who can approve password and 2FA resets. Holders can't reset their own credentials.</p>
          {enforcing && holdersDraft.length < 2 && <Callout tone="bad">Admin-only resets are on, so at least 2 holders are required. The last holder can't be removed.</Callout>}
          <div className="flex flex-col gap-1">
            {PEOPLE.map(n => (
              <label key={n} className="flex items-center gap-3 py-2 text-[16px] text-[var(--color-text)] cursor-pointer">
                <input type="checkbox" className="mr-check" checked={holdersDraft.includes(n)} onChange={() => setHoldersDraft(l => l.includes(n) ? l.filter(x => x !== n) : [...l, n])} />{n}
              </label>
            ))}
          </div>
        </Dialog>
      )}
      {modal?.kind === 'resetReq' && (
        <Dialog title={`Approve ${modal.req.kind.toLowerCase()}?`} onClose={close} confirmLabel="Confirm"
          onConfirm={() => { const r = modal.req; setRequests(l => l.filter(x => x.id !== r.id)); log(`${r.kind} approved for ${r.who}`, 'You · reset link sent'); close(); toast('Approved. A reset link was sent.'); }}>
          <p className="text-[14px] text-[var(--color-text)]">{modal.req.who} asked for a {modal.req.kind.toLowerCase()}. They'll get a reset link. You won't see or set anything.</p>
          {modal.req.kind === 'Password reset' && <Plain>If they have spending permissions on any wallets, resetting the password means a wallet administrator has to re-add them to those wallets. People without spending permissions keep their current access.</Plain>}
        </Dialog>
      )}
      {modal?.kind === 'ip' && (
        <Dialog title="Add trusted IP" onClose={close} confirmLabel="Add IP" disabled={!ipForm.label.trim() || !ipForm.cidr.trim()}
          onConfirm={() => { setIps(l => [...l, [ipForm.label, ipForm.cidr, 'UI login', 'You', 'Never', 'Log-only']]); log(`Trusted IP added: ${ipForm.label} (log-only)`, 'You'); close(); toast('IP added in log-only mode'); }}>
          <div><label className="kyc-form-label">Label</label><input className="kyc-form-input" value={ipForm.label} onChange={e => setIpForm(f => ({ ...f, label: e.target.value }))} placeholder="Chicago office" /></div>
          <div><label className="kyc-form-label">IP or CIDR</label><input className="kyc-form-input" value={ipForm.cidr} onChange={e => setIpForm(f => ({ ...f, cidr: e.target.value }))} placeholder="203.0.113.0/28" /></div>
          <div><div className={`text-[13px] ${MUTED} mb-1.5`}>Applies to</div><div className="flex gap-5 text-[14px] text-[var(--color-text)]">{[['UI login', true], ['API tokens', false], ['Withdrawals', false]].map(([l, c]) => <label key={l as string} className="flex items-center gap-2"><input type="checkbox" className="mr-check" defaultChecked={c as boolean} />{l as string}</label>)}</div></div>
          <label className="flex items-center gap-2 text-[14px] text-[var(--color-text)]"><input type="checkbox" className="mr-check" defaultChecked />Log only for 7 days before enforcing</label>
        </Dialog>
      )}
      <MemberDrawer member={selectedMember} api={membersApi} onClose={() => setSelectedMember(null)} readOnly />
      <Snackbar ref={snack} />
    </div>
  );
};
