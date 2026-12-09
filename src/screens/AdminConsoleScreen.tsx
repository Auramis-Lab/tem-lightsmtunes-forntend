import React, { useMemo, useState } from 'react';
import { StudioShell } from '../components/StudioShell';
import { useStudio } from '../context/StudioContext';
import { formatComputeClock } from '../data/seedData';
import { AccountStatus } from '../types';

export const AdminConsoleScreen: React.FC = () => {
  const {
    managedAccounts,
    invites,
    auditLogs,
    approveAccount,
    suspendAccount,
    grantAccountCompute,
    createInviteCode,
  } = useStudio();

  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');
  const [accountSearch, setAccountSearch] = useState('');
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [newInviteCode, setNewInviteCode] = useState('STUDIO-9K2M');
  const [newInviteHours, setNewInviteHours] = useState(5);
  const [newInviteUses, setNewInviteUses] = useState(5);

  const pendingCount = managedAccounts.filter((a) => a.status === 'pending').length;
  const approvedCount = managedAccounts.filter((a) => a.status === 'approved').length;
  const activeInvitesCount = invites.filter((i) => i.active && i.usesLeft > 0).length;

  const filteredAccounts = useMemo(() => {
    return managedAccounts.filter((acc) => {
      const statusOk = statusFilter === 'all' || acc.status === statusFilter;
      const q = accountSearch.trim().toLowerCase();
      const qOk =
        !q ||
        acc.displayName.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q);
      return statusOk && qOk;
    });
  }, [managedAccounts, statusFilter, accountSearch]);

  const handleGenerateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInviteCode.trim()) return;
    await createInviteCode(newInviteCode, newInviteHours, newInviteUses);
    setInviteModalOpen(false);
    setNewInviteCode(`STUDIO-${Math.random().toString(36).slice(2, 6).toUpperCase()}`);
  };

  return (
    <StudioShell
      showSearch={false}
      pageTitle="Admin Console & Compute Management"
      headerActions={
        <button
          type="button"
          onClick={() => setInviteModalOpen(true)}
          className="h-9 px-4 rounded-md bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container inline-flex items-center gap-1.5 shadow-subtle cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">confirmation_number</span>
          <span>Generate Invite Code</span>
        </button>
      }
    >
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Modal GPU Pools Status Strip */}
        <section className="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-subtle flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-primary" />
            <span className="font-display text-title-md font-bold text-on-surface">
              Modal GPU Pools · Healthy
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-mono-sm">
            {[
              { tier: 'L4 ×0.5', stat: '6 warm' },
              { tier: 'L40S ×1', stat: '4 warm' },
              { tier: 'A100 ×2', stat: '3 active' },
              { tier: 'B300 ×6', stat: '1 standby' },
            ].map((gpu) => (
              <span
                key={gpu.tier}
                className="px-2.5 py-1 rounded-md bg-surface-container-low border border-outline-variant text-on-surface"
              >
                <strong className="text-primary">{gpu.tier}</strong> · {gpu.stat}
              </span>
            ))}
          </div>
        </section>

        {/* 4 KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Pending Approvals', val: pendingCount, icon: 'hourglass_top', tone: 'text-tertiary' },
            { label: 'Approved Creators', val: approvedCount, icon: 'verified_user', tone: 'text-primary' },
            { label: 'Active Invite Codes', val: activeInvitesCount, icon: 'confirmation_number', tone: 'text-secondary' },
            { label: 'Compute Granted Today', val: '+15h 00m', icon: 'bolt', tone: 'text-primary' },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card space-y-2"
            >
              <div className="flex items-center justify-between text-label-sm font-semibold uppercase tracking-wider text-outline">
                <span>{kpi.label}</span>
                <span className={`material-symbols-outlined ${kpi.tone}`}>{kpi.icon}</span>
              </div>
              <div className="font-display text-headline-lg font-bold text-on-surface tabular-nums">
                {kpi.val}
              </div>
            </div>
          ))}
        </section>

        {/* User Accounts & Compute Grants Table */}
        <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card overflow-hidden">
          <div className="p-5 border-b border-outline-variant/60 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-headline-md font-bold text-on-surface">
                User Accounts &amp; Compute Grants
              </h2>
              <p className="text-body-md text-on-surface-variant">
                Approve pending studio applicants, top up compute hours, or suspend seats.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={accountSearch}
                onChange={(e) => setAccountSearch(e.target.value)}
                placeholder="Filter accounts..."
                className="h-9 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface w-48"
              />
              <div className="inline-flex p-0.5 rounded-md bg-surface-container-low border border-outline-variant/70">
                {(['all', 'pending', 'approved', 'suspended'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-sm text-[12px] font-semibold capitalize cursor-pointer ${
                      statusFilter === st
                        ? 'bg-surface-container-lowest text-primary shadow-subtle'
                        : 'text-on-surface-variant'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant/70 bg-surface-container-low/70 text-label-sm font-semibold uppercase tracking-wider text-outline">
                  <th className="py-3 px-4">Creator</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Compute Balance</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/50 text-body-md">
                {filteredAccounts.map((acc) => (
                  <tr key={acc.uid} className="hover:bg-surface-container-low/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-secondary-container text-on-secondary-container font-display font-bold text-[12px] flex items-center justify-center shrink-0">
                          {acc.avatarInitials}
                        </div>
                        <div>
                          <div className="font-semibold text-on-surface">{acc.displayName}</div>
                          <div className="text-[12px] text-outline">{acc.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-label-sm font-semibold capitalize ${
                          acc.status === 'approved'
                            ? 'bg-primary-soft text-on-primary-soft'
                            : acc.status === 'pending'
                            ? 'bg-tertiary-container text-on-tertiary-container'
                            : 'bg-error-container text-on-error-container'
                        }`}
                      >
                        {acc.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-mono-md text-on-surface tabular-nums">
                      {formatComputeClock(acc.computeSeconds)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {acc.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => approveAccount(acc.uid)}
                            className="h-8 px-3 rounded-md bg-primary text-on-primary text-label-sm font-semibold hover:bg-primary-container cursor-pointer"
                          >
                            Approve
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => grantAccountCompute(acc.uid, 3)}
                          className="h-8 px-2.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:border-primary font-mono text-mono-sm font-semibold text-primary cursor-pointer"
                        >
                          +3h
                        </button>
                        <button
                          type="button"
                          onClick={() => grantAccountCompute(acc.uid, 5)}
                          className="h-8 px-2.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:border-primary font-mono text-mono-sm font-semibold text-primary cursor-pointer"
                        >
                          +5h
                        </button>
                        {acc.status !== 'suspended' && (
                          <button
                            type="button"
                            onClick={() => suspendAccount(acc.uid)}
                            className="h-8 px-2.5 rounded-md text-label-sm font-medium text-error hover:bg-error-container/50 cursor-pointer"
                          >
                            Suspend
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Bottom Split: Studio Invite Codes + Immutable Audit Log */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-6 rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-title-lg font-bold text-on-surface">
                Studio Invite Codes
              </h2>
              <button
                type="button"
                onClick={() => setInviteModalOpen(true)}
                className="text-label-sm font-semibold text-primary hover:underline cursor-pointer"
              >
                + New Code
              </button>
            </div>
            <div className="space-y-2.5">
              {invites.map((inv) => (
                <div
                  key={inv.id}
                  className="p-3.5 rounded-lg bg-surface-container-low/70 border border-outline-variant/75 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-mono text-title-md font-bold text-primary">{inv.code}</div>
                    <div className="text-body-md text-on-surface-variant">
                      +{inv.grantHours}h starter grant · {inv.usesLeft} uses left
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-label-sm font-semibold ${
                      inv.active && inv.usesLeft > 0
                        ? 'bg-primary-soft text-on-primary-soft'
                        : 'bg-surface-container-high text-outline'
                    }`}
                  >
                    {inv.active && inv.usesLeft > 0 ? 'Active' : 'Exhausted'}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="lg:col-span-6 rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card p-5 space-y-4">
            <h2 className="font-display text-title-lg font-bold text-on-surface">
              Immutable Audit Log
            </h2>
            <div className="space-y-3">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-lg bg-surface-container-low/60 border border-outline-variant/60 flex items-start justify-between gap-3"
                >
                  <div className="text-body-md text-on-surface">{log.message}</div>
                  <span className="font-mono text-[11px] text-outline shrink-0">
                    {log.timeLabel}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Generate Invite Code Modal */}
      {inviteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/45 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-xl bg-surface-container-lowest border border-outline-variant shadow-modal p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-headline-md font-bold text-on-surface">
                Generate Studio Invite Code
              </h2>
              <button
                type="button"
                onClick={() => setInviteModalOpen(false)}
                className="p-1 rounded-md text-on-surface-variant hover:bg-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleGenerateInvite} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                  Invite Code
                </label>
                <input
                  type="text"
                  required
                  value={newInviteCode}
                  onChange={(e) => setNewInviteCode(e.target.value.toUpperCase())}
                  className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant font-mono text-body-md text-on-surface uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                    Starter Grant (Hours)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={newInviteHours}
                    onChange={(e) => setNewInviteHours(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant font-mono text-body-md text-on-surface"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                    Max Uses
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={newInviteUses}
                    onChange={(e) => setNewInviteUses(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant font-mono text-body-md text-on-surface"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setInviteModalOpen(false)}
                  className="h-9 px-4 rounded-md border border-outline-variant text-label-lg font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-md bg-primary text-on-primary text-label-lg font-semibold cursor-pointer"
                >
                  Create Invite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </StudioShell>
  );
};
