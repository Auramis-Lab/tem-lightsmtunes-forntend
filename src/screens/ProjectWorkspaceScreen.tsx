import React, { useMemo, useRef, useState } from 'react';
import { StudioShell } from '../components/StudioShell';
import { MediaImage } from '../components/MediaImage';
import { InlineRename } from '../components/InlineRename';
import { useStudio } from '../context/StudioContext';
import { AssetKind } from '../types';

export const ProjectWorkspaceScreen: React.FC = () => {
  const {
    projects,
    activeProject,
    setActiveProjectId,
    setStudioDestinationId,
    activeProjectAssets,
    globalSearch,
    setScreen,
    addAssetToProject,
    renameAsset,
    addClipToTimeline,
    setAnchorShotId,
    showToast,
  } = useStudio();

  const [assetTab, setAssetTab] = useState<'all' | AssetKind>('all');
  const uploadRef = useRef<HTMLInputElement>(null);

  const filteredAssets = useMemo(() => {
    const base =
      assetTab === 'all'
        ? activeProjectAssets
        : activeProjectAssets.filter((a) => a.kind === assetTab);
    const q = globalSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.model.toLowerCase().includes(q) ||
        a.specs.toLowerCase().includes(q)
    );
  }, [activeProjectAssets, assetTab, globalSearch]);

  const handleUploadMedia = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const isAudio = file.type.startsWith('audio/');
    addAssetToProject({
      projectId: activeProject.id,
      kind: isAudio ? 'take' : 'shot',
      subKind: isAudio ? 'sfx' : undefined,
      title: file.name.replace(/\.[^.]+$/, ''),
      model: 'Uploaded Media',
      prompt: 'Creator uploaded file',
      url: isAudio ? '' : url,
      audioDataUrl: isAudio ? url : undefined,
      specs: isAudio ? '48kHz Audio Import' : `${activeProject.aspectRatio} Plate`,
      duration: isAudio ? '00:06.0' : undefined,
      badge: 'Uploaded',
    }).then((asset) => {
      showToast(`Added "${asset.title}" to ${activeProject.name}`);
    });
  };

  return (
    <StudioShell
      headerActions={
        <div className="flex items-center gap-2">
          <select
            aria-label="Switch active project"
            value={activeProject.id}
            onChange={(e) => setActiveProjectId(e.target.value)}
            className="hidden sm:block h-9 px-3 rounded-md bg-surface-container-low border border-outline-variant text-label-lg font-medium text-on-surface focus:outline-none focus:border-primary"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setScreen('timeline')}
            className="h-9 px-4 rounded-md bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container inline-flex items-center gap-1.5 shadow-subtle cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">view_timeline</span>
            <span>Open Timeline</span>
          </button>
        </div>
      }
    >
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Breadcrumb */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-body-md text-on-surface-variant">
            <button
              type="button"
              onClick={() => setScreen('hub')}
              className="hover:text-primary font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              <span>Dashboard</span>
            </button>
            <span>/</span>
            <span className="text-on-surface font-semibold">{activeProject.name}</span>
          </div>
          <button
            type="button"
            onClick={() => setScreen('export')}
            className="h-8 px-3 rounded-md border border-outline-variant bg-surface-container-lowest hover:border-primary text-label-sm font-semibold text-on-surface inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px] text-primary">ios_share</span>
            <span>Export Cut</span>
          </button>
        </div>

        {/* Dedicated Single-Project Focus Header */}
        <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-outline-variant/60 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-gradient-to-r from-surface-container-lowest via-surface-container-lowest to-primary-soft/25">
            <div className="flex items-start sm:items-center gap-4">
              <div className="w-24 h-16 rounded-lg overflow-hidden border border-outline-variant shrink-0 bg-surface-container">
                <MediaImage
                  src={activeProject.thumbnailUrl}
                  alt={activeProject.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded-sm bg-primary-soft text-on-primary-soft text-label-sm font-semibold uppercase tracking-wider">
                    {activeProject.category}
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
                onClick={() => {
                  setStudioDestinationId(activeProject.id);
                  setScreen('image');
                }}
                className="h-9 px-3 rounded-md bg-surface-container-low border border-outline-variant text-label-lg font-medium text-on-surface hover:border-primary hover:bg-primary-soft/30 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px] text-primary">
                  photo_camera
                </span>
                <span>Create Shot</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStudioDestinationId(activeProject.id);
                  setScreen('video');
                }}
                className="h-9 px-3 rounded-md bg-surface-container-low border border-outline-variant text-label-lg font-medium text-on-surface hover:border-primary hover:bg-primary-soft/30 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px] text-primary">movie</span>
                <span>Animate Scene</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStudioDestinationId(activeProject.id);
                  setScreen('audio');
                }}
                className="h-9 px-3 rounded-md bg-surface-container-low border border-outline-variant text-label-lg font-medium text-on-surface hover:border-primary hover:bg-primary-soft/30 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px] text-primary">graphic_eq</span>
                <span>Score Audio</span>
              </button>
              <button
                type="button"
                onClick={() => uploadRef.current?.click()}
                className="h-9 px-3 rounded-md bg-surface-container-low border border-outline-variant text-label-lg font-medium text-on-surface hover:border-primary inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px] text-on-surface-variant">
                  upload
                </span>
                <span>Upload</span>
              </button>
              <input
                ref={uploadRef}
                type="file"
                accept="image/*,video/*,audio/*"
                onChange={handleUploadMedia}
                className="hidden"
              />
            </div>
          </div>

          {/* Project Asset Library */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex p-1 rounded-lg bg-surface-container-low border border-outline-variant/70">
                {(
                  [
                    { id: 'all', label: `All Assets (${activeProjectAssets.length})` },
                    {
                      id: 'shot',
                      label: `Shots (${activeProjectAssets.filter((a) => a.kind === 'shot').length})`,
                    },
                    {
                      id: 'scene',
                      label: `Scenes (${activeProjectAssets.filter((a) => a.kind === 'scene').length})`,
                    },
                    {
                      id: 'take',
                      label: `Takes (${activeProjectAssets.filter((a) => a.kind === 'take').length})`,
                    },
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
                Showing {filteredAssets.length} items
              </span>
            </div>

            {filteredAssets.length === 0 ? (
              <div className="p-10 rounded-xl border border-dashed border-outline-variant bg-surface-container-low/50 text-center space-y-3">
                <div className="w-12 h-12 rounded-xl bg-primary-soft text-primary mx-auto flex items-center justify-center">
                  <span className="material-symbols-outlined text-[24px]">auto_awesome</span>
                </div>
                <div className="space-y-1">
                  <h3 className="font-display text-title-lg font-bold text-on-surface">
                    No media in {activeProject.name} yet
                  </h3>
                  <p className="text-body-md text-on-surface-variant max-w-md mx-auto">
                    Start generating your first Shot, Scene, or Audio Take for this project using the studio buttons above.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setStudioDestinationId(activeProject.id);
                      setScreen('image');
                    }}
                    className="h-9 px-3.5 rounded-md bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[17px]">photo_camera</span>
                    <span>Create First Shot</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStudioDestinationId(activeProject.id);
                      setScreen('video');
                    }}
                    className="h-9 px-3.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:border-primary text-label-lg font-medium text-on-surface inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[17px] text-primary">movie</span>
                    <span>Animate Scene</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStudioDestinationId(activeProject.id);
                      setScreen('audio');
                    }}
                    className="h-9 px-3.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:border-primary text-label-lg font-medium text-on-surface inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[17px] text-primary">graphic_eq</span>
                    <span>Score Audio</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredAssets.map((asset) => (
                  <div
                    key={asset.id}
                    className="group rounded-lg bg-surface-container-low/70 border border-outline-variant/75 hover:border-primary transition-all overflow-hidden flex flex-col"
                  >
                    {asset.kind === 'take' ? (
                      <div className="h-36 px-4 flex flex-col justify-center bg-gradient-to-br from-surface-container to-secondary-container/40 relative">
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
                      <div className="relative h-36 bg-surface-container overflow-hidden">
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
                        <InlineRename
                          value={asset.title}
                          onSave={(next) => renameAsset(asset.id, next)}
                          textClassName="text-title-md font-semibold text-on-surface truncate"
                          compact
                        />
                        <div className="font-mono text-mono-sm text-outline mt-0.5 truncate">
                          {asset.model} · {asset.specs}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant/50">
                        <button
                          type="button"
                          onClick={() => {
                            setStudioDestinationId(activeProject.id);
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
            )}
          </div>
        </section>
      </div>
    </StudioShell>
  );
};
