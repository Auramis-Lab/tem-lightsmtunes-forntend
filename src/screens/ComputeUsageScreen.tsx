import React, { useMemo, useState } from 'react';
import { StudioShell } from '../components/StudioShell';
import { useStudio } from '../context/StudioContext';
import { formatComputeClock, formatDeltaSeconds } from '../data/seedData';

const TIER_FILTERS = [
  'All tiers',
  'T4 ×0.25',
  'L4 ×0.5',
  'L40S ×1',
  'A100 ×2',
  'H100 ×3',
  'B300 ×6',
  'Grant',
];

export const ComputeUsageScreen: React.FC = () => {
  const { userProfile, ledger, showToast } = useStudio();
  const [tierFilter, setTierFilter] = useState('All tiers');
  const [grantModalOpen, setGrantModalOpen] = useState(false);
  const [requestReason, setRequestReason] = useState('Autumn Sneaker Launch 4K mastering sprint');

  const filteredLedger = useMemo(() => {
    if (tierFilter === 'All tiers') return ledger;
    return ledger.filter((e) => e.tier === tierFilter);
  }, [ledger, tierFilter]);

  const settledSeconds = useMemo(
    () =>
      ledger
        .filter((e) => e.entryType === 'settled')
        .reduce((acc, e) => acc + Math.abs(e.deltaSeconds), 26100),
    [ledger]
  );

  const settledHours = Math.floor(settledSeconds / 3600);
  const settledMins = Math.floor((settledSeconds % 3600) / 60);

  return (
    <StudioShell
      showSearch={false}
      pageTitle="Compute Usage & Ledger"
      headerActions={
        <button
          type="button"
          onClick={() => setGrantModalOpen(true)}
          className="h-9 px-4 rounded-md bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container inline-flex items-center gap-1.5 shadow-subtle cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">add_circle</span>
          <span>Request Grant</span>
        </button>
      }
    >
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* 3 Summary Metric Cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card space-y-2">
            <div className="flex items-center justify-between text-label-sm font-semibold uppercase tracking-wider text-outline">
              <span>Compute Left</span>
              <span className="material-symbols-outlined text-primary">bolt</span>
            </div>
            <div className="font-mono text-display-lg-mobile font-bold text-on-surface tabular-nums">
              {formatComputeClock(userProfile.computeSeconds)}
            </div>
            <div className="text-body-md text-on-surface-variant">
              Equivalent to L40S 1× standard runtime
            </div>
          </div>

          <div className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card space-y-2">
            <div className="flex items-center justify-between text-label-sm font-semibold uppercase tracking-wider text-outline">
              <span>Settled Usage</span>
              <span className="material-symbols-outlined text-secondary">analytics</span>
            </div>
            <div className="font-mono text-display-lg-mobile font-bold text-on-surface tabular-nums">
              {settledHours}h {String(settledMins).padStart(2, '0')}m
            </div>
            <div className="text-body-md text-on-surface-variant">
              Lifetime GPU compute settled across projects
            </div>
          </div>

          <div className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card space-y-2">
            <div className="flex items-center justify-between text-label-sm font-semibold uppercase tracking-wider text-outline">
              <span>Video Exports</span>
              <span className="material-symbols-outlined text-primary">verified</span>
            </div>
            <div className="font-display text-display-lg-mobile font-bold text-primary">
              Always Free
            </div>
            <div className="text-body-md text-on-surface-variant">
              Final renders, captions &amp; audio stems don&apos;t use your AI compute
            </div>
          </div>
        </section>

        {/* GPU Tier Multiplier Filter Bar */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-headline-md font-bold text-on-surface">
              Immutable Compute Ledger
            </h2>
            <span className="text-body-md text-on-surface-variant">
              Filter by GPU tier multiplier
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {TIER_FILTERS.map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setTierFilter(tier)}
                className={`h-8 px-3 rounded-md font-mono text-mono-sm border transition-colors cursor-pointer ${
                  tierFilter === tier
                    ? 'bg-primary text-on-primary border-primary font-semibold'
                    : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant hover:border-primary'
                }`}
              >
                {tier}
              </button>
            ))}
          </div>

          {/* 4-Column Ledger Table */}
          <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant/70 bg-surface-container-low/70 text-label-sm font-semibold uppercase tracking-wider text-outline">
                    <th className="py-3 px-4">Activity &amp; Reference</th>
                    <th className="py-3 px-4">Tier</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-right">Compute Delta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/50 text-body-md">
                  {filteredLedger.map((entry) => (
                    <tr key={entry.id} className="hover:bg-surface-container-low/40 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-on-surface">{entry.title}</div>
                        <div className="font-mono text-mono-sm text-outline">{entry.refId}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-sm font-mono text-mono-sm border ${
                            entry.entryType === 'grant'
                              ? 'bg-primary-soft text-on-primary-soft border-primary/40'
                              : 'bg-surface-container text-on-surface border-outline-variant'
                          }`}
                        >
                          {entry.tier}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-on-surface-variant">{entry.dateLabel}</td>
                      <td
                        className={`py-3.5 px-4 text-right font-mono text-mono-md font-semibold tabular-nums ${
                          entry.deltaSeconds >= 0 ? 'text-primary' : 'text-on-surface'
                        }`}
                      >
                        {formatDeltaSeconds(entry.deltaSeconds)}
                      </td>
                    </tr>
                  ))}

                  {filteredLedger.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-on-surface-variant">
                        No ledger entries for tier {tierFilter}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>

      {/* Request Grant Modal */}
      {grantModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/45 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-xl bg-surface-container-lowest border border-outline-variant shadow-modal p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-headline-md font-bold text-on-surface">
                Request Compute Grant
              </h2>
              <button
                type="button"
                onClick={() => setGrantModalOpen(false)}
                className="p-1 rounded-md text-on-surface-variant hover:bg-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <p className="text-body-md text-on-surface-variant">
              Send a compute top-up request to your studio administrator with your active production
              context.
            </p>
            <textarea
              rows={3}
              value={requestReason}
              onChange={(e) => setRequestReason(e.target.value)}
              className="w-full p-3 rounded-lg bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setGrantModalOpen(false)}
                className="h-9 px-4 rounded-md border border-outline-variant text-label-lg font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setGrantModalOpen(false);
                  showToast('Compute grant request sent to Studio Admin Console');
                }}
                className="h-9 px-4 rounded-md bg-primary text-on-primary text-label-lg font-semibold cursor-pointer"
              >
                Submit Request
              </button>
            </div>
          </div>
        </div>
      )}
    </StudioShell>
  );
};
