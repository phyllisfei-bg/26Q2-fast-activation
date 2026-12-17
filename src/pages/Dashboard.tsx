import React from 'react';
import { Topbar }     from '../components/Topbar';
import { Portfolio }  from '../components/Portfolio';
import { GetStarted } from '../components/GetStarted';
import { ForYou }     from '../components/ForYou';
import { Balances }   from '../components/Balances';
import { TradeCard }  from '../components/TradeCard';
import { WalletsSection } from '../components/holdings/WalletsSection';
import { LinkAccountsSection } from '../components/holdings/LinkAccountsSection';
import { useNavVersion } from '../hooks/useNavVersion';
import type { TaskId, UserRole } from '../types';

interface DashboardProps {
  isLight:         boolean;
  onThemeToggle:   () => void;
  role:            UserRole;
  tasks:           TaskId[];
  doneTasks:       TaskId[];
  allDone:         boolean;
  onGsLaunch:      (task: TaskId) => void;
  onOrderPlaced:   (msg: string) => void;
  tradeHighlightVer?: number;
  goAccountFunded?:   boolean;
  onOpenDeposit?:     (tab?: 'cash' | 'crypto') => void;
  onTradeDone?:       () => void;
  onChatOpen?:        () => void;
  gsDismissed?:       boolean;
  onGsDismiss?:       () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  isLight, onThemeToggle,
  role, tasks,
  doneTasks, allDone,
  onGsLaunch, onOrderPlaced,
  tradeHighlightVer = 0,
  goAccountFunded = false,
  onOpenDeposit,
  onTradeDone,
  onChatOpen,
  gsDismissed = false,
  onGsDismiss,
}) => {
  const newNav = useNavVersion() === 'new';

  return (
    <>
      <Topbar isLight={isLight} onThemeToggle={onThemeToggle} onChatOpen={onChatOpen} />

      <div className="content-area">
        {!gsDismissed && (
          <div className="gs-row">
            <GetStarted
              tasks={tasks}
              role={role}
              doneTasks={doneTasks}
              onLaunch={onGsLaunch}
              allDone={allDone}
              onDismiss={onGsDismiss}
            />
          </div>
        )}

        <div className="content-cols">
          <div className="main-panel">
            <Portfolio onOpenDeposit={onOpenDeposit} />

            <ForYou allDone={allDone} />

            {newNav ? (
              <>
                <WalletsSection variant="overview" />
                <LinkAccountsSection variant="overview" />
              </>
            ) : (
              <Balances onDeposit={() => onOpenDeposit?.()} />
            )}
          </div>

          <TradeCard
            highlightVer={tradeHighlightVer}
            funded={goAccountFunded}
            onOpenDeposit={onOpenDeposit}
            onOrderPlaced={onOrderPlaced}
            onTradeDone={onTradeDone}
          />
        </div>
      </div>
    </>
  );
};
