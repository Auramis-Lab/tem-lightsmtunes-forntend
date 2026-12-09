import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StudioShell } from '../components/StudioShell';
import { MediaImage } from '../components/MediaImage';
import { DestinationPicker } from '../components/DestinationPicker';
import { InlineRename } from '../components/InlineRename';
import { useStudio } from '../context/StudioContext';
import { MEDIA } from '../data/seedData';

const VIDEO_MODELS = [
  { id: 'Wan2.2', tier: 'A100', mult: 2, baseSecPerSec: 6.5, maxRes: '2K', desc: 'Cinematic physics & human motion' },
  { id: 'LTX-2.5', tier: 'L40S', mult: 1, baseSecPerSec: 4.2, maxRes: '1080p', desc: 'Fast commercial pre-vis & b-roll' },
  { id: 'LongCat-Video', tier: 'B300', mult: 6, baseSecPerSec: 5.5, maxRes: '4K', desc: '4K HDR10 long-take precision' },
];

const CAMERA_MOTIONS = [
  'Low Tracking Dolly',
  '180° Orbital Push',
  'Slow Macro Pan',
  'Handheld Sprint',
  'Crane Reveal',
  'Locked Tripod',
];

interface AttachedFrame {
  id?: string;
  title: string;
  url: string;
}

export const AIVideoStudioScreen: React.FC = () => {
  const {
    activeProject,
    activeProjectAssets,
    anchorShotId,
    setAnchorShotId,
    setScreen,
    startGenerationJob,
    addAssetToProject,
    renameAsset,
    addClipToTimeline,
    showToast,
  } = useStudio();

  const shots = useMemo(() => activeProjectAssets.filter((a) => a.kind === 'shot'), [activeProjectAssets]);
  const scenes = useMemo(() => activeProjectAssets.filter((a) => a.kind === 'scene'), [activeProjectAssets]);

  const [mode, setMode] = useState<'image-to-video' | 'text-to-video'>('image-to-video');
  const [selectedSceneId, setSelectedSceneId] = useState<string>(scenes[0]?.id || '');
  const [sceneName, setSceneName] = useState('');
  const [pickerTarget, setPickerTarget] = useState<'start' | 'end' | null>(null);

  const [startCleared, setStartCleared] = useState(false);
  const [customStartFrame, setCustomStartFrame] = useState<AttachedFrame | null>(null);
  const [endFrame, setEndFrame] = useState<AttachedFrame | null>(null);
  const startUploadRef = useRef<HTMLInputElement>(null);
  const endUploadRef = useRef<HTMLInputElement>(null);

  const [modelId, setModelId] = useState('Wan2.2');
  const [prompt, setPrompt] = useState(scenes[0]?.prompt || '');
  const [cameraMotion, setCameraMotion] = useState('Low Tracking Dolly');
  const [fps, setFps] = useState(activeProject.fps || '30fps');
  const [resolution, setResolution] = useState('1080p');
  const [hdr10, setHdr10] = useState(true);
  const [durationSec, setDurationSec] = useState(5);
  const [generating, setGenerating] = useState(false);

  // Player preview state
  const [playing, setPlaying] = useState(false);
  const [playhead, setPlayhead] = useState(1.8);

  useEffect(() => {
    setSelectedSceneId(scenes[0]?.id || '');
    setPrompt(scenes[0]?.prompt || '');
    setFps(activeProject.fps || '30fps');
    setSceneName('');
    setCustomStartFrame(null);
    setEndFrame(null);
    setStartCleared(false);
    setPlaying(false);
    setPlayhead(0);
  }, [activeProject.id]);

  const activeModel = VIDEO_MODELS.find((m) => m.id === modelId) || VIDEO_MODELS[0];
  const anchorShot = shots.find((s) => s.id === anchorShotId) || shots[0];
  const activeStartFrame: AttachedFrame | null = customStartFrame
    ? customStartFrame
    : !startCleared && anchorShot
    ? { id: anchorShot.id, title: anchorShot.title, url: anchorShot.url }
    : null;
  const selectedScene = scenes.find((s) => s.id === selectedSceneId) || scenes[0];

  const fpsFactor = fps === '60fps' ? 1.45 : fps === '30fps' ? 1.1 : 1.0;
  const resFactor = resolution === '4K' ? 1.8 : resolution === '2K' ? 1.35 : resolution === '1080p' ? 1.0 : 0.75;
  const estActiveSec = Math.round(durationSec * activeModel.baseSecPerSec * fpsFactor * resFactor);
  const estComputeSec = Math.round(estActiveSec * activeModel.mult);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setPlayhead((p) => (p >= durationSec ? 0 : Number((p + 0.1).toFixed(1))));
    }, 100);
    return () => window.clearInterval(timer);
  }, [playing, durationSec]);

  const handleUploadFrame = async (
    target: 'start' | 'end',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const cleanName = file.name.replace(/\.[^.]+$/, '');
    const saved = await addAssetToProject({
      projectId: activeProject.id,
      kind: 'shot',
      title: cleanName,
      model: 'Uploaded Frame',
      prompt: `Uploaded ${target} keyframe for ${activeProject.name}`,
      url,
      specs: `${activeProject.aspectRatio} · ${target === 'start' ? 'Start' : 'End'} Frame`,
      badge: 'Uploaded',
    });

    if (target === 'start') {
      setCustomStartFrame({ id: saved.id, title: saved.title, url: saved.url });
      setAnchorShotId(saved.id);
      setStartCleared(false);
      showToast(`Attached Start Image "${saved.title}"`);
    } else {
      setEndFrame({ id: saved.id, title: saved.title, url: saved.url });
      showToast(`Attached End Image "${saved.title}"`);
    }
    e.target.value = '';
  };

  const handleGenerateScene = async () => {
    setGenerating(true);
    const pool = [
      activeProject.thumbnailUrl || MEDIA.rooftopRunner,
      MEDIA.puddleSlowmo,
      MEDIA.espressoSpot,
      MEDIA.skincareReel,
    ];
    const previewUrl =
      mode === 'image-to-video' && activeStartFrame
        ? activeStartFrame.url
        : pool[scenes.length % pool.length];
    const nextNum = String(scenes.length + 1).padStart(2, '0');
    const finalTitle = sceneName.trim() || `Scene ${nextNum} · ${cameraMotion}`;
    const keyframeSuffix =
      mode === 'image-to-video'
        ? activeStartFrame && endFrame
          ? ' · Start→End'
          : activeStartFrame
          ? ' · I2V'
          : ''
        : ' · T2V';
    const { asset } = await startGenerationJob({
      projectId: activeProject.id,
      title: finalTitle,
      model: activeModel.id,
      specs: `${resolution} · ${fps} · ${durationSec}.0s${hdr10 ? ' · HDR10' : ''}${keyframeSuffix}`,
      workerTier: activeModel.tier,
      multiplier: activeModel.mult,
      estimatedActiveSec: estActiveSec,
      kind: 'scene',
      prompt:
        prompt.trim() ||
        (mode === 'image-to-video' && activeStartFrame && endFrame
          ? `Smooth camera transition from "${activeStartFrame.title}" to "${endFrame.title}" for ${activeProject.name}`
          : `${finalTitle} for ${activeProject.name}`),
      previewUrl,
      duration: `00:0${durationSec}.0`.replace('00:010', '00:10'),
    });
    if (asset) {
      setSelectedSceneId(asset.id);
      setSceneName('');
    }
    setGenerating(false);
  };

  const handleExtend = async () => {
    if (!selectedScene) return;
    await startGenerationJob({
      projectId: activeProject.id,
      title: `${selectedScene.title} (+4s Extend)`,
      model: activeModel.id,
      specs: `${resolution} · ${fps} · +4.0s Continuation`,
      workerTier: activeModel.tier,
      multiplier: activeModel.mult,
      estimatedActiveSec: Math.round(estActiveSec * 0.75),
      kind: 'scene',
      prompt: `${selectedScene.prompt} Seamless +4s camera continuation.`,
      previewUrl: selectedScene.url,
      duration: '00:09.0',
    });
  };

  return (
    <StudioShell
      showSearch={false}
      pageTitle="AI Video Studio"
      headerActions={
        <div className="flex items-center gap-2">
          <div className="hidden md:inline-flex p-1 rounded-lg bg-surface-container-low border border-outline-variant/70">
            <button
              type="button"
              onClick={() => setScreen('image')}
              className="px-3 py-1 rounded-md text-on-surface-variant hover:text-on-surface text-label-lg font-medium cursor-pointer"
            >
              Image · Shot
            </button>
            <button
              type="button"
              onClick={() => setScreen('video')}
              className="px-3 py-1 rounded-md bg-surface-container-lowest text-primary text-label-lg font-semibold shadow-subtle cursor-pointer"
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
          {/* Mode Switcher */}
          <div className="flex p-1 rounded-lg bg-surface-container-low border border-outline-variant/70">
            <button
              type="button"
              onClick={() => setMode('image-to-video')}
              className={`flex-1 py-1.5 rounded-md text-label-lg font-semibold transition-colors cursor-pointer ${
                mode === 'image-to-video'
                  ? 'bg-surface-container-lowest text-on-surface shadow-subtle'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Image-to-Video
            </button>
            <button
              type="button"
              onClick={() => setMode('text-to-video')}
              className={`flex-1 py-1.5 rounded-md text-label-lg font-semibold transition-colors cursor-pointer ${
                mode === 'text-to-video'
                  ? 'bg-surface-container-lowest text-on-surface shadow-subtle'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Text-to-Video
            </button>
          </div>

          {/* Scene Name Input */}
          <div className="space-y-1.5">
            <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
              Scene Name <span className="font-normal normal-case">(optional)</span>
            </label>
            <input
              type="text"
              value={sceneName}
              onChange={(e) => setSceneName(e.target.value)}
              placeholder={`e.g. Scene ${String(scenes.length + 1).padStart(2, '0')} · Opening Reveal`}
              className="w-full h-9 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface focus:outline-none focus:border-primary focus:bg-surface-container-lowest"
            />
          </div>

          {/* Start & End Keyframe Image Uploads (Image-to-Video mode) */}
          {mode === 'image-to-video' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-label-sm font-semibold uppercase tracking-wider text-outline">
                  Start &amp; End Images
                </label>
                <span className="text-[11px] text-outline">Upload or pick from project</span>
              </div>

              <input
                ref={startUploadRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleUploadFrame('start', e)}
                className="hidden"
              />
              <input
                ref={endUploadRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleUploadFrame('end', e)}
                className="hidden"
              />

              <div className="grid grid-cols-2 gap-2.5">
                {/* Start Image Slot */}
                <div className="rounded-lg bg-surface-container-low border border-outline-variant/80 p-2 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface">
                      Start Image
                    </span>
                    {activeStartFrame && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomStartFrame(null);
                          setStartCleared(true);
                        }}
                        className="text-outline hover:text-error cursor-pointer"
                        title="Remove Start Image"
                        aria-label="Remove Start Image"
                      >
                        <span className="material-symbols-outlined text-[15px]">close</span>
                      </button>
                    )}
                  </div>

                  {activeStartFrame ? (
                    <div className="space-y-1.5">
                      <div className="aspect-[16/10] rounded-md overflow-hidden border border-outline-variant bg-surface-container">
                        <MediaImage
                          src={activeStartFrame.url}
                          alt={activeStartFrame.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="text-[11px] font-medium text-on-surface truncate">
                        {activeStartFrame.title}
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startUploadRef.current?.click()}
                      className="w-full aspect-[16/10] rounded-md border border-dashed border-outline-variant hover:border-primary bg-surface-container-lowest/70 flex flex-col items-center justify-center gap-1 text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[20px]">add_photo_alternate</span>
                      <span className="text-[11px] font-semibold">Upload Start</span>
                    </button>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startUploadRef.current?.click()}
                      className="flex-1 h-7 px-2 rounded-md border border-outline-variant bg-surface-container-lowest hover:border-primary text-[11px] font-semibold text-on-surface inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[14px] text-primary">upload</span>
                      <span>Upload</span>
                    </button>
                    {shots.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setPickerTarget('start')}
                        className="h-7 px-2 rounded-md border border-outline-variant bg-surface-container-lowest hover:border-primary text-[11px] font-semibold text-primary cursor-pointer"
                        title="Pick from project shots"
                      >
                        Shots
                      </button>
                    )}
                  </div>
                </div>

                {/* End Image Slot (Optional) */}
                <div className="rounded-lg bg-surface-container-low border border-outline-variant/80 p-2 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface">
                      End Image
                    </span>
                    {endFrame ? (
                      <button
                        type="button"
                        onClick={() => setEndFrame(null)}
                        className="text-outline hover:text-error cursor-pointer"
                        title="Remove End Image"
                        aria-label="Remove End Image"
                      >
                        <span className="material-symbols-outlined text-[15px]">close</span>
                      </button>
                    ) : (
                      <span className="text-[10px] text-outline">Optional</span>
                    )}
                  </div>

                  {endFrame ? (
                    <div className="space-y-1.5">
                      <div className="aspect-[16/10] rounded-md overflow-hidden border border-outline-variant bg-surface-container">
                        <MediaImage
                          src={endFrame.url}
                          alt={endFrame.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="text-[11px] font-medium text-on-surface truncate">
                        {endFrame.title}
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => endUploadRef.current?.click()}
                      className="w-full aspect-[16/10] rounded-md border border-dashed border-outline-variant hover:border-primary bg-surface-container-lowest/70 flex flex-col items-center justify-center gap-1 text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[20px]">add_photo_alternate</span>
                      <span className="text-[11px] font-semibold">Upload End</span>
                    </button>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => endUploadRef.current?.click()}
                      className="flex-1 h-7 px-2 rounded-md border border-outline-variant bg-surface-container-lowest hover:border-primary text-[11px] font-semibold text-on-surface inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[14px] text-primary">upload</span>
                      <span>Upload</span>
                    </button>
                    {shots.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setPickerTarget('end')}
                        className="h-7 px-2 rounded-md border border-outline-variant bg-surface-container-lowest hover:border-primary text-[11px] font-semibold text-primary cursor-pointer"
                        title="Pick from project shots"
                      >
                        Shots
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Video Model Selector */}
          <div className="space-y-1.5">
            <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
              AI Video Model
            </label>
            <div className="space-y-1.5">
              {VIDEO_MODELS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setModelId(m.id);
                    if (m.id === 'LTX-2.5' && (resolution === '2K' || resolution === '4K')) {
                      setResolution('1080p');
                    }
                  }}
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

          {/* Scene Prompt */}
          <div className="space-y-1.5">
            <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
              Motion &amp; Scene Direction
            </label>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={`Describe camera motion & action for ${activeProject.name}...`}
              className="w-full p-3 rounded-lg bg-surface-container-low border border-outline-variant text-body-md text-on-surface focus:outline-none focus:border-primary focus:bg-surface-container-lowest resize-none"
            />
          </div>

          {/* Camera Motion Chips */}
          <div className="space-y-1.5">
            <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
              Camera Motion
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CAMERA_MOTIONS.map((motion) => (
                <button
                  key={motion}
                  type="button"
                  onClick={() => setCameraMotion(motion)}
                  className={`h-7 px-2.5 rounded-md text-[12px] font-medium border transition-colors cursor-pointer ${
                    cameraMotion === motion
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface-container-low text-on-surface-variant border-outline-variant hover:border-primary'
                  }`}
                >
                  {motion}
                </button>
              ))}
            </div>
          </div>

          {/* Frame Rate & Resolution */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                Frame Rate
              </label>
              <div className="grid grid-cols-3 gap-2">
                {['24fps', '30fps', '60fps'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFps(f)}
                    className={`h-9 px-2.5 rounded-md font-mono text-[12px] whitespace-nowrap border transition-colors cursor-pointer ${
                      fps === f
                        ? 'bg-primary-soft text-on-primary-soft border-primary font-semibold'
                        : 'bg-surface-container-low text-on-surface-variant border-outline-variant hover:border-primary'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                  Resolution
                </label>
                {modelId !== 'LongCat-Video' && (
                  <span className="text-[11px] text-outline">
                    {modelId === 'LTX-2.5'
                      ? '2K/4K need Wan2.2 or LongCat'
                      : '4K requires LongCat-Video'}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {['720p', '1080p', '2K', '4K'].map((res) => {
                  const locked =
                    (res === '4K' && modelId !== 'LongCat-Video') ||
                    (res === '2K' && modelId === 'LTX-2.5');
                  return (
                    <button
                      key={res}
                      type="button"
                      disabled={locked}
                      onClick={() => setResolution(res)}
                      title={
                        locked
                          ? res === '4K'
                            ? 'Switch to LongCat-Video (B300) for 4K output'
                            : 'Switch to Wan2.2 or LongCat-Video for 2K output'
                          : res
                      }
                      className={`h-9 px-2 rounded-md font-mono text-[12px] whitespace-nowrap border transition-colors ${
                        locked
                          ? 'bg-surface-container text-outline/50 border-outline-variant/50 cursor-not-allowed'
                          : resolution === res
                          ? 'bg-primary-soft text-on-primary-soft border-primary font-semibold cursor-pointer'
                          : 'bg-surface-container-low text-on-surface-variant border-outline-variant hover:border-primary cursor-pointer'
                      }`}
                    >
                      {res}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* HDR10 Toggle + Duration Slider */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-label-lg font-semibold text-on-surface">HDR10 10-bit Master</div>
                <div className="text-[12px] text-on-surface-variant">Wide color gamut Rec.2020 pipeline</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={hdr10}
                onClick={() => setHdr10((v) => !v)}
                className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer ${
                  hdr10 ? 'bg-primary' : 'bg-outline-variant'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-surface-container-lowest shadow-subtle transition-transform ${
                    hdr10 ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-label-sm">
                <span className="font-semibold uppercase tracking-wider text-outline">Scene Duration</span>
                <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                  {durationSec}.0 seconds
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={10}
                step={1}
                value={durationSec}
                onChange={(e) => setDurationSec(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
              />
            </div>
          </div>

          {/* Dynamic Formula Line + Generate CTA */}
          <div className="pt-3 border-t border-outline-variant/60 space-y-2.5">
            <div className="p-2.5 rounded-lg bg-surface-container-low border border-outline-variant/70 font-mono text-mono-sm text-on-surface-variant flex items-center justify-between tabular-nums">
              <span>
                Est. {estActiveSec}s × {activeModel.mult} ({activeModel.tier})
              </span>
              <span className="text-primary font-semibold">{estComputeSec} compute-sec</span>
            </div>
            <button
              type="button"
              disabled={generating}
              onClick={handleGenerateScene}
              className="w-full h-11 rounded-lg bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container disabled:opacity-60 transition-colors shadow-subtle flex items-center justify-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">movie_filter</span>
              <span>{generating ? 'Dispatching Video Worker...' : 'Generate Scene'}</span>
            </button>
          </div>
        </section>

        {/* Right Video Player Stage + Generated Scenes */}
        <section className="lg:col-span-7 xl:col-span-8 space-y-4">
          <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card overflow-hidden">
            <div className="px-4 py-3 border-b border-outline-variant/60 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                {selectedScene ? (
                  <>
                    <InlineRename
                      value={selectedScene.title}
                      onSave={(next) => renameAsset(selectedScene.id, next)}
                      textClassName="text-title-md font-semibold text-on-surface truncate"
                    />
                    <div className="font-mono text-mono-sm text-outline truncate">
                      {selectedScene.model} · {selectedScene.specs}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-title-md font-semibold text-on-surface truncate">
                      New Scene Monitor · {activeProject.name}
                    </div>
                    <div className="font-mono text-mono-sm text-outline truncate">
                      {activeProject.aspectRatio} · {activeProject.fps} · Ready for your first scene
                    </div>
                  </>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <DestinationPicker />
                <span className="px-2.5 py-1 rounded-md bg-tertiary-container text-on-tertiary-container text-label-sm font-semibold">
                  {hdr10 ? 'HDR10 · Rec.2020' : 'SDR · Rec.709'}
                </span>
              </div>
            </div>

            {/* Simulated Video Stage with smooth zoom motion during playback */}
            <div className="relative bg-inverse-surface aspect-[16/10] overflow-hidden flex items-center justify-center">
              {selectedScene ? (
                <>
                  <MediaImage
                    src={selectedScene.url}
                    alt={selectedScene.title}
                    className={`w-full h-full object-cover transition-transform duration-700 ${
                      playing ? 'scale-110' : 'scale-100'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    className="absolute w-14 h-14 rounded-full bg-inverse-surface/75 text-inverse-on-surface hover:bg-primary hover:text-on-primary flex items-center justify-center backdrop-blur-xs transition-colors cursor-pointer"
                    aria-label={playing ? 'Pause scene preview' : 'Play scene preview'}
                  >
                    <span className="material-symbols-outlined text-[30px] filled">
                      {playing ? 'pause' : 'play_arrow'}
                    </span>
                  </button>

                  {/* Transport Scrubber Bar */}
                  <div className="absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-inverse-surface/90 via-inverse-surface/50 to-transparent flex items-center gap-3 text-inverse-on-surface">
                    <button
                      type="button"
                      onClick={() => setPlaying((p) => !p)}
                      className="hover:text-primary-soft cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[20px] filled">
                        {playing ? 'pause' : 'play_arrow'}
                      </span>
                    </button>
                    <span className="font-mono text-mono-sm tabular-nums w-12">
                      00:0{playhead.toFixed(1)}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={durationSec}
                      step={0.1}
                      value={playhead}
                      onChange={(e) => setPlayhead(Number(e.target.value))}
                      className="flex-1 accent-primary-soft cursor-pointer"
                    />
                    <span className="font-mono text-mono-sm tabular-nums">
                      {selectedScene.duration || `00:0${durationSec}.0`}
                    </span>
                  </div>
                </>
              ) : (
                <div className="p-8 text-center space-y-3 max-w-md">
                  <div className="w-14 h-14 rounded-xl bg-primary-soft/20 text-primary-soft mx-auto flex items-center justify-center">
                    <span className="material-symbols-outlined text-[30px]">movie</span>
                  </div>
                  <h3 className="font-display text-title-lg font-bold text-inverse-on-surface">
                    Ready for your first scene in {activeProject.name}
                  </h3>
                  <p className="text-body-md text-inverse-on-surface/75">
                    Name your scene, pick a camera movement and direction on the left, then click Generate Scene.
                  </p>
                </div>
              )}
            </div>

            {/* Action Toolbar */}
            <div className="p-3.5 border-t border-outline-variant/60 flex flex-wrap items-center justify-between gap-2 bg-surface-container-low/40">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExtend}
                  className="h-9 px-3 rounded-md border border-outline-variant bg-surface-container-lowest text-label-lg font-medium text-on-surface hover:border-primary inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[17px] text-primary">more_time</span>
                  <span>Extend +4s</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScreen('audio');
                    showToast('Ready to generate synchronized foley for this scene');
                  }}
                  className="h-9 px-3 rounded-md border border-outline-variant bg-surface-container-lowest text-label-lg font-medium text-on-surface hover:border-primary inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[17px] text-primary">graphic_eq</span>
                  <span>Generate Foley Take</span>
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (selectedScene) {
                      addClipToTimeline(selectedScene);
                      setScreen('timeline');
                    }
                  }}
                  className="h-9 px-4 rounded-md bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[17px]">view_timeline</span>
                  <span>Send to Timeline</span>
                </button>
              </div>
            </div>
          </div>

          {/* Generated Scenes Strip */}
          <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-subtle p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-title-lg font-bold text-on-surface">
                {activeProject.name} Scenes ({scenes.length})
              </h2>
              <span className="text-body-md text-on-surface-variant">
                Click to preview · Click pencil to rename
              </span>
            </div>
            {scenes.length === 0 ? (
              <div className="p-6 rounded-lg border border-dashed border-outline-variant bg-surface-container-low/50 text-center text-body-md text-on-surface-variant">
                No scenes in <strong>{activeProject.name}</strong> yet. Generate your first animated scene on the left.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {scenes.slice(0, 8).map((scene) => {
                  const active = scene.id === selectedScene?.id;
                  return (
                    <div
                      key={scene.id}
                      onClick={() => {
                        setSelectedSceneId(scene.id);
                        setPlayhead(0);
                      }}
                      className={`group text-left rounded-lg overflow-hidden border transition-all cursor-pointer ${
                        active
                          ? 'border-primary ring-2 ring-primary/25'
                          : 'border-outline-variant/80 hover:border-primary'
                      }`}
                    >
                      <div className="relative aspect-[16/10] bg-surface-container overflow-hidden">
                        <MediaImage
                          src={scene.url}
                          alt={scene.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-sm bg-inverse-surface/80 text-inverse-on-surface font-mono text-[10px]">
                          {scene.duration || '00:05.0'}
                        </span>
                      </div>
                      <div className="p-2 bg-surface-container-lowest">
                        <InlineRename
                          value={scene.title}
                          onSave={(next) => renameAsset(scene.id, next)}
                          textClassName="text-[12px] font-semibold text-on-surface truncate"
                          compact
                        />
                        <div className="font-mono text-[10px] text-outline truncate">{scene.model}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Select Start / End Image from Project Shots Modal */}
      {pickerTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/45 backdrop-blur-[1px]"
          onClick={() => setPickerTarget(null)}
        >
          <div
            className="w-full max-w-lg rounded-xl bg-surface-container-lowest border border-outline-variant shadow-modal p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-headline-md font-bold text-on-surface">
                Select {pickerTarget === 'start' ? 'Start' : 'End'} Image
              </h2>
              <button
                type="button"
                onClick={() => setPickerTarget(null)}
                className="p-1 rounded-md text-on-surface-variant hover:bg-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 max-h-80 overflow-y-auto">
              {shots.map((shot) => {
                const isSelected =
                  pickerTarget === 'start'
                    ? activeStartFrame?.id === shot.id
                    : endFrame?.id === shot.id;
                return (
                  <button
                    key={shot.id}
                    type="button"
                    onClick={() => {
                      if (pickerTarget === 'start') {
                        setCustomStartFrame({ id: shot.id, title: shot.title, url: shot.url });
                        setAnchorShotId(shot.id);
                        setStartCleared(false);
                        showToast(`Start Image set to "${shot.title}"`);
                      } else {
                        setEndFrame({ id: shot.id, title: shot.title, url: shot.url });
                        showToast(`End Image set to "${shot.title}"`);
                      }
                      setPickerTarget(null);
                    }}
                    className={`text-left rounded-lg overflow-hidden border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-primary ring-2 ring-primary/25'
                        : 'border-outline-variant hover:border-primary'
                    }`}
                  >
                    <div className="aspect-[16/10] bg-surface-container">
                      <MediaImage src={shot.url} alt={shot.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-2 text-[12px] font-semibold text-on-surface truncate">
                      {shot.title}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="pt-2 border-t border-outline-variant/60 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  const target = pickerTarget;
                  setPickerTarget(null);
                  if (target === 'start') startUploadRef.current?.click();
                  else endUploadRef.current?.click();
                }}
                className="text-label-lg font-semibold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]">upload</span>
                <span>Upload from device instead</span>
              </button>
              <button
                type="button"
                onClick={() => setPickerTarget(null)}
                className="h-8 px-3 rounded-md border border-outline-variant text-label-sm font-medium text-on-surface cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </StudioShell>
  );
};
