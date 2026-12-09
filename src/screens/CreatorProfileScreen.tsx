import React, { useRef, useState } from 'react';
import { StudioShell } from '../components/StudioShell';
import { MediaImage } from '../components/MediaImage';
import { useStudio } from '../context/StudioContext';

export const CreatorProfileScreen: React.FC = () => {
  const { userProfile, updateProfile, projects, assets, setActiveProjectId, setScreen, showToast } =
    useStudio();

  const [displayName, setDisplayName] = useState(userProfile.displayName);
  const [handle, setHandle] = useState(userProfile.handle);
  const [discipline, setDiscipline] = useState(userProfile.discipline);
  const [location, setLocation] = useState(userProfile.location);
  const [website, setWebsite] = useState(userProfile.website);
  const [bio, setBio] = useState(userProfile.bio);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const shotsCount = assets.filter((a) => a.kind === 'shot').length;
  const scenesCount = assets.filter((a) => a.kind === 'scene').length;
  const takesCount = assets.filter((a) => a.kind === 'take').length;

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    updateProfile({ avatarUrl: url });
    showToast('Updated studio profile photo');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      displayName: displayName.trim() || userProfile.displayName,
      handle: handle.trim() || userProfile.handle,
      discipline: discipline.trim(),
      location: location.trim(),
      website: website.trim(),
      bio: bio.trim(),
    });
  };

  return (
    <StudioShell
      showSearch={false}
      pageTitle="Creator Profile"
      headerActions={
        <button
          type="button"
          onClick={() => setScreen('settings')}
          className="h-9 px-3.5 rounded-md border border-outline-variant bg-surface-container-lowest text-label-lg font-medium text-on-surface hover:border-primary inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">settings</span>
          <span>Account Settings</span>
        </button>
      }
    >
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Top Identity Card */}
        <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card overflow-hidden">
          <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="relative shrink-0">
                {userProfile.avatarUrl ? (
                  <img
                    src={userProfile.avatarUrl}
                    alt={userProfile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-24 h-24 rounded-full object-cover border-2 border-primary/40 shadow-subtle"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-full bg-secondary-container text-on-secondary-container font-display font-bold text-headline-lg flex items-center justify-center border-2 border-primary/30">
                    {initials}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-headline-lg font-bold text-on-surface">
                    {userProfile.displayName}
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full bg-primary-soft text-on-primary-soft text-label-sm font-semibold">
                    Approved Creator
                  </span>
                </div>
                <div className="font-mono text-mono-md text-primary">{userProfile.handle}</div>
                <p className="text-body-md text-on-surface-variant">
                  {userProfile.discipline} · {userProfile.location}
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="h-8 px-3 rounded-md border border-outline-variant bg-surface-container-low hover:border-primary text-label-sm font-semibold text-on-surface cursor-pointer"
                  >
                    Upload Photo
                  </button>
                  {userProfile.avatarUrl && (
                    <button
                      type="button"
                      onClick={() => updateProfile({ avatarUrl: '' })}
                      className="h-8 px-3 rounded-md text-label-sm font-medium text-error hover:bg-error-container/50 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Studio Stats Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-outline-variant/60 bg-surface-container-low/50 divide-y sm:divide-y-0 sm:divide-x divide-outline-variant/60">
            {[
              { label: 'Projects', val: projects.length },
              { label: 'Shots Generated', val: shotsCount },
              { label: 'Scenes Animated', val: scenesCount },
              { label: 'Audio Takes', val: takesCount },
            ].map((stat) => (
              <div key={stat.label} className="p-4 text-center sm:text-left">
                <div className="text-label-sm font-semibold uppercase tracking-wider text-outline">
                  {stat.label}
                </div>
                <div className="font-display text-headline-md font-bold text-on-surface mt-0.5 tabular-nums">
                  {stat.val}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom Split: Profile Details Form + Recent Projects & Featured Reels */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Profile Form */}
          <form
            onSubmit={handleSave}
            className="lg:col-span-5 rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card p-6 space-y-4"
          >
            <h2 className="font-display text-headline-md font-bold text-on-surface">
              Profile Details
            </h2>

            <div className="space-y-1">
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                  Studio Handle
                </label>
                <input
                  type="text"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant font-mono text-body-md text-on-surface"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                  Location
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                Primary Discipline
              </label>
              <input
                type="text"
                value={discipline}
                onChange={(e) => setDiscipline(e.target.value)}
                className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                Portfolio Website
              </label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                Director Bio
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full p-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface resize-none"
              />
            </div>

            <button
              type="submit"
              className="h-10 px-5 rounded-md bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container cursor-pointer"
            >
              Save Profile
            </button>
          </form>

          {/* Right: Recent Projects + 2x2 Featured Reels & Shots */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-title-lg font-bold text-on-surface">
                  Recent Productions
                </h2>
                <button
                  type="button"
                  onClick={() => setScreen('hub')}
                  className="text-label-sm font-semibold text-primary hover:underline cursor-pointer"
                >
                  View Dashboard →
                </button>
              </div>
              <div className="divide-y divide-outline-variant/50">
                {projects.slice(0, 4).map((proj) => (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => {
                      setActiveProjectId(proj.id);
                      setScreen('timeline');
                    }}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-surface-container-low/50 rounded-md px-2 -mx-2 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-9 rounded-md overflow-hidden border border-outline-variant shrink-0">
                        <MediaImage src={proj.thumbnailUrl} alt={proj.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-title-md font-semibold text-on-surface truncate">
                          {proj.name}
                        </div>
                        <div className="font-mono text-mono-sm text-outline">
                          {proj.aspectRatio} · {proj.fps} · {proj.duration}
                        </div>
                      </div>
                    </div>
                    <span className="text-label-sm text-primary font-semibold shrink-0">Open</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card p-5 space-y-3">
              <h2 className="font-display text-title-lg font-bold text-on-surface">
                Featured Reels &amp; Shots
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {assets
                  .filter((a) => a.kind !== 'take')
                  .slice(0, 4)
                  .map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setScreen(item.kind === 'shot' ? 'image' : 'video')}
                      className="group text-left rounded-lg overflow-hidden border border-outline-variant/80 hover:border-primary transition-all cursor-pointer"
                    >
                      <div className="aspect-[16/10] bg-surface-container overflow-hidden">
                        <MediaImage
                          src={item.url}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="p-2.5 bg-surface-container-lowest">
                        <div className="text-[12px] font-semibold text-on-surface truncate">
                          {item.title}
                        </div>
                        <div className="font-mono text-[10px] text-outline truncate">
                          {item.model}
                        </div>
                      </div>
                    </button>
                  ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </StudioShell>
  );
};
