import React, { useState } from 'react';
import { useStudio } from '../context/StudioContext';
import { StudioBrandMark } from '../components/StudioShell';
import { MediaImage } from '../components/MediaImage';
import { MEDIA } from '../data/seedData';

export const LandingAuthScreen: React.FC = () => {
  const { signInWithGoogle, enterStudioDemo, redeemInviteCode, setScreen, showToast } = useStudio();
  const [authTab, setAuthTab] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('maya@lightsntunes.studio');
  const [password, setPassword] = useState('••••••••••••');
  const [displayName, setDisplayName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (authTab === 'signin') {
      enterStudioDemo('approved');
      return;
    }

    if (inviteCode.trim()) {
      const res = await redeemInviteCode(inviteCode);
      if (!res.ok) {
        setFormError(res.message);
      }
      return;
    }

    enterStudioDemo('pending');
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* Top Landing Header */}
      <header className="sticky top-0 z-30 h-16 bg-surface-container-lowest/95 backdrop-blur-sm border-b border-outline-variant/70 px-6">
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between gap-4">
          <StudioBrandMark />
          <div className="hidden md:flex items-center gap-6 text-label-lg font-medium text-on-surface-variant">
            <a href="#capabilities" className="hover:text-on-surface transition-colors">
              Capabilities
            </a>
            <button
              type="button"
              onClick={() => enterStudioDemo('approved')}
              className="hover:text-on-surface transition-colors cursor-pointer"
            >
              Studio Dashboard
            </button>
            <button
              type="button"
              onClick={() => setScreen('pending')}
              className="hover:text-on-surface transition-colors cursor-pointer"
            >
              Invite Gate
            </button>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => enterStudioDemo('approved')}
              className="h-9 px-3.5 rounded-md border border-outline-variant bg-surface-container-lowest text-label-lg font-medium text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
            >
              Preview Studio
            </button>
            <button
              type="button"
              onClick={signInWithGoogle}
              className="h-9 px-4 rounded-md bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container transition-colors shadow-subtle cursor-pointer"
            >
              Sign in
            </button>
          </div>
        </div>
      </header>

      {/* Hero Split Section */}
      <main className="flex-1">
        <section className="max-w-7xl mx-auto px-6 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left Studio Editorial Pitch + 3-Frame Preview Strip */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-soft text-on-primary-soft text-label-sm font-semibold uppercase tracking-wider">
                <span className="material-symbols-outlined text-[15px] filled text-primary">
                  auto_awesome
                </span>
                <span>Daylight Film &amp; Audio Suite</span>
              </div>

              <div className="space-y-3">
                <h1 className="font-display text-display-lg-mobile sm:text-display-lg font-bold text-on-surface tracking-tight">
                  Direct shots, animate scenes, and score every cut in one calm studio.
                </h1>
                <p className="text-body-lg text-on-surface-variant max-w-2xl">
                  Generate cohesive stills with FLUX &amp; HiDream, animate anchored shots into 60fps
                  HDR10 scenes, design voiceover, foley &amp; music takes, and assemble master exports
                  with transparent GPU compute accounting.
                </p>
              </div>

              {/* 3-Frame Live Studio Preview Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
                {[
                  {
                    label: 'Image · Shot',
                    title: 'Hero Sneaker on Wet Asphalt',
                    meta: 'FLUX.2 · 2048×1152',
                    img: MEDIA.sneakerHero,
                    target: 'image' as const,
                  },
                  {
                    label: 'Video · Scene',
                    title: 'Golden Hour Rooftop Runner',
                    meta: 'Wan2.2 · 30fps HDR10',
                    img: MEDIA.rooftopRunner,
                    target: 'video' as const,
                  },
                  {
                    label: 'Timeline · Cut',
                    title: 'Slow-Mo Puddle Splash',
                    meta: '4 Tracks · -14 LUFS',
                    img: MEDIA.puddleSlowmo,
                    target: 'timeline' as const,
                  },
                ].map((frame) => (
                  <button
                    key={frame.title}
                    type="button"
                    onClick={() => {
                      enterStudioDemo('approved');
                      setScreen(frame.target);
                    }}
                    className="group text-left rounded-lg overflow-hidden bg-surface-container-lowest border border-outline-variant/80 shadow-card hover:border-primary transition-all cursor-pointer"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-surface-container">
                      <MediaImage
                        src={frame.img}
                        alt={frame.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-sm bg-inverse-surface/80 text-inverse-on-surface text-[11px] font-medium backdrop-blur-xs">
                        {frame.label}
                      </span>
                    </div>
                    <div className="p-2.5">
                      <div className="text-label-lg font-semibold text-on-surface truncate">
                        {frame.title}
                      </div>
                      <div className="text-mono-sm font-mono text-outline mt-0.5">{frame.meta}</div>
                    </div>
                  </button>
                ))}
              </div>

              {/* Trust / Compute Transparency Strip */}
              <div className="grid grid-cols-3 gap-3 pt-2">
                {[
                  { val: 'Free Exports', sub: 'Final renders never use compute' },
                  { val: 'L4 → B300', sub: 'Exact GPU tier multipliers' },
                  { val: '48kHz WAV', sub: 'Voice, SFX & Music stems' },
                ].map((m) => (
                  <div
                    key={m.val}
                    className="p-3 rounded-lg bg-surface-container-low border border-outline-variant/70"
                  >
                    <div className="font-mono text-title-md font-semibold text-primary tabular-nums">
                      {m.val}
                    </div>
                    <div className="text-body-md text-on-surface-variant mt-0.5">{m.sub}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Sign In / Sign Up Auth Card */}
            <div className="lg:col-span-5">
              <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-card p-6 sm:p-7 space-y-5">
                <div className="flex p-1 rounded-lg bg-surface-container-low border border-outline-variant/70">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('signin');
                      setFormError(null);
                    }}
                    className={`flex-1 py-2 rounded-md text-label-lg font-semibold transition-colors cursor-pointer ${
                      authTab === 'signin'
                        ? 'bg-surface-container-lowest text-on-surface shadow-subtle'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('signup');
                      setFormError(null);
                    }}
                    className={`flex-1 py-2 rounded-md text-label-lg font-semibold transition-colors cursor-pointer ${
                      authTab === 'signup'
                        ? 'bg-surface-container-lowest text-on-surface shadow-subtle'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    Sign Up
                  </button>
                </div>

                <div className="space-y-1">
                  <h2 className="font-display text-headline-md font-bold text-on-surface">
                    {authTab === 'signin' ? 'Welcome back to the suite' : 'Request studio access'}
                  </h2>
                  <p className="text-body-md text-on-surface-variant">
                    {authTab === 'signin'
                      ? 'Sign in with Google to sync projects, jobs, and compute balance.'
                      : 'Sign up with an invite code for instant approval, or join the review queue.'}
                  </p>
                </div>

                {/* Primary Google OAuth Button */}
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  className="w-full h-11 px-4 rounded-md bg-surface-container-lowest border border-outline-variant hover:border-primary hover:bg-surface-container-low flex items-center justify-center gap-2.5 text-label-lg font-semibold text-on-surface transition-colors shadow-subtle cursor-pointer"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>

                <div className="relative flex items-center">
                  <div className="flex-1 border-t border-outline-variant/80" />
                  <span className="px-3 text-label-sm font-medium uppercase tracking-wider text-outline">
                    or studio session
                  </span>
                  <div className="flex-1 border-t border-outline-variant/80" />
                </div>

                <form onSubmit={handleSubmit} className="space-y-3.5">
                  {authTab === 'signup' && (
                    <div className="space-y-1">
                      <label className="block text-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                        Creator Name
                      </label>
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Maya Lin"
                        className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface focus:outline-none focus:border-primary focus:bg-surface-container-lowest"
                      />
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="block text-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                      Work Email
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface focus:outline-none focus:border-primary focus:bg-surface-container-lowest"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="block text-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                        Password
                      </label>
                      {authTab === 'signin' && (
                        <button
                          type="button"
                          onClick={() => showToast('Password reset link sent to your studio email')}
                          className="text-label-sm font-medium text-primary hover:underline cursor-pointer"
                        >
                          Forgot?
                        </button>
                      )}
                    </div>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface focus:outline-none focus:border-primary focus:bg-surface-container-lowest"
                    />
                  </div>

                  {authTab === 'signup' && (
                    <div className="space-y-1">
                      <label className="block text-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                        Invite Code <span className="text-outline font-normal">(optional · e.g. STUDIO-7F3K)</span>
                      </label>
                      <input
                        type="text"
                        value={inviteCode}
                        onChange={(e) => setInviteCode(e.target.value)}
                        placeholder="Leave blank to preview Invite Gate"
                        className="w-full h-10 px-3 rounded-md bg-surface-container-low border border-outline-variant font-mono text-body-md text-on-surface uppercase placeholder:normal-case focus:outline-none focus:border-primary focus:bg-surface-container-lowest"
                      />
                    </div>
                  )}

                  {formError && (
                    <div className="p-2.5 rounded-md bg-error-container text-on-error-container text-body-md">
                      {formError}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full h-11 rounded-md bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container transition-colors shadow-subtle cursor-pointer"
                  >
                    {authTab === 'signin' ? 'Enter Studio Workspace' : 'Create Studio Account'}
                  </button>
                </form>

                <div className="pt-1 flex items-center justify-between text-body-md text-on-surface-variant border-t border-outline-variant/60">
                  <span>Need invite approval?</span>
                  <button
                    type="button"
                    onClick={() => enterStudioDemo('pending')}
                    className="text-primary font-semibold hover:underline cursor-pointer"
                  >
                    Open Invite Gate →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4 Capabilities Cards */}
        <section id="capabilities" className="border-t border-outline-variant/70 bg-surface-container-low/60 py-12 px-6">
          <div className="max-w-7xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <div className="text-label-sm font-semibold uppercase tracking-wider text-primary">
                  Unified Production Pipeline
                </div>
                <h2 className="font-display text-headline-lg font-bold text-on-surface mt-1">
                  Every craft discipline in one workspace
                </h2>
              </div>
              <p className="text-body-md text-on-surface-variant max-w-md">
                Move seamlessly from visual exploration to anchored motion, studio-grade audio
                takes, and final multi-track assembly.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  icon: 'photo_camera',
                  title: 'AI Image Shots',
                  desc: 'Generate 4 cohesive studio variations with FLUX.2, HiDream-I1, or Qwen-Image. Lock seeds, upscale 4×, or hand off directly to Video.',
                  target: 'image' as const,
                },
                {
                  icon: 'movie',
                  title: 'AI Video Scenes',
                  desc: 'Anchor any hero shot as a start frame with Wan2.2, LTX-2.5, or LongCat-Video. Dial camera motion, HDR10, and exact compute-sec math.',
                  target: 'video' as const,
                },
                {
                  icon: 'graphic_eq',
                  title: 'Voice, SFX & Music',
                  desc: 'Synthesize commercial voiceovers with Gemini TTS, bespoke asphalt foley, and 118 BPM music beds normalized to -14 LUFS.',
                  target: 'audio' as const,
                },
                {
                  icon: 'view_timeline',
                  title: 'Multi-Track Timeline',
                  desc: 'Cut V1 visual scenes, A1 voice/SFX, A2 music beds, and T1 auto-captions with zero-cost CPU master rendering.',
                  target: 'timeline' as const,
                },
              ].map((card) => (
                <button
                  key={card.title}
                  type="button"
                  onClick={() => {
                    enterStudioDemo('approved');
                    setScreen(card.target);
                  }}
                  className="text-left p-5 rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-subtle hover:border-primary hover:shadow-card transition-all space-y-3 cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-lg bg-primary-soft text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-[22px]">{card.icon}</span>
                  </div>
                  <h3 className="font-display text-title-lg font-bold text-on-surface">
                    {card.title}
                  </h3>
                  <p className="text-body-md text-on-surface-variant leading-relaxed">
                    {card.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
