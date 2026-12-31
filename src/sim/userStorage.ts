import type { CustomPcbDesign } from '../types/pcb';
import type { PlacedPart, WireConnection } from '../types/robotics';

export interface LocalSavedBuild {
  id: string;
  name: string;
  presetType: 'car' | 'drone' | 'custom';
  code: string;
  boardCodes?: Record<string, string>;
  components: PlacedPart[];
  wires: WireConnection[];
  updatedAtMs: number;
}

export interface UserWorkspaceSession {
  projectId: string | null;
  projectName: string;
  presetType: 'car' | 'drone' | 'custom';
  parts: PlacedPart[];
  wires: WireConnection[];
  code: string;
  boardCodes: Record<string, string>;
  updatedAtMs: number;
}

export interface BuildHistoryRecord {
  id: string;
  kind: 'build' | 'pcb';
  action: string;
  name: string;
  presetType: 'car' | 'drone' | 'custom';
  code: string;
  boardCodes?: Record<string, string>;
  components: PlacedPart[];
  wires: WireConnection[];
  pcbData?: CustomPcbDesign;
  createdAtMs: number;
  source: 'cloud' | 'local';
}

const MAX_LOCAL_BUILDS = 30;
const MAX_LOCAL_HISTORY = 30;
const MAX_LOCAL_PCBS = 40;

function safeScope(uid: string | null | undefined): string {
  if (!uid) return 'guest';
  return uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'guest';
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Gracefully skip if browser storage quota is exceeded
  }
}

export function loadLocalSavedBuilds(uid: string | null | undefined): LocalSavedBuild[] {
  const key = `roboforge_builds_${safeScope(uid)}`;
  const items = readJson<LocalSavedBuild[]>(key, []);
  return Array.isArray(items) ? items : [];
}

export function upsertLocalSavedBuild(
  uid: string | null | undefined,
  build: LocalSavedBuild
): LocalSavedBuild[] {
  const key = `roboforge_builds_${safeScope(uid)}`;
  const current = loadLocalSavedBuilds(uid);
  const idx = current.findIndex((b) => b.id === build.id);
  const next =
    idx >= 0
      ? current.map((b, i) => (i === idx ? build : b))
      : [build, ...current];
  const bounded = next
    .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
    .slice(0, MAX_LOCAL_BUILDS);
  writeJson(key, bounded);
  return bounded;
}

export function deleteLocalSavedBuild(
  uid: string | null | undefined,
  id: string
): LocalSavedBuild[] {
  const key = `roboforge_builds_${safeScope(uid)}`;
  const next = loadLocalSavedBuilds(uid).filter((b) => b.id !== id);
  writeJson(key, next);
  return next;
}

export function loadLocalHistory(uid: string | null | undefined): BuildHistoryRecord[] {
  const key = `roboforge_history_${safeScope(uid)}`;
  const items = readJson<BuildHistoryRecord[]>(key, []);
  return Array.isArray(items) ? items : [];
}

export function pushLocalHistory(
  uid: string | null | undefined,
  entry: BuildHistoryRecord
): BuildHistoryRecord[] {
  const key = `roboforge_history_${safeScope(uid)}`;
  const current = loadLocalHistory(uid);
  // Skip exact back-to-back duplicates with same name, kind, action, part & wire count
  const head = current[0];
  if (
    head &&
    head.kind === entry.kind &&
    head.name === entry.name &&
    head.action === entry.action &&
    head.components.length === entry.components.length &&
    head.wires.length === entry.wires.length &&
    head.code === entry.code &&
    entry.createdAtMs - head.createdAtMs < 4000
  ) {
    return current;
  }
  const next = [entry, ...current.filter((item) => item.id !== entry.id)].slice(0, MAX_LOCAL_HISTORY);
  writeJson(key, next);
  return next;
}

export function deleteLocalHistory(
  uid: string | null | undefined,
  id: string
): BuildHistoryRecord[] {
  const key = `roboforge_history_${safeScope(uid)}`;
  const next = loadLocalHistory(uid).filter((h) => h.id !== id);
  writeJson(key, next);
  return next;
}

export function clearLocalHistory(uid: string | null | undefined): void {
  const key = `roboforge_history_${safeScope(uid)}`;
  writeJson(key, []);
}

export function loadLocalUserPcbs(uid: string | null | undefined): CustomPcbDesign[] {
  const key = `roboforge_pcbs_${safeScope(uid)}`;
  const scoped = readJson<CustomPcbDesign[]>(key, []);
  return Array.isArray(scoped) ? scoped.slice(0, MAX_LOCAL_PCBS) : [];
}

export function saveLocalUserPcbs(
  uid: string | null | undefined,
  boards: CustomPcbDesign[]
): void {
  const key = `roboforge_pcbs_${safeScope(uid)}`;
  writeJson(key, boards.slice(0, MAX_LOCAL_PCBS));
}

export function loadLocalWorkspaceSession(
  uid: string | null | undefined
): UserWorkspaceSession | null {
  if (!uid) return null;
  const key = `roboforge_session_${safeScope(uid)}`;
  const data = readJson<UserWorkspaceSession | null>(key, null);
  if (!data || !Array.isArray(data.parts) || !Array.isArray(data.wires)) return null;
  return data;
}

export function saveLocalWorkspaceSession(
  uid: string | null | undefined,
  session: UserWorkspaceSession
): void {
  if (!uid) return;
  const key = `roboforge_session_${safeScope(uid)}`;
  writeJson(key, session);
}

export function formatRelativeTime(ms: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 10) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(ms).toLocaleDateString();
}
