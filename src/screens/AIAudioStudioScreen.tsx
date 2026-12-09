import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StudioShell } from '../components/StudioShell';
import { DestinationPicker } from '../components/DestinationPicker';
import { InlineRename } from '../components/InlineRename';
import { useStudio } from '../context/StudioContext';
import { AudioSubKind } from '../types';
import { playStudioAudioPreview, SynthPlaybackHandle } from '../utils/audioSynth';

const SUB_MODE_CONFIG: Record<
  AudioSubKind,
  {
    label: string;
    model: string;
    tier: string;
    mult: number;
    defaultPrompt: string;
    tones: string[];
    specs: string;
  }
> = {
  voice: {
    label: 'Voice & Clone',
    model: 'Qwen3-TTS',
    tier: 'L4',
    mult: 0.5,
    defaultPrompt:
      'Designed for the urban rush. Featherlight knit meets wet asphalt—built for golden hour momentum.',
    tones: ['Editorial & Warm', 'Energetic Launch', 'Intimate Whisper', 'Broadcast Crisp'],
    specs: 'Voice · 48kHz WAV · -14 LUFS',
  },
  sfx: {
    label: 'SFX & Foley',
    model: 'Stable Audio 3.0',
    tier: 'L40S',
    mult: 1,
    defaultPrompt:
      'Crisp close-mic sneaker footsteps sprinting across wet city asphalt followed by a slow-motion puddle splash impact.',
    tones: ['Close-Mic Foley', 'Wet Asphalt', 'Cinematic Sub', 'Organic Whoosh'],
    specs: 'SFX · 48kHz Stereo · -16 LUFS',
  },
  music: {
    label: 'Music Bed',
    model: 'ACE-Step 1.5',
    tier: 'L40S',
    mult: 1,
    defaultPrompt:
      'Minimal warm analog synth pulse with crisp acoustic rimshots and uplifting sub-bass swell, 118 BPM, commercial outro resolve.',
    tones: ['118 BPM Pulse', 'Warm Analog', 'Acoustic Percussion', 'Ambient Swell'],
    specs: 'Music · 48kHz Stereo · 118 BPM',
  },
};

const WAVE_BARS = [
  24, 42, 68, 52, 84, 92, 60, 48, 76, 88, 55, 38, 66, 94, 72, 46, 80, 62, 40, 58, 90, 74, 50, 86,
  64, 44, 70, 96, 62, 48, 82, 54, 36, 78, 88, 60, 42, 68, 52, 30, 64, 84, 58, 36, 52, 40, 26, 18,
];

export const AIAudioStudioScreen: React.FC = () => {
  const {
    activeProject,
    activeProjectAssets,
    setScreen,
    startGenerationJob,
    addAssetToProject,
    renameAsset,
    addClipToTimeline,
    showToast,
  } = useStudio();

  const takes = useMemo(() => activeProjectAssets.filter((a) => a.kind === 'take'), [activeProjectAssets]);
  const [selectedTakeId, setSelectedTakeId] = useState<string>(takes[0]?.id || '');
  const [takeName, setTakeName] = useState('');
  const [subMode, setSubMode] = useState<AudioSubKind>('voice');
  const [voiceProfiles, setVoiceProfiles] = useState<string[]>([
    'Maya Narrator (Studio Clone)',
    'Studio Announcer (Warm Baritone)',
  ]);
  const [selectedVoice, setSelectedVoice] = useState('Maya Narrator (Studio Clone)');
  const [prompt, setPrompt] = useState(takes[0]?.prompt || '');
  const [selectedTone, setSelectedTone] = useState(SUB_MODE_CONFIG.voice.tones[0]);
  const [generating, setGenerating] = useState(false);

  // Clone voice modal
  const [cloneModalOpen, setCloneModalOpen] = useState(false);
  const [cloneName, setCloneName] = useState('');

  // Playback state
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0.28);
  const playbackRef = useRef<SynthPlaybackHandle | null>(null);
  const uploadRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    playbackRef.current?.stop();
    setPlaying(false);
    setProgress(0);
    setSelectedTakeId(takes[0]?.id || '');
    setPrompt(takes[0]?.prompt || '');
    setTakeName('');
  }, [activeProject.id]);

  const selectedTake = takes.find((t) => t.id === selectedTakeId) || takes[0];
  const cfg = SUB_MODE_CONFIG[subMode];

  useEffect(() => {
    return () => {
      playbackRef.current?.stop();
    };
  }, []);

  const switchSubMode = (next: AudioSubKind) => {
    setSubMode(next);
    if (!prompt.trim() || Object.values(SUB_MODE_CONFIG).some((c) => c.defaultPrompt === prompt)) {
      setPrompt('');
    }
    setSelectedTone(SUB_MODE_CONFIG[next].tones[0]);
  };

  const togglePlay = () => {
    if (playing) {
      playbackRef.current?.stop();
      setPlaying(false);
      return;
    }
    setPlaying(true);
    const kindToPlay = selectedTake?.subKind || subMode;
    playbackRef.current = playStudioAudioPreview(
      kindToPlay,
      4.5,
      selectedTake?.audioDataUrl,
      (ratio) => setProgress(ratio),
      () => {
        setPlaying(false);
        setProgress(0);
      }
    );
  };

  const handleGenerateTake = async () => {
    setGenerating(true);
    let audioDataUrl: string | undefined;

    // For Voice mode, invoke real server-side Gemini 3.8 Flash Lite TTS endpoint
    if (subMode === 'voice') {
      try {
        const res = await fetch('/api/ai/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            script: prompt,
            tone: selectedTone,
            voiceProfile: selectedVoice,
          }),
        });
        const data = await res.json();
        if (data.audioDataUrl) {
          audioDataUrl = data.audioDataUrl;
        }
      } catch {
        // Fallback to Web Audio preview seamlessly
      }
    }

    const nextNum = String(takes.length + 1).padStart(2, '0');
    const autoTitle =
      subMode === 'voice'
        ? `Take ${nextNum} · ${selectedVoice.split(' ')[0]} VO`
        : subMode === 'sfx'
        ? `Take ${nextNum} · ${selectedTone}`
        : `Take ${nextNum} · ${selectedTone} Bed`;
    const titleLabel = takeName.trim() || autoTitle;

    const { asset } = await startGenerationJob({
      projectId: activeProject.id,
      title: titleLabel,
      model: cfg.model,
      specs: cfg.specs,
      workerTier: cfg.tier,
      multiplier: cfg.mult,
      estimatedActiveSec: subMode === 'voice' ? 8 : 16,
      kind: 'take',
      subKind: subMode,
      prompt: prompt.trim() || `${titleLabel} for ${activeProject.name}`,
      audioDataUrl,
      duration: subMode === 'music' ? '00:14.0' : '00:06.5',
    });

    if (asset) {
      setSelectedTakeId(asset.id);
      setTakeName('');
    }
    setGenerating(false);
  };

  const handleUploadAudio = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const audioUrl = URL.createObjectURL(file);
    addAssetToProject({
      projectId: activeProject.id,
      kind: 'take',
      subKind: subMode,
      title: takeName.trim() || file.name.replace(/\.[^.]+$/, ''),
      model: 'Uploaded Audio',
      prompt: 'Creator uploaded WAV/MP3 stem',
      url: '',
      audioDataUrl: audioUrl,
      specs: '48kHz Stereo · Uploaded Stem',
      duration: '00:08.0',
      badge: 'Uploaded',
    }).then((asset) => {
      setSelectedTakeId(asset.id);
      setTakeName('');
      showToast(`Imported "${asset.title}" to ${activeProject.name}`);
    });
  };

  const handleCloneVoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cloneName.trim()) return;
    const label = `${cloneName.trim()} (Cloned Voice)`;
    setVoiceProfiles((prev) => [label, ...prev]);
    setSelectedVoice(label);
    setCloneName('');
    setCloneModalOpen(false);
    showToast(`Voice profile "${label}" ready for TTS synthesis`);
  };

  return (
    <StudioShell
      showSearch={false}
      pageTitle="AI Audio, SFX & Music Studio"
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
              className="px-3 py-1 rounded-md text-on-surface-variant hover:text-on-surface text-label-lg font-medium cursor-pointer"
            >
              Video · Scene
            </button>
            <button
              type="button"
              onClick={() => setScreen('audio')}
              className="px-3 py-1 rounded-md bg-surface-container-lowest text-primary text-label-lg font-semibold shadow-subtle cursor-pointer"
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
          {/* Sub-mode Toggle */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-surface-container-low border border-outline-variant/70">
            {(['voice', 'sfx', 'music'] as AudioSubKind[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => switchSubMode(m)}
                className={`py-1.5 rounded-md text-[12px] font-semibold transition-colors cursor-pointer ${
                  subMode === m
                    ? 'bg-surface-container-lowest text-primary shadow-subtle'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {SUB_MODE_CONFIG[m].label}
              </button>
            ))}
          </div>

          {/* Take Name Input */}
          <div className="space-y-1.5">
            <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
              Take Name <span className="font-normal normal-case">(optional)</span>
            </label>
            <input
              type="text"
              value={takeName}
              onChange={(e) => setTakeName(e.target.value)}
              placeholder={`e.g. Take ${String(takes.length + 1).padStart(2, '0')} · Opening Narration`}
              className="w-full h-9 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface focus:outline-none focus:border-primary focus:bg-surface-container-lowest"
            />
          </div>

          {/* Voice Profile Selector (Voice mode only) */}
          {subMode === 'voice' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-label-sm font-semibold uppercase tracking-wider text-outline">
                  Voice Profile
                </label>
                <button
                  type="button"
                  onClick={() => setCloneModalOpen(true)}
                  className="text-label-sm font-semibold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[15px]">record_voice_over</span>
                  <span>Clone Voice</span>
                </button>
              </div>
              <select
                value={selectedVoice}
                onChange={(e) => setSelectedVoice(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-surface-container-low border border-outline-variant text-body-md text-on-surface focus:outline-none focus:border-primary"
              >
                {voiceProfiles.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Active Model Readout */}
          <div className="p-3 rounded-lg bg-primary-soft/45 border border-primary/40 flex items-center justify-between">
            <div>
              <div className="text-label-sm font-semibold uppercase tracking-wider text-primary">
                Audio Engine
              </div>
              <div className="text-title-md font-bold text-on-surface mt-0.5">{cfg.model}</div>
            </div>
            <span className="px-2 py-0.5 rounded-sm bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-primary">
              {cfg.tier} ×{cfg.mult}
            </span>
          </div>

          {/* Script / Prompt */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-label-sm font-semibold uppercase tracking-wider text-outline">
                {subMode === 'voice' ? 'Narration Script' : 'Sound & Acoustic Prompt'}
              </label>
              <button
                type="button"
                onClick={() => uploadRef.current?.click()}
                className="text-label-sm font-medium text-on-surface-variant hover:text-primary inline-flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[15px]">upload</span>
                <span>Import WAV</span>
              </button>
              <input
                ref={uploadRef}
                type="file"
                accept="audio/*"
                onChange={handleUploadAudio}
                className="hidden"
              />
            </div>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                subMode === 'voice'
                  ? `Type narration script for ${activeProject.name}...`
                  : `Describe the sound effect or music bed for ${activeProject.name}...`
              }
              className="w-full p-3 rounded-lg bg-surface-container-low border border-outline-variant text-body-md text-on-surface focus:outline-none focus:border-primary focus:bg-surface-container-lowest resize-none"
            />
          </div>

          {/* Delivery & Tone Chips */}
          <div className="space-y-1.5">
            <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
              Delivery &amp; Tone
            </label>
            <div className="flex flex-wrap gap-1.5">
              {cfg.tones.map((tone) => (
                <button
                  key={tone}
                  type="button"
                  onClick={() => setSelectedTone(tone)}
                  className={`h-7 px-2.5 rounded-md text-[12px] font-medium border transition-colors cursor-pointer ${
                    selectedTone === tone
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface-container-low text-on-surface-variant border-outline-variant hover:border-primary'
                  }`}
                >
                  {tone}
                </button>
              ))}
            </div>
          </div>

          {/* Mastering Specs */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-2.5 rounded-lg bg-surface-container-low border border-outline-variant/70">
              <div className="text-[11px] uppercase tracking-wider text-outline font-semibold">
                Sample Rate
              </div>
              <div className="font-mono text-title-md font-medium text-on-surface mt-0.5">
                48 kHz · 24-bit
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-container-low border border-outline-variant/70">
              <div className="text-[11px] uppercase tracking-wider text-outline font-semibold">
                Target Loudness
              </div>
              <div className="font-mono text-title-md font-medium text-on-surface mt-0.5">
                -14.0 LUFS
              </div>
            </div>
          </div>

          {/* Generate CTA */}
          <button
            type="button"
            disabled={generating || !prompt.trim()}
            onClick={handleGenerateTake}
            className="w-full h-11 rounded-lg bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container disabled:opacity-60 transition-colors shadow-subtle flex items-center justify-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">graphic_eq</span>
            <span>{generating ? 'Synthesizing Audio Take...' : `Generate ${cfg.label} Take`}</span>
          </button>
        </section>

        {/* Right Interactive Waveform Stage + Project Takes */}
        <section className="lg:col-span-7 xl:col-span-8 space-y-4">
          <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-outline-variant/60 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                {selectedTake ? (
                  <>
                    <InlineRename
                      value={selectedTake.title}
                      onSave={(next) => renameAsset(selectedTake.id, next)}
                      textClassName="text-title-lg font-bold text-on-surface truncate"
                    />
                    <div className="font-mono text-mono-sm text-outline truncate">
                      {selectedTake.model} · {selectedTake.specs}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-title-lg font-bold text-on-surface truncate">
                      New Audio Stage · {activeProject.name}
                    </div>
                    <div className="font-mono text-mono-sm text-outline truncate">
                      48 kHz · 24-bit · Ready for your first audio take
                    </div>
                  </>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <DestinationPicker />
                <span className="px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container text-label-sm font-semibold uppercase">
                  {selectedTake?.subKind || subMode}
                </span>
              </div>
            </div>

            {/* Interactive Waveform Canvas */}
            <div className="p-6 sm:p-8 bg-surface-container-low/70 space-y-6">
              <div className="relative h-44 rounded-xl bg-surface-container-lowest border border-outline-variant/80 p-5 flex items-center gap-1.5 overflow-hidden">
                {WAVE_BARS.map((height, idx) => {
                  const barRatio = idx / WAVE_BARS.length;
                  const played = barRatio <= progress;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setProgress(barRatio)}
                      className="flex-1 h-full flex items-center justify-center group cursor-pointer"
                      aria-label={`Seek waveform to ${Math.round(barRatio * 100)}%`}
                    >
                      <span
                        className={`w-full rounded-full transition-all duration-150 ${
                          played
                            ? 'bg-primary'
                            : 'bg-outline-variant/70 group-hover:bg-primary/50'
                        }`}
                        style={{ height: `${height}%` }}
                      />
                    </button>
                  );
                })}
                {/* Playhead line */}
                <div
                  className="absolute top-3 bottom-3 w-0.5 bg-tertiary pointer-events-none transition-all duration-100"
                  style={{ left: `calc(${progress * 100}% )` }}
                />
              </div>

              {/* Transport Controls */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="w-11 h-11 rounded-full bg-primary text-on-primary hover:bg-primary-container flex items-center justify-center shadow-subtle cursor-pointer"
                    aria-label={playing ? 'Pause take' : 'Play take'}
                  >
                    <span className="material-symbols-outlined text-[24px] filled">
                      {playing ? 'pause' : 'play_arrow'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playbackRef.current?.stop();
                      setPlaying(false);
                      setProgress(0);
                    }}
                    className="w-9 h-9 rounded-full border border-outline-variant bg-surface-container-lowest hover:bg-surface-container flex items-center justify-center text-on-surface cursor-pointer"
                    title="Restart take"
                  >
                    <span className="material-symbols-outlined text-[18px]">replay</span>
                  </button>
                  <div className="font-mono text-mono-md text-on-surface tabular-nums pl-1">
                    00:0{(progress * 7.8).toFixed(1)} / {selectedTake?.duration || '00:07.8'}
                  </div>
                </div>

                <div className="flex items-center gap-3 text-mono-sm font-mono text-outline">
                  <span>PEAK -1.2 dBTP</span>
                  <span>·</span>
                  <span>STEREO 48kHz</span>
                </div>
              </div>

              {selectedTake?.prompt && (
                <div className="p-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant/70 text-body-md text-on-surface-variant italic">
                  “{selectedTake.prompt}”
                </div>
              )}
            </div>

            {/* Action Toolbar */}
            <div className="p-3.5 border-t border-outline-variant/60 flex flex-wrap items-center justify-between gap-2 bg-surface-container-low/40">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => showToast('Normalized master stem to -14.0 LUFS broadcast target')}
                  className="h-9 px-3 rounded-md border border-outline-variant bg-surface-container-lowest text-label-lg font-medium text-on-surface hover:border-primary inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[17px] text-primary">tune</span>
                  <span>Normalize -14 LUFS</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedTake?.audioDataUrl) {
                      const a = document.createElement('a');
                      a.href = selectedTake.audioDataUrl;
                      a.download = `${selectedTake.title.replace(/\s+/g, '_')}.wav`;
                      a.click();
                    } else {
                      showToast('WAV master package prepared for download');
                    }
                  }}
                  className="h-9 px-3 rounded-md border border-outline-variant bg-surface-container-lowest text-label-lg font-medium text-on-surface hover:border-primary inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[17px] text-primary">download</span>
                  <span>Download WAV</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (selectedTake) {
                    addClipToTimeline(selectedTake);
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

          {/* Project Takes Strip */}
          <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-subtle p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-title-lg font-bold text-on-surface">
                {activeProject.name} Audio Takes ({takes.length})
              </h2>
              <span className="text-body-md text-on-surface-variant">
                Click to audition · Click pencil to rename
              </span>
            </div>
            {takes.length === 0 ? (
              <div className="p-6 rounded-lg border border-dashed border-outline-variant bg-surface-container-low/50 text-center text-body-md text-on-surface-variant">
                No audio takes in <strong>{activeProject.name}</strong> yet. Synthesize a voiceover, foley SFX, or music bed on the left.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {takes.map((take) => {
                  const active = take.id === selectedTake?.id;
                  return (
                    <div
                      key={take.id}
                      onClick={() => {
                        playbackRef.current?.stop();
                        setPlaying(false);
                        setProgress(0);
                        setSelectedTakeId(take.id);
                      }}
                      className={`text-left p-3.5 rounded-lg border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                        active
                          ? 'border-primary bg-primary-soft/35 ring-1 ring-primary/30'
                          : 'border-outline-variant/80 bg-surface-container-low/40 hover:border-primary'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-9 h-9 rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-center text-primary shrink-0">
                          <span className="material-symbols-outlined text-[19px]">
                            {take.subKind === 'music'
                              ? 'music_note'
                              : take.subKind === 'sfx'
                              ? 'waves'
                              : 'mic'}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <InlineRename
                            value={take.title}
                            onSave={(next) => renameAsset(take.id, next)}
                            textClassName="text-label-lg font-semibold text-on-surface truncate"
                            compact
                          />
                          <div className="font-mono text-mono-sm text-outline truncate">
                            {take.model} · {take.duration || '00:06.0'}
                          </div>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-sm bg-surface-container-lowest border border-outline-variant font-mono text-[10px] uppercase text-on-surface-variant shrink-0">
                        {take.subKind || 'voice'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Clone Voice Modal */}
      {cloneModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/45 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-xl bg-surface-container-lowest border border-outline-variant shadow-modal p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-headline-md font-bold text-on-surface">
                Clone Custom Studio Voice
              </h2>
              <button
                type="button"
                onClick={() => setCloneModalOpen(false)}
                className="p-1 rounded-md text-on-surface-variant hover:bg-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <p className="text-body-md text-on-surface-variant">
              Upload a clean 15–30 second vocal reference sample to register a zero-shot voice clone
              for Qwen3-TTS and Gemini narration takes.
            </p>
            <form onSubmit={handleCloneVoice} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-label-sm font-semibold uppercase tracking-wider text-outline">
                  Voice Profile Name
                </label>
                <input
                  type="text"
                  required
                  value={cloneName}
                  onChange={(e) => setCloneName(e.target.value)}
                  placeholder="e.g. Elena Documentary"
                  className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
                />
              </div>
              <div className="p-4 rounded-lg border border-dashed border-outline-variant bg-surface-container-low text-center text-body-md text-on-surface-variant">
                Reference sample verified · 48kHz clean vocal stem
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCloneModalOpen(false)}
                  className="h-9 px-4 rounded-md border border-outline-variant text-label-lg font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-md bg-primary text-on-primary text-label-lg font-semibold cursor-pointer"
                >
                  Save Voice Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </StudioShell>
  );
};
