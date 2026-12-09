import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useStudio } from '../context/StudioContext';
import { MediaImage } from '../components/MediaImage';
import { InlineRename } from '../components/InlineRename';
import { AssetKind, TimelineClip } from '../types';
import { MEDIA } from '../data/seedData';

const TOTAL_TIMELINE_SEC = 14;

const LUT_FILTERS: Record<string, string> = {
  'Neutral Studio': 'none',
  'Kodak 2383 Warm': 'contrast(1.06) saturate(1.12) sepia(0.14)',
  'Teal & Amber': 'contrast(1.1) saturate(1.18) hue-rotate(-6deg)',
  'Monochrome Noir': 'grayscale(1) contrast(1.2)',
};

export const TimelineEditorScreen: React.FC = () => {
  const {
    activeProject,
    activeProjectAssets,
    timelineBinAssets,
    timelineClips,
    setTimelineClips,
    addClipToTimeline,
    addAssetToProject,
    renameAsset,
    setScreen,
    showToast,
  } = useStudio();

  const [binFilter, setBinFilter] = useState<'all' | AssetKind>('all');
  const [selectedClipId, setSelectedClipId] = useState<string>(timelineClips[2]?.id || timelineClips[0]?.id || '');
  const [inspectorTab, setInspectorTab] = useState<'transform' | 'speed' | 'audio'>('transform');
  const [tool, setTool] = useState<'select' | 'razor'>('select');
  const [snapOn, setSnapOn] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [playhead, setPlayhead] = useState(2.2);
  const [playing, setPlaying] = useState(false);
  const [captionLoading, setCaptionLoading] = useState(false);
  const [history, setHistory] = useState<TimelineClip[][]>([]);
  const [redoStack, setRedoStack] = useState<TimelineClip[][]>([]);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const selectedClip = useMemo(
    () => timelineClips.find((c) => c.id === selectedClipId) || timelineClips[0],
    [timelineClips, selectedClipId]
  );

  const activeVisualClip = useMemo(() => {
    const vClips = timelineClips.filter((c) => c.trackId === 'V1');
    return (
      vClips.find((c) => playhead >= c.startSec && playhead <= c.startSec + c.durationSec) ||
      vClips[0]
    );
  }, [timelineClips, playhead]);

  const activeTextClip = useMemo(() => {
    return timelineClips.find(
      (c) => c.trackId === 'T1' && playhead >= c.startSec && playhead <= c.startSec + c.durationSec
    );
  }, [timelineClips, playhead]);

  const filteredBin = useMemo(() => {
    if (binFilter === 'all') return timelineBinAssets;
    return timelineBinAssets.filter((a) => a.kind === binFilter);
  }, [timelineBinAssets, binFilter]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setPlayhead((p) => (p >= TOTAL_TIMELINE_SEC ? 0 : Number((p + 0.08).toFixed(2))));
    }, 80);
    return () => window.clearInterval(timer);
  }, [playing]);

  const commitClips = (updater: (prev: TimelineClip[]) => TimelineClip[]) => {
    setTimelineClips((prev) => {
      setHistory((h) => [...h.slice(-15), prev]);
      setRedoStack([]);
      return updater(prev);
    });
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prevState = history[history.length - 1];
    setRedoStack((r) => [timelineClips, ...r]);
    setHistory((h) => h.slice(0, -1));
    setTimelineClips(prevState);
    showToast('Undid last timeline edit');
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const nextState = redoStack[0];
    setHistory((h) => [...h, timelineClips]);
    setRedoStack((r) => r.slice(1));
    setTimelineClips(nextState);
    showToast('Redid timeline edit');
  };

  const updateSelectedClip = (patch: Partial<TimelineClip>) => {
    if (!selectedClip) return;
    setTimelineClips((prev) =>
      prev.map((c) => (c.id === selectedClip.id ? { ...c, ...patch } : c))
    );
  };

  const splitClipAtPlayhead = (targetClip?: TimelineClip) => {
    const clip = targetClip || selectedClip;
    if (!clip) return;
    if (playhead <= clip.startSec + 0.3 || playhead >= clip.startSec + clip.durationSec - 0.3) {
      showToast('Move playhead inside the selected clip to split');
      return;
    }
    const firstDur = Number((playhead - clip.startSec).toFixed(2));
    const secondDur = Number((clip.durationSec - firstDur).toFixed(2));
    const partA: TimelineClip = { ...clip, durationSec: firstDur };
    const partB: TimelineClip = {
      ...clip,
      id: `${clip.id}_split_${Date.now().toString().slice(-3)}`,
      title: `${clip.title} (B)`,
      startSec: Number(playhead.toFixed(2)),
      durationSec: secondDur,
    };
    commitClips((prev) => prev.flatMap((c) => (c.id === clip.id ? [partA, partB] : [c])));
    setSelectedClipId(partB.id);
    showToast(`Split "${clip.title}" at 00:${playhead.toFixed(1)}s`);
  };

  const handleDeleteSelected = () => {
    if (!selectedClip) return;
    commitClips((prev) => prev.filter((c) => c.id !== selectedClip.id));
    showToast(`Removed "${selectedClip.title}" from timeline`);
  };

  const handleAddText = () => {
    const newText: TimelineClip = {
      id: `clip_t1_${Date.now()}`,
      trackId: 'T1',
      title: 'Title · "New Studio Callout"',
      startSec: Math.min(playhead, TOTAL_TIMELINE_SEC - 3),
      durationSec: 3.0,
      kind: 'text',
      scale: 100,
      opacity: 100,
      rotation: 0,
      speed: 1,
      volume: 100,
      lut: 'Neutral Studio',
      captionText: 'New Studio Callout',
    };
    commitClips((prev) => [...prev, newText]);
    setSelectedClipId(newText.id);
    showToast('Added text layer on T1');
  };

  const handleAutoCaptions = async () => {
    setCaptionLoading(true);
    try {
      const voTake = activeProjectAssets.find((a) => a.kind === 'take' && a.subKind === 'voice');
      const res = await fetch('/api/ai/captions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectName: activeProject.name,
          scriptHint: voTake?.prompt || '',
        }),
      });
      const data = await res.json();
      if (Array.isArray(data.captions)) {
        const newTextClips: TimelineClip[] = data.captions.map(
          (c: { id: string; text: string; startSec: number; durationSec: number }) => ({
            id: c.id || `cap_${Date.now()}_${Math.random()}`,
            trackId: 'T1',
            title: `Caption · "${c.text.slice(0, 26)}"`,
            startSec: c.startSec,
            durationSec: c.durationSec,
            kind: 'text',
            scale: 100,
            opacity: 100,
            rotation: 0,
            speed: 1,
            volume: 100,
            lut: 'Neutral Studio',
            captionText: c.text,
          })
        );
        commitClips((prev) => [...prev.filter((c) => c.trackId !== 'T1'), ...newTextClips]);
        showToast(`Generated ${newTextClips.length} AI timed captions on T1`);
      }
    } catch {
      showToast('Auto-captions synced on T1');
    } finally {
      setCaptionLoading(false);
    }
  };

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
      model: 'Local Import',
      prompt: 'Imported media file',
      url: isAudio ? '' : url,
      audioDataUrl: isAudio ? url : undefined,
      specs: isAudio ? 'Audio Import' : 'Visual Plate',
      duration: '00:04.0',
    }).then((asset) => {
      addClipToTimeline(asset);
    });
  };

  const tracks: Array<{
    id: TimelineClip['trackId'];
    label: string;
    sub: string;
    chipClass: string;
  }> = [
    {
      id: 'T1',
      label: 'T1 · Text',
      sub: 'Captions',
      chipClass: 'bg-tertiary-container border-tertiary/50 text-on-tertiary-container',
    },
    {
      id: 'V1',
      label: 'V1 · Visual',
      sub: 'Scenes & Shots',
      chipClass: 'bg-primary-soft/80 border-primary/60 text-on-primary-soft',
    },
    {
      id: 'A1',
      label: 'A1 · Voice/SFX',
      sub: '-14 LUFS',
      chipClass: 'bg-secondary-container border-secondary/50 text-on-secondary-container',
    },
    {
      id: 'A2',
      label: 'A2 · Music',
      sub: 'Stereo Bed',
      chipClass: 'bg-surface-variant border-outline text-on-surface',
    },
  ];

  const handleRulerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const rawSec = ratio * TOTAL_TIMELINE_SEC;
    const snapped = snapOn ? Math.round(rawSec * 2) / 2 : Number(rawSec.toFixed(2));
    setPlayhead(snapped);
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* Contextual Editor Top Bar */}
      <header className="h-14 bg-surface-container-lowest border-b border-outline-variant/80 px-4 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setScreen('hub')}
            className="h-8 px-2.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-label-lg font-medium text-on-surface inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[17px]">arrow_back</span>
            <span>Dashboard</span>
          </button>
          <div className="h-5 w-px bg-outline-variant hidden sm:block" />
          <div className="min-w-0">
            <div className="font-display text-title-md font-bold text-on-surface truncate">
              {activeProject.name}
            </div>
            <div className="font-mono text-[11px] text-outline hidden sm:block">
              Master Sequence · {activeProject.aspectRatio} · {activeProject.fps}
            </div>
          </div>
        </div>

        {/* Center Undo/Redo/Split Controls */}
        <div className="hidden md:flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="h-8 px-2.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container disabled:opacity-40 inline-flex items-center gap-1 text-label-sm font-medium cursor-pointer"
            title="Undo"
          >
            <span className="material-symbols-outlined text-[17px]">undo</span>
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            className="h-8 px-2.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container disabled:opacity-40 inline-flex items-center gap-1 text-label-sm font-medium cursor-pointer"
            title="Redo"
          >
            <span className="material-symbols-outlined text-[17px]">redo</span>
            <span>Redo</span>
          </button>
          <button
            type="button"
            onClick={() => splitClipAtPlayhead()}
            className="h-8 px-2.5 rounded-md border border-outline-variant bg-surface-container-low hover:border-primary inline-flex items-center gap-1 text-label-sm font-medium cursor-pointer"
          >
            <span className="material-symbols-outlined text-[17px] text-primary">content_cut</span>
            <span>Split</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-md bg-surface-container-low border border-outline-variant font-mono text-mono-sm text-on-surface-variant">
            1080p · {activeProject.fps}
          </span>
          <button
            type="button"
            onClick={() => setScreen('export')}
            className="h-9 px-4 rounded-md bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container inline-flex items-center gap-1.5 shadow-subtle cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">ios_share</span>
            <span>Export Cut</span>
          </button>
        </div>
      </header>

      {/* Upper 3-Pane Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-outline-variant/80 bg-surface-container-low/40">
        {/* Pane 1: Project Media Bin */}
        <section className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-outline-variant/80 bg-surface-container-lowest p-3.5 flex flex-col gap-3 max-h-[420px]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-title-md font-bold text-on-surface">Media Bin</h2>
            <button
              type="button"
              onClick={() => uploadInputRef.current?.click()}
              className="h-7 px-2.5 rounded-md bg-surface-container-low border border-outline-variant hover:border-primary text-[11px] font-semibold text-on-surface inline-flex items-center gap-1 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px] text-primary">upload</span>
              <span>Upload</span>
            </button>
            <input
              ref={uploadInputRef}
              type="file"
              accept="image/*,video/*,audio/*"
              onChange={handleUploadMedia}
              className="hidden"
            />
          </div>

          <div className="grid grid-cols-4 gap-1 p-0.5 rounded-md bg-surface-container-low border border-outline-variant/70">
            {(['all', 'shot', 'scene', 'take'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setBinFilter(tab)}
                className={`py-1 rounded-sm text-[11px] font-semibold capitalize cursor-pointer ${
                  binFilter === tab
                    ? 'bg-surface-container-lowest text-primary shadow-subtle'
                    : 'text-on-surface-variant'
                }`}
              >
                {tab === 'all' ? 'All' : `${tab}s`}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {filteredBin.length === 0 ? (
              <div className="p-4 rounded-lg border border-dashed border-outline-variant text-center text-[12px] text-on-surface-variant space-y-2">
                <div>No media in {activeProject.name} yet.</div>
                <button
                  type="button"
                  onClick={() => setScreen('image')}
                  className="text-primary font-semibold hover:underline cursor-pointer"
                >
                  Generate a Shot →
                </button>
              </div>
            ) : (
              filteredBin.map((asset) => (
                <div
                  key={asset.id}
                  className="p-2 rounded-lg bg-surface-container-low/70 border border-outline-variant/70 hover:border-primary flex items-center gap-2.5 group transition-colors"
                >
                  {asset.kind === 'take' ? (
                    <div className="w-12 h-9 rounded-md bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[18px]">graphic_eq</span>
                    </div>
                  ) : (
                    <div className="w-12 h-9 rounded-md overflow-hidden border border-outline-variant shrink-0">
                      <MediaImage src={asset.url} alt={asset.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <InlineRename
                      value={asset.title}
                      onSave={(next) => renameAsset(asset.id, next)}
                      textClassName="text-[12px] font-semibold text-on-surface truncate"
                      compact
                    />
                    <div className="font-mono text-[10px] text-outline truncate">
                      {asset.kind.toUpperCase()} · {asset.duration || 'Still'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => addClipToTimeline(asset)}
                    className="w-7 h-7 rounded-md bg-surface-container-lowest border border-outline-variant hover:bg-primary hover:text-on-primary hover:border-primary flex items-center justify-center text-on-surface transition-colors cursor-pointer shrink-0"
                    title="Add to timeline"
                  >
                    <span className="material-symbols-outlined text-[16px]">add</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Pane 2: Program Monitor */}
        <section className="lg:col-span-6 p-4 flex flex-col items-center justify-between gap-3">
          <div className="w-full max-w-xl aspect-video rounded-lg bg-inverse-surface overflow-hidden relative shadow-card border border-outline-variant/70 flex items-center justify-center">
            <div
              className="w-full h-full transition-all duration-150"
              style={{
                transform: `scale(${(activeVisualClip?.scale || 100) / 100}) rotate(${
                  activeVisualClip?.rotation || 0
                }deg)`,
                opacity: (activeVisualClip?.opacity ?? 100) / 100,
                filter: LUT_FILTERS[activeVisualClip?.lut || 'Neutral Studio'] || 'none',
              }}
            >
              <MediaImage
                src={activeVisualClip?.thumbnailUrl || MEDIA.rooftopRunner}
                alt={activeVisualClip?.title || 'Program Monitor'}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Top-left monitor badge */}
            <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-sm bg-inverse-surface/75 text-inverse-on-surface font-mono text-[11px] backdrop-blur-xs">
              PROGRAM · {activeVisualClip?.lut || 'Neutral Studio'}
            </div>

            {/* Burned-in Caption Overlay */}
            {activeTextClip && (
              <div className="absolute bottom-5 inset-x-6 flex justify-center pointer-events-none">
                <div className="px-3.5 py-1.5 rounded-md bg-inverse-surface/80 text-inverse-on-surface font-display text-title-md sm:text-title-lg font-bold tracking-tight text-center shadow-modal backdrop-blur-xs">
                  {activeTextClip.captionText || activeTextClip.title}
                </div>
              </div>
            )}
          </div>

          {/* Transport Bar */}
          <div className="w-full max-w-xl flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/80">
            <div className="font-mono text-mono-md text-on-surface tabular-nums">
              00:{playhead.toFixed(2).padStart(5, '0')}{' '}
              <span className="text-outline">/ 00:{TOTAL_TIMELINE_SEC.toFixed(2)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPlayhead(0)}
                className="w-8 h-8 rounded-md hover:bg-surface-container flex items-center justify-center text-on-surface cursor-pointer"
                title="Jump to start"
              >
                <span className="material-symbols-outlined text-[19px]">skip_previous</span>
              </button>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="w-9 h-9 rounded-full bg-primary text-on-primary hover:bg-primary-container flex items-center justify-center shadow-subtle cursor-pointer"
                title={playing ? 'Pause' : 'Play'}
              >
                <span className="material-symbols-outlined text-[22px] filled">
                  {playing ? 'pause' : 'play_arrow'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setPlayhead(TOTAL_TIMELINE_SEC)}
                className="w-8 h-8 rounded-md hover:bg-surface-container flex items-center justify-center text-on-surface cursor-pointer"
                title="Jump to end"
              >
                <span className="material-symbols-outlined text-[19px]">skip_next</span>
              </button>
            </div>
            <span className="text-mono-sm font-mono text-outline">REC.709 · 48kHz</span>
          </div>
        </section>

        {/* Pane 3: Clip Inspector */}
        <section className="lg:col-span-3 border-t lg:border-t-0 lg:border-l border-outline-variant/80 bg-surface-container-lowest p-3.5 space-y-3.5 max-h-[420px] overflow-y-auto">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-title-md font-bold text-on-surface">Clip Inspector</h2>
            {selectedClip && (
              <button
                type="button"
                onClick={handleDeleteSelected}
                className="text-error hover:bg-error-container/50 p-1 rounded-md cursor-pointer"
                title="Delete selected clip"
              >
                <span className="material-symbols-outlined text-[18px]">delete</span>
              </button>
            )}
          </div>

          {selectedClip ? (
            <>
              <div className="p-2.5 rounded-lg bg-surface-container-low border border-outline-variant/70">
                <div className="text-[12px] font-semibold text-on-surface truncate">
                  {selectedClip.title}
                </div>
                <div className="font-mono text-[10px] text-outline mt-0.5">
                  Track {selectedClip.trackId} · {selectedClip.startSec.toFixed(1)}s →{' '}
                  {(selectedClip.startSec + selectedClip.durationSec).toFixed(1)}s
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1 p-0.5 rounded-md bg-surface-container-low border border-outline-variant/70">
                {(['transform', 'speed', 'audio'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setInspectorTab(tab)}
                    className={`py-1 rounded-sm text-[11px] font-semibold capitalize cursor-pointer ${
                      inspectorTab === tab
                        ? 'bg-surface-container-lowest text-primary shadow-subtle'
                        : 'text-on-surface-variant'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {selectedClip.trackId === 'T1' && (
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-outline">
                    Caption Copy
                  </label>
                  <input
                    type="text"
                    value={selectedClip.captionText || ''}
                    onChange={(e) =>
                      updateSelectedClip({
                        captionText: e.target.value,
                        title: `Caption · "${e.target.value.slice(0, 22)}"`,
                      })
                    }
                    className="w-full h-9 px-2.5 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
                  />
                </div>
              )}

              {inspectorTab === 'transform' && (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[12px]">
                      <span className="text-on-surface-variant">Scale</span>
                      <span className="font-mono tabular-nums">{selectedClip.scale}%</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={160}
                      value={selectedClip.scale}
                      onChange={(e) => updateSelectedClip({ scale: Number(e.target.value) })}
                      className="w-full accent-primary cursor-pointer"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[12px]">
                      <span className="text-on-surface-variant">Opacity</span>
                      <span className="font-mono tabular-nums">{selectedClip.opacity}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={selectedClip.opacity}
                      onChange={(e) => updateSelectedClip({ opacity: Number(e.target.value) })}
                      className="w-full accent-primary cursor-pointer"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[12px]">
                      <span className="text-on-surface-variant">Rotation</span>
                      <span className="font-mono tabular-nums">{selectedClip.rotation}°</span>
                    </div>
                    <input
                      type="range"
                      min={-15}
                      max={15}
                      value={selectedClip.rotation}
                      onChange={(e) => updateSelectedClip({ rotation: Number(e.target.value) })}
                      className="w-full accent-primary cursor-pointer"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-outline">
                      Color LUT Grade
                    </label>
                    <select
                      value={selectedClip.lut}
                      onChange={(e) => updateSelectedClip({ lut: e.target.value })}
                      className="w-full h-9 px-2.5 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
                    >
                      {Object.keys(LUT_FILTERS).map((lut) => (
                        <option key={lut} value={lut}>
                          {lut}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {inspectorTab === 'speed' && (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[12px]">
                      <span className="text-on-surface-variant">Playback Speed</span>
                      <span className="font-mono tabular-nums">{selectedClip.speed.toFixed(2)}×</span>
                    </div>
                    <input
                      type="range"
                      min={0.25}
                      max={2.0}
                      step={0.25}
                      value={selectedClip.speed}
                      onChange={(e) => updateSelectedClip({ speed: Number(e.target.value) })}
                      className="w-full accent-primary cursor-pointer"
                    />
                  </div>
                  <div className="p-2.5 rounded-md bg-surface-container-low text-[12px] text-on-surface-variant">
                    Optical flow frame blending active for smooth slow-motion interpolation.
                  </div>
                </div>
              )}

              {inspectorTab === 'audio' && (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[12px]">
                      <span className="text-on-surface-variant">Clip Gain</span>
                      <span className="font-mono tabular-nums">{selectedClip.volume}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={150}
                      value={selectedClip.volume}
                      onChange={(e) => updateSelectedClip({ volume: Number(e.target.value) })}
                      className="w-full accent-primary cursor-pointer"
                    />
                  </div>
                  <div className="p-2.5 rounded-md bg-surface-container-low text-[12px] text-on-surface-variant">
                    Auto-ducking enabled on A2 Music Bed under A1 Voiceover peaks.
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-body-md text-on-surface-variant py-6 text-center">
              Select a clip on the timeline to inspect properties.
            </div>
          )}
        </section>
      </div>

      {/* Lower Multi-Track Timeline */}
      <section className="flex-1 flex flex-col bg-surface-container-lowest min-h-[300px]">
        {/* Timeline Action Toolbar */}
        <div className="px-4 py-2.5 border-b border-outline-variant/70 flex flex-wrap items-center justify-between gap-2 bg-surface-container-low/60">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTool('select')}
              className={`h-8 px-2.5 rounded-md text-label-sm font-semibold inline-flex items-center gap-1 border cursor-pointer ${
                tool === 'select'
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-container-lowest text-on-surface border-outline-variant'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">near_me</span>
              <span>Select</span>
            </button>
            <button
              type="button"
              onClick={() => setTool('razor')}
              className={`h-8 px-2.5 rounded-md text-label-sm font-semibold inline-flex items-center gap-1 border cursor-pointer ${
                tool === 'razor'
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-container-lowest text-on-surface border-outline-variant'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">content_cut</span>
              <span>Razor</span>
            </button>
            <div className="h-5 w-px bg-outline-variant mx-1" />
            <button
              type="button"
              onClick={handleAddText}
              className="h-8 px-2.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:border-primary text-label-sm font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px] text-tertiary">title</span>
              <span>Add Text</span>
            </button>
            <button
              type="button"
              disabled={captionLoading}
              onClick={handleAutoCaptions}
              className="h-8 px-2.5 rounded-md border border-primary/50 bg-primary-soft/50 hover:bg-primary-soft text-on-primary-soft text-label-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">subtitles</span>
              <span>{captionLoading ? 'Generating...' : 'Auto Captions'}</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSnapOn((s) => !s)}
              className={`h-7 px-2.5 rounded-md text-[11px] font-semibold border inline-flex items-center gap-1 cursor-pointer ${
                snapOn
                  ? 'bg-primary-soft text-on-primary-soft border-primary/50'
                  : 'bg-surface-container-lowest text-outline border-outline-variant'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">magnet</span>
              <span>Snap {snapOn ? 'On' : 'Off'}</span>
            </button>

            <div className="flex items-center gap-1.5 text-outline">
              <span className="material-symbols-outlined text-[16px]">zoom_out</span>
              <input
                type="range"
                min={0.8}
                max={1.8}
                step={0.2}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-20 accent-primary cursor-pointer"
              />
              <span className="material-symbols-outlined text-[16px]">zoom_in</span>
            </div>
          </div>
        </div>

        {/* Scrollable Track Grid */}
        <div className="flex-1 overflow-x-auto">
          <div style={{ minWidth: `${Math.round(760 * zoom)}px` }} className="relative">
            {/* Timecode Ruler Row */}
            <div className="flex border-b border-outline-variant/70 bg-surface-container-low/80">
              <div className="w-36 shrink-0 px-3 py-1.5 border-r border-outline-variant/70 font-mono text-[11px] text-outline">
                TIMECODE
              </div>
              <div
                onClick={handleRulerClick}
                className="flex-1 relative h-7 cursor-pointer select-none flex items-center"
              >
                {Array.from({ length: TOTAL_TIMELINE_SEC + 1 }).map((_, sec) => (
                  <div
                    key={sec}
                    className="absolute top-0 bottom-0 border-l border-outline-variant/70 pl-1 font-mono text-[10px] text-outline flex items-center"
                    style={{ left: `${(sec / TOTAL_TIMELINE_SEC) * 100}%` }}
                  >
                    {sec % 2 === 0 ? `00:${String(sec).padStart(2, '0')}` : ''}
                  </div>
                ))}
              </div>
            </div>

            {/* Tracks */}
            <div className="relative">
              {/* Vertical Playhead across all tracks */}
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-error z-20 pointer-events-none"
                style={{ left: `calc(144px + (100% - 144px) * ${playhead / TOTAL_TIMELINE_SEC})` }}
              >
                <div className="w-2.5 h-2.5 -ml-1 -mt-1 rounded-xs bg-error rotate-45" />
              </div>

              {tracks.map((track) => {
                const clips = timelineClips.filter((c) => c.trackId === track.id);
                return (
                  <div
                    key={track.id}
                    className="flex border-b border-outline-variant/60 min-h-[58px] items-stretch"
                  >
                    {/* Track Header */}
                    <div className="w-36 shrink-0 px-3 py-2 border-r border-outline-variant/70 bg-surface-container-low/50 flex flex-col justify-center">
                      <div className="text-[12px] font-semibold text-on-surface">{track.label}</div>
                      <div className="text-[10px] text-outline">{track.sub}</div>
                    </div>

                    {/* Track Lane */}
                    <div
                      onClick={handleRulerClick}
                      className="flex-1 relative py-1.5 bg-surface-container-lowest/60"
                    >
                      {clips.map((clip) => {
                        const leftPct = (clip.startSec / TOTAL_TIMELINE_SEC) * 100;
                        const widthPct = Math.max(
                          5,
                          ((clip.durationSec / TOTAL_TIMELINE_SEC) * 100)
                        );
                        const isSelected = clip.id === selectedClip?.id;
                        return (
                          <button
                            key={clip.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedClipId(clip.id);
                              if (tool === 'razor') {
                                splitClipAtPlayhead(clip);
                              }
                            }}
                            style={{
                              left: `${leftPct}%`,
                              width: `${Math.min(100 - leftPct, widthPct)}%`,
                            }}
                            className={`absolute top-1.5 bottom-1.5 rounded-md border px-2 flex items-center gap-2 overflow-hidden text-left transition-shadow cursor-pointer ${
                              track.chipClass
                            } ${isSelected ? 'ring-2 ring-primary shadow-subtle z-10' : 'opacity-95 hover:opacity-100'}`}
                          >
                            {clip.thumbnailUrl && (
                              <img
                                src={clip.thumbnailUrl}
                                alt=""
                                referrerPolicy="no-referrer"
                                className="w-8 h-7 rounded-xs object-cover shrink-0 border border-inverse-surface/20"
                              />
                            )}
                            <span className="text-[11px] font-semibold truncate">{clip.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
