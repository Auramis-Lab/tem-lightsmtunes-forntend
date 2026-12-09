# Lights & Tunes — UX & Design System Specification

**Application:** Lights & Tunes (AI Film & Audio Studio)  
**Platform:** Responsive Web Application (React + TypeScript + Tailwind CSS v4 + Express + Firebase Auth & Firestore + Gemini AI)  
**Document Scope:** Design concepts & visual language, design tokens & themes, reusable UX patterns, complete screen-by-screen control inventory (all 14 screens + global modals), and full end-to-end user action manual.

---

## 1. Core Design Concepts & UX Philosophy

### 1.1 Calm Daylight Production Suite
Lights & Tunes breaks away from cluttered, neon-saturated AI tools by treating generative filmmaking as a calm, tactile post-production craft. The default **Daylight Studio** palette uses crisp cool-neutral surfaces (`#F6FAFA`) paired with deep studio teal (`#00666C`) primary actions, muted slate-indigo (`#575C82`) for secondary audio/metadata badges, and warm amber (`#7B5500`) for active render indicators and caption layers. High-contrast imagery and video stages are framed on dark monitor backdrops (`#2C3132`) so visual work remains the chromatic focal point.

### 1.2 Unified Asset Vocabulary (Shots → Scenes → Takes → Cut)
Every workflow uses a consistent, filmmaker-native taxonomy rather than generic "files" or "prompts":
- **Shot (`Image · Shot`)**: Still visual frame generated via AI (optionally guided by attached reference images or prompt documents) or uploaded as a plate.
- **Scene (`Video · Scene`)**: Animated motion sequence generated in **Image-to-Video** mode (anchored to a **Start Image** and optional **End Image**) or **Text-to-Video** mode.
- **Take (`Audio · Take`)**: Voiceover narration, foley/SFX burst, or stereo music bed normalized to `-14 LUFS`.
- **Cut (`Timeline · Cut`)**: Multi-track assembly combining `T1` (Text/Captions), `V1` (Visual Shots/Scenes), `A1` (Voice/SFX), and `A2` (Music Bed), finished via free CPU master export.
- **Upfront Naming & Inline Renaming**: Every Shot, Scene, and Take can be named before generation (optional name field) and renamed later anywhere via the shared inline pencil control (`InlineRename`), syncing immediately across studios, Project Space, Dashboard, Timeline clips, and Cloud Firestore.

### 1.3 Transparent Compute Accounting
Rather than opaque token credits, AI generation costs are expressed in real **compute-seconds** calibrated against a standard `L40S ×1` GPU baseline:
- **Formula Transparency**: Every generation panel displays `Est. active seconds × GPU tier multiplier = compute-sec` before dispatch.
- **Immutable Ledger**: Every settled job deducts from the creator's live balance (`HH:MM:SS` tabular clock) and writes a permanent ledger row.
- **Free Exports**: Final video rendering, caption burn-in, and separate WAV stem exports are **Always Free** (never deduct AI compute).

### 1.4 Progressive Workspace Focus
- **Persistent Shell** (`StudioShell`): Used across Dashboard, AI Studios, Jobs Queue, Compute Usage, Creator Profile, Settings, and Admin Console for instant cross-navigation.
- **Contextual Full-Bleed Modes**: **Timeline Editor** and **Export & Render Settings** drop the left rail to maximize horizontal track space and mastering focus, replacing it with a contextual top bar (`← Dashboard` or `← Back to Timeline`).
- **Pre-Auth & Gate Flows**: **Home (Landing / Sign In / Sign Up)** and **Pending Approval / Invite Gate** use minimal distraction-free headers.

---

## 2. Design System Tokens & Themes

### 2.1 Multi-Theme Surface System
Users can switch between three complete studio themes in **Settings → Studio Appearance** (persisted to Firestore):

| Token | Daylight Studio (Default) | Cinematic Obsidian (`.theme-obsidian`) | Warm Atelier (`.theme-atelier`) |
| :--- | :--- | :--- | :--- |
| `surface` / `background` | `#F6FAFA` | `#0F1415` | `#FBF6F0` |
| `surface-container-lowest` | `#FFFFFF` | `#161C1E` | `#FFFFFF` |
| `surface-container-low` | `#F0F4F4` | `#1B2224` | `#F6EFE7` |
| `surface-container` | `#EAEFEF` | `#20282A` | `#EFE7DD` |
| `surface-container-high` | `#E4E9E9` | `#263033` | `#E8DFD4` |
| `on-surface` | `#171C1D` | `#E8EFEF` | `#231D19` |
| `on-surface-variant` | `#3D494A` | `#A8B6B7` | `#594D44` |
| `primary` | `#00666C` | `#4DD8E0` | `#8C4A19` |
| `primary-container` | `#008189` | `#00585D` | `#A85C24` |
| `primary-soft` | `#C4FBFF` | `#103A3D` | `#F9DEC7` |
| `secondary` | `#575C82` | `#B1B7E8` | `#685B52` |
| `tertiary` | `#7B5500` | `#F2BC57` | `#7B5500` |
| `error` | `#BA1A1A` | `#FFB4AB` | `#BA1A1A` |
| `outline-variant` | `#BCC9CA` | `#344043` | `#D5C6B8` |

### 2.2 Typography Scale
- **Display & Headings (`Quicksand`, 600–700)**: Friendly, geometric warmth for brand marks, page headings, and section titles.
  - `display-lg` (`36px / 42px`), `display-lg-mobile` (`28px / 34px`), `headline-lg` (`24px / 30px`), `headline-md` (`20px / 26px`), `title-lg` (`16px / 22px`), `title-md` (`14px / 20px`).
- **UI Body & Labels (`Geist`, 400–700)**: High-legibility technical sans for controls, forms, and descriptions.
  - `body-lg` (`15px / 22px`), `body-md` (`13px / 18px`), `label-lg` (`13px / 18px`), `label-sm` (`11px / 14px`, uppercase tracking).
- **Technical Readouts (`Geist Mono`, 500 + `tabular-nums`)**: Used for timecodes (`00:05.0`), compute clocks (`02:44:27`), seeds, resolutions, LUFS loudness, and GPU tier multipliers (`A100 ×2`).
- **Iconography**: Google **Material Symbols Outlined** (`20px` base, filled state for active navigation and playback toggles).

### 2.3 Elevation, Radius & Layout Patterns
- **Border Radii**: `sm` (`6px` badges/pills), `md` (`10px` buttons/inputs/cards), `lg` (`14px` panels), `xl` (`18px` hero cards & modals), `full` (`9999px` status badges & transport play buttons).
- **Shadows**: Hairline `1px` `outline-variant` borders carry primary structural separation; `shadow-subtle` for buttons/widgets, `shadow-card` for workspace containers, `shadow-modal` for overlays and toast notifications.
- **Persistent Navigation Shell (`StudioShell`)**:
  - **Left Rail (`240px` desktop, slide-over drawer `< 1024px`)**:
    1. Brand mark (`Lights & Tunes` → navigates to Dashboard).
    2. **Studio** group: `Dashboard`, `Project Space`, `Create · Shots`, `Create · Scenes`, `Create · Audio`, `Timeline Editor`.
    3. **Workspace** group: `Jobs Queue` (with live active-job counter badge), `Compute Usage`, `Export & Render`, `Settings`, `Admin Console`.
    4. **Quick Generate** 3-column shortcut grid: `Shot`, `Scene`, `Take`.
    5. **Footer**: Clickable **Compute Left** progress card (`HH:MM:SS` + % bar → Compute Usage) and clickable **User Profile footer card** (Avatar/Initials, Display Name, `@handle`, right chevron → Creator Profile).
  - **Sticky Top Header (`64px`)**:
    - Global search input (or contextual page title), conditional live `N generating` pulse pill (→ Jobs Queue), clickable compute clock pill (→ Compute Usage), and screen-specific primary action buttons.
- **Feedback Pattern**: Non-blocking bottom-right inverse toast banner (`3.2s` auto-dismiss) confirms every creation, save, rename, handoff, or admin action without browser alerts.
- **Shared Production Chrome**:
  - **Choose Project / Start New Project Modal (`ProjectPickerModal`)**: Mounted globally; opens when launching a creation tool from the Dashboard (or clicking `+ New` in any AI Studio header) so creators pick an existing project or start a brand-new production (`Commercials`, `Music Videos`, `Social Reels`, `Product Shots`, or `Game Video`).
  - **Studio Destination Switcher (`DestinationPicker`)**: Embedded in the stage header of Image, Video, and Audio Studios (`Project:` dropdown + `+ New` button) to switch active projects or start a new one without leaving the tool.
  - **Inline Rename (`InlineRename`)**: Pencil-triggered inline edit control (`Enter` to save, `Esc` to cancel) used across Dashboard Recent Creations, Project Space, all three AI Studios, and the Timeline Media Bin.

---

## 3. Screen-by-Screen Architecture & Complete Control Inventory

### Screen 1: Home — Landing & Sign In / Sign Up (`LandingAuthScreen`)
**Purpose:** Public front door that introduces the Lights & Tunes pipeline, previews real creative outputs, and authenticates via Google OAuth or enters the Studio Dashboard / Invite Gate.
- **Top Header**:
  - `Brand Mark`: Visual identity anchor.
  - `Capabilities` link: Smooth-scrolls to the 4-card Capabilities grid.
  - `Studio Dashboard` button: Enters approved Studio Preview at the Dashboard.
  - `Invite Gate` button: Navigates directly to the Pending Approval / Invite Gate screen.
  - `Preview Studio` button: Enters approved Studio Preview.
  - `Sign in` primary button: Triggers Firebase Google Sign-In popup.
- **Hero Left Column**:
  - **3-Frame Live Studio Preview Strip** (`Image · Shot`, `Video · Scene`, `Timeline · Cut`): Clickable showcase cards that enter the studio and jump straight into the corresponding workspace.
  - **Trust & Compute Transparency Strip**: 3 metric cards (`Free Exports`, `L4 → B300`, `48kHz WAV`).
- **Hero Right Column (Auth Card)**:
  - `Sign In` / `Sign Up` segmented tabs: Toggles between sign-in and account request fields.
  - `Continue with Google` button: Authenticates via Firebase `signInWithPopup` and loads/seeds the user's Firestore workspace.
  - `Creator Name` input (`Sign Up` tab only): Optional display name.
  - `Work Email` input: Required email field.
  - `Password` input + `Forgot?` button (`Sign In` tab only; triggers reset toast).
  - `Invite Code` input (`Sign Up` tab only): Optional invite code; if valid (`STUDIO-7F3K`, `REEL-2026-VIP`), redeems and unlocks Dashboard; if blank, routes to Pending Approval gate.
  - Primary submit button (`Enter Studio Workspace` / `Create Studio Account`).
  - `Open Invite Gate →` link: Opens the Pending Approval screen.
- **Capabilities Section (4-Column Grid)**:
  - 4 clickable discipline cards (`AI Image Shots`, `AI Video Scenes`, `Voice, SFX & Music`, `Multi-Track Timeline`) that launch directly into each tool.

---

### Screen 2: Pending Approval & Invite Gate (`PendingApprovalScreen`)
**Purpose:** Gate unapproved accounts while letting creators redeem a studio invite code for instant approval and starter compute hours.
- **Minimal Header**:
  - `Brand Mark` button: Returns to Landing.
  - `Sign Out` button: Ends session and returns to Landing.
- **Centered Gate Card**:
  - **Account Status Box**: Displays current status (`Pending Review`) and starter compute note.
  - `Redeem Studio Invite Code` input: Uppercase monospace code input.
  - `Redeem Code` submit button: Validates code, decrements remaining uses, credits compute hours to the ledger, and opens the Dashboard.
  - **Active Studio Code Hint Chips** (`STUDIO-7F3K`, `REEL-2026-VIP`): One-click fill buttons to populate the invite input.
  - Inline error/success banner.
  - `← Back to Sign In` link & `Preview Approved Studio →` shortcut button.

---

### Screen 3: Creator Space Dashboard (`HomeDashboardScreen`)
**Purpose:** Creation-first studio command center for launching any AI tool in one click, monitoring live renders, browsing recent creations across all projects, and opening dedicated project workspaces.
- **Top Header Controls**:
  - Global Search input: Filters both Recent Creations and the All Projects grid in real time.
  - `Timeline` button: Opens Timeline Editor.
  - `New Project` primary button: Opens the Quick Create Project modal.
- **1. Creator Greeting & Creation Launchpad**:
  - Personalized greeting (`Welcome back, [First Name]`) with clickable summary pills: `N Projects` (scrolls to All Projects), `N Shots · N Scenes · N Takes` (scrolls to Recent Creations), and `compute left` (opens Compute Usage).
  - **4-Column Launchpad Cards**: `Generate Shot` (→ Image Studio), `Animate Scene` (→ Video Studio), `Voice, SFX & Music` (→ Audio Studio), and `Multi-Track Cut` (→ Timeline Editor). Clicking any card from the Dashboard opens the **Choose Project** popup modal so the creator explicitly selects an existing project or switches to **Start New Project** to create a brand-new production right away.
- **2. Studio Pulse (7 / 5 Split)**:
  - **Left (7 cols) — Jump Back In**: Top 3 recently edited projects as quick-resume rows with `Open Space` (→ Project Space) and `Timeline` buttons.
  - **Right (5 cols) — Live Activity**: Real-time render/generation feed with live progress bars, GPU tier badges, inline `Open` / `Retry` buttons, and `All jobs →` link.
- **3. Recent Creations Across All Projects**:
  - Cross-project asset strip with `All / Shots / Scenes / Takes` tabs, inline rename pencil on every Shot/Scene/Take, project attribution label, `Open`, and `+ Timeline` actions.
- **4. All Projects Grid**:
  - Category filter chips (`All Projects`, `Commercials`, `Music Videos`, `Social Reels`, `Product Shots`, `Game Video`). Clicking any project opens its dedicated **Project Space**.
- **Choose Project / New Project Popup (`ProjectPickerModal`)**:
  - Two-tab modal (**Existing Projects** and **Start New Project**) triggered from Dashboard creation shortcuts or the `+ New` button in any AI Studio header. Brand-new projects open with a clean empty stage ready for the first Shot, Scene, or Audio Take.

---

### Screen 3B: Project Space (`ProjectWorkspaceScreen`)
**Purpose:** Dedicated single-project workspace for inspecting, uploading, renaming, and managing one production's Shots, Scenes, and Takes without crowding the main Dashboard.
- **Header & Breadcrumb Controls**:
  - Project Switcher dropdown, `Open Timeline` primary CTA, `← Dashboard / [Project Name]` breadcrumb, and `Export Cut` button.
- **Single-Project Focus Banner**:
  - Project thumbnail, category badge, specs (`aspectRatio · fps · duration`), asset counts, and quick action buttons (`Create Shot`, `Animate Scene`, `Score Audio`, `Upload`) that jump straight into each AI Studio scoped to that project.
- **Project Asset Library**:
  - Filter tabs with counts (`All Assets`, `Shots`, `Scenes`, `Takes`), clean empty state for brand-new projects, and responsive 3-column asset cards with inline renaming (`InlineRename`), `Open in Studio`, and `+ Timeline` actions. Every AI Studio also provides an optional **Shot Name / Scene Name / Take Name** input upfront plus inline rename on every generated item.

---

### Screen 4: AI Image Generation Studio (`AIImageStudioScreen`)
**Purpose:** Generate cohesive 4-variation visual Shots (with optional reference images and prompt document attachments), upload local plates, apply inpainting edits, run 4× upscales, and hand off shots to Video or Timeline.
- **Header Controls**:
  - **Modality Switcher**: `Image · Shot` (active), `Video · Scene`, `Audio · Take`.
  - `Timeline` button.
- **Left Control Panel**:
  - `Create Shot` / `Upload Plate` segmented toggle.
  - **Upload Plate Mode**: Optional `Shot Name` input + `Choose Image File` button opening a native image picker that saves the plate into the active project.
  - **Create Shot Mode**:
    - `Shot Name` optional upfront naming input (defaults to sequential `Shot 01 · [Style]` if blank).
    - **AI Image Model Radio Cards**: `FLUX.2-klein-4B` (`L4 ×0.5`), `HiDream-I1-Full` (`L40S ×1`), `Qwen-Image` (`L40S ×1`).
    - `Shot Prompt` composer box:
      - `Enhance` button (calls `POST /api/ai/enhance-prompt` using Gemini).
      - Bottom-left **`+`** attachment icon button opening an anchored popover menu with three actions:
        1. **Attach Reference Image** (PNG, JPG, or WebP from device, up to 4 per prompt).
        2. **Attach Prompt Document** (TXT, MD, JSON, CSV, PDF, or DOCX attached cleanly as a removable `Prompt Doc` chip without inserting or overwriting text in the Shot Prompt box).
        3. **Pick Project Shot** (opens a modal to attach an existing shot from the active project as a visual reference).
      - Removable thumbnail/document attachment chips inside the top of the prompt composer and a `Clear` action when attachments are present.
    - `Exclude from Shot` negative prompt input.
    - **Visual Style Multi-Select Chips**: `Commercial Macro`, `35mm Film`, `Editorial Clean`, `Golden Hour`, `Studio Key`, `Wet Asphalt`.
    - **Aspect Ratio Buttons**: `16:9`, `9:16`, `1:1`, `4:3` (dynamically updates output pixel resolution readout).
    - `Seed` text input + Dice randomize button.
    - Live compute estimate readout (`activeSec × tier = total sec`).
    - `Generate Shot (4 Variations)` primary CTA.
- **Right Live Preview Stage**:
  - Stage top bar with inline rename (`InlineRename`) on the active shot title + `DestinationPicker` (`Project:` dropdown & `+ New` button).
  - High-res shot preview canvas with specs badge (or clean empty stage state for brand-new projects).
  - **Inpaint Drawer** (toggled by `Inpaint / Edit`): Masked edit prompt input + `Apply Inpaint` button.
  - **Stage Action Toolbar**: `Inpaint / Edit`, `Animate to Scene` (sets shot as Video Start Image & navigates to Video Studio), `Upscale 4×` (dispatches a `B300 ×6` upscale job), and `Send to Timeline`.
- **Project Shots Filmstrip**:
  - 4-column thumbnail grid strictly scoped to the active project; clicking any shot loads it onto the Preview Stage, and each card supports inline renaming via pencil icon.
- **Pick Reference Shot Modal**:
  - Grid of existing shots in the active project for attaching a visual reference via the Shot Prompt `+` menu.

---

### Screen 5: AI Video Generation Studio (`AIVideoStudioScreen`)
**Purpose:** Animate Start/End image frames (`Image-to-Video`) or pure text prompts (`Text-to-Video`) into HDR10 cinematic motion Scenes with real-time compute-second pricing math.
- **Header Controls**: Modality Switcher (`Video · Scene` active) + `Timeline` button.
- **Left Control Panel**:
  - `Image-to-Video` / `Text-to-Video` mode toggle.
  - `Scene Name` optional upfront naming input.
  - **Start & End Image Upload Slots** (`Image-to-Video` mode): Side-by-side **Start Image** and optional **End Image** keyframe cards, each supporting direct device upload (`Upload`, automatically saved to project shots), picking an existing project shot (`Shots`), instant thumbnail preview, and quick clear (`×`) controls.
  - **AI Video Model Selector**: `Wan2.2` (`A100 ×2`), `LTX-2.5` (`L40S ×1`), `LongCat-Video` (`B300 ×6`).
  - `Motion & Scene Direction` textarea.
  - **Camera Motion Single-Select Chips**: `Low Tracking Dolly`, `180° Orbital Push`, `Slow Macro Pan`, `Handheld Sprint`, `Crane Reveal`, `Locked Tripod`.
  - **Frame Rate Row** (full-width 3-column grid): `24fps`, `30fps`, `60fps`.
  - **Resolution Row** (full-width 4-column grid, `whitespace-nowrap`): `720p`, `1080p`, `2K`, `4K` with an inline model hint for hardware-gated tiers (`4K` requires `LongCat-Video`, `2K` locked on `LTX-2.5`).
  - `HDR10 10-bit Master` switch toggle.
  - `Scene Duration` slider (`2s`–`10s`).
  - Live formula bar (`Est. activeSec × tier = compute-sec`) + `Generate Scene` primary CTA.
- **Right Video Player Stage**:
  - Stage top bar with inline rename (`InlineRename`) on the active scene + `DestinationPicker` (`Project:` switcher & `+ New` button).
  - Cinematic preview viewport with animated playback motion, centered Play/Pause button, bottom transport bar (Play/Pause, live timecode, interactive scrubber slider, total duration), or clean empty stage state for brand-new projects.
  - **Stage Action Toolbar**: `Extend +4s` (queues continuation scene), `Generate Foley Take` (navigates to Audio Studio), `Send to Timeline` (adds clip & opens Timeline).
- **Generated Scenes Filmstrip**: 4-column scene cards strictly scoped to the active project with duration pills and inline rename pencils; clicking loads a scene into the monitor.
- **Select Start / End Frame Modal**: 2-column grid of all project shots to assign either the **Start Image** or **End Image** slot, plus an `"Upload from device instead"` shortcut.

---

### Screen 6: AI Audio, SFX & Music Studio (`AIAudioStudioScreen`)
**Purpose:** Produce narration voiceovers (with real Gemini TTS synthesis), custom voice clones, acoustic SFX/foley, and stereo music beds with live waveform playback.
- **Header Controls**: Modality Switcher (`Audio · Take` active) + `Timeline` button.
- **Left Control Panel**:
  - **Sub-Mode Switcher**: `Voice & Clone`, `SFX & Foley`, `Music Bed`.
  - `Take Name` optional upfront naming input.
  - **Voice Profile Section** (`Voice & Clone` only): Voice dropdown (`Maya Narrator`, `Studio Announcer`, plus user-cloned voices) + `Clone Voice` button (opens Clone Custom Studio Voice modal).
  - **Audio Engine Readout**: Dynamically reflects active model & tier (`Qwen3-TTS` `L4 ×0.5`, `Stable Audio 3.0` `L40S ×1`, `ACE-Step 1.5` `L40S ×1`).
  - `Narration Script` / `Sound & Acoustic Prompt` textarea + `Import WAV` file picker button.
  - **Delivery & Tone Chips**: Context-specific tone presets per sub-mode.
  - Mastering spec badges (`48 kHz · 24-bit`, `-14.0 LUFS`).
  - `Generate [Mode] Take` primary CTA (calls `POST /api/ai/tts` in Voice mode for playable WAV audio; falls back cleanly to Web Audio synth).
- **Right Interactive Waveform Stage**:
  - Stage top bar with inline rename (`InlineRename`) on the active take + `DestinationPicker` (`Project:` switcher & `+ New` button).
  - 48-bar clickable waveform visualizer with animated playhead cursor (or clean empty stage state for brand-new projects).
  - Transport bar: `Play / Pause` button (plays WAV or Web Audio synth), `Restart` button, live timecode (`00:00.0 / duration`), peak & stereo readouts.
  - Quoted script/prompt reference box.
  - **Action Toolbar**: `Normalize -14 LUFS`, `Download WAV`, `Send to Timeline`.
- **Project Audio Takes Strip**: 2-column list of active-project takes with icon badges (`mic`, `waves`, `music_note`) and inline rename pencils; clicking loads a take into the waveform player.
- **Clone Custom Studio Voice Modal**: `Voice Profile Name` input, reference verification note, `Cancel`, and `Save Voice Profile`.

---

### Screen 7: Multi-Track Timeline Editor (`TimelineEditorScreen`)
**Purpose:** CapCut-style non-linear editor for sequencing visual cuts, voice/SFX, music beds, color grades, and AI-timed captions.
- **Contextual Top Bar**:
  - `← Dashboard` back button, active project name & sequence specs.
  - `Undo`, `Redo`, and `Split` (splits selected clip at playhead) buttons.
  - `1080p · fps` badge and `Export Cut` primary CTA (→ Export Settings).
- **Upper 3-Pane Workspace**:
  - **Left Pane — Media Bin**: `Upload` file button, filter tabs (`All`, `Shots`, `Scenes`, `Takes`), scrollable media list with inline rename (`InlineRename`) and `+` add-to-timeline buttons.
  - **Center Pane — Program Monitor**: Real-time visual preview rendering the active `V1` clip with live CSS `Scale`, `Opacity`, `Rotation`, and `Color LUT` transforms, plus burned-in `T1` caption overlay. Transport bar with live timecode, `Skip Start`, `Play / Pause`, and `Skip End`.
  - **Right Pane — Clip Inspector**: Selected clip summary, `Delete` trash icon, tabs (`Transform`, `Speed`, `Audio`):
    - *Text clips (`T1`)*: `Caption Copy` live text input.
    - *Transform tab*: `Scale` slider (`50%–160%`), `Opacity` slider (`10%–100%`), `Rotation` slider (`-15°` to `+15°`), `Color LUT Grade` dropdown (`Neutral Studio`, `Kodak 2383 Warm`, `Teal & Amber`, `Monochrome Noir`).
    - *Speed tab*: `Playback Speed` slider (`0.25×`–`2.00×`).
    - *Audio tab*: `Clip Gain` slider (`0%–150%`).
- **Lower Multi-Track Timeline**:
  - **Toolbar**: `Select` tool, `Razor` tool (clicking any clip splits it at playhead), `Add Text` button (adds new `T1` callout), `Auto Captions` button (calls `POST /api/ai/captions` using Gemini to generate synchronized `T1` caption clips), `Snap On/Off` toggle, and horizontal `Zoom` slider (`0.8×–1.8×`).
  - **Clickable Timecode Ruler (`00:00`–`00:14`)**: Scrubs the vertical playhead across all tracks.
  - **4 Horizontal Tracks**: `T1 · Text`, `V1 · Visual`, `A1 · Voice/SFX`, `A2 · Music` with clickable, selectable clips.

---

### Screen 8: Export & Render Settings (`ExportSettingsScreen`)
**Purpose:** Configure mastering format, delivery presets, burned-in captions, and isolated audio stems, then execute a free CPU master export.
- **Contextual Task Header**: `← Back to Timeline`, page title, `Cancel`, and `Start Render` primary CTA.
- **Left Column (Master Preview & Output Summary)**:
  - Live preview monitor with toggleable burned-in caption preview.
  - **Output Specifications Table**: `Format / Codec`, `Resolution`, `Frame Rate`, `Audio Master`, `Estimated File Size`, and **`Export Cost: Free (No compute used)`**.
  - **Render Progress Card**: Live percentage bar (`0% → 100%`), status message, and `Download Package` button upon completion.
- **Right Column (Presets & Mastering Controls)**:
  - **4 Delivery Preset Cards**: `YouTube / Web`, `TikTok / Reels`, `Instagram Feed`, `ProRes Master` (clicking auto-configures codec, resolution, and fps).
  - Manual dropdown overrides: `Format & Codec`, `Resolution`, `Frame Rate`.
  - Checkboxes: `Burn in Auto Captions (Track T1)` and `Export Separate Audio Stems (WAV 48kHz)`.
  - Plain-language free export guarantee banner.

---

### Screen 9: Jobs Queue (`JobsQueueScreen`)
**Purpose:** Monitor asynchronous GPU inference and export jobs, inspect worker logs and settlement math, retry failed jobs, or cancel active ones.
- **Header Controls**: Global Search input + `Compute Ledger` button.
- **Filter Tabs**: `All jobs`, `Active`, `Failed` with live counts.
- **5-Column Jobs Table**:
  - `Task`: Thumbnail/audio icon, title, job ID, AI model.
  - `Worker / Active`: GPU tier badge (`A100 ×2`, `L40S ×1`, `B300 ×6`, `L4 ×0.5`, `CPU ×0`) and active → charged seconds.
  - `Status`: Color-coded status pill (`generating`, `queued`, `completed`, `failed`, `cancelled`) + elapsed time.
  - `Details`: Specs summary + live progress bar.
  - `Action`: Contextual `Open shot/scene/take/export` (completed), `Retry` (failed), and `View activity` (opens modal).
- **Job Activity & GPU Math Modal**:
  - Settlement formula card (`activeSeconds × multiplier = chargedSeconds`).
  - Chronological Worker Activity Log timeline with colored state dots.
  - `Cancel Queued Job` destructive button (when queued/generating) and `Close` button.

---

### Screen 10: Compute Usage & Ledger (`ComputeUsageScreen`)
**Purpose:** Provide complete visibility into remaining compute balance, lifetime usage, free export policy, and immutable transaction history.
- **Header Controls**: `Request Grant` primary button (opens Request Compute Grant modal).
- **3 Summary Metric Cards**:
  1. `Compute Left`: Live `HH:MM:SS` balance (`L40S 1×` equivalent).
  2. `Settled Usage`: Lifetime GPU compute hours & minutes consumed.
  3. `Video Exports`: **`Always Free`** — *"Final renders, captions & audio stems don't use your AI compute"*.
- **GPU Tier Multiplier Filter Bar**: Filter buttons for `All tiers`, `T4 ×0.25`, `L4 ×0.5`, `L40S ×1`, `A100 ×2`, `H100 ×3`, `B300 ×6`, and `Grant`.
- **4-Column Immutable Compute Ledger Table**: `Activity & Reference`, `Tier`, `Date`, `Compute Delta` (positive grants in teal, negative settlements in neutral mono).
- **Request Compute Grant Modal**: Production context textarea, `Cancel`, and `Submit Request`.

---

### Screen 11: Creator Profile (`CreatorProfileScreen`)
**Purpose:** Present the creator's studio identity, asset statistics, editable portfolio metadata, and quick links into recent productions and featured visual work.
- **Header Controls**: Page title `Creator Profile` + `Account Settings` button.
- **Top Identity Card**:
  - 96px circular avatar (photo or initials fallback).
  - Display Name + `Approved Creator` badge, monospace `@handle`, and `discipline · location`.
  - Inline `Upload Photo` button (native file picker) and conditional `Remove` button.
  - **Flush 4-Column Studio Stats Strip**: `Projects`, `Shots Generated`, `Scenes Animated`, `Audio Takes`.
- **Lower 12-Column Split (5 / 7)**:
  - **Left (5 cols) — Profile Details Form**: `Display Name`, 2-column `Studio Handle` & `Location`, `Primary Discipline`, `Portfolio Website`, `Director Bio`, and `Save Profile` button (persists to Firestore).
  - **Right (7 cols)**:
    - `Recent Productions` card (`View Dashboard →` link + clickable project rows opening directly in Timeline Editor).
    - `Featured Reels & Shots` 2×2 gallery (clicking any card opens it in Image or Video Studio).

---

### Screen 12: Account & Studio Settings (`SettingsScreen`)
**Purpose:** Manage studio preferences, live workspace theme switching, compute guardrails, and cloud authentication sessions.
- **Header Controls**: `Status: Approved` (or `Pending`) live status pill.
- **Profile & Identity Form**:
  - Avatar preview + `Upload Avatar` / conditional `Remove`.
  - `Display Name` input, `Default Export Preset` select, `Compute Confirmation Threshold` select, and `Save Changes` button.
- **Studio Appearance Section**:
  - 3 interactive theme cards with live color swatch previews (`Daylight Studio`, `Cinematic Obsidian`, `Warm Atelier`) that immediately restyle the entire application and persist to Firestore.
- **Security & Sessions Section**:
  - Cloud sync status description.
  - `Connect Google Cloud Sync` button (when in preview mode), `Change Password` button, `Preview Invite Gate` button, and `Sign Out` destructive button.

---

### Screen 13: Admin Console & Compute Management (`AdminConsoleScreen`)
**Purpose:** Administer studio seat approvals, allocate compute grants, mint invite codes, monitor GPU worker pool health, and review the immutable audit log.
- **Header Controls**: `Generate Invite Code` primary button (opens modal).
- **Modal GPU Pools Status Strip**: Live warm/active/standby counts for `L4 ×0.5`, `L40S ×1`, `A100 ×2`, and `B300 ×6`.
- **4 KPI Cards**: `Pending Approvals`, `Approved Creators`, `Active Invite Codes`, `Compute Granted Today`.
- **User Accounts & Compute Grants Table**:
  - Search filter input (`Filter accounts...`) and status filter tabs (`All`, `Pending`, `Approved`, `Suspended`).
  - Per-account row actions: `Approve` (unlocks seat + grants starter compute), `+3h` grant, `+5h` grant, and `Suspend`.
- **Studio Invite Codes Panel**: Lists active/exhausted invite codes with grant hours & remaining uses + `+ New Code` button.
- **Immutable Audit Log Panel**: Live chronological feed recording every approval, suspension, compute grant, and invite code creation.
- **Generate Studio Invite Code Modal**: `Invite Code` input, `Starter Grant (Hours)` number input, `Max Uses` number input, `Cancel`, and `Create Invite`.

---

## 4. End-to-End User Action Guide (How to Use Lights & Tunes)

### 4.1 Signing In & Entering the Studio
1. **Launch on the Landing Screen**: Click **Continue with Google** to sign in with your Google account and enable automatic Cloud Firestore syncing, or click **Enter Studio Workspace** / **Preview Studio** to explore immediately with seeded studio media.
2. **Invite Gate Flow (Optional)**: Switch to the **Sign Up** tab and submit without an invite code (or click **Open Invite Gate →**) to visit the **Pending Approval** screen. Click one of the active hint chips (`STUDIO-7F3K` or `REEL-2026-VIP`) and click **Redeem Code** to unlock your studio seat and receive bonus compute hours in your ledger.

### 4.2 Starting & Managing Projects on the Dashboard
1. **Launch Any Creation Tool**: Click **Generate Shot**, **Animate Scene**, **Voice, SFX & Music**, or **Multi-Track Cut** on the Dashboard Launchpad to open the **Choose Project** popup modal. Select an existing project or switch to **Start New Project** (supporting `Commercials`, `Music Videos`, `Social Reels`, `Product Shots`, and `Game Video`) to open a fresh empty studio canvas.
2. **Browse & Open Project Spaces**: Use **Jump Back In** for recent productions, filter **Recent Creations** across all projects (`All / Shots / Scenes / Takes`), or filter **All Projects** by category (including `Game Video`) and click any project card to enter its dedicated **Project Space**.
3. **Rename Anything Anytime**: Click the pencil icon next to any Shot, Scene, or Take title in Recent Creations, Project Space, any AI Studio, or the Timeline Media Bin to rename it inline.

### 4.3 Creating Visual Shots (AI Image Studio)
1. Launch **Generate Shot** from the Dashboard (choosing or creating a project) or switch to **Image · Shot** in the header (use the `Project:` dropdown or `+ New` button anytime to change destination).
2. Optionally enter a **Shot Name** and select an AI model (`FLUX.2-klein-4B`, `HiDream-I1-Full`, or `Qwen-Image`).
3. Write your **Shot Prompt**—click the **`+`** icon inside the bottom-left of the Shot Prompt box to **Attach Reference Image** (up to 4), **Attach Prompt Document** (displayed cleanly as an attachment chip without inserting text into the Shot Prompt box), or **Pick Project Shot**. Optionally click **Enhance** to enrich lens and lighting details with Gemini.
4. Pick visual style chips, aspect ratio, and seed, review the live compute estimate, and click **Generate Shot (4 Variations)**.
5. Inspect or rename the shot on the stage, try **Inpaint / Edit** or **Upscale 4×**, or click **Animate to Scene** to carry that exact shot directly into the Video Studio as your **Start Image**. *(Alternatively, switch to **Upload Plate** to import an image from your device.)*

### 4.4 Animating Motion Scenes (AI Video Studio)
1. In **Video · Scene**, optionally enter a **Scene Name** and choose **Image-to-Video** or **Text-to-Video**.
2. In **Image-to-Video** mode, attach a **Start Image** and optional **End Image** by uploading directly from your device (`Upload`) or picking an existing project shot (`Shots`).
3. Choose a video model (`Wan2.2`, `LTX-2.5`, or `LongCat-Video`), pick a camera motion chip, frame rate (`24fps`/`30fps`/`60fps`), resolution (`720p`/`1080p`/`2K`/`4K`, with `4K` unlocking on `LongCat-Video`), toggle **HDR10**, and drag the **Scene Duration** slider while watching the real-time compute formula update.
4. Click **Generate Scene**. Preview or rename the scene using the player controls, click **Extend +4s**, jump to **Generate Foley Take**, or click **Send to Timeline**.

### 4.5 Designing Voiceovers, SFX & Music (AI Audio Studio)
1. In **Audio · Take**, choose **Voice & Clone**, **SFX & Foley**, or **Music Bed**, and optionally enter a **Take Name**.
2. For Voiceover, pick a **Voice Profile** (or click **Clone Voice** to register a custom vocal profile), edit the narration script, choose a delivery tone, and click **Generate Voice & Clone Take** to synthesize playable audio via Gemini TTS.
3. Click the **Play** button or click anywhere along the 48-bar waveform to audition the take, rename it inline if desired, and use **Normalize -14 LUFS**, **Download WAV**, or **Send to Timeline** to place it onto track `A1` or `A2`.

### 4.6 Assembling & Finishing in the Timeline Editor
1. Open **Timeline Editor** from the sidebar or any studio toolbar.
2. **Add Media**: Click `+` on any Shot, Scene, or Take in the left **Media Bin**, or click **Upload** to import local files.
3. **Scrub & Preview**: Click anywhere on the **Timecode Ruler** or press **Play** under the **Program Monitor** to watch the synchronized sequence with burned-in captions and live LUT grades.
4. **Edit & Split Clips**: Click any clip on tracks `T1`, `V1`, `A1`, or `A2` to inspect and adjust **Transform** (`Scale`, `Opacity`, `Rotation`, `Color LUT`), **Speed**, **Audio Gain**, or **Caption Copy**. Use **Split** or switch to the **Razor** tool to cut clips at the playhead; use **Undo / Redo** anytime.
5. **AI Auto-Captions**: Click **Auto Captions** in the timeline toolbar to generate synchronized commercial captions on track `T1` via Gemini.

### 4.7 Exporting the Final Master Cut
1. Click **Export Cut** from the Timeline Editor top bar.
2. Select a **Delivery Preset** (`YouTube / Web`, `TikTok / Reels`, `Instagram Feed`, or `ProRes Master`) or customize codec, resolution, and frame rate.
3. Toggle **Burn in Auto Captions** and **Export Separate Audio Stems**, confirm **Export Cost: Free (No compute used)**, and click **Start Render** to watch the master render complete and download the package.

### 4.8 Tracking Jobs, Compute, Profile, Themes & Administration
- **Jobs Queue**: Filter by `All / Active / Failed`, click **View activity** on any row to inspect GPU settlement math and worker logs, **Retry** failed jobs, or **Cancel Queued Job** for running/queued tasks.
- **Compute Usage**: Review your live balance, filter the **Immutable Compute Ledger** by GPU tier (`L4 ×0.5`, `A100 ×2`, `Grant`, etc.), or click **Request Grant**.
- **Creator Profile**: Click the bottom-left **User Profile footer card** to upload a profile photo, update your director bio and studio handle, or jump straight into Recent Productions and Featured Reels.
- **Settings**: Switch the entire app theme live between **Daylight Studio**, **Cinematic Obsidian**, and **Warm Atelier**, set your default export preset and compute confirmation threshold, or manage Google Cloud Sync and sign-out.
- **Admin Console**: Filter creator accounts, **Approve** pending seats, award **+3h / +5h** compute grants, **Suspend** accounts, **Generate Invite Codes**, and audit every administrative action in the **Immutable Audit Log**.
