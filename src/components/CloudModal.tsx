import { useEffect, useState } from 'react';
import {
  CircuitBoard,
  Cloud,
  FolderOpen,
  History,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useFirebaseAuth } from '../firebase/FirebaseProvider';
import {
  deleteCloudProject,
  deleteUserHistoryFromCloud,
  listUserHistory,
  listUserProjects,
  saveProjectToCloud,
  saveUserHistoryToCloud,
  type SavedRobotProject,
} from '../firebase/projects';
import {
  clearLocalHistory,
  deleteLocalHistory,
  deleteLocalSavedBuild,
  formatRelativeTime,
  loadLocalHistory,
  loadLocalSavedBuilds,
  pushLocalHistory,
  upsertLocalSavedBuild,
  type BuildHistoryRecord,
  type LocalSavedBuild,
} from '../sim/userStorage';
import { SOLDER_MASK_COLORS, type CustomPcbDesign } from '../types/pcb';
import type { PlacedPart, WireConnection } from '../types/robotics';

export type WorkspaceModalTab = 'saved' | 'history' | 'pcbs';

interface CloudModalProps {
  open: boolean;
  initialTab?: WorkspaceModalTab;
  onClose: () => void;
  currentProjectId: string | null;
  currentName: string;
  presetType: 'car' | 'drone' | 'custom';
  code: string;
  boardCodes: Record<string, string>;
  parts: PlacedPart[];
  wires: WireConnection[];
  customBoards: CustomPcbDesign[];
  onSaved: (id: string, name: string) => void;
  onLoadProject: (proj: SavedRobotProject) => void;
  onRestoreHistory: (entry: BuildHistoryRecord) => void;
  onOpenPcbInLab: (board: CustomPcbDesign) => void;
  onInsertPcbOnRobot: (board: CustomPcbDesign) => void;
  onDeletePcb: (boardId: string) => void;
  onHistoryChanged?: (records: BuildHistoryRecord[]) => void;
}

export function CloudModal({
  open,
  initialTab = 'saved',
  onClose,
  currentProjectId,
  currentName,
  presetType,
  code,
  boardCodes,
  parts,
  wires,
  customBoards,
  onSaved,
  onLoadProject,
  onRestoreHistory,
  onOpenPcbInLab,
  onInsertPcbOnRobot,
  onDeletePcb,
  onHistoryChanged,
}: CloudModalProps) {
  const { user, authReady, signInWithGoogle, signingIn } = useFirebaseAuth();
  const [tab, setTab] = useState<WorkspaceModalTab>(initialTab);
  const [name, setName] = useState(currentName);
  const [projects, setProjects] = useState<SavedRobotProject[]>([]);
  const [history, setHistory] = useState<BuildHistoryRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setName(currentName);
    setError(null);
    setSuccess(null);

    const localBuilds = loadLocalSavedBuilds(uid).map<SavedRobotProject>((b) => ({
      id: b.id,
      ownerId: uid ?? 'guest',
      name: b.name,
      presetType: b.presetType,
      code: b.code,
      boardCodes: b.boardCodes,
      components: b.components,
      wires: b.wires,
      updatedAtMs: b.updatedAtMs,
      source: 'local',
    }));
    setProjects(localBuilds);

    const localHist = loadLocalHistory(uid);
    setHistory(localHist);

    if (authReady && user) {
      setLoading(true);
      Promise.all([
        listUserProjects().catch((err) => {
          setError(err instanceof Error ? err.message : 'Could not load cloud builds.');
          return [] as SavedRobotProject[];
        }),
        listUserHistory(30).catch(() => [] as BuildHistoryRecord[]),
      ])
        .then(([cloudBuilds, cloudHist]) => {
          // Merge cloud + local (prefer cloud on matching ID)
          const mapBuilds = new Map<string, SavedRobotProject>();
          localBuilds.forEach((b) => mapBuilds.set(b.id, b));
          cloudBuilds.forEach((b) => mapBuilds.set(b.id, b));
          setProjects(Array.from(mapBuilds.values()).sort((a, b) => (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0)));

          const mapHist = new Map<string, BuildHistoryRecord>();
          localHist.forEach((h) => mapHist.set(h.id, h));
          cloudHist.forEach((h) => mapHist.set(h.id, h));
          const mergedHist = Array.from(mapHist.values())
            .sort((a, b) => b.createdAtMs - a.createdAtMs)
            .slice(0, 35);
          setHistory(mergedHist);
          onHistoryChanged?.(mergedHist);
        })
        .finally(() => setLoading(false));
    }
  }, [open, initialTab, user, authReady, currentName, uid, onHistoryChanged]);

  if (!open) return null;

  const handleSave = async (asNew: boolean) => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    const cleanName = name.trim() || 'Untitled Build';
    const now = Date.now();
    try {
      let id: string;
      let savedInCloud = false;
      if (user) {
        try {
          id = await saveProjectToCloud({
            id: asNew ? null : currentProjectId,
            name: cleanName,
            presetType,
            code,
            boardCodes,
            components: parts,
            wires,
          });
          savedInCloud = true;
          await saveUserHistoryToCloud({
            kind: 'build',
            action: asNew ? 'Saved Copy' : 'Saved Build',
            name: cleanName,
            presetType,
            code,
            boardCodes,
            components: parts,
            wires,
          }).catch(() => {});
        } catch (cloudErr) {
          // Still keep locally so work is never lost if Firestore rules aren't deployed yet
          id = !asNew && currentProjectId ? currentProjectId : `local_${now}`;
          setError(
            `Saved to your browser (cloud sync note: ${
              cloudErr instanceof Error ? cloudErr.message.slice(0, 120) : 'unavailable'
            })`
          );
        }
      } else {
        id = !asNew && currentProjectId ? currentProjectId : `local_${now}`;
      }

      const localEntry: LocalSavedBuild = {
        id,
        name: cleanName,
        presetType,
        code,
        boardCodes,
        components: parts,
        wires,
        updatedAtMs: now,
      };
      upsertLocalSavedBuild(uid, localEntry);

      const histEntry: BuildHistoryRecord = {
        id: `hist_${now}_${Math.random().toString(36).slice(2, 6)}`,
        kind: 'build',
        action: asNew ? 'Saved Copy' : 'Saved Build',
        name: cleanName,
        presetType,
        code,
        boardCodes,
        components: parts,
        wires,
        createdAtMs: now,
        source: savedInCloud ? 'cloud' : 'local',
      };
      const nextHist = pushLocalHistory(uid, histEntry);
      setHistory(nextHist);
      onHistoryChanged?.(nextHist);

      setProjects((prev) => {
        const nextItem: SavedRobotProject = {
          id,
          ownerId: uid ?? 'guest',
          name: cleanName,
          presetType,
          code,
          boardCodes,
          components: parts,
          wires,
          updatedAtMs: now,
          source: savedInCloud ? 'cloud' : 'local',
        };
        const idx = prev.findIndex((p) => p.id === id);
        const list = idx >= 0 ? prev.map((p, i) => (i === idx ? nextItem : p)) : [nextItem, ...prev];
        return list.sort((a, b) => (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0));
      });

      onSaved(id, cleanName);
      setSuccess(savedInCloud ? 'Saved to your account & added to History.' : 'Saved locally & added to History.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSnapshot = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    const cleanName = name.trim() || currentName || 'Untitled Build';
    const now = Date.now();
    try {
      let id = `hist_${now}_${Math.random().toString(36).slice(2, 6)}`;
      let inCloud = false;
      if (user) {
        try {
          id = await saveUserHistoryToCloud({
            kind: 'build',
            action: 'Snapshot',
            name: cleanName,
            presetType,
            code,
            boardCodes,
            components: parts,
            wires,
          });
          inCloud = true;
        } catch {
          inCloud = false;
        }
      }
      const nextHist = pushLocalHistory(uid, {
        id,
        kind: 'build',
        action: 'Snapshot',
        name: cleanName,
        presetType,
        code,
        boardCodes,
        components: parts,
        wires,
        createdAtMs: now,
        source: inCloud ? 'cloud' : 'local',
      });
      setHistory(nextHist);
      onHistoryChanged?.(nextHist);
      setSuccess(inCloud ? 'Snapshot saved to your cloud History.' : 'Snapshot saved to local History.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProject = async (proj: SavedRobotProject) => {
    setError(null);
    deleteLocalSavedBuild(uid, proj.id);
    setProjects((prev) => prev.filter((p) => p.id !== proj.id));
    if (user && proj.source === 'cloud') {
      try {
        await deleteCloudProject(proj.id);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Cloud delete failed.');
      }
    }
  };

  const handleDeleteHistory = async (entry: BuildHistoryRecord) => {
    const next = deleteLocalHistory(uid, entry.id);
    setHistory(next);
    onHistoryChanged?.(next);
    if (user && entry.source === 'cloud') {
      await deleteUserHistoryFromCloud(entry.id).catch(() => {});
    }
  };

  const handleClearHistory = async () => {
    const prevCloudIds = history.filter((h) => h.source === 'cloud').map((h) => h.id);
    clearLocalHistory(uid);
    setHistory([]);
    onHistoryChanged?.([]);
    if (user && prevCloudIds.length > 0) {
      await Promise.all(prevCloudIds.map((hid) => deleteUserHistoryFromCloud(hid).catch(() => {})));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
      <div className="w-full max-w-xl rounded-lg bg-[#161a20] border border-[#2a323e] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#2a323e] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Cloud className="w-4 h-4 text-[#e87d2a] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-sm font-semibold text-[#eef2f6] truncate">
                My Workspace
              </h2>
              <p className="text-[10px] text-[#8594a6] truncate">
                {user
                  ? `Private storage for ${user.displayName || user.email || 'your account'} · Cloud + Local`
                  : 'Local guest storage · Sign in to save privately across devices'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!user && (
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void signInWithGoogle()}
                className="px-2.5 py-1 rounded bg-[#e87d2a] hover:bg-[#f28d3b] text-[#111418] text-[11px] font-semibold cursor-pointer disabled:opacity-50"
              >
                {signingIn ? 'Signing in…' : 'Sign in'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-[#8594a6] hover:text-[#eef2f6] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-2.5 border-b border-[#2a323e] flex items-center gap-1 bg-[#14181e]">
          {(
            [
              { id: 'saved', label: `Saved Builds (${projects.length})`, icon: Save },
              { id: 'history', label: `History (${history.length})`, icon: History },
              { id: 'pcbs', label: `Custom PCBs (${customBoards.length})`, icon: CircuitBoard },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setError(null);
                setSuccess(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
                tab === id
                  ? 'border-[#e87d2a] text-[#eef2f6]'
                  : 'border-transparent text-[#8594a6] hover:text-[#cbd5e1]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {error && (
            <div className="px-3 py-2 rounded bg-[#381c1f] border border-[#7f1d1d] text-xs text-[#fca5a5]">
              {error}
            </div>
          )}
          {success && (
            <div className="px-3 py-2 rounded bg-[#142c24] border border-[#1f6a4f] text-xs text-[#6ee7b7]">
              {success}
            </div>
          )}

          {tab === 'saved' && (
            <>
              <div className="space-y-2">
                <label className="block text-xs text-[#98a6b8]">Save Current Build / Circuit</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={name}
                    maxLength={100}
                    onChange={(e) => setName(e.target.value)}
                    className="flex-1 px-3 py-2 rounded bg-[#1c222a] border border-[#2a323e] text-xs text-[#eef2f6]"
                    placeholder="My Smart Rover / IoT Sensor Bench"
                  />
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSave(false)}
                    className="px-3.5 py-2 rounded bg-[#e87d2a] hover:bg-[#f28d3b] text-[#111418] text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    {saving ? 'Saving…' : currentProjectId ? 'Update' : 'Save Build'}
                  </button>
                  {currentProjectId && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSave(true)}
                      className="px-3 py-2 rounded bg-[#232a34] hover:bg-[#2f3846] text-[#eef2f6] text-xs font-medium whitespace-nowrap cursor-pointer disabled:opacity-50"
                    >
                      Save Copy
                    </button>
                  )}
                </div>
                <div className="text-[11px] text-[#6c7a8c]">
                  Includes {parts.length} parts, {wires.length} wires,{' '}
                  {Object.keys(boardCodes).length || 1} board sketch(es), and custom PCB links.
                </div>
              </div>

              <div className="border-t border-[#2a323e] pt-3">
                <div className="text-xs font-medium text-[#98a6b8] mb-2">Your Saved Builds</div>
                {loading && projects.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[#6c7a8c]">Loading saved builds…</div>
                ) : projects.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[#6c7a8c]">
                    No saved builds yet. Save your current build or circuit above.
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                    {projects.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded bg-[#1c222a] border border-[#2a323e]"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-[#eef2f6] truncate">{p.name}</span>
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded ${
                                p.source === 'cloud'
                                  ? 'bg-[#142c24] text-[#6ee7b7]'
                                  : 'bg-[#252d38] text-[#98a6b8]'
                              }`}
                            >
                              {p.source === 'cloud' ? 'Cloud' : 'Local'}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#6c7a8c]">
                            {p.components.length} parts · {p.wires.length} wires ·{' '}
                            {p.updatedAtMs ? formatRelativeTime(p.updatedAtMs) : p.presetType}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onLoadProject(p);
                              onClose();
                            }}
                            className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#2a323e] hover:bg-[#374252] text-[11px] text-[#eef2f6] cursor-pointer"
                          >
                            <FolderOpen className="w-3 h-3" />
                            <span>Load</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteProject(p)}
                            title="Delete build"
                            className="p-1.5 rounded hover:bg-[#3f1d21] text-[#8594a6] hover:text-[#f87171] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'history' && (
            <>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-[#98a6b8]">
                  Restore any previous build or custom PCB snapshot without starting from scratch.
                </p>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveSnapshot()}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#e87d2a] hover:bg-[#f28d3b] text-[#111418] text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Snapshot Now</span>
                  </button>
                  {history.length > 0 && (
                    <button
                      type="button"
                      onClick={() => void handleClearHistory()}
                      className="px-2 py-1.5 rounded bg-[#232a34] hover:bg-[#3f1d21] text-[11px] text-[#98a6b8] hover:text-[#f87171] cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {loading && history.length === 0 ? (
                <div className="py-6 text-center text-xs text-[#6c7a8c]">Loading history…</div>
              ) : history.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#6c7a8c]">
                  No history snapshots yet. History saves automatically whenever you save a build, save a PCB, or switch presets.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                  {history.map((h) => (
                    <div
                      key={h.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded bg-[#1c222a] border border-[#2a323e]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-medium text-[#eef2f6] truncate">{h.name}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded ${
                              h.kind === 'pcb'
                                ? 'bg-[#172c3d] text-[#38bdf8]'
                                : 'bg-[#2a2319] text-[#fbbf24]'
                            }`}
                          >
                            {h.action}
                          </span>
                          <span className="text-[10px] text-[#6c7a8c]">
                            {formatRelativeTime(h.createdAtMs)}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#6c7a8c]">
                          {h.kind === 'pcb' && h.pcbData
                            ? `Custom PCB · ${h.pcbData.widthMm}×${h.pcbData.heightMm}mm · ${h.pcbData.components.length} footprints · ${h.pcbData.traces.length} traces`
                            : `${h.components.length} parts · ${h.wires.length} wires · ${h.source === 'cloud' ? 'Cloud' : 'Local'}`}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onRestoreHistory(h);
                            onClose();
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#2a323e] hover:bg-[#374252] text-[11px] text-[#eef2f6] cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Restore</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteHistory(h)}
                          title="Remove snapshot"
                          className="p-1.5 rounded hover:bg-[#3f1d21] text-[#8594a6] hover:text-[#f87171] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'pcbs' && (
            <>
              <p className="text-xs text-[#98a6b8]">
                Custom PCB designs saved privately for{' '}
                {user ? user.displayName || user.email || 'your account' : 'this browser profile'}.
              </p>
              {customBoards.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#6c7a8c]">
                  No custom PCBs yet. Design and save one in PCB Lab.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                  {customBoards.map((b) => {
                    const swatch = SOLDER_MASK_COLORS[b.solderMask]?.hex ?? '#145238';
                    return (
                      <div
                        key={b.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded bg-[#1c222a] border border-[#2a323e]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-4 h-4 rounded-sm border border-white/20 shrink-0"
                            style={{ backgroundColor: swatch }}
                            title={b.solderMask}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-[#eef2f6] truncate">{b.name}</div>
                            <div className="text-[11px] text-[#6c7a8c]">
                              {b.widthMm}×{b.heightMm}mm · {b.components.length} footprints · {b.traces.length} traces
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onOpenPcbInLab(b);
                              onClose();
                            }}
                            className="px-2 py-1 rounded bg-[#2a323e] hover:bg-[#374252] text-[11px] text-[#eef2f6] cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onInsertPcbOnRobot(b);
                              onClose();
                            }}
                            className="px-2 py-1 rounded bg-[#172c3d] hover:bg-[#1e3a52] text-[11px] text-[#38bdf8] cursor-pointer"
                          >
                            Place 3D
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePcb(b.id)}
                            title="Delete custom PCB"
                            className="p-1.5 rounded hover:bg-[#3f1d21] text-[#8594a6] hover:text-[#f87171] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
