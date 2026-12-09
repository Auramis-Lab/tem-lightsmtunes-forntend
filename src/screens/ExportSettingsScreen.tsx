import React, { useEffect, useState } from 'react';
import { useStudio } from '../context/StudioContext';
import { MediaImage } from '../components/MediaImage';
import { MEDIA } from '../data/seedData';

const DELIVERY_PRESETS = [
  {
    id: 'youtube',
    title: 'YouTube / Web',
    desc: '16:9 H.264 MP4 · High bitrate 24 Mbps',
    format: 'MP4 (H.264 High Profile)',
    resolution: '1920×1080 (1080p)',
    fps: '30fps',
    icon: 'smart_display',
  },
  {
    id: 'tiktok',
    title: 'TikTok / Reels',
    desc: '9:16 Vertical MP4 · Loudness -14 LUFS',
    format: 'MP4 (H.264 Social)',
    resolution: '1080×1920 (Vertical 1080p)',
    fps: '30fps',
    icon: 'smartphone',
  },
  {
    id: 'instagram',
    title: 'Instagram Feed',
    desc: '4:5 Editorial MP4 · Crisp sRGB color',
    format: 'MP4 (H.264 Social)',
    resolution: '1080×1350 (4:5 Feed)',
    fps: '30fps',
    icon: 'photo_library',
  },
  {
    id: 'prores',
    title: 'ProRes Master',
    desc: '10-bit Apple ProRes 422 HQ · Broadcast',
    format: 'MOV (Apple ProRes 422 HQ)',
    resolution: '3840×2160 (4K UHD)',
    fps: '24fps',
    icon: 'high_quality',
  },
];

export const ExportSettingsScreen: React.FC = () => {
  const { activeProject, setScreen, startGenerationJob, showToast } = useStudio();

  const [presetId, setPresetId] = useState('youtube');
  const [format, setFormat] = useState(DELIVERY_PRESETS[0].format);
  const [resolution, setResolution] = useState(DELIVERY_PRESETS[0].resolution);
  const [fps, setFps] = useState(DELIVERY_PRESETS[0].fps);
  const [burnCaptions, setBurnCaptions] = useState(true);
  const [separateStems, setSeparateStems] = useState(true);

  const [renderState, setRenderState] = useState<'idle' | 'rendering' | 'done'>('idle');
  const [renderProgress, setRenderProgress] = useState(0);

  const selectPreset = (id: string) => {
    const found = DELIVERY_PRESETS.find((p) => p.id === id);
    if (!found) return;
    setPresetId(id);
    setFormat(found.format);
    setResolution(found.resolution);
    setFps(found.fps);
  };

  useEffect(() => {
    if (renderState !== 'rendering') return;
    const timer = window.setInterval(() => {
      setRenderProgress((p) => {
        if (p >= 100) {
          setRenderState('done');
          showToast('Master cut exported cleanly (no AI compute used)');
          return 100;
        }
        return Math.min(100, p + 12);
      });
    }, 350);
    return () => window.clearInterval(timer);
  }, [renderState, showToast]);

  const handleStartRender = async () => {
    setRenderProgress(8);
    setRenderState('rendering');
    await startGenerationJob({
      title: `Master Export · ${activeProject.name}`,
      model: 'CPU FFmpeg Master',
      specs: `${resolution} · ${fps} · ${format}`,
      workerTier: 'CPU',
      multiplier: 0,
      estimatedActiveSec: 12,
      kind: 'export',
      prompt: 'Master timeline export',
      previewUrl: activeProject.thumbnailUrl,
    });
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* Contextual Task Header */}
      <header className="sticky top-0 z-30 h-16 bg-surface-container-lowest border-b border-outline-variant/80 px-4 lg:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setScreen('timeline')}
            className="h-9 px-3 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-label-lg font-medium text-on-surface inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            <span>Back to Timeline</span>
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-headline-md font-bold text-on-surface truncate">
              Export &amp; Render Settings
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setScreen('timeline')}
            className="h-9 px-4 rounded-md border border-outline-variant text-label-lg font-medium text-on-surface hover:bg-surface-container cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={renderState === 'rendering'}
            onClick={handleStartRender}
            className="h-9 px-5 rounded-md bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container disabled:opacity-60 inline-flex items-center gap-1.5 shadow-subtle cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">movie_creation</span>
            <span>{renderState === 'rendering' ? 'Rendering...' : 'Start Render'}</span>
          </button>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Preview & Output Summary */}
        <section className="lg:col-span-5 space-y-4">
          <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card overflow-hidden">
            <div className="relative aspect-video bg-inverse-surface overflow-hidden">
              <MediaImage
                src={activeProject.thumbnailUrl || MEDIA.sneakerHero}
                alt={activeProject.name}
                className="w-full h-full object-cover"
              />
              {burnCaptions && (
                <div className="absolute bottom-4 inset-x-4 flex justify-center">
                  <div className="px-3 py-1 rounded-md bg-inverse-surface/80 text-inverse-on-surface font-display text-title-md font-bold">
                    Designed for the urban rush.
                  </div>
                </div>
              )}
              <span className="absolute top-3 left-3 px-2 py-0.5 rounded-sm bg-inverse-surface/80 text-inverse-on-surface font-mono text-[11px]">
                {activeProject.duration} · MASTER CUT
              </span>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <h2 className="font-display text-title-lg font-bold text-on-surface">
                  {activeProject.name}
                </h2>
                <p className="text-body-md text-on-surface-variant">
                  Output Specifications &amp; Compute Policy
                </p>
              </div>

              <dl className="divide-y divide-outline-variant/50 text-body-md">
                {[
                  ['Format / Codec', format],
                  ['Resolution', resolution],
                  ['Frame Rate', fps],
                  ['Audio Master', '48 kHz · -14.0 LUFS Stereo'],
                  ['Estimated File Size', presetId === 'prores' ? '418 MB' : '42.6 MB'],
                  ['Export Cost', 'Free (No compute used)'],
                ].map(([k, v]) => (
                  <div key={k} className="py-2 flex items-center justify-between gap-3">
                    <dt className="text-on-surface-variant">{k}</dt>
                    <dd
                      className={`font-mono text-mono-md text-right ${
                        k === 'Export Cost' ? 'text-primary font-semibold' : 'text-on-surface'
                      }`}
                    >
                      {v}
                    </dd>
                  </div>
                ))}
              </dl>

              {/* Render Progress Box */}
              <div className="p-3.5 rounded-lg bg-surface-container-low border border-outline-variant/70 space-y-2">
                <div className="flex items-center justify-between text-label-sm font-semibold">
                  <span className="text-on-surface">
                    {renderState === 'idle'
                      ? 'Ready to render master cut'
                      : renderState === 'rendering'
                      ? 'Encoding video & mixing 48kHz audio stems...'
                      : 'Master render complete'}
                  </span>
                  <span className="font-mono text-primary tabular-nums">{renderProgress}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{ width: `${renderProgress}%` }}
                  />
                </div>
                {renderState === 'done' && (
                  <div className="pt-1 flex items-center justify-between">
                    <span className="text-[12px] text-primary font-medium">
                      Saved to project deliverables &amp; Jobs Queue
                    </span>
                    <button
                      type="button"
                      onClick={() => showToast(`Downloaded ${activeProject.name}_Master.mp4`)}
                      className="text-label-sm font-semibold text-primary hover:underline cursor-pointer"
                    >
                      Download Package
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Right Delivery Presets & Encoding Controls */}
        <section className="lg:col-span-7 rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card p-6 space-y-6">
          <div className="space-y-3">
            <div>
              <h2 className="font-display text-headline-md font-bold text-on-surface">
                Delivery Presets
              </h2>
              <p className="text-body-md text-on-surface-variant">
                Choose a tuned mastering target or customize codec settings below.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DELIVERY_PRESETS.map((preset) => {
                const active = presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => selectPreset(preset.id)}
                    className={`text-left p-4 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                      active
                        ? 'bg-primary-soft/45 border-primary ring-1 ring-primary/30'
                        : 'bg-surface-container-low/50 border-outline-variant/80 hover:border-primary'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container-lowest text-primary border border-outline-variant'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px]">{preset.icon}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="text-title-md font-bold text-on-surface">{preset.title}</div>
                      <div className="text-body-md text-on-surface-variant mt-0.5">{preset.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-outline-variant/60">
            <div className="space-y-1.5">
              <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                Format &amp; Codec
              </label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
              >
                <option>MP4 (H.264 High Profile)</option>
                <option>MP4 (H.264 Social)</option>
                <option>MP4 (H.265 10-bit HDR10)</option>
                <option>MOV (Apple ProRes 422 HQ)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                Resolution
              </label>
              <select
                value={resolution}
                onChange={(e) => setResolution(e.target.value)}
                className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
              >
                <option>1920×1080 (1080p)</option>
                <option>1080×1920 (Vertical 1080p)</option>
                <option>1080×1350 (4:5 Feed)</option>
                <option>2560×1440 (2K QHD)</option>
                <option>3840×2160 (4K UHD)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                Frame Rate
              </label>
              <select
                value={fps}
                onChange={(e) => setFps(e.target.value)}
                className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
              >
                <option>24fps</option>
                <option>30fps</option>
                <option>60fps</option>
              </select>
            </div>
          </div>

          {/* Mastering Options Checkboxes */}
          <div className="space-y-3 pt-2 border-t border-outline-variant/60">
            <label className="flex items-start gap-3 p-3.5 rounded-lg bg-surface-container-low/60 border border-outline-variant/70 cursor-pointer">
              <input
                type="checkbox"
                checked={burnCaptions}
                onChange={(e) => setBurnCaptions(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-primary"
              />
              <div>
                <div className="text-label-lg font-semibold text-on-surface">
                  Burn in Auto Captions (Track T1)
                </div>
                <div className="text-body-md text-on-surface-variant">
                  Renders stylized Quicksand captions directly into the video master frame.
                </div>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-lg bg-surface-container-low/60 border border-outline-variant/70 cursor-pointer">
              <input
                type="checkbox"
                checked={separateStems}
                onChange={(e) => setSeparateStems(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-primary"
              />
              <div>
                <div className="text-label-lg font-semibold text-on-surface">
                  Export Separate Audio Stems (WAV 48kHz)
                </div>
                <div className="text-body-md text-on-surface-variant">
                  Bundles isolated A1 Voiceover, Foley SFX, and A2 Music Bed mixes alongside the video.
                </div>
              </div>
            </label>
          </div>

          <div className="p-3.5 rounded-lg bg-primary-soft/35 border border-primary/40 flex items-center gap-3">
            <span className="material-symbols-outlined text-primary">verified</span>
            <p className="text-body-md text-on-surface">
              <strong>Exporting finished videos is always free</strong>—final renders, burned-in
              captions, and audio stems never deduct from your AI compute balance.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
};
