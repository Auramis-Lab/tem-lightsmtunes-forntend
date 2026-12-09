import React, { useEffect, useState } from 'react';
import { useStudio } from '../context/StudioContext';
import { MediaImage } from './MediaImage';
import { ProjectItem, ScreenId } from '../types';

const TARGET_META: Record<
  string,
  { icon: string; title: string; subtitle: string; ctaLabel: string }
> = {
  image: {
    icon: 'photo_camera',
    title: 'Generate Shot',
    subtitle: 'Pick which project to save your new Shots in, or start a brand new project.',
    ctaLabel: 'Create & Open Image Studio',
  },
  video: {
    icon: 'movie',
    title: 'Animate Scene',
    subtitle: 'Pick which project to save your new Scenes in, or start a brand new project.',
    ctaLabel: 'Create & Open Video Studio',
  },
  audio: {
    icon: 'graphic_eq',
    title: 'Voice, SFX & Music',
    subtitle: 'Pick which project to save your new Audio Takes in, or start a brand new project.',
    ctaLabel: 'Create & Open Audio Studio',
  },
  timeline: {
    icon: 'view_timeline',
    title: 'Multi-Track Cut',
    subtitle: 'Choose which project timeline to edit, or create a brand new project.',
    ctaLabel: 'Create & Open Timeline',
  },
};

export const ProjectPickerModal: React.FC = () => {
  const {
    projects,
    assets,
    activeProjectId,
    setActiveProjectId,
    setScreen,
    createProject,
    pendingLaunchScreen,
    pendingLaunchTab,
    closeProjectPicker,
  } = useStudio();

  const [tab, setTab] = useState<'pick' | 'create'>(pendingLaunchTab);
  const [newName, setNewName] = useState('');
  const [newRatio, setNewRatio] = useState('16:9');
  const [newFps, setNewFps] = useState('30fps');
  const [newCategory, setNewCategory] = useState<ProjectItem['category']>('Commercials');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (pendingLaunchScreen) {
      setTab(pendingLaunchTab);
      setNewName('');
    }
  }, [pendingLaunchScreen, pendingLaunchTab]);

  if (!pendingLaunchScreen) return null;

  const meta = TARGET_META[pendingLaunchScreen] || {
    icon: 'folder_open',
    title: 'Choose a Project',
    subtitle: 'Select an existing project or start a brand new one.',
    ctaLabel: 'Create & Continue',
  };

  const handleSelectProject = (projectId: string) => {
    const dest: ScreenId = pendingLaunchScreen;
    setActiveProjectId(projectId);
    closeProjectPicker();
    setScreen(dest);
  };

  const handleCreateAndOpen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || creating) return;
    setCreating(true);
    const dest: ScreenId = pendingLaunchScreen;
    const created = await createProject({
      name: newName,
      aspectRatio: newRatio,
      fps: newFps,
      category: newCategory,
    });
    setActiveProjectId(created.id);
    setCreating(false);
    closeProjectPicker();
    setScreen(dest);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/50 backdrop-blur-[2px]"
      onClick={closeProjectPicker}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-surface-container-lowest border border-outline-variant shadow-modal overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-outline-variant/70 flex items-start justify-between gap-3 bg-surface-container-low/50">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary-soft text-primary flex items-center justify-center shrink-0 mt-0.5">
              <span className="material-symbols-outlined text-[22px]">{meta.icon}</span>
            </div>
            <div>
              <h2 className="font-display text-headline-md font-bold text-on-surface">
                {meta.title} — Choose Project
              </h2>
              <p className="text-body-md text-on-surface-variant mt-0.5">{meta.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeProjectPicker}
            className="p-1.5 rounded-md text-on-surface-variant hover:bg-surface-container cursor-pointer"
            aria-label="Close modal"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-surface-container-low border border-outline-variant/70">
            <button
              type="button"
              onClick={() => setTab('pick')}
              className={`py-2 rounded-md text-label-lg font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                tab === 'pick'
                  ? 'bg-surface-container-lowest text-on-surface shadow-subtle'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[17px]">folder_open</span>
              <span>Existing Projects ({projects.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('create')}
              className={`py-2 rounded-md text-label-lg font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                tab === 'create'
                  ? 'bg-surface-container-lowest text-primary shadow-subtle'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[17px]">create_new_folder</span>
              <span>Start New Project</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6">
          {tab === 'pick' ? (
            <div className="space-y-3">
              <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
                {projects.map((proj) => {
                  const pShots = assets.filter((a) => a.projectId === proj.id && a.kind === 'shot').length;
                  const pScenes = assets.filter((a) => a.projectId === proj.id && a.kind === 'scene').length;
                  const pTakes = assets.filter((a) => a.projectId === proj.id && a.kind === 'take').length;
                  const isCurrent = proj.id === activeProjectId;
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => handleSelectProject(proj.id)}
                      className={`w-full text-left p-3 rounded-lg border transition-all flex items-center justify-between gap-3 cursor-pointer group ${
                        isCurrent
                          ? 'bg-primary-soft/30 border-primary/70 hover:border-primary'
                          : 'bg-surface-container-low/60 border-outline-variant/80 hover:border-primary hover:bg-surface-container-low'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-16 h-11 rounded-md overflow-hidden border border-outline-variant shrink-0 bg-surface-container">
                          <MediaImage
                            src={proj.thumbnailUrl}
                            alt={proj.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-title-md font-bold text-on-surface group-hover:text-primary transition-colors truncate">
                              {proj.name}
                            </span>
                            {isCurrent && (
                              <span className="px-1.5 py-0.5 rounded-sm bg-primary-soft text-on-primary-soft text-[10px] font-semibold uppercase shrink-0">
                                Last active
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-[11px] text-outline mt-0.5">
                            {proj.aspectRatio} · {proj.fps} · {pShots} shots · {pScenes} scenes · {pTakes} takes
                          </div>
                        </div>
                      </div>
                      <span className="material-symbols-outlined text-[19px] text-outline group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0">
                        arrow_forward
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-outline-variant/60 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setTab('create')}
                  className="text-label-lg font-semibold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">add_circle</span>
                  <span>Or start a brand new project</span>
                </button>
                <button
                  type="button"
                  onClick={closeProjectPicker}
                  className="h-9 px-3.5 rounded-md border border-outline-variant text-label-lg font-medium text-on-surface hover:bg-surface-container cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleCreateAndOpen} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                  New Project Name
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Summer Fragrance Launch"
                  className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface focus:outline-none focus:border-primary focus:bg-surface-container-lowest"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                    Aspect Ratio
                  </label>
                  <select
                    value={newRatio}
                    onChange={(e) => setNewRatio(e.target.value)}
                    className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface focus:outline-none focus:border-primary"
                  >
                    <option value="16:9">16:9 Landscape</option>
                    <option value="9:16">9:16 Vertical</option>
                    <option value="1:1">1:1 Square</option>
                    <option value="4:3">4:3 Editorial</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                    Frame Rate
                  </label>
                  <select
                    value={newFps}
                    onChange={(e) => setNewFps(e.target.value)}
                    className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface focus:outline-none focus:border-primary"
                  >
                    <option value="24fps">24fps Cinema</option>
                    <option value="30fps">30fps Broadcast</option>
                    <option value="60fps">60fps Smooth</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                  Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as ProjectItem['category'])}
                  className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface focus:outline-none focus:border-primary"
                >
                  <option value="Commercials">Commercials</option>
                  <option value="Music Videos">Music Videos</option>
                  <option value="Social Reels">Social Reels</option>
                  <option value="Product Shots">Product Shots</option>
                  <option value="Game Video">Game Video</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-outline-variant/60">
                <button
                  type="button"
                  onClick={() => setTab('pick')}
                  className="h-9 px-3.5 rounded-md border border-outline-variant text-label-lg font-medium text-on-surface hover:bg-surface-container cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={creating || !newName.trim()}
                  className="h-9 px-4 rounded-md bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">add</span>
                  <span>{creating ? 'Creating...' : meta.ctaLabel}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
