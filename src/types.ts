export type ScreenId =
  | 'landing'
  | 'pending'
  | 'hub'
  | 'project'
  | 'image'
  | 'video'
  | 'audio'
  | 'timeline'
  | 'export'
  | 'jobs'
  | 'usage'
  | 'profile'
  | 'settings'
  | 'admin';

export type StudioTheme = 'daylight' | 'obsidian' | 'atelier';
export type UserRole = 'creator' | 'admin';
export type AccountStatus = 'pending' | 'approved' | 'suspended';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  handle: string;
  role: UserRole;
  status: AccountStatus;
  computeSeconds: number;
  discipline: string;
  location: string;
  website: string;
  bio: string;
  avatarUrl: string;
  theme: StudioTheme;
  defaultExportPreset: string;
  confirmThreshold: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectItem {
  id: string;
  ownerId: string;
  name: string;
  aspectRatio: string;
  fps: string;
  duration: string;
  category: 'Commercials' | 'Music Videos' | 'Social Reels' | 'Product Shots' | 'Game Video';
  thumbnailUrl: string;
  shotsCount: number;
  scenesCount: number;
  takesCount: number;
  featured: boolean;
  updatedLabel: string;
  createdAt: string;
  updatedAt: string;
}

export type AssetKind = 'shot' | 'scene' | 'take';
export type AudioSubKind = 'voice' | 'sfx' | 'music';

export interface ProjectAsset {
  id: string;
  projectId: string;
  ownerId: string;
  kind: AssetKind;
  subKind?: AudioSubKind;
  title: string;
  model: string;
  prompt: string;
  url: string;
  audioDataUrl?: string;
  specs: string;
  duration?: string;
  seed?: string;
  badge?: string;
  createdAt: string;
}

export interface TimelineClip {
  id: string;
  trackId: 'T1' | 'V1' | 'A1' | 'A2';
  title: string;
  startSec: number;
  durationSec: number;
  assetId?: string;
  thumbnailUrl?: string;
  kind: 'text' | 'shot' | 'scene' | 'voice' | 'sfx' | 'music';
  scale: number;
  opacity: number;
  rotation: number;
  speed: number;
  volume: number;
  lut: string;
  captionText?: string;
}

export type JobStatus = 'queued' | 'generating' | 'completed' | 'failed' | 'cancelled';

export interface StudioJob {
  id: string;
  ownerId: string;
  projectId: string;
  title: string;
  model: string;
  specs: string;
  workerTier: string;
  multiplier: number;
  activeSeconds: number;
  chargedSeconds: number;
  status: JobStatus;
  progress: number;
  thumbnailUrl?: string;
  kind: 'shot' | 'scene' | 'take' | 'export';
  createdAt: string;
  updatedAt: string;
  timeAgoLabel: string;
  logs: { time: string; message: string; state: 'done' | 'active' | 'pending' | 'error' }[];
}

export interface LedgerEntry {
  id: string;
  ownerId: string;
  title: string;
  refId: string;
  tier: string;
  entryType: 'settled' | 'grant';
  deltaSeconds: number;
  dateLabel: string;
  createdAt: string;
}

export interface ManagedAccount {
  uid: string;
  displayName: string;
  email: string;
  status: AccountStatus;
  computeSeconds: number;
  role: UserRole;
  avatarInitials: string;
}

export interface InviteCodeItem {
  id: string;
  code: string;
  grantHours: number;
  usesLeft: number;
  active: boolean;
  createdBy: string;
  createdAt: string;
}

export interface AuditLogItem {
  id: string;
  message: string;
  actorUid: string;
  timeLabel: string;
  createdAt: string;
}
