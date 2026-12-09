import React, { useMemo, useState } from 'react';
import { StudioShell } from '../components/StudioShell';
import { MediaImage } from '../components/MediaImage';
import { useStudio } from '../context/StudioContext';
import { AssetKind, ProjectItem } from '../types';

const CATEGORIES: Array<'All Projects' | ProjectItem['category']> = [
  'All Projects',
  'Commercials',
  'Music Videos',
  'Social Reels',
  'Product Shots',
];

export const HomeDashboardScreen: React.FC = () => {
  const {
    projects,
    activeProject,
    setActiveProjectId,
    activeProjectAssets,
    globalSearch,
    setScreen,
    createProject,
    addClipToTimeline,
    setAnchorShotId,
  } = useStudio();

  const [assetTab, setAssetTab] = useState<'all' | AssetKind>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All Projects' | ProjectItem['category']>(
    'All Projects'
  );
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRatio, setNewRatio] = useState('16:9');
  const [newFps, setNewFps] = useState('30fps');
  const [newCategory, setNewCategory] = useState<ProjectItem['category']>('Commercials');

  const filteredAssets = useMemo(() => {
    const base =
      assetTab === 'all'
        ? activeProjectAssets
        : activeProjectAssets.filter((a) => a.kind === assetTab);
    if (!globalSearch.trim()) return base.slice(0, 6);
    const q = globalSearch.toLowerCase();
    return base.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.model.toLowerCase().includes(q) ||
        a.specs.toLowerCase().includes(q)
    );
  }, [activeProjectAssets, assetTab, globalSearch]);

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const catOk = categoryFilter === 'All Projects' || p.category === categoryFilter;
      const qOk =
        !globalSearch.trim() ||
        p.name.toLowerCase().includes(globalSearch.toLowerCase()) ||
        p.category.toLowerCase().includes(globalSearch.toLowerCase());
      return catOk && qOk;
    });
  }, [projects, categoryFilter, globalSearch]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await createProject({
      name: newName,
      aspectRatio: newRatio,
      fps: newFps,
      category: newCategory,
    });
    setNewName('');
    setCreateModalOpen(false);
  };

  return (
    <StudioShell
      headerActions={
        <>
          <button
            type="button"
            onClick={() => setScreen('timeline')}
            className="h-9 px-3.5 rounded-md border border-outline-variant bg-surface-container-lowest text-label-lg font-medium text-on-surface hover:bg-surface-container transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-primary">view_timeline</span>
            <span className="hidden sm:inline">Open Timeline</span>
          </button>
          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="h-9 px-4 rounded-md bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container transition-colors inline-flex items-center gap-1.5 shadow-subtle cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>New Project</span>
          </button>
        </>
      }
    >
      <div className="max-w-7xl mx-auto p-6 space-y-8">
        {/* Active Project Focus Banner */}
        <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-outline-variant/60 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-gradient-to-r from-surface-container-lowest via-surface-container-lowest to-primary-soft/25">
            <div className="flex items-start sm:items-center gap-4">
              <div className="w-20 h-14 rounded-lg overflow-hidden border border-outline-variant shrink-0 bg-surface-container">
                <MediaImage
                  src={activeProject.thumbnailUrl}
                  alt={activeProject.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded-sm bg-primary-soft text-on-primary-soft text-label-sm font-semibold uppercase tracking-wider">
                    Active Project
                  </span>
                  <span className="font-mono text-mono-sm text-outline">
                    {activeProject.aspectRatio} · {activeProject.fps} · {activeProject.duration}
                  </span>
                </div>
                <h1 className="font-display text-headline-lg font-bold text-on-surface">
                  {activeProject.name}
                </h1>
                <div className="text-body-md text-on-surface-variant flex flex-wrap items-center gap-3">
                  <span>{activeProject.shotsCount} Shots</span>
                  <span>·</span>
                  <span>{activeProject.scenesCount} Scenes</span>
                  <span>·</span>
                  <span>{activeProject.takesCount} Audio Takes</span>
                  <span>·</span>
                  <span>{activeProject.updatedLabel}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setScreen('image')}
                className="h-9 px-3 rounded-md bg-surface-container-low border border-outline-variant text-label-lg font-medium text-on-surface hover:border-primary hover:bg-primary-soft/30 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px] text-primary">
                  photo_camera
                </span>
                <span>Create Shot</span>
              </button>
              <button
                type="button"
                onClick={() => setScreen('video')}
                className="h-9 px-3 rounded-md bg-surface-container-low border border-outline-variant text-label-lg font-medium text-on-surface hover:border-primary hover:bg-primary-soft/30 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px] text-primary">movie</span>
                <span>Animate Scene</span>
              </button>
              <button
                type="button"
                onClick={() => setScreen('audio')}
                className="h-9 px-3 rounded-md bg-surface-container-low border border-outline-variant text-label-lg font-medium text-on-surface hover:border-primary hover:bg-primary-soft/30 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px] text-primary">graphic_eq</span>
                <span>Score Audio</span>
              </button>
              <button
                type="button"
                onClick={() => setScreen('timeline')}
                className="h-9 px-3.5 rounded-md bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]">play_arrow</span>
                <span>Open Cut</span>
              </button>
            </div>
          </div>

          {/* Sub-Project Media Filter Tabs + 6-Card Grid */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex p-1 rounded-lg bg-surface-container-low border border-outline-variant/70">
                {(
                  [
                    { id: 'all', label: 'All Assets' },
                    { id: 'shot', label: 'Shots' },
                    { id: 'scene', label: 'Scenes' },
                    { id: 'take', label: 'Takes' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAssetTab(tab.id)}
                    className={`px-3 py-1.5 rounded-md text-label-lg font-medium transition-colors cursor-pointer ${
                      assetTab === tab.id
                        ? 'bg-surface-container-lowest text-on-surface font-semibold shadow-subtle'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <span className="text-body-md text-on-surface-variant">
                Showing {filteredAssets.length} items in {activeProject.name}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredAssets.map((asset) => (
                <div
                  key={asset.id}
                  className="group rounded-lg bg-surface-container-low/70 border border-outline-variant/75 hover:border-primary transition-all overflow-hidden flex flex-col"
                >
                  {asset.kind === 'take' ? (
                    <div className="h-32 px-4 flex flex-col justify-center bg-gradient-to-br from-surface-container to-secondary-container/40 relative">
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-sm bg-secondary text-on-secondary text-[11px] font-semibold uppercase">
                        {asset.subKind || 'Audio'} Take
                      </span>
                      <div className="flex items-end gap-1 h-12 mt-4">
                        {[35, 65, 90, 50, 75, 45, 95, 60, 40, 82, 55, 72, 48, 88, 64, 38, 70, 52].map(
                          (h, idx) => (
                            <div
                              key={idx}
                              className="flex-1 rounded-full bg-primary/70 group-hover:bg-primary transition-colors"
                              style={{ height: `${h}%` }}
                            />
                          )
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="relative h-32 bg-surface-container overflow-hidden">
                      <MediaImage
                        src={asset.url}
                        alt={asset.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-sm bg-inverse-surface/80 text-inverse-on-surface text-[11px] font-medium uppercase">
                        {asset.kind === 'shot' ? 'Image · Shot' : 'Video · Scene'}
                      </span>
                      {asset.duration && (
                        <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded-sm bg-inverse-surface/80 text-inverse-on-surface font-mono text-[11px]">
                          {asset.duration}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5 bg-surface-container-lowest">
                    <div>
                      <div className="text-title-md font-semibold text-on-surface truncate">
                        {asset.title}
                      </div>
                      <div className="text-mono-sm font-mono text-outline mt-0.5 truncate">
                        {asset.model} · {asset.specs}
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant/50">
                      <button
                        type="button"
                        onClick={() => {
                          if (asset.kind === 'shot') {
                            setAnchorShotId(asset.id);
                            setScreen('image');
                          } else if (asset.kind === 'scene') {
                            setScreen('video');
                          } else {
                            setScreen('audio');
                          }
                        }}
                        className="text-label-sm font-semibold text-primary hover:underline cursor-pointer"
                      >
                        Open in Studio
                      </button>
                      <button
                        type="button"
                        onClick={() => addClipToTimeline(asset)}
                        className="text-label-sm font-medium text-on-surface-variant hover:text-on-surface inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[15px]">add_to_queue</span>
                        <span>Timeline</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Recent Projects 4-Column Grid */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-headline-md font-bold text-on-surface">
                Recent Projects
              </h2>
              <p className="text-body-md text-on-surface-variant">
                Select any production to load its shots, scenes, audio takes, and timeline cut.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`h-8 px-3 rounded-md text-label-lg font-medium border transition-colors cursor-pointer ${
                    categoryFilter === cat
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant hover:border-primary'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredProjects.map((project) => {
              const isSelected = project.id === activeProject.id;
              return (
                <div
                  key={project.id}
                  onClick={() => setActiveProjectId(project.id)}
                  className={`group rounded-xl overflow-hidden bg-surface-container-lowest border transition-all shadow-subtle hover:shadow-card cursor-pointer ${
                    isSelected
                      ? 'border-primary ring-2 ring-primary/20'
                      : 'border-outline-variant/80 hover:border-primary'
                  }`}
                >
                  <div className="relative aspect-[16/10] bg-surface-container overflow-hidden">
                    <MediaImage
                      src={project.thumbnailUrl}
                      alt={project.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-sm bg-inverse-surface/80 text-inverse-on-surface font-mono text-[11px]">
                      {project.aspectRatio} · {project.fps}
                    </span>
                    <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded-sm bg-inverse-surface/80 text-inverse-on-surface font-mono text-[11px]">
                      {project.duration}
                    </span>
                  </div>
                  <div className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-title-lg font-bold text-on-surface truncate">
                        {project.name}
                      </h3>
                      {isSelected && (
                        <span className="material-symbols-outlined text-[18px] filled text-primary shrink-0">
                          check_circle
                        </span>
                      )}
                    </div>
                    <div className="text-body-md text-on-surface-variant flex items-center justify-between">
                      <span>{project.category}</span>
                      <span className="text-outline text-[12px]">{project.updatedLabel}</span>
                    </div>
                    <div className="pt-2 border-t border-outline-variant/50 flex items-center justify-between text-mono-sm font-mono text-outline">
                      <span>
                        {project.shotsCount}S · {project.scenesCount}V · {project.takesCount}A
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveProjectId(project.id);
                          setScreen('timeline');
                        }}
                        className="font-sans text-label-sm font-semibold text-primary hover:underline cursor-pointer"
                      >
                        Open Timeline →
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Quick Create Project Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/45 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-xl bg-surface-container-lowest border border-outline-variant shadow-modal p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-headline-md font-bold text-on-surface">
                New Studio Project
              </h2>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="p-1 rounded-md text-on-surface-variant hover:bg-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                  Project Title
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Winter Trail Campaign"
                  className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface focus:outline-none focus:border-primary"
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
                </select>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="h-9 px-4 rounded-md border border-outline-variant text-label-lg font-medium text-on-surface hover:bg-surface-container cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-md bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container cursor-pointer"
                >
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </StudioShell>
  );
};
