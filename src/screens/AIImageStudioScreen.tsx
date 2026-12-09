import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StudioShell } from '../components/StudioShell';
import { MediaImage } from '../components/MediaImage';
import { DestinationPicker } from '../components/DestinationPicker';
import { InlineRename } from '../components/InlineRename';
import { useStudio } from '../context/StudioContext';
import { MEDIA } from '../data/seedData';

const IMAGE_MODELS = [
  { id: 'FLUX.2-klein-4B', tier: 'L4', mult: 0.5, activeSec: 12, desc: 'Fast photoreal product shots' },
  { id: 'HiDream-I1-Full', tier: 'L40S', mult: 1, activeSec: 20, desc: 'Ultra-crisp editorial typography & macro' },
  { id: 'Qwen-Image', tier: 'L40S', mult: 1, activeSec: 18, desc: 'Balanced lighting & flatlay composition' },
];

const VISUAL_STYLES = [
  'Commercial Macro',
  '35mm Film',
  'Editorial Clean',
  'Golden Hour',
  'Studio Key',
  'Wet Asphalt',
];

const ASPECT_RATIOS = [
  { id: '16:9', res: '2048×1152' },
  { id: '9:16', res: '1152×2048' },
  { id: '1:1', res: '1536×1536' },
  { id: '4:3', res: '1792×1344' },
];

export const AIImageStudioScreen: React.FC = () => {
  const {
    activeProject,
    activeProjectAssets,
    setScreen,
    startGenerationJob,
    addAssetToProject,
    renameAsset,
    addClipToTimeline,
    setAnchorShotId,
    showToast,
  } = useStudio();

  const shots = useMemo(
    () => activeProjectAssets.filter((a) => a.kind === 'shot'),
    [activeProjectAssets]
  );

  const [selectedShotId, setSelectedShotId] = useState<string>(shots[0]?.id || '');
  const [shotName, setShotName] = useState('');
  const [mode, setMode] = useState<'create' | 'upload'>('create');
  const [modelId, setModelId] = useState(IMAGE_MODELS[0].id);
  const [prompt, setPrompt] = useState(shots[0]?.prompt || '');
  const [excludePrompt, setExcludePrompt] = useState('blurry edges, watermark, oversaturated neon, distortion');
  const [selectedStyles, setSelectedStyles] = useState<string[]>(['Commercial Macro', 'Golden Hour']);
  const [aspectRatio, setAspectRatio] = useState(activeProject.aspectRatio || '16:9');
  const [seed, setSeed] = useState('4829104');
  const [enhancing, setEnhancing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [inpaintOpen, setInpaintOpen] = useState(false);
  const [inpaintPrompt, setInpaintPrompt] = useState('Add subtle morning mist rising off the surface');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSelectedShotId(shots[0]?.id || '');
    setPrompt(shots[0]?.prompt || '');
    setAspectRatio(activeProject.aspectRatio || '16:9');
    setShotName('');
  }, [activeProject.id]);

  const selectedShot = shots.find((s) => s.id === selectedShotId) || shots[0];
  const currentModel = IMAGE_MODELS.find((m) => m.id === modelId) || IMAGE_MODELS[0];
  const currentRatio = ASPECT_RATIOS.find((r) => r.id === aspectRatio) || ASPECT_RATIOS[0];
  const estimatedCompute = Math.round(currentModel.activeSec * currentModel.mult);

  const toggleStyle = (style: string) => {
    setSelectedStyles((prev) =>
      prev.includes(style) ? prev.filter((s) => s !== style) : [...prev, style]
    );
  };

  const handleEnhance = async () => {
    setEnhancing(true);
    try {
      const res = await fetch('/api/ai/enhance-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, modality: 'image shot' }),
      });
      const data = await res.json();
      if (data.enhancedPrompt) {
        setPrompt(data.enhancedPrompt);
        showToast('Prompt enhanced with cinema lens & lighting detail');
      }
    } catch {
      showToast('Using current prompt parameters');
    } finally {
      setEnhancing(false);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    const pool = [
      activeProject.thumbnailUrl || MEDIA.sneakerHero,
      MEDIA.espressoSpot,
      MEDIA.skincareReel,
      MEDIA.sneakerOverhead,
    ];
    const previewUrl = pool[shots.length % pool.length];
    const nextNum = String(shots.length + 1).padStart(2, '0');
    const styleSuffix = selectedStyles.length ? ` · ${selectedStyles[0]}` : '';
    const finalTitle = shotName.trim() || `Shot ${nextNum}${styleSuffix}`;
    const { asset } = await startGenerationJob({
      projectId: activeProject.id,
      title: finalTitle,
      model: currentModel.id,
      specs: `${aspectRatio} · ${currentRatio.res} · Seed ${seed}`,
      workerTier: currentModel.tier,
      multiplier: currentModel.mult,
      estimatedActiveSec: currentModel.activeSec,
      kind: 'shot',
      prompt: prompt.trim() || `${finalTitle} for ${activeProject.name}`,
      previewUrl,
      seed,
    });
    if (asset) {
      setSelectedShotId(asset.id);
      setShotName('');
    }
    setGenerating(false);
  };

  const handleUploadShot = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    addAssetToProject({
      projectId: activeProject.id,
      kind: 'shot',
      title: shotName.trim() || file.name.replace(/\.[^.]+$/, ''),
      model: 'Uploaded Plate',
      prompt: 'Creator uploaded reference shot',
      url: objectUrl,
      specs: `${aspectRatio} · Reference Plate`,
      badge: 'Uploaded',
    }).then((asset) => {
      setSelectedShotId(asset.id);
      setShotName('');
      setMode('create');
      showToast(`Uploaded "${asset.title}" to ${activeProject.name}`);
    });
  };

  const handleUpscale = async () => {
    if (!selectedShot) return;
    await startGenerationJob({
      projectId: activeProject.id,
      title: `${selectedShot.title} (4× Master Upscale)`,
      model: 'HiDream-I1-Full',
      specs: '4096×2304 · 4× Detail Refiner',
      workerTier: 'B300',
      multiplier: 6,
      estimatedActiveSec: 8,
      kind: 'shot',
      prompt: selectedShot.prompt,
      previewUrl: selectedShot.url,
      seed: selectedShot.seed,
    });
  };

  return (
    <StudioShell
      showSearch={false}
      pageTitle="AI Image Studio"
      headerActions={
        <div className="flex items-center gap-2">
          {/* Modality Switcher */}
          <div className="hidden md:inline-flex p-1 rounded-lg bg-surface-container-low border border-outline-variant/70">
            <button
              type="button"
              onClick={() => setScreen('image')}
              className="px-3 py-1 rounded-md bg-surface-container-lowest text-primary text-label-lg font-semibold shadow-subtle cursor-pointer"
            >
              Image · Shot
            </button>
            <button
              type="button"
              onClick={() => setScreen('video')}
              className="px-3 py-1 rounded-md text-on-surface-variant hover:text-on-surface text-label-lg font-medium cursor-pointer"
            >
              Video · Scene
            </button>
            <button
              type="button"
              onClick={() => setScreen('audio')}
              className="px-3 py-1 rounded-md text-on-surface-variant hover:text-on-surface text-label-lg font-medium cursor-pointer"
            >
              Audio · Take
            </button>
          </div>
          <button
            type="button"
            onClick={() => setScreen('timeline')}
            className="h-9 px-3.5 rounded-md border border-outline-variant bg-surface-container-lowest text-label-lg font-medium text-on-surface hover:bg-surface-container cursor-pointer"
          >
            Timeline
          </button>
        </div>
      }
    >
      <div className="max-w-[1440px] mx-auto p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Control Panel */}
        <section className="lg:col-span-5 xl:col-span-4 rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card p-5 space-y-5">
          {/* Create / Upload Mode Toggle */}
          <div className="flex p-1 rounded-lg bg-surface-container-low border border-outline-variant/70">
            <button
              type="button"
              onClick={() => setMode('create')}
              className={`flex-1 py-1.5 rounded-md text-label-lg font-semibold transition-colors cursor-pointer ${
                mode === 'create'
                  ? 'bg-surface-container-lowest text-on-surface shadow-subtle'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Create Shot
            </button>
            <button
              type="button"
              onClick={() => setMode('upload')}
              className={`flex-1 py-1.5 rounded-md text-label-lg font-semibold transition-colors cursor-pointer ${
                mode === 'upload'
                  ? 'bg-surface-container-lowest text-on-surface shadow-subtle'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Upload Plate
            </button>
          </div>

          {mode === 'upload' ? (
            <div className="p-6 rounded-lg border-2 border-dashed border-outline-variant bg-surface-container-low/60 text-center space-y-3">
              <div className="w-11 h-11 rounded-full bg-primary-soft text-primary mx-auto flex items-center justify-center">
                <span className="material-symbols-outlined">upload_file</span>
              </div>
              <div className="space-y-1">
                <div className="text-title-md font-semibold text-on-surface">
                  Drop a studio still or reference frame
                </div>
                <p className="text-body-md text-on-surface-variant">
                  PNG, JPG, or WebP up to 25MB. Saved directly to {activeProject.name}.
                </p>
              </div>
              <input
                type="text"
                value={shotName}
                onChange={(e) => setShotName(e.target.value)}
                placeholder="Optional shot name (defaults to file name)"
                className="w-full h-9 px-3 rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:outline-none focus:border-primary"
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadShot}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-9 px-4 rounded-md bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container cursor-pointer"
              >
                Choose Image File
              </button>
            </div>
          ) : (
            <>
              {/* Shot Name Input */}
              <div className="space-y-1.5">
                <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                  Shot Name <span className="font-normal normal-case">(optional)</span>
                </label>
                <input
                  type="text"
                  value={shotName}
                  onChange={(e) => setShotName(e.target.value)}
                  placeholder={`e.g. Shot ${String(shots.length + 1).padStart(2, '0')} · Hero Angle`}
                  className="w-full h-9 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface focus:outline-none focus:border-primary focus:bg-surface-container-lowest"
                />
              </div>

              {/* Model Selector */}
              <div className="space-y-1.5">
                <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                  AI Image Model
                </label>
                <div className="space-y-1.5">
                  {IMAGE_MODELS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setModelId(m.id)}
                      className={`w-full text-left p-2.5 rounded-lg border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                        modelId === m.id
                          ? 'bg-primary-soft/50 border-primary'
                          : 'bg-surface-container-low/60 border-outline-variant/70 hover:border-outline'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-label-lg font-semibold text-on-surface">{m.id}</div>
                        <div className="text-[12px] text-on-surface-variant truncate">{m.desc}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded-sm bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-primary shrink-0">
                        {m.tier} ×{m.mult}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Prompt + Enhance */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-label-sm font-semibold uppercase tracking-wider text-outline">
                    Shot Prompt
                  </label>
                  <button
                    type="button"
                    disabled={enhancing}
                    onClick={handleEnhance}
                    className="inline-flex items-center gap-1 text-label-sm font-semibold text-primary hover:underline disabled:opacity-50 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]">auto_fix_high</span>
                    <span>{enhancing ? 'Enhancing...' : 'Enhance'}</span>
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={`Describe the shot you want to generate for ${activeProject.name}...`}
                  className="w-full p-3 rounded-lg bg-surface-container-low border border-outline-variant text-body-md text-on-surface focus:outline-none focus:border-primary focus:bg-surface-container-lowest resize-none"
                />
              </div>

              {/* Exclude Prompt */}
              <div className="space-y-1.5">
                <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                  Exclude from Shot
                </label>
                <input
                  type="text"
                  value={excludePrompt}
                  onChange={(e) => setExcludePrompt(e.target.value)}
                  className="w-full h-9 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              {/* Visual Style Chips */}
              <div className="space-y-1.5">
                <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                  Visual Style
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {VISUAL_STYLES.map((style) => {
                    const active = selectedStyles.includes(style);
                    return (
                      <button
                        key={style}
                        type="button"
                        onClick={() => toggleStyle(style)}
                        className={`h-7 px-2.5 rounded-md text-[12px] font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'bg-primary text-on-primary border-primary'
                            : 'bg-surface-container-low text-on-surface-variant border-outline-variant hover:border-primary'
                        }`}
                      >
                        {style}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Aspect Ratio + Seed */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                    Aspect Ratio
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ASPECT_RATIOS.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setAspectRatio(r.id)}
                        className={`h-8 rounded-md font-mono text-mono-md border transition-colors cursor-pointer ${
                          aspectRatio === r.id
                            ? 'bg-primary-soft text-on-primary-soft border-primary font-semibold'
                            : 'bg-surface-container-low text-on-surface-variant border-outline-variant'
                        }`}
                      >
                        {r.id}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                    Seed &amp; Output
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={seed}
                      onChange={(e) => setSeed(e.target.value)}
                      className="w-full h-8 px-2.5 rounded-md bg-surface-container-low border border-outline-variant font-mono text-mono-md text-on-surface"
                    />
                    <button
                      type="button"
                      onClick={() => setSeed(String(Math.floor(1000000 + Math.random() * 8999999)))}
                      className="h-8 px-2 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface-variant cursor-pointer"
                      title="Randomize seed"
                    >
                      <span className="material-symbols-outlined text-[17px]">casino</span>
                    </button>
                  </div>
                  <div className="font-mono text-mono-sm text-outline">{currentRatio.res} px</div>
                </div>
              </div>

              {/* Compute Estimate + Generate CTA */}
              <div className="pt-2 space-y-2.5 border-t border-outline-variant/60">
                <div className="flex items-center justify-between text-body-md">
                  <span className="text-on-surface-variant">Estimated settle</span>
                  <span className="font-mono text-mono-md font-medium text-on-surface tabular-nums">
                    {currentModel.activeSec}s × {currentModel.mult} ({currentModel.tier}) ={' '}
                    <strong className="text-primary">{estimatedCompute}s</strong>
                  </span>
                </div>
                <button
                  type="button"
                  disabled={generating}
                  onClick={handleGenerate}
                  className="w-full h-11 rounded-lg bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container disabled:opacity-60 transition-colors shadow-subtle flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">auto_awesome</span>
                  <span>{generating ? 'Dispatching to GPU...' : 'Generate Shot (4 Variations)'}</span>
                </button>
              </div>
            </>
          )}
        </section>

        {/* Right Live Preview Stage + Filmstrip */}
        <section className="lg:col-span-7 xl:col-span-8 space-y-4">
          <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card overflow-hidden">
            {/* Stage Top Header */}
            <div className="px-4 py-3 border-b border-outline-variant/60 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                {selectedShot ? (
                  <>
                    <InlineRename
                      value={selectedShot.title}
                      onSave={(next) => renameAsset(selectedShot.id, next)}
                      textClassName="text-title-md font-semibold text-on-surface truncate"
                    />
                    <div className="font-mono text-mono-sm text-outline truncate">
                      {selectedShot.model} · {selectedShot.specs}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-title-md font-semibold text-on-surface truncate">
                      New Shot Stage · {activeProject.name}
                    </div>
                    <div className="font-mono text-mono-sm text-outline truncate">
                      {activeProject.aspectRatio} · Ready for your first shot
                    </div>
                  </>
                )}
              </div>
              <DestinationPicker />
            </div>

            {/* Canvas Stage */}
            <div className="relative bg-inverse-surface/95 aspect-[16/10] flex items-center justify-center overflow-hidden">
              {selectedShot ? (
                <>
                  <MediaImage
                    src={selectedShot.url}
                    alt={selectedShot.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-inverse-surface/80 text-inverse-on-surface font-mono text-mono-sm backdrop-blur-xs">
                    {selectedShot.specs}
                  </div>
                </>
              ) : (
                <div className="p-8 text-center space-y-3 max-w-md">
                  <div className="w-14 h-14 rounded-xl bg-primary-soft/20 text-primary-soft mx-auto flex items-center justify-center">
                    <span className="material-symbols-outlined text-[30px]">photo_camera</span>
                  </div>
                  <h3 className="font-display text-title-lg font-bold text-inverse-on-surface">
                    Ready for your first shot in {activeProject.name}
                  </h3>
                  <p className="text-body-md text-inverse-on-surface/75">
                    Give your shot an optional name, write a prompt on the left, and click Generate Shot.
                  </p>
                </div>
              )}
            </div>

            {/* Optional Inpaint Drawer */}
            {inpaintOpen && (
              <div className="p-3.5 bg-primary-soft/30 border-t border-outline-variant/60 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                <input
                  type="text"
                  value={inpaintPrompt}
                  onChange={(e) => setInpaintPrompt(e.target.value)}
                  placeholder="Describe masked edit region..."
                  className="flex-1 h-9 px-3 rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface"
                />
                <button
                  type="button"
                  onClick={() => {
                    setInpaintOpen(false);
                    handleGenerate();
                  }}
                  className="h-9 px-4 rounded-md bg-primary text-on-primary text-label-lg font-semibold cursor-pointer"
                >
                  Apply Inpaint
                </button>
              </div>
            )}

            {/* Stage Action Toolbar */}
            <div className="p-3.5 border-t border-outline-variant/60 flex flex-wrap items-center justify-between gap-2 bg-surface-container-low/40">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInpaintOpen((v) => !v)}
                  className="h-9 px-3 rounded-md border border-outline-variant bg-surface-container-lowest text-label-lg font-medium text-on-surface hover:border-primary inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[17px] text-primary">brush</span>
                  <span>Inpaint / Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedShot) {
                      setAnchorShotId(selectedShot.id);
                      setScreen('video');
                      showToast(`Anchored "${selectedShot.title}" as Video Start Frame`);
                    }
                  }}
                  className="h-9 px-3 rounded-md bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[17px]">movie</span>
                  <span>Animate to Scene</span>
                </button>
                <button
                  type="button"
                  onClick={handleUpscale}
                  className="h-9 px-3 rounded-md border border-outline-variant bg-surface-container-lowest text-label-lg font-medium text-on-surface hover:border-primary inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[17px] text-primary">hd</span>
                  <span>Upscale 4×</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => selectedShot && addClipToTimeline(selectedShot)}
                className="h-9 px-3.5 rounded-md border border-primary/50 bg-primary-soft/50 text-on-primary-soft text-label-lg font-semibold hover:bg-primary-soft inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]">bookmark_added</span>
                <span>Send to Timeline</span>
              </button>
            </div>
          </div>

          {/* Project Shots Filmstrip */}
          <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-subtle p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-title-lg font-bold text-on-surface">
                {activeProject.name} Shots ({shots.length})
              </h2>
              <span className="text-body-md text-on-surface-variant">
                Click to inspect · Click pencil to rename
              </span>
            </div>
            {shots.length === 0 ? (
              <div className="p-6 rounded-lg border border-dashed border-outline-variant bg-surface-container-low/50 text-center text-body-md text-on-surface-variant">
                No shots in <strong>{activeProject.name}</strong> yet. Generate your first shot or upload a reference plate on the left.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {shots.slice(0, 8).map((shot) => {
                  const active = shot.id === selectedShot?.id;
                  return (
                    <div
                      key={shot.id}
                      onClick={() => setSelectedShotId(shot.id)}
                      className={`group text-left rounded-lg overflow-hidden border transition-all cursor-pointer ${
                        active
                          ? 'border-primary ring-2 ring-primary/25'
                          : 'border-outline-variant/80 hover:border-primary'
                      }`}
                    >
                      <div className="relative aspect-[16/10] bg-surface-container overflow-hidden">
                        <MediaImage
                          src={shot.url}
                          alt={shot.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        {active && (
                          <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-sm bg-primary text-on-primary text-[10px] font-semibold">
                            Active
                          </span>
                        )}
                      </div>
                      <div className="p-2 bg-surface-container-lowest">
                        <InlineRename
                          value={shot.title}
                          onSave={(next) => renameAsset(shot.id, next)}
                          textClassName="text-[12px] font-semibold text-on-surface truncate"
                          compact
                        />
                        <div className="font-mono text-[10px] text-outline truncate">{shot.model}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </StudioShell>
  );
};
