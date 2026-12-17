import React from 'react';
import { Topbar } from '../components/Topbar';
import { WalletsSection } from '../components/holdings/WalletsSection';
import { LinkAccountsSection } from '../components/holdings/LinkAccountsSection';

interface Props { kind: 'wallets' | 'link-accounts'; isLight: boolean; onThemeToggle: () => void; onChatOpen?: () => void; }

/** Full-page list for Wallets / Link Accounts — reached from the Home overview's "View all". */
export const HoldingsPage: React.FC<Props> = ({ kind, isLight, onThemeToggle, onChatOpen }) => (
  <div className="flex flex-col h-full overflow-hidden bg-[var(--color-level1)]">
    <Topbar isLight={isLight} onThemeToggle={onThemeToggle} onChatOpen={onChatOpen} />
    <div className="flex-1 overflow-y-auto px-7 py-7">
      <a href="#" className="text-[13px] text-[var(--color-text-secondary)] no-underline hover:text-[var(--color-text)]">← Home</a>
      <h1 className="text-[30px] font-normal text-[var(--color-text)] mt-2 mb-6">{kind === 'wallets' ? 'Wallets' : 'Link Accounts'}</h1>
      {kind === 'wallets' ? <WalletsSection variant="full" /> : <LinkAccountsSection variant="full" />}
    </div>
  </div>
);
