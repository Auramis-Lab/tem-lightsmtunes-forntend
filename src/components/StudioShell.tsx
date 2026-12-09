import React, { useState } from 'react';
import { useStudio } from '../context/StudioContext';
import { formatComputeClock } from '../data/seedData';
import { ScreenId } from '../types';

interface StudioShellProps {
  children: React.ReactNode;
  headerActions?: React.ReactNode;
  showSearch?: boolean;
  pageTitle?: string;
}

export const StudioBrandMark: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'md' }) => (
  <div className="flex items-center gap-2.5 select-none">
    <div
      className={`${
        size === 'sm' ? 'w-7 h-7 rounded-md' : 'w-8 h-8 rounded-md'
      } bg-primary flex items-center justify-center text-on-primary shadow-subtle shrink-0`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5 17V7l7 5-7 5z" fill="currentColor" />
        <path
          d="M15.5 7.5v9M19 9.5v5"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    </div>
    <div className="leading-tight">
      <div className="font-display font-bold text-[15px] tracking-tight text-on-surface">
        Lights &amp; Tunes
      </div>
      {size === 'md' && (
        <div className="text-[11px] font-medium text-outline tracking-wide">AI Film &amp; Audio</div>
      )}
    </div>
  </div>
);

export const StudioShell: React.FC<StudioShellProps> = ({
  children,
  headerActions,
  showSearch = true,
  pageTitle,
}) => {
  const {
    screen,
    setScreen,
    openProjectPickerFor,
    userProfile,
    activeJobsCount,
    globalSearch,
    setGlobalSearch,
  } = useStudio();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const navigateToScreen = (id: ScreenId) => {
    setMobileNavOpen(false);
    if (
      screen === 'hub' &&
      (id === 'image' || id === 'video' || id === 'audio' || id === 'timeline')
    ) {
      openProjectPickerFor(id, 'pick');
      return;
    }
    setScreen(id);
  };

  const initials = userProfile.displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const computePercent = Math.min(100, Math.round((userProfile.computeSeconds / 18000) * 100));

  const navItem = (id: ScreenId, icon: string, label: string, badge?: string | number) => {
    const active = screen === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => navigateToScreen(id)}
        className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-md text-label-lg font-medium transition-colors cursor-pointer ${
          active
            ? 'bg-primary-soft text-on-primary-soft font-semibold'
            : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <span
            className={`material-symbols-outlined text-[19px] ${
              active ? 'filled text-primary' : 'text-outline'
            }`}
          >
            {icon}
          </span>
          <span className="truncate">{label}</span>
        </span>
        {badge !== undefined && (
          <span className="px-1.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-primary text-on-primary tabular-nums">
            {badge}
          </span>
        )}
      </button>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-4 h-16 flex items-center justify-between border-b border-outline-variant/60 shrink-0">
        <button
          type="button"
          onClick={() => setScreen('hub')}
          className="text-left cursor-pointer"
        >
          <StudioBrandMark />
        </button>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-on-surface-variant hover:bg-surface-container"
          aria-label="Close navigation"
        >
          <span className="material-symbols-outlined">close</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        <div>
          <div className="px-3 mb-1.5 text-label-sm font-semibold uppercase tracking-wider text-outline">
            Studio
          </div>
          <nav className="space-y-0.5">
            {navItem('hub', 'dashboard', 'Dashboard')}
            {navItem('project', 'folder_open', 'Project Space')}
            {navItem('image', 'auto_awesome', 'Create · Shots')}
            {navItem('video', 'movie', 'Create · Scenes')}
            {navItem('audio', 'graphic_eq', 'Create · Audio')}
            {navItem('timeline', 'view_timeline', 'Timeline Editor')}
          </nav>
        </div>

        <div>
          <div className="px-3 mb-1.5 text-label-sm font-semibold uppercase tracking-wider text-outline">
            Workspace
          </div>
          <nav className="space-y-0.5">
            {navItem('jobs', 'schedule', 'Jobs Queue', activeJobsCount > 0 ? activeJobsCount : undefined)}
            {navItem('usage', 'bolt', 'Compute Usage')}
            {navItem('export', 'ios_share', 'Export & Render')}
            {navItem('settings', 'settings', 'Settings')}
            {navItem('admin', 'admin_panel_settings', 'Admin Console')}
          </nav>
        </div>

        <div>
          <div className="px-3 mb-1.5 text-label-sm font-semibold uppercase tracking-wider text-outline">
            Quick Generate
          </div>
          <div className="grid grid-cols-3 gap-1.5 px-1">
            {[
              { id: 'image' as ScreenId, icon: 'photo_camera', label: 'Shot' },
              { id: 'video' as ScreenId, icon: 'videocam', label: 'Scene' },
              { id: 'audio' as ScreenId, icon: 'mic', label: 'Take' },
            ].map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => navigateToScreen(q.id)}
                className="flex flex-col items-center justify-center gap-1 py-2.5 px-1 rounded-md bg-surface-container-lowest border border-outline-variant/70 hover:border-primary hover:bg-primary-soft/40 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px] text-primary">{q.icon}</span>
                <span className="text-[11px] font-medium text-on-surface">{q.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Compute Left Widget */}
      <div className="px-3 pb-3 space-y-2.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            setScreen('usage');
            setMobileNavOpen(false);
          }}
          className="w-full text-left p-3 rounded-lg bg-surface-container-lowest border border-outline-variant/80 hover:border-primary transition-colors shadow-subtle cursor-pointer"
        >
          <div className="flex items-center justify-between text-label-sm font-semibold uppercase tracking-wider text-outline mb-1">
            <span>Compute Left</span>
            <span className="text-primary font-mono">{computePercent}%</span>
          </div>
          <div className="font-mono text-[16px] font-medium text-on-surface tabular-nums mb-2">
            {formatComputeClock(userProfile.computeSeconds)}
          </div>
          <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${computePercent}%` }}
            />
          </div>
        </button>

        {/* User Profile Footer */}
        <button
          type="button"
          onClick={() => {
            setScreen('profile');
            setMobileNavOpen(false);
          }}
          className={`w-full flex items-center gap-2.5 p-2 rounded-lg transition-colors cursor-pointer ${
            screen === 'profile'
              ? 'bg-primary-soft text-on-primary-soft'
              : 'hover:bg-surface-container-high text-on-surface'
          }`}
        >
          {userProfile.avatarUrl ? (
            <img
              src={userProfile.avatarUrl}
              alt={userProfile.displayName}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-outline-variant shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-secondary-container text-on-secondary-container font-display font-bold text-[12px] flex items-center justify-center shrink-0">
              {initials}
            </div>
          )}
          <div className="min-w-0 flex-1 text-left">
            <div className="text-label-lg font-semibold truncate">{userProfile.displayName}</div>
            <div className="text-[11px] text-outline truncate">{userProfile.handle}</div>
          </div>
          <span className="material-symbols-outlined text-[18px] text-outline">chevron_right</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface text-on-surface flex">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex lg:flex-col w-60 bg-surface-container-low border-r border-outline-variant/70 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-inverse-surface/40 backdrop-blur-[1px]"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] bg-surface-container-low h-full shadow-modal z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Top Studio Header Bar */}
        <header className="sticky top-0 z-30 h-16 bg-surface-container-lowest/95 backdrop-blur-sm border-b border-outline-variant/70 px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-md text-on-surface-variant hover:bg-surface-container cursor-pointer"
              aria-label="Open menu"
            >
              <span className="material-symbols-outlined">menu</span>
            </button>

            {showSearch ? (
              <div className="relative max-w-md w-full">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[18px]">
                  search
                </span>
                <input
                  type="text"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search projects, shots, scenes, or jobs..."
                  className="w-full h-9 pl-9 pr-3 rounded-md bg-surface-container-low border border-outline-variant/80 text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:bg-surface-container-lowest transition-colors"
                />
              </div>
            ) : (
              <h1 className="font-display text-headline-md font-bold text-on-surface truncate">
                {pageTitle}
              </h1>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {activeJobsCount > 0 && (
              <button
                type="button"
                onClick={() => setScreen('jobs')}
                className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full bg-tertiary-container text-on-tertiary-container text-label-sm font-semibold cursor-pointer hover:opacity-90 transition-opacity"
              >
                <span className="w-2 h-2 rounded-full bg-tertiary animate-pulse" />
                <span>{activeJobsCount} generating</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setScreen('usage')}
              className="hidden md:inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-surface-container-low border border-outline-variant/80 text-mono-md font-mono font-medium text-on-surface tabular-nums hover:border-primary transition-colors cursor-pointer"
              title="Remaining compute balance"
            >
              <span className="material-symbols-outlined text-[16px] text-primary">bolt</span>
              <span>{formatComputeClock(userProfile.computeSeconds)}</span>
            </button>

            {headerActions}
          </div>
        </header>

        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
};
