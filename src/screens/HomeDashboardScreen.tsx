import React, { useMemo, useState } from 'react';
import { StudioShell } from '../components/StudioShell';
import { MediaImage } from '../components/MediaImage';
import { InlineRename } from '../components/InlineRename';
import { useStudio } from '../context/StudioContext';
import { formatComputeClock } from '../data/seedData';
import { AssetKind, ProjectItem, ScreenId } from '../types';

const CATEGORIES: Array<'All Projects' | ProjectItem['category']> = [
  'All Projects',
  'Commercials',
  'Music Videos',
  'Social Reels',
  'Product Shots',
  'Game Video',
];

const LAUNCHPAD_TOOLS: Array<{
  id: ScreenId;
  icon: string;
  tag: string;
  title: string;
  desc: string;
  accentBg: string;
  accentText: string;
}> = [
  {
    id: 'image',
    icon: 'photo_camera',
    tag: 'FLUX.2 · HiDream',
    title: 'Generate Shot',
    desc: 'Create 4 photoreal stills, lock seeds, or upscale 4×',
    accentBg: 'bg-primary-soft',
    accentText: 'text-primary',
  },
  {
    id: 'video',
    icon: 'movie',
    tag: 'Wan2.2 · LTX-2.5',
    title: 'Animate Scene',
    desc: 'Bring shots or prompts to life in 60fps HDR10 motion',
    accentBg: 'bg-secondary-container',
    accentText: 'text-secondary',
  },
  {
    id: 'audio',
    icon: 'graphic_eq',
    tag: 'TTS · Foley · Music',
    title: 'Voice, SFX & Music',
    desc: 'Synthesize narration, bespoke foley, or 118 BPM beds',
    accentBg: 'bg-tertiary-container',
    accentText: 'text-tertiary',
  },
  {
    id: 'timeline',
    icon: 'view_timeline',
    tag: 'Free Master Export',
    title: 'Multi-Track Cut',
    desc: 'Sequence clips, LUTs, AI captions & 48kHz audio stems',
    accentBg: 'bg-surface-container-high',
    accentText: 'text-on-surface',
  },
];

export const HomeDashboardScreen: React.FC = () => {
  const {
    userProfile,
    projects,
    setActiveProjectId,
    openProjectPickerFor,
    assets,
    jobs,
    activeJobsCount,
    globalSearch,
    setScreen,
    createProject,
    renameAsset,
    addClipToTimeline,
    setAnchorShotId,
    retryJob,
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

  const firstName = userProfile.displayName.split(' ')[0] || 'Creator';

  const projectNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of projects) map[p.id] = p.name;
    return map;
  }, [projects]);

  const shotsTotal = useMemo(() => assets.filter((a) => a.kind === 'shot').length, [assets]);
  const scenesTotal = useMemo(() => assets.filter((a) => a.kind === 'scene').length, [assets]);
  const takesTotal = useMemo(() => assets.filter((a) => a.kind === 'take').length, [assets]);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const recentCreations = useMemo(() => {
    const base = assetTab === 'all' ? assets : assets.filter((a) => a.kind === assetTab);
    const q = globalSearch.trim().toLowerCase();
    const filtered = !q
      ? base
      : base.filter(
          (a) =>
            a.title.toLowerCase().includes(q) ||
            a.model.toLowerCase().includes(q) ||
            a.specs.toLowerCase().includes(q)
        );
    return filtered.slice(0, 8);
  }, [assets, assetTab, globalSearch]);

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const catOk = categoryFilter === 'All Projects' || p.category === categoryFilter;
      const q = globalSearch.trim().toLowerCase();
      const qOk =
        !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [projects, categoryFilter, globalSearch]);

  const handleOpenProject = (projectId: string) => {
    setActiveProjectId(projectId);
    setScreen('project');
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created = await createProject({
      name: newName,
      aspectRatio: newRatio,
      fps: newFps,
      category: newCategory,
    });
    setNewName('');
    setCreateModalOpen(false);
    setActiveProjectId(created.id);
    setScreen('project');
  };

  return (
    <StudioShell
      headerActions={
        <>
          <button
            type="button"
            onClick={() => openProjectPickerFor('timeline', 'pick')}
            className="h-9 px-3.5 rounded-md border border-outline-variant bg-surface-container-lowest text-label-lg font-medium text-on-surface hover:bg-surface-container transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-primary">view_timeline</span>
            <span className="hidden sm:inline">Timeline</span>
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
        {/* 1. Creator Space Header + Creation Launchpad */}
        <section className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-headline-lg font-bold text-on-surface">
                Welcome back, {firstName}
              </h1>
              <p className="text-body-md text-on-surface-variant mt-0.5">
                Start creating right away, check live GPU renders, or open any production workspace.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 text-mono-sm font-mono text-on-surface-variant">
              <button
                type="button"
                onClick={() => scrollToSection('all-projects')}
                className="px-2.5 py-1 rounded-md bg-surface-container-lowest border border-outline-variant/80 hover:border-primary hover:text-on-surface transition-colors cursor-pointer"
                title="Jump to All Projects"
              >
                {projects.length} Projects
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('recent-creations')}
                className="px-2.5 py-1 rounded-md bg-surface-container-lowest border border-outline-variant/80 hover:border-primary hover:text-on-surface transition-colors cursor-pointer"
                title="Jump to Recent Creations"
              >
                {shotsTotal} Shots · {scenesTotal} Scenes · {takesTotal} Takes
              </button>
              <button
                type="button"
                onClick={() => setScreen('usage')}
                className="px-2.5 py-1 rounded-md bg-primary-soft/50 border border-primary/40 text-on-primary-soft hover:bg-primary-soft transition-colors cursor-pointer"
              >
                {formatComputeClock(userProfile.computeSeconds)} compute left
              </button>
            </div>
          </div>

          {/* 4-Column Creation Launchpad */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {LAUNCHPAD_TOOLS.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => openProjectPickerFor(tool.id, 'pick')}
                className="group text-left p-5 rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-subtle hover:border-primary hover:shadow-card transition-all flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`w-11 h-11 rounded-lg ${tool.accentBg} ${tool.accentText} flex items-center justify-center shrink-0`}
                  >
                    <span className="material-symbols-outlined text-[24px]">{tool.icon}</span>
                  </div>
                  <span className="font-mono text-[11px] text-outline">{tool.tag}</span>
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-title-lg font-bold text-on-surface group-hover:text-primary transition-colors">
                      {tool.title}
                    </h2>
                    <span className="material-symbols-outlined text-[18px] text-outline group-hover:text-primary group-hover:translate-x-0.5 transition-all">
                      arrow_forward
                    </span>
                  </div>
                  <p className="text-body-md text-on-surface-variant mt-1 leading-relaxed">
                    {tool.desc}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* 2. Studio Pulse Split: Jump Back In (7 cols) + Live Queue & Renders (5 cols) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Continue Working */}
          <div className="lg:col-span-7 rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-headline-md font-bold text-on-surface">
                  Jump Back In
                </h2>
                <p className="text-body-md text-on-surface-variant">
                  Recently edited productions ready to open or continue cutting
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateModalOpen(true)}
                className="text-label-sm font-semibold text-primary hover:underline cursor-pointer"
              >
                + New Project
              </button>
            </div>

            <div className="space-y-3">
              {projects.slice(0, 3).map((proj) => (
                <div
                  key={proj.id}
                  onClick={() => handleOpenProject(proj.id)}
                  className="group p-3 rounded-lg bg-surface-container-low/65 border border-outline-variant/75 hover:border-primary hover:bg-surface-container-low transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-20 h-13 rounded-md overflow-hidden border border-outline-variant shrink-0 bg-surface-container">
                      <MediaImage
                        src={proj.thumbnailUrl}
                        alt={proj.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-title-md font-bold text-on-surface group-hover:text-primary transition-colors truncate">
                        {proj.name}
                      </div>
                      <div className="font-mono text-mono-sm text-outline mt-0.5">
                        {proj.aspectRatio} · {proj.fps} · {proj.duration}
                      </div>
                      <div className="text-[12px] text-on-surface-variant mt-0.5">
                        {proj.shotsCount} shots · {proj.scenesCount} scenes · {proj.takesCount} takes ·{' '}
                        <span className="text-outline">{proj.updatedLabel}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenProject(proj.id);
                      }}
                      className="h-8 px-3 rounded-md border border-outline-variant bg-surface-container-lowest hover:border-primary text-label-sm font-semibold text-on-surface cursor-pointer"
                    >
                      Open Space
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveProjectId(proj.id);
                        setScreen('timeline');
                      }}
                      className="h-8 px-3 rounded-md bg-primary text-on-primary hover:bg-primary-container text-label-sm font-semibold cursor-pointer"
                    >
                      Timeline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Live Render & Generation Activity */}
          <div className="lg:col-span-5 rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-headline-md font-bold text-on-surface">
                  Live Activity
                </h2>
                {activeJobsCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container text-[11px] font-semibold">
                    {activeJobsCount} active
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setScreen('jobs')}
                className="text-label-sm font-semibold text-primary hover:underline cursor-pointer"
              >
                All jobs →
              </button>
            </div>

            <div className="space-y-2.5">
              {jobs.slice(0, 4).map((job) => (
                <div
                  key={job.id}
                  className="p-3 rounded-lg bg-surface-container-low/65 border border-outline-variant/70 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-label-lg font-semibold text-on-surface truncate">
                        {job.title}
                      </div>
                      <div className="font-mono text-[11px] text-outline">
                        {job.model} · {job.workerTier} ×{job.multiplier} · {job.timeAgoLabel}
                      </div>
                    </div>
                    {job.status === 'failed' ? (
                      <button
                        type="button"
                        onClick={() => retryJob(job.id)}
                        className="h-7 px-2.5 rounded-md bg-error-container text-on-error-container text-[11px] font-semibold shrink-0 cursor-pointer"
                      >
                        Retry
                      </button>
                    ) : job.status === 'completed' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveProjectId(job.projectId);
                          setScreen(
                            job.kind === 'shot'
                              ? 'image'
                              : job.kind === 'scene'
                              ? 'video'
                              : job.kind === 'take'
                              ? 'audio'
                              : 'export'
                          );
                        }}
                        className="h-7 px-2.5 rounded-md bg-primary-soft text-on-primary-soft text-[11px] font-semibold shrink-0 cursor-pointer"
                      >
                        Open
                      </button>
                    ) : (
                      <span className="font-mono text-[11px] font-semibold text-tertiary tabular-nums shrink-0">
                        {job.progress}%
                      </span>
                    )}
                  </div>

                  {(job.status === 'generating' || job.status === 'queued') && (
                    <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-500"
                        style={{ width: `${Math.max(8, job.progress)}%` }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Recent Creations Across All Projects */}
        <section id="recent-creations" className="space-y-4 scroll-mt-20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-headline-md font-bold text-on-surface">
                Recent Creations
              </h2>
              <p className="text-body-md text-on-surface-variant">
                Your latest Shots, Scenes, and Audio Takes across the entire studio
              </p>
            </div>
            <div className="inline-flex p-1 rounded-lg bg-surface-container-low border border-outline-variant/70 self-start sm:self-auto">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'shot', label: 'Shots' },
                  { id: 'scene', label: 'Scenes' },
                  { id: 'take', label: 'Takes' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAssetTab(tab.id)}
                  className={`px-3 py-1 rounded-md text-label-lg font-medium transition-colors cursor-pointer ${
                    assetTab === tab.id
                      ? 'bg-surface-container-lowest text-on-surface font-semibold shadow-subtle'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentCreations.map((asset) => (
              <div
                key={asset.id}
                className="group rounded-xl bg-surface-container-lowest border border-outline-variant/80 hover:border-primary transition-all shadow-subtle overflow-hidden flex flex-col"
              >
                {asset.kind === 'take' ? (
                  <div className="h-28 px-4 flex flex-col justify-center bg-gradient-to-br from-surface-container to-secondary-container/40 relative">
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-sm bg-secondary text-on-secondary text-[10px] font-semibold uppercase">
                      {asset.subKind || 'Audio'} Take
                    </span>
                    <div className="flex items-end gap-1 h-10 mt-4">
                      {[35, 65, 90, 50, 75, 45, 95, 60, 40, 82, 55, 72, 48, 88, 64, 38].map(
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
                  <div className="relative h-28 bg-surface-container overflow-hidden">
                    <MediaImage
                      src={asset.url}
                      alt={asset.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-sm bg-inverse-surface/80 text-inverse-on-surface text-[10px] font-medium uppercase">
                      {asset.kind === 'shot' ? 'Shot' : 'Scene'}
                    </span>
                    {asset.duration && (
                      <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded-sm bg-inverse-surface/80 text-inverse-on-surface font-mono text-[10px]">
                        {asset.duration}
                      </span>
                    )}
                  </div>
                )}

                <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <InlineRename
                      value={asset.title}
                      onSave={(next) => renameAsset(asset.id, next)}
                      textClassName="text-label-lg font-semibold text-on-surface truncate"
                      compact
                    />
                    <div className="text-[11px] text-outline truncate mt-0.5">
                      {projectNameById[asset.projectId] || 'Studio Project'} · {asset.model}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-outline-variant/50">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveProjectId(asset.projectId);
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
                      Open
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
        </section>

        {/* 4. All Projects Grid */}
        <section id="all-projects" className="space-y-4 scroll-mt-20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-headline-md font-bold text-on-surface">
                All Projects
              </h2>
              <p className="text-body-md text-on-surface-variant">
                Click any project to open its dedicated Project Workspace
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
            {filteredProjects.map((project) => (
              <div
                key={project.id}
                onClick={() => handleOpenProject(project.id)}
                className="group rounded-xl overflow-hidden bg-surface-container-lowest border border-outline-variant/80 hover:border-primary transition-all shadow-subtle hover:shadow-card cursor-pointer"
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
                  <h3 className="font-display text-title-lg font-bold text-on-surface group-hover:text-primary transition-colors truncate">
                    {project.name}
                  </h3>
                  <div className="text-body-md text-on-surface-variant flex items-center justify-between">
                    <span>{project.category}</span>
                    <span className="text-outline text-[12px]">{project.updatedLabel}</span>
                  </div>
                  <div className="pt-2 border-t border-outline-variant/50 flex items-center justify-between text-mono-sm font-mono text-outline">
                    <span>
                      {project.shotsCount}S · {project.scenesCount}V · {project.takesCount}A
                    </span>
                    <span className="font-sans text-label-sm font-semibold text-primary">
                      Open Project →
                    </span>
                  </div>
                </div>
              </div>
            ))}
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
                  <option value="Game Video">Game Video</option>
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
                  Create &amp; Open
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </StudioShell>
  );
};
