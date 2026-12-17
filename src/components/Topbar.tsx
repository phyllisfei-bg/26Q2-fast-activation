import React, { useState, useRef, useEffect } from 'react';
import { AiShield } from './AiShield';
import { useNavVersion } from '../hooks/useNavVersion';

const mi = (p: React.ReactNode) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{p}</svg>
);

/** User menu for the new nav: account links, appearance toggle, view switch, log out. */
const UserMenu: React.FC<{ isLight: boolean; onThemeToggle: () => void; showRoles: boolean }> = ({ isLight, onThemeToggle, showRoles }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', h); document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k); };
  }, [open]);

  const Item: React.FC<{ icon: React.ReactNode; label: string; onClick?: () => void }> = ({ icon, label, onClick }) => (
    <div className="user-menu-item" role="menuitem" onClick={() => { setOpen(false); onClick?.(); }}>
      <span className="user-menu-icon">{icon}</span><span>{label}</span>
    </div>
  );

  return (
    <div className="user-menu-wrap" ref={ref}>
      <button className={`topbar-profile-btn${open ? ' active' : ''}`} title="Profile" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        {mi(<><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>)}
      </button>
      {open && (
        <div className="user-menu" role="menu">
          <div className="user-menu-head">
            <div className="user-menu-name">Test Test</div>
            <div className="user-menu-email">qa@bitgo.com</div>
          </div>
          <div className="user-menu-divider" />
          {showRoles && (
            <Item label="Roles & Permissions" onClick={() => { window.location.hash = 'roles'; }}
            icon={mi(<><rect x="4" y="2" width="16" height="20" rx="2" /><path d="M9 22v-4h6v4" /><path d="M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01" /></>)} />
          )}
          <Item label="CaaS Dashboard" icon={mi(<><rect x="3" y="3" width="18" height="18" rx="4" /><line x1="7" y1="9" x2="17" y2="9" /><line x1="7" y1="13" x2="17" y2="13" /><line x1="7" y1="17" x2="13" y2="17" /></>)} />
          <Item label="Issuer Console" icon={mi(<><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>)} />
          <div className="user-menu-divider" />
          <Item label="Personal Settings" icon={mi(<><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>)} />
          <div className="user-menu-divider" />
          <div className="user-menu-item" role="menuitemcheckbox" aria-checked={!isLight} onClick={onThemeToggle}>
            <span className="user-menu-icon">{mi(<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />)}</span>
            <span style={{ flex: 1 }}>Dark Mode</span>
            <span className={`user-menu-switch${!isLight ? ' on' : ''}`}><span /></span>
          </div>
          <Item label="Log Out" icon={mi(<><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></>)} />
        </div>
      )}
    </div>
  );
};

interface TopbarProps {
  isLight: boolean;
  onThemeToggle: () => void;
  onWalkthroughOpen?: (key: string) => void;
  onChatOpen?: () => void;
  admin?: boolean;   // Admin Console pages: org-level (org selector shows "ACME Org", no move funds / bell / settings)
}

export const Topbar: React.FC<TopbarProps> = ({ isLight, onThemeToggle, onChatOpen, admin }) => {
  const newNav = useNavVersion() === 'new';
  return (
  <header className="topbar">
    <div className="topbar-enterprise">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      </svg>
      <span>{admin ? 'ACME Org' : 'Acme Corp'}</span>
      <svg className="topbar-enterprise-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <polyline points="6 9 12 15 18 9" />
      </svg>
    </div>

    <div className="topbar-spacer" />

    {!admin && (
      <button className="btn-move-funds">
        <span className="btn-move-funds-label">Move Funds</span>
        <span className="btn-move-funds-divider" />
        <span className="btn-move-funds-arrow">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </span>
      </button>
    )}

    {!admin && (
      <button className="topbar-icon-btn" title="Notifications">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      </button>
    )}

    {!admin && (
      <button className="topbar-icon-btn" title="Settings">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="3"/>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
        </svg>
      </button>
    )}

    {admin && <button className="theme-toggle" onClick={onThemeToggle} title="Toggle theme">
      {isLight ? (
        <svg className="icon-moon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      ) : (
        <svg className="icon-sun" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="5" />
          <line x1="12" y1="1" x2="12" y2="3" />
          <line x1="12" y1="21" x2="12" y2="23" />
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
          <line x1="1" y1="12" x2="3" y2="12" />
          <line x1="21" y1="12" x2="23" y2="12" />
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
        </svg>
      )}
    </button>}

    <button className="topbar-icon-btn ai-chat-trigger-btn" title="AI Assistant" onClick={onChatOpen}>
      <AiShield size={20} />
    </button>

    {!admin ? <UserMenu isLight={isLight} onThemeToggle={onThemeToggle} showRoles={newNav} /> : (
      <button className="topbar-profile-btn" title="Profile">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
        <circle cx="12" cy="7" r="4"/>
      </svg>
    </button>
    )}
  </header>
);
};
