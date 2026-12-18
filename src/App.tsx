import React, { useRef, useState, useEffect } from 'react';
import { Topbar } from './components/Topbar';
import { Sidebar }            from './components/Sidebar';
import { HoldingsPage }       from './pages/HoldingsPage';
import { Snackbar } from './components/Snackbar';
import type { SnackbarHandle } from './components/Snackbar';
import { RoleSwitcher }       from './components/RoleSwitcher';
import type { EnterpriseState } from './components/RoleSwitcher';
import { Dashboard }          from './pages/Dashboard';
import { WalletDetailPage }   from './pages/WalletDetailPage';
import { GoAccountPage }      from './pages/GoAccountPage';
import { DestinationsPage }   from './pages/DestinationsPage';
import { PoliciesPage }       from './pages/PoliciesPage';
import { SecurityCenterPage } from './pages/SecurityCenterPage';
import { PolicyConceptSwitcher } from './components/PolicyConceptSwitcher';
import type { PolicyConcept } from './components/PolicyConceptSwitcher';
import { MembersRolesPage }   from './pages/MembersRolesPage';
import { ScreeningConfigPage } from './pages/ScreeningConfigPage';
import { InviteMemberFlow }   from './flows/InviteMemberFlow';
import type { InvitePayload } from './flows/InviteMemberFlow';
import { useMembersRoles }    from './hooks/useMembersRoles';
import { FlowPage }           from './pages/FlowPage';
import { WalletCreationFlow } from './flows/WalletCreationFlow';
import { DepositModal }       from './flows/DepositModal';
import { PolicyModal }        from './flows/PolicyModal';
import { PolicyDrawer }       from './flows/PolicyDrawer';
import { KYBFlow }            from './flows/KYBFlow';
import { KYCFlow }            from './flows/KYCFlow';
import { AIChatPanel }        from './components/AIChatPanel';
import type { AssignTarget } from './components/aiChatResponses';
import { SearchPopover }      from './components/SearchPopover';
import type { KYCScreen }     from './flows/KYCFlow';
import { useGetStarted }      from './hooks/useGetStarted';
import { useTheme }           from './hooks/useTheme';
import type { TaskId, UserRole, WalletInfo, PolicyDraft } from './types';
import { ACTION_CATALOG } from './types';

type ActiveFlow = 'none' | 'wallet-creation';
type TopPage = 'dashboard' | 'kyb' | 'kyc' | 'destinations' | 'policies' | 'screening' | 'roles' | 'flow' | 'trade' | 'wallets' | 'link-accounts';
type SecuritySubPage = 'policies' | 'destinations' | 'screening' | 'activity-log' | 'roles';

function getTopPage(): TopPage {
  const h = window.location.hash;
  if (h === '#kyb') return 'kyb';
  if (h.startsWith('#kyc')) return 'kyc';
  if (h === '#destinations') return 'destinations';
  if (h === '#screening') return 'screening';
  if (h === '#policies') return 'policies';
  if (h === '#roles') return 'roles';
  if (h === '#flow') return 'flow';
  if (h === '#trade') return 'trade';
  if (h === '#wallets') return 'wallets';
  if (h === '#link-accounts') return 'link-accounts';
  return 'dashboard';
}

function getInitialKYCScreen(): KYCScreen | undefined {
  const m = window.location.hash.match(/^#kyc-(\d+)$/);
  if (!m) return undefined;
  const n = Number(m[1]) as KYCScreen;
  const valid: KYCScreen[] = [1, 3, 6, 7, 9, 5];
  return valid.includes(n) ? n : undefined;
}

export default function App() {
  const { isLight, toggle } = useTheme();
  const [topPage, setTopPage] = useState<TopPage>(getTopPage);
  const [roles, setRoles] = useState<UserRole[]>(['super_user']);
  const role = roles[0];
  const [enterpriseState, setEnterpriseState] = useState<EnterpriseState>({
    onboardingType: 'sales-led',
    entityType: 'business',
    bankAccountAdded: false,
    walletExists: false,
  });

  const navigateTo = (page: TopPage) => {
    window.location.hash = page === 'dashboard' ? '' : page;
    setTopPage(page);
  };

  useEffect(() => {
    function onHash() { setTopPage(getTopPage()); }
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const { done, markDone, allDone, tasks } = useGetStarted(roles, enterpriseState);

  const [securityPage, setSecurityPage] = React.useState<SecuritySubPage | null>(null);
  const [flow, setFlow]               = React.useState<ActiveFlow>('none');
  const [walletOpen, setWalletOpen]   = React.useState(false);
  const [wallet, setWallet]           = React.useState<WalletInfo | null>(null);
  const [walletCalloutReady, setWalletCalloutReady] = React.useState(false);

  const [goAccountOpen,       setGoAccountOpen]       = React.useState(false);
  const [goAccountDepositAmt, setGoAccountDepositAmt] = React.useState(0);
  const [tradeHighlightVer, setTradeHighlightVer] = React.useState(0);
  const [goAccountFunded,   setGoAccountFunded]   = React.useState(false);
  const [depositOpen,       setDepositOpen]       = React.useState(false);
  const [depositTab,        setDepositTab]        = React.useState<'cash' | 'crypto'>('cash');
  const [policyOpen,        setPolicyOpen]        = React.useState(false);
  const [drawerOpen,        setDrawerOpen]        = React.useState(false);
  const [drawerEntry,       setDrawerEntry]       = React.useState<'preview' | 'edit'>('preview');
  const [drawerPolicy,      setDrawerPolicy]      = React.useState<PolicyDraft | null>(null);
  const [consolidateReq,    setConsolidateReq]    = React.useState<{ mode: 'manual' | 'auto'; ver: number } | null>(null);
  const [consolidateDone,   setConsolidateDone]   = React.useState<{ mode: 'manual' | 'auto'; ver: number } | null>(null);
  const [gsDismissed,       setGsDismissed]       = React.useState(false);
  const [assignReq,         setAssignReq]         = React.useState<{ email: string; roleIds: string[]; mode: 'manual' | 'auto'; ver: number } | null>(null);
  const [assignDoneVer,     setAssignDoneVer]     = React.useState<number | undefined>(undefined);
  const [chatOpen,          setChatOpen]          = React.useState(false);
  const [searchOpen,        setSearchOpen]        = React.useState(false);
  const [chatInitialPrompt, setChatInitialPrompt] = React.useState<string | null>(null);

  // Members & Roles — shared state across the page and the invite flow
  const membersRoles = useMembersRoles();
  const [inviteOpen, setInviteOpen] = React.useState(false);
  // Prototype switches for the Security → Policies surface
  const [policyConcept, setPolicyConcept] = React.useState<PolicyConcept>('near');
  // Page the user was on when they entered Roles & Permissions — "Return to Enterprise" goes back here
  const [rolesReturn, setRolesReturn] = React.useState<TopPage>('dashboard');
  const [adminTab, setAdminTab] = React.useState<'members' | 'roles'>('members');
  const goToRoles = (from: TopPage) => { setRolesReturn(from); setAssignReq(null); navigateTo('roles'); };
  const handleSendInvites = (invites: InvitePayload[]) => {
    invites.forEach(inv => {
      const roleIds = inv.roleNames
        .map(name => membersRoles.roles.find(r => r.name === name)?.id)
        .filter(Boolean) as string[];
      membersRoles.inviteMember({ email: inv.email, roleIds });
    });
  };

  // From the search modal: open the chat, optionally pre-sending a prompt.
  const openChatWithPrompt = (prompt?: string) => {
    setSearchOpen(false);
    setChatInitialPrompt(prompt ?? null);
    setChatOpen(true);
  };

  // ⌘K / Ctrl+K opens the search command palette
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const snackRef = useRef<SnackbarHandle>(null);

  // ── Get Started launch routing ───────────────────────────────────
  const handleGsLaunch = (task: TaskId) => {
    const meta = ACTION_CATALOG[task];

    // Explore tasks: mark done immediately + show contextual snackbar
    if (meta.type === 'explore') {
      markDone(task);
      if (task === 'explorePortfolio') {
        setGoAccountOpen(true);
        return;
      }
      const msgs: Partial<Record<TaskId, string>> = {
        staking:            'Staking earns yield on ETH, SOL, and more — available in Wallets.',
        gsReporting:          'Audit logs and reports are available under Security → Activity Log.',
        gsCompliance:         'Compliance status is current — no outstanding items.',
        gsTrading:            'Use the Go Account panel on the right to set up your trading workflow.',
        goAccountStaking:   'Go Account staking earns yield on idle assets — available in the Go Account panel.',
        viewMembersRoles:   'Org members are managed under Security → Roles.',
        gsUnderstandTasks:    'Pending approvals and transaction tasks are managed from your wallet.',
        gsUnderstandPolicies: 'Spending policies are configured per wallet under Security → Policies.',
        gsUnderstandStaking:  'Staking earns yield on ETH, SOL, and more — available in Wallets.',
        gsLearnDeposit:       'To deposit, open a wallet and click Deposit Funds.',
        gsTryReports:         'Reports and audit logs are available under Security → Activity Log.',
      };
      snackRef.current?.show(msgs[task] ?? 'Done.', false);
      return;
    }

    // Action tasks: launch the relevant flow
    switch (task) {
      case 'fundGoAccount':
        setDepositTab('cash');
        setDepositOpen(true);
        break;
      case 'firstTrade':
        setTradeHighlightVer(v => v + 1);
        break;
      case 'gsInitiateTransaction':
        snackRef.current?.show('Transaction flow coming soon.', false);
        break;
      case 'createWallet':
        setFlow('wallet-creation');
        break;
      case 'goAccount':
        setTradeHighlightVer(v => v + 1);
        break;
      // case 'firstPolicy':        // Not in spec — legacy PolicyModal flow. Uncomment if this flow returns.
      //   setPolicyOpen(true);
      //   break;
      case 'deposit':
      case 'transact':
        setDepositTab('cash');
        setDepositOpen(true);
        break;
      case 'invite':
        snackRef.current?.show('Team management coming soon.', false);
        break;
      case 'gsVerify':
        snackRef.current?.show('Video verification coming soon.', false);
        break;
    }
  };

  // ── Deposit flow ─────────────────────────────────────────────────
  const handleDeposited = (msg: string, amount?: number) => {
    setDepositOpen(false);
    setGoAccountFunded(true);
    if (amount) setGoAccountDepositAmt(a => a + amount);
    markDone('fundGoAccount');
    markDone('deposit');
    markDone('transact');
    snackRef.current?.show(msg, false, undefined, {
      label: 'Go to Go Account',
      onClick: () => setGoAccountOpen(true),
    });
  };

  // ── Wallet created callback ───────────────────────────────────────
  const handleWalletCreated = (w: WalletInfo) => {
    setWallet(w);
    setFlow('none');
    setWalletOpen(true);
    markDone('createWallet');
    setTimeout(() => snackRef.current?.show('Wallet created.', true, () => setWalletCalloutReady(true)), 300);
  };

  // ── Back to dashboard ─────────────────────────────────────────────
  const handleBackToDashboard = () => {
    setWalletOpen(false);
    setWalletCalloutReady(false);
    snackRef.current?.dismiss();
  };

  // ── Callout workflow callbacks ────────────────────────────────────
  const handleCalloutDeposit = () => {
    setDepositTab('cash');
    setDepositOpen(true);
  };
  const handleCalloutInvite = () => {
    snackRef.current?.show('Team management coming soon.', false);
  };
  const handleCalloutPolicies = () => {
    setPolicyOpen(true);
  };
  // AI chat → product policy detail drawer (mirrors the real app workflow)
  const openPolicyPreview = (p: PolicyDraft) => { setDrawerPolicy(p); setDrawerEntry('preview'); setDrawerOpen(true); };
  const openPolicyEdit    = (p: PolicyDraft) => { setDrawerPolicy(p); setDrawerEntry('edit');    setDrawerOpen(true); };
  // AI chat → open the Whitelist page in-shell (chat stays mounted so the flow can continue)
  const openWhitelist = () => { setSecurityPage('destinations'); };
  // AI chat → whitelist destinations consolidation (manual = interactive, auto = hands-off)
  const handleConsolidate = (mode: 'manual' | 'auto') => {
    setConsolidateReq({ mode, ver: Date.now() });
    setSecurityPage('destinations');
  };
  // AI chat → Admin Console role assignment (chat stays mounted across the navigation)
  const handleAdminAction = (effect: 'navigateAdmin' | 'assignManual' | 'assignAuto', target?: AssignTarget) => {
    if (effect === 'navigateAdmin') { setAdminTab('members'); goToRoles(topPage); return; }
    if (!target) return;
    setAdminTab('members');   // Manage Roles lives on the Members tab
    setAssignReq({ email: target.email, roleIds: target.roleIds, mode: effect === 'assignAuto' ? 'auto' : 'manual', ver: Date.now() });
  };
  const handleConsolidateComplete = (mode: 'manual' | 'auto') => { setConsolidateDone({ mode, ver: Date.now() }); };

  // One stable element (same key) so the conversation survives navigation between the dashboard and Admin Console.
  const chatPanel = (
    <AIChatPanel
        key="ai-chat"
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        initialPrompt={chatInitialPrompt}
        onInitialPromptConsumed={() => setChatInitialPrompt(null)}
        onEditPolicy={openPolicyEdit}
        onPreviewPolicy={openPolicyPreview}
        onConsolidate={handleConsolidate}
        onNavigateWhitelist={openWhitelist}
        consolidateDoneVer={consolidateDone?.ver}
        onAdminAction={handleAdminAction}
        assignDoneVer={assignDoneVer}
        members={membersRoles.members}
        inAdminConsole={topPage === 'roles'}
      />
  );

  if (topPage === 'flow') return <FlowPage />;
  if (topPage === 'kyb') return <KYBFlow />;
  if (topPage === 'kyc') return <KYCFlow initialScreen={getInitialKYCScreen()} />;
  if (topPage === 'trade') return (
    <>
    <div className="app">
      <Sidebar
        activeItem="trade"
        onSearchOpen={() => setSearchOpen(true)}
        onNavigate={(item) => { if (item === 'home') navigateTo('dashboard'); if (item === 'trade') navigateTo('trade'); }}
        onNavigateSecurity={(sub) => { if (sub === 'roles') { goToRoles('trade'); } else if (sub === 'policies') { navigateTo('policies'); } else if (sub === 'destinations') { navigateTo('destinations'); } else if (sub === 'screening') { navigateTo('screening'); } else { navigateTo('dashboard'); } }}
      />
      <div className="workspace" style={{ display: 'flex', flexDirection: 'column' }}>
        <Topbar isLight={isLight} onThemeToggle={toggle} onChatOpen={() => setChatOpen(true)} />
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-muted)', fontSize: 14 }}>
          Advanced Trading — coming soon
        </div>
      </div>
      <SearchPopover open={searchOpen} onClose={() => setSearchOpen(false)} onOpenChat={openChatWithPrompt} />
    </div>
    {chatPanel}
    </>
  );
  if (topPage === 'wallets' || topPage === 'link-accounts') return (
    <div className="app">
      <Sidebar
        activeItem="home"
        onSearchOpen={() => setSearchOpen(true)}
        onNavigate={(item) => { if (item === 'home') navigateTo('dashboard'); if (item === 'trade') navigateTo('trade'); }}
        onNavigateSecurity={(sub) => { if (sub === 'roles') { goToRoles('dashboard'); } else if (sub === 'policies') { navigateTo('policies'); } else if (sub === 'destinations') { navigateTo('destinations'); } else if (sub === 'screening') { navigateTo('screening'); } else { navigateTo('dashboard'); } }}
      />
      <div className="workspace">
        <HoldingsPage kind={topPage} isLight={isLight} onThemeToggle={toggle} onChatOpen={() => setChatOpen(true)} />
      </div>
      <SearchPopover open={searchOpen} onClose={() => setSearchOpen(false)} onOpenChat={openChatWithPrompt} />
    </div>
  );
  if (topPage === 'destinations') return (
    <>
    <div className="app">
      <Sidebar
        activeItem="security"
        activeSecurity="destinations"
        onSearchOpen={() => setSearchOpen(true)}
        onNavigate={(item) => { if (item === 'home') navigateTo('dashboard'); if (item === 'trade') navigateTo('trade'); }}
        onNavigateSecurity={(sub) => { if (sub === 'roles') { goToRoles('destinations'); } else if (sub === 'policies') { navigateTo('policies'); } else if (sub === 'screening') { navigateTo('screening'); } else if (sub !== 'destinations') { navigateTo('dashboard'); } }}
      />
      <div className="workspace">
        <DestinationsPage isLight={isLight} onThemeToggle={toggle} onChatOpen={() => setChatOpen(true)} consolidate={consolidateReq} onConsolidateComplete={handleConsolidateComplete} />
      </div>
      <SearchPopover open={searchOpen} onClose={() => setSearchOpen(false)} onOpenChat={openChatWithPrompt} />
    </div>
    {chatPanel}
    </>
  );
  if (topPage === 'policies') return (
    <>
    <div className="app">
      <Sidebar
        activeItem="security"
        activeSecurity="policies"
        onSearchOpen={() => setSearchOpen(true)}
        onNavigate={(item) => { if (item === 'home') navigateTo('dashboard'); if (item === 'trade') navigateTo('trade'); }}
        onNavigateSecurity={(sub) => { if (sub === 'roles') { goToRoles('policies'); } else if (sub === 'destinations') { navigateTo('destinations'); } else if (sub === 'screening') { navigateTo('screening'); } else if (sub !== 'policies') { navigateTo('dashboard'); } }}
      />
      <div className="workspace">
        {policyConcept === 'near'
          ? <PoliciesPage isLight={isLight} onThemeToggle={toggle} onChatOpen={() => setChatOpen(true)} />
          : <SecurityCenterPage isLight={isLight} onThemeToggle={toggle} membersApi={membersRoles} onChatOpen={() => setChatOpen(true)} />}
      </div>
      <PolicyConceptSwitcher concept={policyConcept} onConceptChange={setPolicyConcept} />
      <SearchPopover open={searchOpen} onClose={() => setSearchOpen(false)} onOpenChat={openChatWithPrompt} />
    </div>
    {chatPanel}
    </>
  );
  if (topPage === 'screening') return (
    <>
    <div className="app">
      <Sidebar
        activeItem="security"
        activeSecurity="screening"
        onSearchOpen={() => setSearchOpen(true)}
        onNavigate={(item) => { if (item === 'home') navigateTo('dashboard'); if (item === 'trade') navigateTo('trade'); }}
        onNavigateSecurity={(sub) => { if (sub === 'roles') { goToRoles('screening'); } else if (sub === 'destinations') { navigateTo('destinations'); } else if (sub === 'policies') { navigateTo('policies'); } else if (sub !== 'screening') { navigateTo('dashboard'); } }}
      />
      <div className="workspace">
        <ScreeningConfigPage isLight={isLight} onThemeToggle={toggle} />
      </div>
      <SearchPopover open={searchOpen} onClose={() => setSearchOpen(false)} onOpenChat={openChatWithPrompt} />
    </div>
    {chatPanel}
    </>
  );
  if (topPage === 'roles') {
    if (inviteOpen) {
      return (
        <InviteMemberFlow
          isLight={isLight}
          onThemeToggle={toggle}
          onSend={handleSendInvites}
          onClose={() => setInviteOpen(false)}
        />
      );
    }
    return (
      <>
      <div className="app">
        <Sidebar
          variant="admin"
          activeAdmin={adminTab}
          onNavigateAdmin={setAdminTab}
          onSearchOpen={() => setSearchOpen(true)}
          onReturnToEnterprise={() => navigateTo(rolesReturn)}
        />
        <div className="workspace">
          <MembersRolesPage
            isLight={isLight}
            onThemeToggle={toggle}
            api={membersRoles}
            onInviteMember={() => setInviteOpen(true)}
            tab={adminTab}
            onChatOpen={() => setChatOpen(true)}
            assign={assignReq}
            onAssignComplete={() => setAssignDoneVer(Date.now())}
          />
        </div>
        <SearchPopover open={searchOpen} onClose={() => setSearchOpen(false)} onOpenChat={openChatWithPrompt} />
      </div>
      {chatPanel}
      </>
    );
  }

  return (
    <>
      <div className="app">
        <Sidebar
          activeItem={securityPage ? 'security' : 'home'}
          activeSecurity={securityPage ?? undefined}
          onSearchOpen={() => setSearchOpen(true)}
          onNavigate={(item) => { setSecurityPage(null); if (item === 'home') handleBackToDashboard(); if (item === 'trade') navigateTo('trade'); }}
          onNavigateSecurity={(sub) => {
            if (sub === 'destinations') { navigateTo('destinations'); }
            else if (sub === 'screening') { navigateTo('screening'); }
            else if (sub === 'policies') { navigateTo('policies'); }
            else if (sub === 'roles') { goToRoles('dashboard'); }
            else setSecurityPage(sub);
          }}
        />
        <div className="workspace">
          {securityPage === 'destinations' ? (
            <DestinationsPage isLight={isLight} onThemeToggle={toggle} onChatOpen={() => setChatOpen(true)} consolidate={consolidateReq} onConsolidateComplete={handleConsolidateComplete} />
          ) : (
            <Dashboard
              isLight={isLight}
              onThemeToggle={toggle}
              role={role}
              tasks={tasks}
              doneTasks={done}
              allDone={allDone}
              onGsLaunch={handleGsLaunch}
              gsDismissed={gsDismissed}
              onGsDismiss={() => setGsDismissed(true)}
              onOrderPlaced={(msg) => snackRef.current?.show(msg, false, undefined, {
                label: 'View Advanced Trading',
                onClick: () => navigateTo('trade'),
              })}
              tradeHighlightVer={tradeHighlightVer}
              goAccountFunded={goAccountFunded}
              onOpenDeposit={(tab = 'cash') => { setDepositTab(tab); setDepositOpen(true); }}
              onTradeDone={() => { markDone('goAccount'); markDone('firstTrade'); }}
              onChatOpen={() => setChatOpen(true)}
            />
          )}
        </div>
      </div>

      <WalletCreationFlow
        open={flow === 'wallet-creation'}
        onClose={() => setFlow('none')}
        onCreated={handleWalletCreated}
      />

      <WalletDetailPage
        open={walletOpen}
        wallet={wallet}
        calloutReady={walletCalloutReady}
        onBack={handleBackToDashboard}
        role={role}
        onCalloutDeposit={handleCalloutDeposit}
        onCalloutInvite={handleCalloutInvite}
        onCalloutPolicies={handleCalloutPolicies}
      />

      <DepositModal
        open={depositOpen}
        initialTab={depositTab}
        onClose={() => setDepositOpen(false)}
        onDeposited={handleDeposited}
      />

      <PolicyModal
        open={policyOpen}
        onClose={() => setPolicyOpen(false)}
        onPublished={() => {
          setPolicyOpen(false);
          // markDone('firstPolicy');  // Not in spec — uncomment if firstPolicy flow returns.
          snackRef.current?.show('Policies published.', false);
        }}
      />

      <PolicyDrawer
        open={drawerOpen}
        policy={drawerPolicy}
        entry={drawerEntry}
        onClose={() => setDrawerOpen(false)}
      />

      <GoAccountPage
        open={goAccountOpen}
        depositedAmount={goAccountDepositAmt}
        role={role}
        onBack={() => setGoAccountOpen(false)}
        onCalloutInvite={handleCalloutInvite}
        onCalloutPolicies={handleCalloutPolicies}
      />

      {chatPanel}
      <SearchPopover open={searchOpen} onClose={() => setSearchOpen(false)} onOpenChat={openChatWithPrompt} />

      <Snackbar ref={snackRef} onBackToDashboard={handleBackToDashboard} />
      {!gsDismissed && <RoleSwitcher roles={roles} onChange={setRoles} enterpriseState={enterpriseState} onEnterpriseStateChange={setEnterpriseState} />}
    </>
  );
}
