import React, { useRef, useState } from 'react';
import { StudioShell } from '../components/StudioShell';
import { useStudio } from '../context/StudioContext';
import { StudioTheme } from '../types';

const THEME_OPTIONS: Array<{
  id: StudioTheme;
  name: string;
  desc: string;
  swatches: [string, string, string];
}> = [
  {
    id: 'daylight',
    name: 'Daylight Studio',
    desc: 'Calm cool daylight surfaces with studio teal accents',
    swatches: ['#F6FAFA', '#FFFFFF', '#00666C'],
  },
  {
    id: 'obsidian',
    name: 'Cinematic Obsidian',
    desc: 'Low-glare dark grading suite for color & timeline work',
    swatches: ['#0F1415', '#161C1E', '#4DD8E0'],
  },
  {
    id: 'atelier',
    name: 'Warm Atelier',
    desc: 'Warm sunlit parchment & terracotta editing studio',
    swatches: ['#FBF6F0', '#FFFFFF', '#8C4A19'],
  },
];

export const SettingsScreen: React.FC = () => {
  const {
    userProfile,
    firebaseUser,
    setTheme,
    updateProfile,
    signInWithGoogle,
    signOutStudio,
    setScreen,
    showToast,
  } = useStudio();

  const [displayName, setDisplayName] = useState(userProfile.displayName);
  const [defaultPreset, setDefaultPreset] = useState(userProfile.defaultExportPreset);
  const [confirmThreshold, setConfirmThreshold] = useState(userProfile.confirmThreshold);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const initials = userProfile.displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      displayName: displayName.trim() || userProfile.displayName,
      defaultExportPreset: defaultPreset,
      confirmThreshold,
    });
  };

  return (
    <StudioShell
      showSearch={false}
      pageTitle="Account & Studio Settings"
      headerActions={
        <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-primary-soft text-on-primary-soft text-label-sm font-semibold">
          <span className="w-2 h-2 rounded-full bg-primary" />
          <span>Status: {userProfile.status === 'approved' ? 'Approved' : 'Pending'}</span>
        </span>
      }
    >
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        {/* Profile & Identity Section */}
        <form
          onSubmit={handleSaveGeneral}
          className="rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card p-6 space-y-5"
        >
          <div>
            <h2 className="font-display text-headline-md font-bold text-on-surface">
              Profile &amp; Identity
            </h2>
            <p className="text-body-md text-on-surface-variant">
              Manage your studio identity and default mastering preferences.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {userProfile.avatarUrl ? (
              <img
                src={userProfile.avatarUrl}
                alt={userProfile.displayName}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-full object-cover border border-outline-variant"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-secondary-container text-on-secondary-container font-display font-bold text-title-lg flex items-center justify-center">
                {initials}
              </div>
            )}
            <div className="flex items-center gap-2">
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) updateProfile({ avatarUrl: URL.createObjectURL(file) });
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="h-9 px-3.5 rounded-md border border-outline-variant bg-surface-container-low hover:border-primary text-label-lg font-medium text-on-surface cursor-pointer"
              >
                Upload Avatar
              </button>
              {userProfile.avatarUrl && (
                <button
                  type="button"
                  onClick={() => updateProfile({ avatarUrl: '' })}
                  className="h-9 px-3 rounded-md text-label-lg font-medium text-error hover:bg-error-container/50 cursor-pointer"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                Display Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                Default Export Preset
              </label>
              <select
                value={defaultPreset}
                onChange={(e) => setDefaultPreset(e.target.value)}
                className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
              >
                <option>YouTube / Web (1080p MP4)</option>
                <option>TikTok / Reels (9:16 Vertical)</option>
                <option>Instagram Feed (4:5 MP4)</option>
                <option>ProRes Master (4K 10-bit MOV)</option>
              </select>
            </div>
          </div>

          {/* Compute Confirmation Threshold */}
          <div className="space-y-1.5 pt-2 border-t border-outline-variant/60">
            <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
              Compute Confirmation Threshold
            </label>
            <select
              value={confirmThreshold}
              onChange={(e) => setConfirmThreshold(e.target.value)}
              className="w-full sm:max-w-md h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
            >
              <option>Ask before jobs &gt; 2 compute-mins</option>
              <option>Ask before jobs &gt; 5 compute-mins</option>
              <option>Ask before B300 ×6 jobs only</option>
              <option>Never ask (auto-dispatch)</option>
            </select>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="h-10 px-5 rounded-md bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </form>

        {/* Appearance Theme Selector */}
        <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card p-6 space-y-4">
          <div>
            <h2 className="font-display text-headline-md font-bold text-on-surface">
              Studio Appearance
            </h2>
            <p className="text-body-md text-on-surface-variant">
              Switch the entire Lights &amp; Tunes workspace between daylight, dark grading, and warm
              atelier color themes.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {THEME_OPTIONS.map((t) => {
              const active = userProfile.theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  className={`text-left p-4 rounded-xl border transition-all space-y-3 cursor-pointer ${
                    active
                      ? 'border-primary ring-2 ring-primary/25 bg-primary-soft/25'
                      : 'border-outline-variant/80 bg-surface-container-low/40 hover:border-primary'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      {t.swatches.map((hex, i) => (
                        <span
                          key={i}
                          className="w-5 h-5 rounded-full border border-outline-variant/80"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    {active && (
                      <span className="material-symbols-outlined text-[18px] filled text-primary">
                        check_circle
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="text-title-md font-bold text-on-surface">{t.name}</div>
                    <div className="text-body-md text-on-surface-variant mt-0.5">{t.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Security & Sessions */}
        <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card p-6 space-y-4">
          <div>
            <h2 className="font-display text-headline-md font-bold text-on-surface">
              Security &amp; Sessions
            </h2>
            <p className="text-body-md text-on-surface-variant">
              {firebaseUser
                ? `Cloud synced with Google account (${firebaseUser.email})`
                : 'Currently in local studio preview — connect Google to sync projects to Cloud Firestore.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!firebaseUser && (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="h-9 px-4 rounded-md bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container cursor-pointer"
              >
                Connect Google Cloud Sync
              </button>
            )}
            <button
              type="button"
              onClick={() => showToast('Password update instructions emailed to ' + userProfile.email)}
              className="h-9 px-4 rounded-md border border-outline-variant bg-surface-container-low hover:border-primary text-label-lg font-medium text-on-surface cursor-pointer"
            >
              Change Password
            </button>
            <button
              type="button"
              onClick={() => setScreen('pending')}
              className="h-9 px-4 rounded-md border border-outline-variant bg-surface-container-low hover:border-primary text-label-lg font-medium text-on-surface cursor-pointer"
            >
              Preview Invite Gate
            </button>
            <button
              type="button"
              onClick={signOutStudio}
              className="h-9 px-4 rounded-md bg-error-container text-on-error-container text-label-lg font-semibold hover:opacity-90 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </section>
      </div>
    </StudioShell>
  );
};
