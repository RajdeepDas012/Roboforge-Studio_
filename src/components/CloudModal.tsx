import { useEffect, useState } from 'react';
import { Cloud, FolderOpen, Trash2, X } from 'lucide-react';
import { useFirebaseAuth } from '../firebase/FirebaseProvider';
import {
  deleteCloudProject,
  listUserProjects,
  saveProjectToCloud,
  type SavedRobotProject,
} from '../firebase/projects';
import type { PlacedPart, WireConnection } from '../types/robotics';

interface CloudModalProps {
  open: boolean;
  onClose: () => void;
  currentProjectId: string | null;
  currentName: string;
  presetType: 'car' | 'drone' | 'custom';
  code: string;
  parts: PlacedPart[];
  wires: WireConnection[];
  onSaved: (id: string, name: string) => void;
  onLoadProject: (proj: SavedRobotProject) => void;
}

export function CloudModal({
  open,
  onClose,
  currentProjectId,
  currentName,
  presetType,
  code,
  parts,
  wires,
  onSaved,
  onLoadProject,
}: CloudModalProps) {
  const { user, authReady, signInWithGoogle, signingIn } = useFirebaseAuth();
  const [name, setName] = useState(currentName);
  const [projects, setProjects] = useState<SavedRobotProject[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(currentName);
    setError(null);
    setSuccess(null);
    if (authReady && user) {
      setLoading(true);
      listUserProjects()
        .then((items) => setProjects(items))
        .catch((err) => setError(err instanceof Error ? err.message : 'Could not load projects.'))
        .finally(() => setLoading(false));
    }
  }, [open, user, authReady, currentName]);

  if (!open) return null;

  const handleSave = async (asNew: boolean) => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const id = await saveProjectToCloud({
        id: asNew ? null : currentProjectId,
        name,
        presetType,
        code,
        components: parts,
        wires,
      });
      onSaved(id, name.trim() || 'Untitled Robot');
      setSuccess('Saved to cloud.');
      const refreshed = await listUserProjects();
      setProjects(refreshed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await deleteCloudProject(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-lg rounded-lg bg-[#161a20] border border-[#2a323e] shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#2a323e] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cloud className="w-4 h-4 text-[#e87d2a]" />
            <h2 className="font-display text-sm font-semibold text-[#eef2f6]">Cloud Projects</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#8594a6] hover:text-[#eef2f6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {!user ? (
            <div className="text-center py-6 space-y-3">
              <p className="text-sm text-[#cbd5e1]">
                Sign in with Google to save your robot builds, jumper wires, and firmware code to the cloud.
              </p>
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void signInWithGoogle()}
                className="px-4 py-2 rounded-md bg-[#e87d2a] hover:bg-[#f28d3b] text-[#111418] text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {signingIn ? 'Signing in…' : 'Sign in with Google'}
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <label className="block text-xs text-[#98a6b8]">Project Name</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={name}
                    maxLength={100}
                    onChange={(e) => setName(e.target.value)}
                    className="flex-1 px-3 py-2 rounded bg-[#1c222a] border border-[#2a323e] text-xs text-[#eef2f6]"
                    placeholder="My 4WD Rover"
                  />
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSave(false)}
                    className="px-3.5 py-2 rounded bg-[#e87d2a] hover:bg-[#f28d3b] text-[#111418] text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    {saving ? 'Saving…' : currentProjectId ? 'Update' : 'Save'}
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
              </div>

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

              <div className="border-t border-[#2a323e] pt-3">
                <div className="text-xs font-medium text-[#98a6b8] mb-2">Saved Builds</div>
                {loading ? (
                  <div className="py-6 text-center text-xs text-[#6c7a8c]">Loading projects…</div>
                ) : projects.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[#6c7a8c]">
                    No saved builds yet. Save your current robot above.
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {projects.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded bg-[#1c222a] border border-[#2a323e]"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[#eef2f6] truncate">{p.name}</div>
                          <div className="text-[11px] text-[#6c7a8c]">
                            {p.components.length} parts · {p.wires.length} wires · {p.presetType}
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
                            onClick={() => void handleDelete(p.id)}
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
        </div>
      </div>
    </div>
  );
}
