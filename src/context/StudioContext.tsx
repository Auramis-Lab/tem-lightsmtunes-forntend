import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../firebase';
import {
  AssetKind,
  AudioSubKind,
  AuditLogItem,
  InviteCodeItem,
  LedgerEntry,
  ManagedAccount,
  ProjectAsset,
  ProjectItem,
  ScreenId,
  StudioJob,
  StudioTheme,
  TimelineClip,
  UserProfile,
} from '../types';
import {
  DEFAULT_USER_PROFILE,
  MEDIA,
  SEED_ASSETS,
  SEED_AUDIT_LOGS,
  SEED_INVITES,
  SEED_JOBS,
  SEED_LEDGER,
  SEED_MANAGED_ACCOUNTS,
  SEED_PROJECTS,
  SEED_TIMELINE_CLIPS,
} from '../data/seedData';

export const QUICK_LIBRARY_ID = 'quick_library';

interface StudioContextValue {
  screen: ScreenId;
  setScreen: (s: ScreenId) => void;
  firebaseUser: FirebaseUser | null;
  authLoading: boolean;
  isSignedIn: boolean;
  userProfile: UserProfile;
  projects: ProjectItem[];
  activeProjectId: string;
  activeProject: ProjectItem;
  setActiveProjectId: (id: string) => void;
  studioDestinationId: string;
  setStudioDestinationId: (id: string) => void;
  studioDestinationLabel: string;
  studioDestinationShortLabel: string;
  pendingLaunchScreen: ScreenId | null;
  pendingLaunchTab: 'pick' | 'create';
  openProjectPickerFor: (targetScreen: ScreenId, initialTab?: 'pick' | 'create') => void;
  closeProjectPicker: () => void;
  assets: ProjectAsset[];
  activeProjectAssets: ProjectAsset[];
  timelineBinAssets: ProjectAsset[];
  jobs: StudioJob[];
  activeJobsCount: number;
  ledger: LedgerEntry[];
  timelineClips: TimelineClip[];
  setTimelineClips: React.Dispatch<React.SetStateAction<TimelineClip[]>>;
  managedAccounts: ManagedAccount[];
  invites: InviteCodeItem[];
  auditLogs: AuditLogItem[];
  globalSearch: string;
  setGlobalSearch: (v: string) => void;
  toast: string | null;
  showToast: (msg: string) => void;
  // Auth & Navigation
  signInWithGoogle: () => Promise<void>;
  enterStudioDemo: (mode?: 'approved' | 'pending') => void;
  signOutStudio: () => Promise<void>;
  // Theme & Profile
  setTheme: (theme: StudioTheme) => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  // Projects & Media
  createProject: (input: {
    name: string;
    aspectRatio: string;
    fps: string;
    category: ProjectItem['category'];
  }) => Promise<ProjectItem>;
  addAssetToProject: (asset: Omit<ProjectAsset, 'id' | 'ownerId' | 'createdAt'>) => Promise<ProjectAsset>;
  renameAsset: (assetId: string, newTitle: string) => Promise<void>;
  startGenerationJob: (input: {
    projectId?: string;
    title: string;
    model: string;
    specs: string;
    workerTier: string;
    multiplier: number;
    estimatedActiveSec: number;
    kind: 'shot' | 'scene' | 'take' | 'export';
    subKind?: AudioSubKind;
    prompt: string;
    previewUrl?: string;
    audioDataUrl?: string;
    duration?: string;
    seed?: string;
  }) => Promise<{ job: StudioJob; asset?: ProjectAsset }>;
  retryJob: (jobId: string) => void;
  cancelJob: (jobId: string) => void;
  addClipToTimeline: (asset: ProjectAsset) => void;
  redeemInviteCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  // Admin actions
  approveAccount: (uid: string) => Promise<void>;
  suspendAccount: (uid: string) => Promise<void>;
  grantAccountCompute: (uid: string, hours: number) => Promise<void>;
  createInviteCode: (code: string, grantHours: number, uses: number) => Promise<void>;
  // Selected anchor shot for Video Studio handoff
  anchorShotId: string;
  setAnchorShotId: (id: string) => void;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export const StudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [screen, setScreen] = useState<ScreenId>('landing');
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [demoSignedIn, setDemoSignedIn] = useState(false);

  const [userProfile, setUserProfile] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [projects, setProjects] = useState<ProjectItem[]>(SEED_PROJECTS);
  const [activeProjectId, setActiveProjectIdState] = useState<string>(SEED_PROJECTS[0].id);
  const [studioDestinationId, setStudioDestinationId] = useState<string>(SEED_PROJECTS[0].id);
  const [pendingLaunchScreen, setPendingLaunchScreen] = useState<ScreenId | null>(null);
  const [pendingLaunchTab, setPendingLaunchTab] = useState<'pick' | 'create'>('pick');
  const [assets, setAssets] = useState<ProjectAsset[]>(SEED_ASSETS);

  const setActiveProjectId = (id: string) => {
    setActiveProjectIdState(id);
    setStudioDestinationId(id);
  };

  const openProjectPickerFor = (targetScreen: ScreenId, initialTab: 'pick' | 'create' = 'pick') => {
    setPendingLaunchTab(initialTab);
    setPendingLaunchScreen(targetScreen);
  };

  const closeProjectPicker = () => {
    setPendingLaunchScreen(null);
  };
  const [jobs, setJobs] = useState<StudioJob[]>(SEED_JOBS);
  const [ledger, setLedger] = useState<LedgerEntry[]>(SEED_LEDGER);
  const [timelineClips, setTimelineClips] = useState<TimelineClip[]>(SEED_TIMELINE_CLIPS);
  const [managedAccounts, setManagedAccounts] = useState<ManagedAccount[]>(SEED_MANAGED_ACCOUNTS);
  const [invites, setInvites] = useState<InviteCodeItem[]>(SEED_INVITES);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>(SEED_AUDIT_LOGS);
  const [globalSearch, setGlobalSearch] = useState('');
  const [anchorShotId, setAnchorShotId] = useState<string>('asset_shot_hero');
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
    }
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  };

  // Apply studio theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('theme-obsidian', 'theme-atelier', 'dark');
    if (userProfile.theme === 'obsidian') {
      root.classList.add('theme-obsidian', 'dark');
    } else if (userProfile.theme === 'atelier') {
      root.classList.add('theme-atelier');
    }
  }, [userProfile.theme]);

  // Verify Firestore connection on mount
  useEffect(() => {
    testFirestoreConnection();
  }, []);

  // Sync Firebase Auth state & load user Firestore workspace
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      setAuthLoading(false);

      if (!fbUser) {
        return;
      }

      try {
        const userRef = doc(db, 'users', fbUser.uid);
        const snap = await getDoc(userRef);
        const now = new Date().toISOString();
        const isBootstrapAdmin = fbUser.email === 'shuvo.razi@gmail.com';

        let loadedProfile: UserProfile;
        if (snap.exists()) {
          const data = snap.data() as Partial<UserProfile>;
          loadedProfile = {
            ...DEFAULT_USER_PROFILE,
            ...data,
            uid: fbUser.uid,
            email: fbUser.email || data.email || DEFAULT_USER_PROFILE.email,
            displayName: data.displayName || fbUser.displayName || 'Studio Creator',
            role: isBootstrapAdmin ? 'admin' : data.role || 'creator',
          };
        } else {
          loadedProfile = {
            ...DEFAULT_USER_PROFILE,
            uid: fbUser.uid,
            email: fbUser.email || 'creator@lightsntunes.studio',
            displayName: fbUser.displayName || 'Maya Lin',
            handle: `@${(fbUser.displayName || 'creator').toLowerCase().replace(/[^a-z0-9]+/g, '')}.studio`,
            role: 'creator',
            status: 'approved',
            computeSeconds: 9867,
            avatarUrl: fbUser.photoURL || '',
            theme: 'daylight',
            createdAt: now,
            updatedAt: now,
          };
          await setDoc(userRef, loadedProfile);
          if (isBootstrapAdmin) {
            loadedProfile = { ...loadedProfile, role: 'admin' };
          }
        }

        setUserProfile(loadedProfile);
        setScreen((prev) => (prev === 'landing' ? (loadedProfile.status === 'pending' ? 'pending' : 'hub') : prev));

        // Load user's projects (bounded query)
        const projQ = query(collection(db, 'projects'), where('ownerId', '==', fbUser.uid), limit(25));
        const projSnap = await getDocs(projQ);
        if (!projSnap.empty) {
          const loadedProjects: ProjectItem[] = projSnap.docs.map((d) => {
            const raw = d.data() as Omit<ProjectItem, 'updatedLabel'> & { updatedLabel?: string };
            return {
              ...raw,
              updatedLabel: raw.updatedLabel || 'Synced',
            };
          });
          setProjects(loadedProjects);
          setActiveProjectId(loadedProjects[0].id);
        } else {
          // Seed initial starter projects into Firestore for the newly signed-in user
          const seeded = SEED_PROJECTS.map((p) => ({
            ...p,
            id: `${p.id}_${fbUser.uid.slice(0, 6)}`,
            ownerId: fbUser.uid,
          }));
          setProjects(seeded);
          setActiveProjectId(seeded[0].id);
          for (const p of seeded) {
            const { updatedLabel: _ignored, ...firestoreProj } = p;
            await setDoc(doc(db, 'projects', p.id), firestoreProj).catch((err) =>
              handleFirestoreError(err, OperationType.CREATE, `projects/${p.id}`)
            );
          }
        }

        // Load user's jobs (bounded)
        const jobsQ = query(collection(db, 'jobs'), where('ownerId', '==', fbUser.uid), limit(30));
        const jobsSnap = await getDocs(jobsQ);
        if (!jobsSnap.empty) {
          const loadedJobs: StudioJob[] = jobsSnap.docs.map((d) => {
            const raw = d.data() as Omit<StudioJob, 'kind' | 'timeAgoLabel' | 'logs'> & {
              kind?: StudioJob['kind'];
              timeAgoLabel?: string;
              logs?: StudioJob['logs'];
            };
            return {
              ...raw,
              kind: raw.kind || 'scene',
              timeAgoLabel: raw.timeAgoLabel || 'Synced',
              logs: raw.logs || [],
            };
          });
          setJobs(loadedJobs);
        }

        // Load user's ledger (bounded)
        const ledQ = query(collection(db, 'ledger'), where('ownerId', '==', fbUser.uid), limit(40));
        const ledSnap = await getDocs(ledQ);
        if (!ledSnap.empty) {
          const loadedLedger: LedgerEntry[] = ledSnap.docs.map((d) => {
            const raw = d.data() as Omit<LedgerEntry, 'dateLabel'> & { dateLabel?: string };
            return {
              ...raw,
              dateLabel: raw.dateLabel || 'Synced',
            };
          });
          setLedger(loadedLedger);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${fbUser.uid}`);
      }
    });

    return () => unsub();
  }, []);

  // Gentle live progress tick for any generating jobs
  useEffect(() => {
    const interval = window.setInterval(() => {
      setJobs((prev) =>
        prev.map((job) => {
          if (job.status !== 'generating') return job;
          const nextProgress = Math.min(100, job.progress + 8);
          const nextActive = job.activeSeconds + 2;
          const nextCharged = Math.round(nextActive * job.multiplier);
          if (nextProgress >= 100) {
            return {
              ...job,
              status: 'completed',
              progress: 100,
              activeSeconds: nextActive,
              chargedSeconds: nextCharged,
              timeAgoLabel: 'Just now',
              updatedAt: new Date().toISOString(),
              logs: job.logs.map((l) => ({ ...l, state: 'done' as const })),
            };
          }
          return {
            ...job,
            progress: nextProgress,
            activeSeconds: nextActive,
            chargedSeconds: nextCharged,
            timeAgoLabel: `Running · ${nextActive}s`,
          };
        })
      );
    }, 2600);
    return () => window.clearInterval(interval);
  }, []);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0],
    [projects, activeProjectId]
  );

  const studioDestinationLabel = useMemo(() => {
    if (studioDestinationId === QUICK_LIBRARY_ID) return 'Quick Library (No Project)';
    return projects.find((p) => p.id === studioDestinationId)?.name || 'Quick Library (No Project)';
  }, [projects, studioDestinationId]);

  const studioDestinationShortLabel = useMemo(() => {
    if (studioDestinationId === QUICK_LIBRARY_ID) return 'Quick Library';
    return projects.find((p) => p.id === studioDestinationId)?.name || 'Quick Library';
  }, [projects, studioDestinationId]);

  const activeProjectAssets = useMemo(
    () => assets.filter((a) => a.projectId === activeProject.id),
    [assets, activeProject.id]
  );

  const timelineBinAssets = useMemo(() => {
    return activeProjectAssets;
  }, [activeProjectAssets]);

  const activeJobsCount = useMemo(
    () => jobs.filter((j) => j.status === 'generating' || j.status === 'queued').length,
    [jobs]
  );

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in to Lights & Tunes Studio');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Google sign-in cancelled.';
      showToast(message.includes('popup-closed') ? 'Sign-in window closed' : 'Google sign-in unavailable — try Studio Preview');
    }
  };

  const enterStudioDemo = (mode: 'approved' | 'pending' = 'approved') => {
    setDemoSignedIn(true);
    setUserProfile((prev) => ({
      ...prev,
      status: mode,
    }));
    setScreen(mode === 'pending' ? 'pending' : 'hub');
    showToast(mode === 'pending' ? 'Account pending approval — enter an invite code' : 'Welcome back to Lights & Tunes');
  };

  const signOutStudio = async () => {
    if (firebaseUser) {
      await firebaseSignOut(auth).catch(() => {});
    }
    setDemoSignedIn(false);
    setScreen('landing');
    showToast('Signed out of studio session');
  };

  const persistUserPatch = async (patch: Partial<UserProfile>) => {
    if (!firebaseUser) return;
    const now = new Date().toISOString();
    const safePatch: Record<string, unknown> = { updatedAt: now };
    const allowedSelfKeys: (keyof UserProfile)[] = [
      'displayName',
      'handle',
      'discipline',
      'location',
      'website',
      'bio',
      'avatarUrl',
      'theme',
      'defaultExportPreset',
      'confirmThreshold',
      'computeSeconds',
    ];
    for (const k of allowedSelfKeys) {
      if (patch[k] !== undefined) {
        safePatch[k] = patch[k];
      }
    }
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), safePatch);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
    }
  };

  const setTheme = async (theme: StudioTheme) => {
    setUserProfile((prev) => ({ ...prev, theme, updatedAt: new Date().toISOString() }));
    await persistUserPatch({ theme });
    showToast(
      `Appearance set to ${
        theme === 'daylight' ? 'Daylight Studio' : theme === 'obsidian' ? 'Cinematic Obsidian' : 'Warm Atelier'
      }`
    );
  };

  const updateProfile = async (patch: Partial<UserProfile>) => {
    setUserProfile((prev) => ({ ...prev, ...patch, updatedAt: new Date().toISOString() }));
    await persistUserPatch(patch);
    showToast('Profile settings saved');
  };

  const createProject = async (input: {
    name: string;
    aspectRatio: string;
    fps: string;
    category: ProjectItem['category'];
  }): Promise<ProjectItem> => {
    const now = new Date().toISOString();
    const id = `proj_${Date.now()}`;
    const ownerId = firebaseUser?.uid || userProfile.uid;
    const newProj: ProjectItem = {
      id,
      ownerId,
      name: input.name.trim() || 'Untitled Production',
      aspectRatio: input.aspectRatio,
      fps: input.fps,
      duration: '00:00',
      category: input.category,
      thumbnailUrl: MEDIA.sneakerOverhead,
      shotsCount: 0,
      scenesCount: 0,
      takesCount: 0,
      featured: false,
      updatedLabel: 'Just created',
      createdAt: now,
      updatedAt: now,
    };

    setProjects((prev) => [newProj, ...prev]);
    setActiveProjectId(newProj.id);

    if (firebaseUser) {
      const { updatedLabel: _omit, ...docData } = newProj;
      await setDoc(doc(db, 'projects', id), docData).catch((err) =>
        handleFirestoreError(err, OperationType.CREATE, `projects/${id}`)
      );
    }

    showToast(`Created project "${newProj.name}"`);
    return newProj;
  };

  const addAssetToProject = async (
    assetInput: Omit<ProjectAsset, 'id' | 'ownerId' | 'createdAt'>
  ): Promise<ProjectAsset> => {
    const now = new Date().toISOString();
    const id = `asset_${Date.now()}_${Math.floor(Math.random() * 999)}`;
    const ownerId = firebaseUser?.uid || userProfile.uid;
    const newAsset: ProjectAsset = {
      ...assetInput,
      id,
      ownerId,
      createdAt: now,
    };

    setAssets((prev) => [newAsset, ...prev]);
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== newAsset.projectId) return p;
        return {
          ...p,
          shotsCount: p.shotsCount + (newAsset.kind === 'shot' ? 1 : 0),
          scenesCount: p.scenesCount + (newAsset.kind === 'scene' ? 1 : 0),
          takesCount: p.takesCount + (newAsset.kind === 'take' ? 1 : 0),
          updatedLabel: 'Just now',
          updatedAt: now,
        };
      })
    );

    if (firebaseUser) {
      const firestoreAsset = {
        id: newAsset.id,
        projectId: newAsset.projectId,
        ownerId: newAsset.ownerId,
        kind: newAsset.kind,
        subKind: newAsset.subKind || '',
        title: newAsset.title,
        model: newAsset.model,
        prompt: newAsset.prompt.slice(0, 1900),
        url: newAsset.url.startsWith('data:') ? '' : newAsset.url.slice(0, 4000),
        specs: newAsset.specs,
        duration: newAsset.duration || '',
        seed: newAsset.seed || '',
        createdAt: now,
      };
      await setDoc(doc(db, 'projects', newAsset.projectId, 'assets', id), firestoreAsset).catch((err) =>
        handleFirestoreError(err, OperationType.CREATE, `projects/${newAsset.projectId}/assets/${id}`)
      );
    }

    return newAsset;
  };

  const renameAsset = async (assetId: string, newTitle: string) => {
    const clean = newTitle.trim().slice(0, 140);
    if (!clean) return;
    const target = assets.find((a) => a.id === assetId);
    if (!target || target.title === clean) return;

    setAssets((prev) => prev.map((a) => (a.id === assetId ? { ...a, title: clean } : a)));
    setTimelineClips((prev) =>
      prev.map((c) => (c.assetId === assetId ? { ...c, title: clean } : c))
    );

    if (firebaseUser) {
      await updateDoc(doc(db, 'projects', target.projectId, 'assets', assetId), {
        title: clean,
      }).catch(() => {});
    }

    showToast(`Renamed to "${clean}"`);
  };

  const startGenerationJob: StudioContextValue['startGenerationJob'] = async (input) => {
    const now = new Date().toISOString();
    const jobId = `job_${Math.floor(8850 + Math.random() * 900)}`;
    const ownerId = firebaseUser?.uid || userProfile.uid;
    const chargedSeconds = Math.max(0, Math.round(input.estimatedActiveSec * input.multiplier));
    const targetProjectId =
      input.projectId || (input.kind === 'export' ? activeProject.id : studioDestinationId);
    const targetLabel =
      targetProjectId === QUICK_LIBRARY_ID
        ? 'Quick Library'
        : projects.find((p) => p.id === targetProjectId)?.name || activeProject.name;

    const newJob: StudioJob = {
      id: jobId,
      ownerId,
      projectId: targetProjectId,
      title: input.title,
      model: input.model,
      specs: input.specs,
      workerTier: input.workerTier,
      multiplier: input.multiplier,
      activeSeconds: Math.max(2, Math.round(input.estimatedActiveSec * 0.35)),
      chargedSeconds,
      status: 'generating',
      progress: 32,
      thumbnailUrl: input.previewUrl,
      kind: input.kind,
      createdAt: now,
      updatedAt: now,
      timeAgoLabel: 'Running · just started',
      logs: [
        { time: new Date().toTimeString().slice(0, 8), message: `Dispatched ${input.model} to Modal ${input.workerTier} worker`, state: 'done' },
        { time: new Date().toTimeString().slice(0, 8), message: `Rendering ${input.specs}`, state: 'active' },
        { time: 'Pending', message: `Settle ${chargedSeconds} compute-sec (${input.estimatedActiveSec}s × ${input.multiplier}x)`, state: 'pending' },
      ],
    };

    setJobs((prev) => [newJob, ...prev]);

    // Deduct compute seconds & append immutable ledger entry if multiplier > 0
    if (chargedSeconds > 0) {
      const nextCompute = Math.max(0, userProfile.computeSeconds - chargedSeconds);
      setUserProfile((prev) => ({ ...prev, computeSeconds: nextCompute, updatedAt: now }));
      await persistUserPatch({ computeSeconds: nextCompute });

      const entryId = `led_${Date.now()}`;
      const newEntry: LedgerEntry = {
        id: entryId,
        ownerId,
        title: `${input.title} (${input.model})`,
        refId: jobId,
        tier: `${input.workerTier} ×${input.multiplier}`,
        entryType: 'settled',
        deltaSeconds: -chargedSeconds,
        dateLabel: 'Just now',
        createdAt: now,
      };
      setLedger((prev) => [newEntry, ...prev]);

      if (firebaseUser) {
        const { dateLabel: _d, ...firestoreLedger } = newEntry;
        await setDoc(doc(db, 'ledger', entryId), firestoreLedger).catch((err) =>
          handleFirestoreError(err, OperationType.CREATE, `ledger/${entryId}`)
        );
      }
    }

    if (firebaseUser) {
      const firestoreJob = {
        id: newJob.id,
        ownerId: newJob.ownerId,
        projectId: newJob.projectId,
        title: newJob.title,
        model: newJob.model,
        specs: newJob.specs,
        workerTier: newJob.workerTier,
        multiplier: newJob.multiplier,
        activeSeconds: newJob.activeSeconds,
        chargedSeconds: newJob.chargedSeconds,
        status: newJob.status,
        progress: newJob.progress,
        thumbnailUrl: newJob.thumbnailUrl && !newJob.thumbnailUrl.startsWith('data:') ? newJob.thumbnailUrl : '',
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(doc(db, 'jobs', jobId), firestoreJob).catch((err) =>
        handleFirestoreError(err, OperationType.CREATE, `jobs/${jobId}`)
      );
    }

    let createdAsset: ProjectAsset | undefined;
    if (input.kind !== 'export') {
      createdAsset = await addAssetToProject({
        projectId: targetProjectId,
        kind: input.kind as AssetKind,
        subKind: input.subKind,
        title: input.title,
        model: input.model,
        prompt: input.prompt,
        url: input.previewUrl || MEDIA.sneakerHero,
        audioDataUrl: input.audioDataUrl,
        specs: input.specs,
        duration: input.duration,
        seed: input.seed,
        badge: 'New',
      });
    }

    showToast(`Queued ${input.title} → ${targetLabel} (${chargedSeconds}s est.)`);
    return { job: newJob, asset: createdAsset };
  };

  const retryJob = (jobId: string) => {
    setJobs((prev) =>
      prev.map((j) =>
        j.id === jobId
          ? {
              ...j,
              status: 'generating',
              progress: 18,
              activeSeconds: 4,
              timeAgoLabel: 'Retrying · 4s',
              updatedAt: new Date().toISOString(),
            }
          : j
      )
    );
    showToast(`Retrying ${jobId} on upgraded GPU worker`);
  };

  const cancelJob = (jobId: string) => {
    setJobs((prev) =>
      prev.map((j) =>
        j.id === jobId
          ? {
              ...j,
              status: 'cancelled',
              timeAgoLabel: 'Cancelled · 0s charged',
              updatedAt: new Date().toISOString(),
            }
          : j
      )
    );
    showToast(`Cancelled ${jobId} — unused compute refunded`);
  };

  const addClipToTimeline = (asset: ProjectAsset) => {
    const trackId: TimelineClip['trackId'] =
      asset.kind === 'take' ? (asset.subKind === 'music' ? 'A2' : 'A1') : 'V1';
    const existingOnTrack = timelineClips.filter((c) => c.trackId === trackId);
    const nextStart = existingOnTrack.reduce((max, c) => Math.max(max, c.startSec + c.durationSec), 0);
    const clipDuration = asset.kind === 'shot' ? 3.5 : 4.5;

    const newClip: TimelineClip = {
      id: `clip_${Date.now()}`,
      trackId,
      title: asset.title,
      startSec: Math.min(nextStart, 11),
      durationSec: clipDuration,
      assetId: asset.id,
      thumbnailUrl: asset.url,
      kind: asset.kind === 'take' ? asset.subKind || 'voice' : asset.kind,
      scale: 100,
      opacity: 100,
      rotation: 0,
      speed: 1,
      volume: 100,
      lut: 'Neutral Studio',
    };
    setTimelineClips((prev) => [...prev, newClip]);
    showToast(`Added "${asset.title}" to Timeline ${trackId}`);
  };

  const redeemInviteCode = async (rawCode: string): Promise<{ ok: boolean; message: string }> => {
    const normalized = rawCode.trim().toUpperCase();
    const found = invites.find((i) => i.code.toUpperCase() === normalized && i.active && i.usesLeft > 0);
    if (!found) {
      return { ok: false, message: 'Invalid or exhausted invite code. Try STUDIO-7F3K or REEL-2026-VIP.' };
    }

    const grantSec = found.grantHours * 3600;
    const now = new Date().toISOString();

    setInvites((prev) =>
      prev.map((i) =>
        i.id === found.id ? { ...i, usesLeft: i.usesLeft - 1, active: i.usesLeft - 1 > 0 } : i
      )
    );
    setUserProfile((prev) => ({
      ...prev,
      status: 'approved',
      computeSeconds: prev.computeSeconds + grantSec,
      updatedAt: now,
    }));
    setLedger((prev) => [
      {
        id: `led_inv_${Date.now()}`,
        ownerId: userProfile.uid,
        title: `Studio Compute Grant · Invite ${found.code}`,
        refId: `grant_${Date.now().toString().slice(-4)}`,
        tier: 'Grant',
        entryType: 'grant',
        deltaSeconds: grantSec,
        dateLabel: 'Just now',
        createdAt: now,
      },
      ...prev,
    ]);
    setScreen('hub');
    showToast(`Invite ${found.code} accepted — +${found.grantHours}h compute granted!`);
    return { ok: true, message: `Approved with +${found.grantHours}h compute grant.` };
  };

  const appendAudit = async (message: string) => {
    const now = new Date().toISOString();
    const id = `aud_${Date.now()}`;
    const item: AuditLogItem = {
      id,
      message,
      actorUid: firebaseUser?.uid || userProfile.uid,
      timeLabel: 'Just now',
      createdAt: now,
    };
    setAuditLogs((prev) => [item, ...prev]);

    if (firebaseUser && userProfile.role === 'admin') {
      await setDoc(doc(db, 'auditLogs', id), {
        id,
        message,
        actorUid: firebaseUser.uid,
        createdAt: now,
      }).catch((err) => handleFirestoreError(err, OperationType.CREATE, `auditLogs/${id}`));
    }
  };

  const approveAccount = async (uid: string) => {
    const target = managedAccounts.find((a) => a.uid === uid);
    setManagedAccounts((prev) =>
      prev.map((a) => (a.uid === uid ? { ...a, status: 'approved', computeSeconds: Math.max(a.computeSeconds, 10800) } : a))
    );
    await appendAudit(`Approved studio account for ${target?.displayName || uid} (+3h starter grant)`);
    showToast(`Approved ${target?.displayName || 'creator'}`);
  };

  const suspendAccount = async (uid: string) => {
    const target = managedAccounts.find((a) => a.uid === uid);
    setManagedAccounts((prev) =>
      prev.map((a) => (a.uid === uid ? { ...a, status: 'suspended' } : a))
    );
    await appendAudit(`Suspended account ${target?.email || uid}`);
    showToast(`Suspended ${target?.displayName || 'account'}`);
  };

  const grantAccountCompute = async (uid: string, hours: number) => {
    const target = managedAccounts.find((a) => a.uid === uid);
    const addSec = hours * 3600;
    setManagedAccounts((prev) =>
      prev.map((a) => (a.uid === uid ? { ...a, computeSeconds: a.computeSeconds + addSec } : a))
    );
    if (target?.email === userProfile.email) {
      setUserProfile((prev) => ({ ...prev, computeSeconds: prev.computeSeconds + addSec }));
    }
    await appendAudit(`Granted +${hours}h compute to ${target?.displayName || uid} (${target?.email || ''})`);
    showToast(`Granted +${hours}h compute to ${target?.displayName || 'creator'}`);
  };

  const createInviteCode = async (code: string, grantHours: number, uses: number) => {
    const now = new Date().toISOString();
    const cleanCode = code.trim().toUpperCase();
    const id = `inv_${Date.now()}`;
    const item: InviteCodeItem = {
      id,
      code: cleanCode,
      grantHours,
      usesLeft: uses,
      active: true,
      createdBy: firebaseUser?.uid || userProfile.uid,
      createdAt: now,
    };
    setInvites((prev) => [item, ...prev]);

    if (firebaseUser && userProfile.role === 'admin') {
      await setDoc(doc(db, 'invites', id), item).catch((err) =>
        handleFirestoreError(err, OperationType.CREATE, `invites/${id}`)
      );
    }

    await appendAudit(`Created invite code ${cleanCode} (${grantHours}h grant, ${uses} uses)`);
    showToast(`Generated invite code ${cleanCode}`);
  };

  const value: StudioContextValue = {
    screen,
    setScreen,
    firebaseUser,
    authLoading,
    isSignedIn: Boolean(firebaseUser) || demoSignedIn,
    userProfile,
    projects,
    activeProjectId,
    activeProject,
    setActiveProjectId,
    studioDestinationId,
    setStudioDestinationId,
    studioDestinationLabel,
    studioDestinationShortLabel,
    pendingLaunchScreen,
    pendingLaunchTab,
    openProjectPickerFor,
    closeProjectPicker,
    assets,
    activeProjectAssets,
    timelineBinAssets,
    jobs,
    activeJobsCount,
    ledger,
    timelineClips,
    setTimelineClips,
    managedAccounts,
    invites,
    auditLogs,
    globalSearch,
    setGlobalSearch,
    toast,
    showToast,
    signInWithGoogle,
    enterStudioDemo,
    signOutStudio,
    setTheme,
    updateProfile,
    createProject,
    addAssetToProject,
    renameAsset,
    startGenerationJob,
    retryJob,
    cancelJob,
    addClipToTimeline,
    redeemInviteCode,
    approveAccount,
    suspendAccount,
    grantAccountCompute,
    createInviteCode,
    anchorShotId,
    setAnchorShotId,
  };

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
};

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio must be used inside StudioProvider');
  return ctx;
}
