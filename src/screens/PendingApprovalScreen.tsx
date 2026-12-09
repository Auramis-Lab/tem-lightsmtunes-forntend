import React, { useState } from 'react';
import { useStudio } from '../context/StudioContext';
import { StudioBrandMark } from '../components/StudioShell';

export const PendingApprovalScreen: React.FC = () => {
  const { userProfile, redeemInviteCode, signOutStudio, setScreen, enterStudioDemo } = useStudio();
  const [code, setCode] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setSubmitting(true);
    const res = await redeemInviteCode(code);
    setFeedback(res);
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* Minimal Header */}
      <header className="h-16 bg-surface-container-lowest border-b border-outline-variant/70 px-6 flex items-center justify-between">
        <button type="button" onClick={() => setScreen('landing')} className="cursor-pointer">
          <StudioBrandMark />
        </button>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-block text-body-md text-on-surface-variant">
            {userProfile.email}
          </span>
          <button
            type="button"
            onClick={signOutStudio}
            className="h-9 px-3.5 rounded-md border border-outline-variant text-label-lg font-medium text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* Centered Invite Gate Card */}
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-surface-container-lowest border border-outline-variant rounded-xl shadow-card p-7 sm:p-8 space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-tertiary-container text-tertiary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[26px]">hourglass_top</span>
            </div>
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container text-label-sm font-semibold uppercase tracking-wider">
                Pending Studio Approval
              </span>
              <h1 className="font-display text-headline-lg font-bold text-on-surface">
                Your studio seat is in the review queue
              </h1>
            </div>
          </div>

          <p className="text-body-lg text-on-surface-variant leading-relaxed">
            Lights &amp; Tunes provisions dedicated Modal GPU workers for each approved creator. An
            administrator will approve <strong className="text-on-surface">{userProfile.email}</strong>{' '}
            shortly, or you can unlock instant access with a studio invite code below.
          </p>

          {/* Account Status Summary Box */}
          <div className="p-4 rounded-lg bg-surface-container-low border border-outline-variant/70 grid grid-cols-2 gap-4">
            <div>
              <div className="text-label-sm font-semibold uppercase tracking-wider text-outline">
                Account Status
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-title-md font-semibold text-tertiary">
                <span className="w-2 h-2 rounded-full bg-tertiary" />
                <span>Pending Review</span>
              </div>
            </div>
            <div>
              <div className="text-label-sm font-semibold uppercase tracking-wider text-outline">
                Starter Compute
              </div>
              <div className="mt-1 font-mono text-title-md font-medium text-on-surface">
                Unlocked on approval
              </div>
            </div>
          </div>

          {/* Invite Code Redemption Form */}
          <form onSubmit={handleRedeem} className="space-y-3 pt-1">
            <label className="block text-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
              Redeem Studio Invite Code
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  setFeedback(null);
                }}
                placeholder="e.g. STUDIO-7F3K"
                className="flex-1 h-11 px-3.5 rounded-md bg-surface-container-low border border-outline-variant font-mono text-body-lg uppercase text-on-surface placeholder:normal-case focus:outline-none focus:border-primary focus:bg-surface-container-lowest"
              />
              <button
                type="submit"
                disabled={submitting || !code.trim()}
                className="h-11 px-5 rounded-md bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container disabled:opacity-50 transition-colors cursor-pointer shrink-0"
              >
                {submitting ? 'Checking...' : 'Redeem Code'}
              </button>
            </div>

            {/* Quick demo invite hints matching Stitch design */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-body-md text-on-surface-variant">
              <span>Active studio codes:</span>
              {['STUDIO-7F3K', 'REEL-2026-VIP'].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setCode(sample)}
                  className="px-2 py-0.5 rounded-sm bg-surface-container border border-outline-variant font-mono text-mono-sm text-primary hover:border-primary transition-colors cursor-pointer"
                >
                  {sample}
                </button>
              ))}
            </div>

            {feedback && (
              <div
                className={`p-3 rounded-md text-body-md ${
                  feedback.ok
                    ? 'bg-primary-soft text-on-primary-soft'
                    : 'bg-error-container text-on-error-container'
                }`}
              >
                {feedback.message}
              </div>
            )}
          </form>

          <div className="pt-4 border-t border-outline-variant/60 flex flex-wrap items-center justify-between gap-3 text-body-md">
            <button
              type="button"
              onClick={() => setScreen('landing')}
              className="text-on-surface-variant hover:text-on-surface font-medium cursor-pointer"
            >
              ← Back to Sign In
            </button>
            <button
              type="button"
              onClick={() => enterStudioDemo('approved')}
              className="text-primary font-semibold hover:underline cursor-pointer"
            >
              Preview Approved Studio →
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
