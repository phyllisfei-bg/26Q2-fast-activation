import React, { useState, useCallback, useRef, useEffect } from 'react';
import ReactDOM from 'react-dom';
import type { SidebarProps, SecuritySubPage } from './Sidebar';
import { NavVersionToggle } from './NavVersionToggle';

/* ── icons ─────────────────────────────────────────────────────────── */
const ic = (p: React.ReactNode, s = 16) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{p}</svg>
);
const ICONS = {
  home: ic(<><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></>),
  trade: ic(<><line x1="9" y1="3" x2="9" y2="6" /><rect x="7" y="6" width="4" height="7" rx="1" /><line x1="9" y1="13" x2="9" y2="21" /><line x1="15" y1="3" x2="15" y2="10" /><rect x="13" y="10" width="4" height="6" rx="1" /><line x1="15" y1="16" x2="15" y2="21" /></>),
  stake: ic(<><circle cx="8" cy="8" r="6" /><path d="M18.09 10.37A6 6 0 1 1 10.34 18" /><path d="M7 6h1v4" /></>),
  goNetwork: ic(<><circle cx="12" cy="12" r="9" /><line x1="3" y1="12" x2="21" y2="12" /><path d="M12 3a15 15 0 0 1 4 9 15 15 0 0 1-4 9 15 15 0 0 1-4-9 15 15 0 0 1 4-9z" /></>),
  security: ic(<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />),
  reports: ic(<><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></>),
  more: ic(<><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>),
  policy: ic(<><rect x="5" y="2" width="14" height="20" rx="2" /><line x1="9" y1="7" x2="15" y2="7" /><line x1="9" y1="11" x2="15" y2="11" /><line x1="9" y1="15" x2="12" y2="15" /></>),
  whitelist: ic(<><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" /></>),
  screening: ic(<><path d="M11 20s7-3.5 7-8.75V6l-7-2.6L4 6v5.25C4 16.5 11 20 11 20z" /><circle cx="15.5" cy="14.5" r="3.5" /><line x1="18" y1="17" x2="21" y2="20" /></>),
  activity: ic(<><circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15 14" /></>),
  mint: ic(<><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>),
  defi: ic(<><path d="M12 2 2 7l10 5 10-5z" /><path d="m2 17 10 5 10-5" /><path d="m2 12 10 5 10-5" /></>),
  borrow: ic(<><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></>),
  lend: ic(<><path d="M12 21V9" /><path d="m7 14 5-5 5 5" /><path d="M5 3h14" /></>),
  search: ic(<><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></>),
  help: ic(<><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="4" /><line x1="4.93" y1="4.93" x2="9.17" y2="9.17" /><line x1="14.83" y1="14.83" x2="19.07" y2="19.07" /><line x1="14.83" y1="9.17" x2="19.07" y2="4.93" /><line x1="4.93" y1="19.07" x2="9.17" y2="14.83" /></>),
};
const PinIcon: React.FC<{ filled?: boolean }> = ({ filled }) => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 17v5" /><path d="M9 10.76V6h1a2 2 0 0 0 0-4h-4a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76z" transform="translate(0 0)" />
  </svg>
);
const Chevron: React.FC = () => (
  <svg className="nav-item-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

/* ── pinnable destinations ─────────────────────────────────────────── */
type LeafId = 'home' | 'trade' | 'stake' | 'go-network' | 'policies' | 'whitelist' | 'screening' | 'activity-log' | 'reports' | 'mint' | 'defi' | 'borrow' | 'lend';
interface Leaf { id: LeafId; label: string; icon: React.ReactNode; }

const LEAVES: Record<LeafId, Leaf> = {
  home: { id: 'home', label: 'Home', icon: ICONS.home },
  trade: { id: 'trade', label: 'Trade', icon: ICONS.trade },
  stake: { id: 'stake', label: 'Stake', icon: ICONS.stake },
  'go-network': { id: 'go-network', label: 'Go Network', icon: ICONS.goNetwork },
  policies: { id: 'policies', label: 'Policies', icon: ICONS.policy },
  whitelist: { id: 'whitelist', label: 'Whitelist Destinations', icon: ICONS.whitelist },
  screening: { id: 'screening', label: 'KYT Screening', icon: ICONS.screening },
  'activity-log': { id: 'activity-log', label: 'Activity Log', icon: ICONS.activity },
  reports: { id: 'reports', label: 'Reports', icon: ICONS.reports },
  mint: { id: 'mint', label: 'Mint', icon: ICONS.mint },
  defi: { id: 'defi', label: 'DeFi', icon: ICONS.defi },
  borrow: { id: 'borrow', label: 'Borrow', icon: ICONS.borrow },
  lend: { id: 'lend', label: 'Lend', icon: ICONS.lend },
};
const ICONS_LG: Partial<Record<LeafId, React.ReactNode>> = Object.fromEntries(
  (Object.keys(LEAVES) as LeafId[]).map(id => [id, React.isValidElement(LEAVES[id].icon)
    ? React.cloneElement(LEAVES[id].icon as React.ReactElement<{ width: number; height: number }>, { width: 18, height: 18 }) : null]),
);
const TOP: LeafId[] = ['home', 'trade', 'stake', 'go-network'];
const SECURITY: LeafId[] = ['policies', 'whitelist', 'screening', 'activity-log'];
const MORE: LeafId[] = ['mint', 'defi', 'borrow', 'lend'];

const PIN_KEY = 'fa-nav-pins';
function loadPins(): LeafId[] {
  try {
    const raw = JSON.parse(localStorage.getItem(PIN_KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((id: string): id is LeafId => id in LEAVES && !TOP.includes(id as LeafId)) : [];
  } catch { return []; }
}

export const SidebarV2: React.FC<SidebarProps> = ({
  activeItem = 'home', activeSecurity, onNavigate, onNavigateSecurity, onSearchOpen,
}) => {
  const [pins, setPins] = useState<LeafId[]>(loadPins);
  // Child options open in a flyout to the right of the nav (same pattern as the current nav)
  const [openMenu, setOpenMenu] = useState<'security' | 'more' | null>(null);
  const [flyPos, setFlyPos] = useState({ top: 0, left: 0 });
  const securityRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  const flyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!securityRef.current?.contains(t) && !moreRef.current?.contains(t) && !flyRef.current?.contains(t)) setOpenMenu(null);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const toggleMenu = (menu: 'security' | 'more', ref: React.RefObject<HTMLDivElement | null>) => {
    if (ref.current) {
      const r = ref.current.getBoundingClientRect();
      setFlyPos({ top: r.top, left: r.right + 8 });
    }
    setOpenMenu(m => (m === menu ? null : menu));
  };

  const togglePin = useCallback((id: LeafId) => {
    setPins(prev => {
      const next = prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id];
      try { localStorage.setItem(PIN_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);

  const isActive = (id: LeafId) =>
    (id === 'home' && activeItem === 'home') ||
    (id === 'trade' && activeItem === 'trade') ||
    (id === 'policies' && activeItem === 'security' && activeSecurity === 'policies') ||
    (id === 'whitelist' && activeItem === 'security' && activeSecurity === 'destinations') ||
    (id === 'screening' && activeItem === 'security' && activeSecurity === 'screening') ||
    (id === 'activity-log' && activeItem === 'security' && activeSecurity === 'activity-log');

  const go = (id: LeafId) => {
    if (id === 'home' || id === 'trade') onNavigate?.(id);
    else if (id === 'policies') onNavigateSecurity?.('policies');
    else if (id === 'whitelist') onNavigateSecurity?.('destinations' as SecuritySubPage);
    else if (id === 'screening') onNavigateSecurity?.('screening');
    else if (id === 'activity-log') onNavigateSecurity?.('activity-log');
    // Stake, Go Network, Reports, Mint, DeFi, Borrow, Lend — no prototype pages yet
  };

  const Row: React.FC<{ id: LeafId; pinnable?: boolean }> = ({ id, pinnable = true }) => {
    const leaf = LEAVES[id];
    const pinned = pins.includes(id);
    return (
      <div className={`nav-item nav2-row${isActive(id) ? ' active' : ''}`} onClick={() => go(id)}>
        <span className="nav-item-icon">{leaf.icon}</span>
        <span className="nav-item-label">{leaf.label}</span>
        {pinnable && (
          <button
            className={`nav2-pin${pinned ? ' pinned' : ''}`}
            title={pinned ? 'Remove from Shortcut' : 'Pin to Shortcut'}
            aria-label={pinned ? `Unpin ${leaf.label}` : `Pin ${leaf.label}`}
            onClick={e => { e.stopPropagation(); togglePin(id); }}
          >
            <PinIcon filled={pinned} />
          </button>
        )}
      </div>
    );
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <div className="sidebar-logo">
          <img src={`${import.meta.env.BASE_URL}bitgo-logo.png`} alt="BitGo" style={{ height: 36, width: 'auto', display: 'block', flexShrink: 0 }} />
          <span className="sidebar-logo-text">BitGo</span>
        </div>
        <button className="sidebar-toggle" title="Toggle sidebar">
          {ic(<><rect x="3" y="3" width="18" height="18" rx="3" /><line x1="9" y1="3" x2="9" y2="21" /></>)}
        </button>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-item" onClick={() => onSearchOpen?.()}>
          <span className="nav-item-icon">{ICONS.search}</span>
          <span className="nav-item-label">Search</span>
          <span className="sidebar-search-kbd"><span className="kbd">⌘</span><span className="kbd">K</span></span>
        </div>

        <div className="sidebar-nav-divider" />

        {/* Top — core destinations */}
        {TOP.map(id => <Row key={id} id={id} pinnable={false} />)}

        <div className="sidebar-nav-divider" />

        {/* Middle — user-curated shortcuts */}
        <div className="nav2-header">
          <span>Shortcut</span>
          <span className="nav2-header-count">{pins.length > 0 ? pins.length : ''}</span>
        </div>
        {pins.length === 0 ? (
          <div className="nav2-empty">
            <PinIcon /> <span>Pin pages you use most — hover any item and click the pin.</span>
          </div>
        ) : (
          pins.map(id => <Row key={id} id={id} />)
        )}

        {/* Bottom — Security, Reports, More (no header) */}
        <div className="sidebar-nav-divider" />
        <div ref={securityRef}>
          <div className={`nav-item${activeItem === 'security' || openMenu === 'security' ? ' active' : ''}`} onClick={() => toggleMenu('security', securityRef)}>
            <span className="nav-item-icon">{ICONS.security}</span>
            <span className="nav-item-label">Security</span>
            <Chevron />
          </div>
        </div>
        <Row id="reports" />
        <div ref={moreRef}>
          <div className={`nav-item${openMenu === 'more' ? ' active' : ''}`} onClick={() => toggleMenu('more', moreRef)}>
            <span className="nav-item-icon">{ICONS.more}</span>
            <span className="nav-item-label">More</span>
            <Chevron />
          </div>
        </div>

        {openMenu && ReactDOM.createPortal(
          <div ref={flyRef} className="security-submenu" style={{ position: 'fixed', top: flyPos.top, left: flyPos.left }}>
            {(openMenu === 'security' ? SECURITY : MORE).map(id => {
              const leaf = LEAVES[id];
              const pinned = pins.includes(id);
              return (
                <div key={id} className={`security-submenu-item${isActive(id) ? ' active' : ''}`} onClick={() => { go(id); setOpenMenu(null); }}>
                  <span className="security-submenu-icon">{ICONS_LG[id]}</span>
                  <span className="security-submenu-label">{leaf.label}</span>
                  <button
                    className={`nav2-pin${pinned ? ' pinned' : ''}`}
                    title={pinned ? 'Remove from Shortcut' : 'Pin to Shortcut'}
                    aria-label={pinned ? `Unpin ${leaf.label}` : `Pin ${leaf.label}`}
                    onClick={e => { e.stopPropagation(); togglePin(id); }}
                  ><PinIcon filled={pinned} /></button>
                </div>
              );
            })}
          </div>,
          document.body
        )}
      </nav>

      <div className="sidebar-footer">
        <NavVersionToggle />
        <div className="nav-item">
          <span className="nav-item-icon">{ICONS.help}</span>
          <span className="nav-item-label">Help</span>
        </div>
      </div>
    </aside>
  );
};
