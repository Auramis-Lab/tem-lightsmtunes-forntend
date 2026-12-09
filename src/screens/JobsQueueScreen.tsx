import React, { useMemo, useState } from 'react';
import { StudioShell } from '../components/StudioShell';
import { MediaImage } from '../components/MediaImage';
import { useStudio } from '../context/StudioContext';
import { StudioJob } from '../types';

export const JobsQueueScreen: React.FC = () => {
  const { jobs, globalSearch, retryJob, cancelJob, setScreen } = useStudio();
  const [tab, setTab] = useState<'all' | 'active' | 'failed'>('all');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const tabOk =
        tab === 'all'
          ? true
          : tab === 'active'
          ? job.status === 'generating' || job.status === 'queued'
          : job.status === 'failed' || job.status === 'cancelled';
      const q = globalSearch.trim().toLowerCase();
      const searchOk =
        !q ||
        job.title.toLowerCase().includes(q) ||
        job.model.toLowerCase().includes(q) ||
        job.id.toLowerCase().includes(q) ||
        job.workerTier.toLowerCase().includes(q);
      return tabOk && searchOk;
    });
  }, [jobs, tab, globalSearch]);

  const selectedJob: StudioJob | null = useMemo(
    () => jobs.find((j) => j.id === selectedJobId) || null,
    [jobs, selectedJobId]
  );

  const statusBadge = (status: StudioJob['status']) => {
    switch (status) {
      case 'generating':
        return 'bg-tertiary-container text-on-tertiary-container';
      case 'queued':
        return 'bg-secondary-container text-on-secondary-container';
      case 'completed':
        return 'bg-primary-soft text-on-primary-soft';
      case 'failed':
        return 'bg-error-container text-on-error-container';
      default:
        return 'bg-surface-container-high text-on-surface-variant';
    }
  };

  return (
    <StudioShell
      headerActions={
        <button
          type="button"
          onClick={() => setScreen('usage')}
          className="h-9 px-3.5 rounded-md border border-outline-variant bg-surface-container-lowest text-label-lg font-medium text-on-surface hover:border-primary inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px] text-primary">receipt_long</span>
          <span>Compute Ledger</span>
        </button>
      }
    >
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-headline-lg font-bold text-on-surface">Jobs Queue</h1>
            <p className="text-body-md text-on-surface-variant mt-1">
              Track live Modal GPU inference workers, active runtimes, and settled compute-seconds.
            </p>
          </div>

          <div className="inline-flex p-1 rounded-lg bg-surface-container-low border border-outline-variant/70">
            {(
              [
                { id: 'all', label: `All jobs (${jobs.length})` },
                {
                  id: 'active',
                  label: `Active (${jobs.filter((j) => j.status === 'generating' || j.status === 'queued').length})`,
                },
                {
                  id: 'failed',
                  label: `Failed (${jobs.filter((j) => j.status === 'failed').length})`,
                },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-md text-label-lg font-medium transition-colors cursor-pointer ${
                  tab === t.id
                    ? 'bg-surface-container-lowest text-on-surface font-semibold shadow-subtle'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* 5-Column Jobs Table */}
        <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant/70 bg-surface-container-low/70 text-label-sm font-semibold uppercase tracking-wider text-outline">
                  <th className="py-3 px-4">Task</th>
                  <th className="py-3 px-4">Worker / Active</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Details</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/50 text-body-md">
                {filteredJobs.map((job) => (
                  <tr key={job.id} className="hover:bg-surface-container-low/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        {job.thumbnailUrl ? (
                          <div className="w-12 h-9 rounded-md overflow-hidden border border-outline-variant shrink-0 bg-surface-container">
                            <MediaImage src={job.thumbnailUrl} alt={job.title} className="w-full h-full object-cover" />
                          </div>
                        ) : (
                          <div className="w-12 h-9 rounded-md bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-[18px]">graphic_eq</span>
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-on-surface truncate max-w-[240px]">
                            {job.title}
                          </div>
                          <div className="font-mono text-mono-sm text-outline">
                            {job.id} · {job.model}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="inline-flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-sm bg-surface-container border border-outline-variant font-mono text-mono-sm font-medium text-on-surface">
                          {job.workerTier} ×{job.multiplier}
                        </span>
                      </div>
                      <div className="font-mono text-mono-sm text-outline mt-1 tabular-nums">
                        {job.activeSeconds}s active → {job.chargedSeconds}s charged
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-label-sm font-semibold capitalize ${statusBadge(
                          job.status
                        )}`}
                      >
                        {job.status === 'generating' && (
                          <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                        )}
                        <span>{job.status}</span>
                      </span>
                      <div className="text-[11px] text-outline mt-1">{job.timeAgoLabel}</div>
                    </td>

                    <td className="py-3.5 px-4 min-w-[200px]">
                      <div className="text-[12px] text-on-surface-variant truncate max-w-[240px]">
                        {job.specs}
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-surface-container-high overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              job.status === 'failed' ? 'bg-error' : 'bg-primary'
                            }`}
                            style={{ width: `${job.progress}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] text-outline tabular-nums w-8 text-right">
                          {job.progress}%
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {job.status === 'failed' ? (
                          <button
                            type="button"
                            onClick={() => retryJob(job.id)}
                            className="h-8 px-3 rounded-md bg-primary text-on-primary text-label-sm font-semibold hover:bg-primary-container cursor-pointer"
                          >
                            Retry
                          </button>
                        ) : job.status === 'completed' ? (
                          <button
                            type="button"
                            onClick={() =>
                              setScreen(
                                job.kind === 'shot'
                                  ? 'image'
                                  : job.kind === 'scene'
                                  ? 'video'
                                  : job.kind === 'take'
                                  ? 'audio'
                                  : 'export'
                              )
                            }
                            className="h-8 px-3 rounded-md border border-primary/50 bg-primary-soft/50 text-on-primary-soft text-label-sm font-semibold hover:bg-primary-soft cursor-pointer"
                          >
                            Open {job.kind}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => setSelectedJobId(job.id)}
                          className="h-8 px-2.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:border-primary text-label-sm font-medium text-on-surface cursor-pointer"
                        >
                          View activity
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredJobs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-on-surface-variant">
                      No studio jobs match the current filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Job Activity & GPU Math Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/45 backdrop-blur-[1px]">
          <div className="w-full max-w-lg rounded-xl bg-surface-container-lowest border border-outline-variant shadow-modal p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-mono-sm text-primary">{selectedJob.id}</div>
                <h2 className="font-display text-headline-md font-bold text-on-surface">
                  {selectedJob.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJobId(null)}
                className="p-1 rounded-md text-on-surface-variant hover:bg-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* GPU Settlement Formula Box */}
            <div className="p-3.5 rounded-lg bg-surface-container-low border border-outline-variant/80 flex items-center justify-between font-mono text-mono-md">
              <div>
                <div className="text-[11px] uppercase text-outline font-sans font-semibold">
                  GPU Settlement Math
                </div>
                <div className="mt-0.5 text-on-surface tabular-nums">
                  {selectedJob.activeSeconds}s active × {selectedJob.multiplier} ({selectedJob.workerTier})
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] uppercase text-outline font-sans font-semibold">
                  Charged
                </div>
                <div className="mt-0.5 text-primary font-semibold tabular-nums">
                  {selectedJob.chargedSeconds} compute-sec
                </div>
              </div>
            </div>

            {/* Worker Log Timeline */}
            <div className="space-y-3">
              <div className="text-label-sm font-semibold uppercase tracking-wider text-outline">
                Worker Activity Log
              </div>
              <div className="space-y-2.5 border-l-2 border-outline-variant pl-4 ml-1.5">
                {selectedJob.logs.map((log, idx) => (
                  <div key={idx} className="relative">
                    <span
                      className={`absolute -left-[22px] top-1.5 w-2.5 h-2.5 rounded-full border-2 border-surface-container-lowest ${
                        log.state === 'done'
                          ? 'bg-primary'
                          : log.state === 'active'
                          ? 'bg-tertiary animate-pulse'
                          : log.state === 'error'
                          ? 'bg-error'
                          : 'bg-outline-variant'
                      }`}
                    />
                    <div className="font-mono text-[11px] text-outline">{log.time}</div>
                    <div className="text-body-md text-on-surface">{log.message}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-outline-variant/60 flex items-center justify-between gap-3">
              {(selectedJob.status === 'queued' || selectedJob.status === 'generating') ? (
                <button
                  type="button"
                  onClick={() => {
                    cancelJob(selectedJob.id);
                    setSelectedJobId(null);
                  }}
                  className="h-9 px-3.5 rounded-md bg-error-container text-on-error-container text-label-lg font-semibold hover:opacity-90 cursor-pointer"
                >
                  Cancel Queued Job
                </button>
              ) : (
                <span className="text-body-md text-outline">Worker log finalized</span>
              )}
              <button
                type="button"
                onClick={() => setSelectedJobId(null)}
                className="h-9 px-4 rounded-md bg-primary text-on-primary text-label-lg font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </StudioShell>
  );
};
