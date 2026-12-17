import React, { useState, useRef, useEffect } from 'react';
import { Topbar } from '../components/Topbar';
import { Snackbar } from '../components/Snackbar';
import type { SnackbarHandle } from '../components/Snackbar';
import type { Member, Role } from '../types';
import type { MembersRolesApi } from '../hooks/useMembersRoles';
import { MembersTable } from '../components/membersRoles/MembersTable';
import { RolesTable } from '../components/membersRoles/RolesTable';
import { MemberDrawer } from '../components/membersRoles/MemberDrawer';
import { RoleDrawer } from '../components/membersRoles/RoleDrawer';
import { ManageRolesModal } from '../components/membersRoles/ManageRolesModal';
import type { AssignScript } from '../components/membersRoles/ManageRolesModal';
import { ManageMembersModal } from '../components/membersRoles/ManageMembersModal';
import { SearchField } from '../components/SearchField';
import { FilterChips } from '../components/FilterChips';

type Tab = 'members' | 'roles';

interface Props {
  isLight: boolean;
  onThemeToggle: () => void;
  api: MembersRolesApi;
  onInviteMember: () => void;
  tab?: Tab;
  onChatOpen?: () => void;
  /** Role assignment requested by the AI chat: the page types the email, opens Manage Roles and runs the modal. */
  assign?: { email: string; roleIds: string[]; mode: 'manual' | 'auto'; ver: number } | null;
  onAssignComplete?: () => void;   // automatic assignment saved
}

export const MembersRolesPage: React.FC<Props> = ({ isLight, onThemeToggle, api, onInviteMember, tab: tabProp, onChatOpen, assign, onAssignComplete }) => {
  const [tabState] = useState<Tab>('members');
  const tab = tabProp ?? tabState;
  const [search, setSearch] = useState('');
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [manageMember, setManageMember] = useState<Member | null>(null);
  const [manageMembersRole, setManageMembersRole] = useState<Role | null>(null);
  const [script, setScript] = useState<AssignScript | null>(null);
  const snackRef = useRef<SnackbarHandle>(null);
  const membersRef = useRef(api.members); membersRef.current = api.members;

  // AI chat → open Manage Roles for the member by email and run the scripted assignment.
  useEffect(() => {
    if (!assign) return;
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    setManageMember(null); setScript(null);
    // The table stays untouched (no search/filter): open Manage Roles straight for the member.
    timers.push(setTimeout(() => {
      if (cancelled) return;
      const m = membersRef.current.find(x => x.email === assign.email);
      if (!m) return;
      setScript({ roleIds: assign.roleIds, autoSave: assign.mode === 'auto', ver: assign.ver });
      setManageMember(m);
    }, 700));
    return () => { cancelled = true; timers.forEach(clearTimeout); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assign?.ver]);

  const q = search.trim().toLowerCase();
  const members = api.members.filter(m =>
    !q || m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q));
  const roles = api.roles.filter(r =>
    !q || r.name.toLowerCase().includes(q) || r.categories.some(c => c.toLowerCase().includes(q)));

  const handleRemoveMember = (m: Member) => {
    api.removeMember(m.id);
    setSelectedMember(null);
    snackRef.current?.show(`${m.name} removed from organization.`, false);
  };

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[var(--color-level1)]">
      <Topbar isLight={isLight} onThemeToggle={onThemeToggle} onChatOpen={onChatOpen} admin />

      <div className="flex-1 overflow-y-auto px-7 pb-7">
        {/* Page header */}
        <div className="flex items-start justify-between mb-6 gap-4 pt-7">
          <div>
            <h1 className="text-[30px] font-normal text-[var(--color-text)]">{tab === 'members' ? 'Members' : 'Roles'}</h1>
            <p className="text-[16px] font-normal text-[var(--color-text-secondary)] mt-1">
              {tab === 'members'
                ? 'Manage member access in your organization.'
                : 'Manage roles and their permissions.'} For detailed role permissions, visit{' '}
              <a className="text-[var(--brand-500)] hover:underline cursor-pointer">Resource Center</a>.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {tab === 'members' ? (
              <button
                className="flex items-center gap-2 h-10 px-4 rounded-full bg-[var(--brand-500)] text-sm font-semibold text-white border-none cursor-pointer hover:bg-[var(--brand-700)] transition-colors"
                onClick={onInviteMember}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Invite
              </button>
            ) : (
              <button
                className="flex items-center gap-2 h-10 px-4 rounded-full bg-[var(--brand-500)] text-sm font-semibold text-white border-none cursor-pointer hover:bg-[var(--brand-700)] transition-colors"
                onClick={() => snackRef.current?.show('Create Role flow coming soon.', false)}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Create New
              </button>
            )}
          </div>
        </div>

        {/* Filter chips + search row — sticky while rows scroll */}
        <div className="sticky top-0 z-20 bg-[var(--color-level1)] flex items-center justify-between gap-4 h-14">
          <FilterChips filters={tab === 'members' ? ['Role Assigned', 'Status'] : ['Permissions', 'Enterprise Access', 'Member Assigned', 'Status']} />
          <div className="w-[220px] shrink-0">
            <SearchField value={search} onChange={setSearch} placeholder="Search" />
          </div>
        </div>

        {/* Table */}
        {tab === 'members' ? (
          <MembersTable
            members={members}
            api={api}
            onRowClick={setSelectedMember}
            onManageRoles={(m) => setManageMember(m)}
            onRemove={handleRemoveMember}
          />
        ) : (
          <RolesTable
            roles={roles}
            onRowClick={setSelectedRole}
            onManageMembers={(r) => setManageMembersRole(r)}
            onDelete={(r) => snackRef.current?.show(`Delete "${r.name}" — coming soon.`, false)}
          />
        )}
      </div>

      <MemberDrawer
        member={selectedMember}
        api={api}
        onClose={() => setSelectedMember(null)}
        onManageRoles={(m) => setManageMember(m)}
        onRemove={handleRemoveMember}
      />
      <RoleDrawer
        role={selectedRole}
        api={api}
        onClose={() => setSelectedRole(null)}
        onManageMembers={(r) => setManageMembersRole(r)}
      />

      <ManageRolesModal
        member={manageMember}
        script={script}
        api={api}
        onClose={() => { setManageMember(null); setScript(null); }}
        onSaved={(msg) => {
          // Automatic run → confirmation lands in the AI chat; otherwise the page snackbar.
          if (script?.autoSave) onAssignComplete?.();
          else snackRef.current?.show(msg, false);
        }}
      />
      <ManageMembersModal
        role={manageMembersRole}
        api={api}
        onClose={() => setManageMembersRole(null)}
        onSaved={(msg) => snackRef.current?.show(msg, false)}
      />

      <Snackbar ref={snackRef} />
    </div>
  );
};
