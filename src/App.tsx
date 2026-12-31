import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Cable,
  Camera,
  CircuitBoard,
  Cloud,
  Compass,
  Eye,
  Gamepad2,
  Grid3x3,
  History,
  LogOut,
  MousePointer2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Play,
  RotateCcw,
  RotateCw,
  Square,
  Trash2,
  TrendingUp,
  Triangle,
  Video,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { CloudModal, type WorkspaceModalTab } from './components/CloudModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LeftSidebar } from './components/LeftSidebar';
import { PcbStudio } from './components/PcbStudio';
import { RightSidebar, type AiBuildPlan } from './components/RightSidebar';
import { Viewport3D } from './components/Viewport3D';
import { useFirebaseAuth } from './firebase/FirebaseProvider';
import {
  deleteUserPcbFromCloud,
  listUserPcbs,
  listUserProjects,
  saveProjectToCloud,
  saveUserHistoryToCloud,
  saveUserPcbToCloud,
  type SavedRobotProject,
} from './firebase/projects';
import { getPartDef, getPresetData, isMcuType } from './sim/catalog';
import {
  exportCombinedRunCsv,
  exportSerialLogsCsv,
  exportTelemetryCsv,
  getZoneName,
} from './sim/csvExport';
import {
  createPcbTemplate,
} from './sim/pcbStorage';
import { analyzeRobotAssembly } from './sim/physics';
import {
  loadLocalUserPcbs,
  loadLocalWorkspaceSession,
  pushLocalHistory,
  saveLocalUserPcbs,
  saveLocalWorkspaceSession,
  type BuildHistoryRecord,
} from './sim/userStorage';
import type { CustomPcbDesign } from './types/pcb';
import type {
  AppMode,
  ArenaObstacle,
  ArenaObstacleKind,
  BuildTool,
  CameraPreset,
  ManualInputState,
  McuPartType,
  PartType,
  PlacedPart,
  PresetKey,
  RightTab,
  SerialEntry,
  TelemetrySnapshot,
  WireConnection,
} from './types/robotics';

const INITIAL_PRESET = getPresetData('car');

const INITIAL_TELEMETRY: TelemetrySnapshot = {
  ultrasonicCm: 400,
  altitudeM: 0,
  speedMs: 0,
  pitchDeg: 0,
  rollDeg: 0,
  yawDeg: 0,
  motorLeft: 0,
  motorRight: 0,
  servoAngle: 90,
  throttles: [0, 0, 0, 0],
  simTime: 0,
  x: 0,
  z: 0,
  robotKind: 'car',
  colliding: false,
  activePins: {},
};

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export default function App() {
  const { user, signingIn, signInWithGoogle, signOutUser } = useFirebaseAuth();

  // Workspace layout state (collapse sidebars automatically on narrow mobile viewports)
  const [leftOpen, setLeftOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 960 : true
  );
  const [rightOpen, setRightOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 960 : true
  );
  const [cloudOpen, setCloudOpen] = useState(false);
  const [showTouchPad, setShowTouchPad] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [soundVolume, setSoundVolume] = useState(0.55);

  // Project / Robot state
  const [projectId, setProjectId] = useState<string | null>(null);
  const [projectName, setProjectName] = useState(INITIAL_PRESET.name);
  const [presetType, setPresetType] = useState<'car' | 'drone' | 'custom'>(INITIAL_PRESET.presetType);
  const [parts, setParts] = useState<PlacedPart[]>(INITIAL_PRESET.components);
  const [wires, setWires] = useState<WireConnection[]>(INITIAL_PRESET.wires);
  const [code, setCode] = useState<string>(INITIAL_PRESET.code);
  const [boardCodes, setBoardCodes] = useState<Record<string, string>>(() => {
    const firstMcu = INITIAL_PRESET.components.find((p) => isMcuType(p.type));
    if (INITIAL_PRESET.boardCodes) return INITIAL_PRESET.boardCodes;
    return firstMcu ? { [firstMcu.id]: INITIAL_PRESET.code } : {};
  });
  const [activeMcuId, setActiveMcuId] = useState<string | null>(
    () => INITIAL_PRESET.components.find((p) => isMcuType(p.type))?.id ?? null
  );
  const [uploadBoardNonce, setUploadBoardNonce] = useState<{ boardId: string; nonce: number } | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [detectedLanguage, setDetectedLanguage] = useState<'arduino-cpp' | 'hybrid-js'>('arduino-cpp');
  const [codeWarnings, setCodeWarnings] = useState<string[]>([]);

  // Custom PCB Library & active PCB Lab design (strictly isolated per user — new accounts start empty)
  const [cloudTab, setCloudTab] = useState<WorkspaceModalTab>('saved');
  const [customBoards, setCustomBoards] = useState<CustomPcbDesign[]>([]);
  const [activePcbDesign, setActivePcbDesign] = useState<CustomPcbDesign>(() =>
    createPcbTemplate('blank')
  );
  const [accountSyncReady, setAccountSyncReady] = useState(false);
  const prevUidRef = useRef<string | null>(null);
  const lastAutosaveSigRef = useRef<string>('');

  // Interaction & simulation mode state
  const [mode, setMode] = useState<AppMode>('build');
  const [buildTool, setBuildTool] = useState<BuildTool>('select');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('chase');
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [pendingPin, setPendingPin] = useState<{ partId: string; pinId: string } | null>(null);
  const [rightTab, setRightTab] = useState<RightTab>('code');

  // Interactive physics arena obstacles spawned by user
  const [customObstacles, setCustomObstacles] = useState<ArenaObstacle[]>([]);
  const [spawnTool, setSpawnTool] = useState<ArenaObstacleKind | null>(null);
  const [spawnRotation, setSpawnRotation] = useState<number>(0);

  // Nonces for imperative viewport triggers
  const [runNonce, setRunNonce] = useState(0);
  const [resetNonce, setResetNonce] = useState(0);
  const [frameNonce, setFrameNonce] = useState(0);

  // Telemetry & Serial Console + Post-Run CSV recording buffer
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>(INITIAL_TELEMETRY);
  const [ultrasonicHistory, setUltrasonicHistory] = useState<number[]>(() => Array(32).fill(400));
  const [serialLogs, setSerialLogs] = useState<SerialEntry[]>([]);
  const [recordedCount, setRecordedCount] = useState(0);
  const [activeTouchDir, setActiveTouchDir] = useState<string | null>(null);
  const telemetryHistoryRef = useRef<TelemetrySnapshot[]>([]);
  const serialIdRef = useRef(1);

  // Manual Override ref shared directly with physics loop
  const [manualEnabled, setManualEnabled] = useState(false);
  const manualRef = useRef<ManualInputState>({
    overrideEnabled: false,
    forward: 0,
    turn: 0,
    throttle: 52,
    pitchCmd: 0,
    rollCmd: 0,
    yawCmd: 0,
    leftMotor: 0,
    rightMotor: 0,
    servoAngle: 90,
  });

  const handleManualEnabledChange = useCallback((enabled: boolean) => {
    setManualEnabled(enabled);
    manualRef.current.overrideEnabled = enabled;
  }, []);

  const pushSerial = useCallback((level: 'info' | 'warn' | 'error', message: string, simTime: number) => {
    setSerialLogs((prev) => {
      const next = [...prev, { id: serialIdRef.current++, time: simTime, level, message }];
      return next.length > 160 ? next.slice(next.length - 160) : next;
    });
  }, []);

  const handleCodeMeta = useCallback((lang: 'arduino-cpp' | 'hybrid-js', warnings: string[]) => {
    setDetectedLanguage(lang);
    setCodeWarnings(warnings);
  }, []);

  const mcuParts = parts.filter((p) => isMcuType(p.type));
  const resolvedActiveMcuId =
    activeMcuId && mcuParts.some((m) => m.id === activeMcuId)
      ? activeMcuId
      : mcuParts[0]?.id ?? null;

  const activeBoardType: McuPartType =
    (mcuParts.find((p) => p.id === resolvedActiveMcuId)?.type as McuPartType | undefined) ?? 'esp32';

  const handleCodeChange = useCallback((next: string) => {
    setCode(next);
    if (resolvedActiveMcuId) {
      setBoardCodes((prev) => ({ ...prev, [resolvedActiveMcuId]: next }));
    }
  }, [resolvedActiveMcuId]);

  const handleSelectMcu = useCallback((id: string) => {
    setActiveMcuId(id);
    setBoardCodes((prev) => {
      if (prev[id] !== undefined) {
        setCode(prev[id]);
        return prev;
      }
      setCode(code);
      return { ...prev, [id]: code };
    });
  }, [code]);

  const handleUploadSingleBoard = useCallback((boardId: string) => {
    setUploadBoardNonce((prev) => ({ boardId, nonce: (prev?.nonce ?? 0) + 1 }));
    setRightTab('serial');
  }, []);

  const handleChangeBoard = useCallback((nextType: McuPartType) => {
    const def = getPartDef(nextType);
    const validPinIds = new Set(def.pins.map((p) => p.id));
    const existing = parts.find((p) => p.id === resolvedActiveMcuId) ?? parts.find((p) => isMcuType(p.type));
    if (existing) {
      setParts((prev) =>
        prev.map((p) =>
          p.id === existing.id
            ? { ...p, type: nextType, label: def.name.split(' ')[0] }
            : p
        )
      );
      setWires((prev) =>
        prev.filter((w) => {
          if (w.fromPartId === existing.id && !validPinIds.has(w.fromPinId)) return false;
          if (w.toPartId === existing.id && !validPinIds.has(w.toPinId)) return false;
          return true;
        })
      );
      setSelectedPartId(existing.id);
      setActiveMcuId(existing.id);
    } else {
      const id = makeId(nextType.replace(/-/g, '_'));
      setParts((prev) =>
        prev.length >= 100
          ? prev
          : [
              ...prev,
              {
                id,
                type: nextType,
                label: def.name.split(' ')[0],
                position: [0, def.defaultMountHeight, 0],
                rotationY: 0,
              },
            ]
      );
      setSelectedPartId(id);
      setActiveMcuId(id);
      setBoardCodes((prev) => ({ ...prev, [id]: code }));
    }
    setPresetType('custom');
    pushSerial('info', `Target board switched to ${def.name}.`, telemetry.simTime);
  }, [parts, resolvedActiveMcuId, code, pushSerial, telemetry.simTime]);

  const resetRecording = useCallback(() => {
    telemetryHistoryRef.current = [];
    setRecordedCount(0);
  }, []);

  const handleTelemetry = useCallback((snap: TelemetrySnapshot) => {
    setTelemetry(snap);
    setUltrasonicHistory((prev) => {
      const next = prev.length >= 36 ? prev.slice(prev.length - 35) : [...prev];
      next.push(snap.ultrasonicCm);
      return next;
    });
    const hist = telemetryHistoryRef.current;
    if (hist.length >= 10000) {
      hist.shift();
    }
    hist.push({
      ...snap,
      throttles: [...snap.throttles] as [number, number, number, number],
      activePins: { ...snap.activePins },
    });
    setRecordedCount(hist.length);
  }, []);

  const handleExportTelemetryCsv = useCallback(() => {
    exportTelemetryCsv(telemetryHistoryRef.current, projectName);
  }, [projectName]);

  const handleExportSerialCsv = useCallback(() => {
    exportSerialLogsCsv(serialLogs, projectName);
  }, [serialLogs, projectName]);

  const handleExportCombinedCsv = useCallback(() => {
    exportCombinedRunCsv(telemetryHistoryRef.current, serialLogs, projectName);
  }, [serialLogs, projectName]);

  // Strict per-user account isolation: on sign-in, sign-out, or account switch,
  // clear the previous user's state and load ONLY the active user's own data (or empty default storage).
  useEffect(() => {
    const uid = user?.uid ?? null;
    const prevUid = prevUidRef.current;
    prevUidRef.current = uid;
    setAccountSyncReady(false);

    // Sign-out (prevUid existed, now null): reset back to clean empty default storage so next user can't see previous work
    if (!uid) {
      setCustomBoards([]);
      setActivePcbDesign(createPcbTemplate('blank'));
      if (prevUid) {
        const blank = getPresetData('blank');
        setProjectId(null);
        setProjectName(blank.name);
        setPresetType(blank.presetType);
        setParts([]);
        setWires([]);
        setBoardCodes({});
        setActiveMcuId(null);
        setCode(blank.code);
        setSelectedPartId(null);
        setPendingPin(null);
        setSerialLogs([]);
        lastAutosaveSigRef.current = '';
        setResetNonce((n) => n + 1);
        setFrameNonce((n) => n + 1);
      }
      setAccountSyncReady(true);
      return;
    }

    // Signed-in user: load ONLY this user's own PCBs & latest workspace session (empty if brand-new account!)
    const localBoards = loadLocalUserPcbs(uid);
    setCustomBoards(localBoards);
    setActivePcbDesign(localBoards[0] ?? createPcbTemplate('blank'));

    const localSession = loadLocalWorkspaceSession(uid);
    if (localSession) {
      const firstMcu = localSession.parts.find((p) => isMcuType(p.type));
      setProjectId(localSession.projectId);
      setProjectName(localSession.projectName);
      setPresetType(localSession.presetType);
      setParts(localSession.parts);
      setWires(localSession.wires);
      setBoardCodes(localSession.boardCodes || {});
      setActiveMcuId(firstMcu?.id ?? null);
      setCode(localSession.code);
      setSelectedPartId(null);
      setPendingPin(null);
      lastAutosaveSigRef.current = JSON.stringify({
        n: localSession.projectName,
        pt: localSession.presetType,
        p: localSession.parts.map((x) => [x.id, x.type, x.position, x.rotationY, x.customBoardId]),
        w: localSession.wires.map((x) => [x.fromPartId, x.fromPinId, x.toPartId, x.toPinId]),
        c: localSession.code,
        bc: localSession.boardCodes || {},
      });
    } else {
      // Brand-new account with nothing saved yet -> clean blank default storage!
      const blank = getPresetData('blank');
      setProjectId(null);
      setProjectName(blank.name);
      setPresetType('custom');
      setParts([]);
      setWires([]);
      setBoardCodes({});
      setActiveMcuId(null);
      setCode(blank.code);
      setSelectedPartId(null);
      setPendingPin(null);
      setSerialLogs([]);
      lastAutosaveSigRef.current = '';
    }

    let cancelled = false;
    Promise.all([
      listUserPcbs().catch(() => [] as CustomPcbDesign[]),
      listUserProjects().catch(() => [] as SavedRobotProject[]),
    ])
      .then(([cloudBoards, cloudProjects]) => {
        if (cancelled) return;
        const mergedMap = new Map<string, CustomPcbDesign>();
        localBoards.forEach((b) => mergedMap.set(b.id, b));
        cloudBoards.forEach((b) => mergedMap.set(b.id, b));
        const merged = Array.from(mergedMap.values()).sort((a, b) => b.updatedAt - a.updatedAt);
        saveLocalUserPcbs(uid, merged);
        setCustomBoards(merged);
        setActivePcbDesign(merged[0] ?? createPcbTemplate('blank'));

        // If user had no local session on this device, restore their latest cloud saved build (if any)
        if (!localSession && cloudProjects.length > 0) {
          const latest = cloudProjects[0];
          const firstMcu = latest.components.find((p) => isMcuType(p.type));
          const nextBc =
            latest.boardCodes && Object.keys(latest.boardCodes).length > 0
              ? latest.boardCodes
              : firstMcu
              ? { [firstMcu.id]: latest.code }
              : {};
          setProjectId(latest.id);
          setProjectName(latest.name);
          setPresetType(latest.presetType);
          setParts(latest.components);
          setWires(latest.wires);
          setBoardCodes(nextBc);
          setActiveMcuId(firstMcu?.id ?? null);
          setCode(firstMcu ? nextBc[firstMcu.id] ?? latest.code : latest.code);
          lastAutosaveSigRef.current = JSON.stringify({
            n: latest.name,
            pt: latest.presetType,
            p: latest.components.map((x) => [x.id, x.type, x.position, x.rotationY, x.customBoardId]),
            w: latest.wires.map((x) => [x.fromPartId, x.fromPinId, x.toPartId, x.toPinId]),
            c: firstMcu ? nextBc[firstMcu.id] ?? latest.code : latest.code,
            bc: nextBc,
          });
        }
      })
      .finally(() => {
        if (!cancelled) setAccountSyncReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [user?.uid]);

  // Automatic debounced save to signed-in user's account (local immediately + cloud after 4.5s idle, skipping no-op writes)
  useEffect(() => {
    const uid = user?.uid ?? null;
    if (!uid || !accountSyncReady) return;
    if (parts.length === 0 && wires.length === 0 && !projectId) return;

    const sig = JSON.stringify({
      n: projectName,
      pt: presetType,
      p: parts.map((x) => [x.id, x.type, x.position, x.rotationY, x.customBoardId]),
      w: wires.map((x) => [x.fromPartId, x.fromPinId, x.toPartId, x.toPinId]),
      c: code,
      bc: boardCodes,
    });
    if (sig === lastAutosaveSigRef.current) return;

    const localTimer = window.setTimeout(() => {
      saveLocalWorkspaceSession(uid, {
        projectId,
        projectName,
        presetType,
        parts,
        wires,
        code,
        boardCodes,
        updatedAtMs: Date.now(),
      });
    }, 600);

    const cloudTimer = window.setTimeout(() => {
      lastAutosaveSigRef.current = sig;
      const targetId = projectId ?? `autosave_${uid.slice(0, 24)}`;
      saveProjectToCloud({
        id: targetId,
        name: projectName,
        presetType,
        code,
        boardCodes,
        components: parts,
        wires,
      })
        .then((savedId) => {
          if (!projectId) setProjectId(savedId);
        })
        .catch(() => {
          // Local scoped session is already saved; cloud sync retries on next edit
        });
    }, 4500);

    return () => {
      window.clearTimeout(localTimer);
      window.clearTimeout(cloudTimer);
    };
  }, [user?.uid, accountSyncReady, projectId, projectName, presetType, parts, wires, code, boardCodes]);

  const recordHistorySnapshot = useCallback(
    (
      action: string,
      opts?: {
        kind?: 'build' | 'pcb';
        name?: string;
        presetType?: 'car' | 'drone' | 'custom';
        code?: string;
        boardCodes?: Record<string, string>;
        components?: PlacedPart[];
        wires?: WireConnection[];
        pcbData?: CustomPcbDesign;
      }
    ) => {
      const uid = user?.uid ?? null;
      const now = Date.now();
      const kind = opts?.kind ?? 'build';
      const entryName = opts?.name ?? projectName;
      const entryPreset = opts?.presetType ?? presetType;
      const entryCode = opts?.code ?? code;
      const entryBoardCodes = opts?.boardCodes ?? boardCodes;
      const entryParts = opts?.components ?? parts;
      const entryWires = opts?.wires ?? wires;

      pushLocalHistory(uid, {
        id: `hist_${now}_${Math.random().toString(36).slice(2, 6)}`,
        kind,
        action,
        name: entryName,
        presetType: entryPreset,
        code: entryCode,
        boardCodes: entryBoardCodes,
        components: entryParts,
        wires: entryWires,
        pcbData: opts?.pcbData,
        createdAtMs: now,
        source: uid ? 'cloud' : 'local',
      });

      if (uid) {
        saveUserHistoryToCloud({
          kind,
          action,
          name: entryName,
          presetType: entryPreset,
          code: entryCode,
          boardCodes: entryBoardCodes,
          components: entryParts,
          wires: entryWires,
          pcbData: opts?.pcbData,
        }).catch(() => {});
      }
    },
    [user?.uid, projectName, presetType, code, boardCodes, parts, wires]
  );

  const loadPreset = useCallback((key: PresetKey) => {
    if (parts.length > 0) {
      recordHistorySnapshot('Before Preset');
    }
    const data = getPresetData(key);
    const firstMcu = data.components.find((p) => isMcuType(p.type));
    const nextBoardCodes: Record<string, string> = data.boardCodes
      ? { ...data.boardCodes }
      : firstMcu
      ? { [firstMcu.id]: data.code }
      : {};
    setProjectId(null);
    setProjectName(data.name);
    setPresetType(data.presetType);
    setParts(data.components);
    setWires(data.wires);
    setBoardCodes(nextBoardCodes);
    setActiveMcuId(firstMcu?.id ?? null);
    setCode(firstMcu ? nextBoardCodes[firstMcu.id] ?? data.code : data.code);
    setCodeError(null);
    setSelectedPartId(null);
    setPendingPin(null);
    setSerialLogs([]);
    resetRecording();
    setUltrasonicHistory(Array(32).fill(400));
    setMode('build');
    setResetNonce((n) => n + 1);
    setFrameNonce((n) => n + 1);
  }, [resetRecording, parts.length, recordHistorySnapshot]);

  const addBuildFromPreset = useCallback((key: PresetKey) => {
    const data = getPresetData(key);
    const maxX = parts.reduce((acc, p) => Math.max(acc, p.position[0]), -1.2);
    const offsetX = parts.length === 0 ? 0 : Math.min(5.0, Math.round((maxX + 2.2) * 100) / 100);
    const idMap = new Map<string, string>();
    const existingIds = new Set(parts.map((p) => p.id));
    const addedParts: PlacedPart[] = [];
    for (const raw of data.components) {
      if (parts.length + addedParts.length >= 100) break;
      let nextId = raw.id;
      while (existingIds.has(nextId)) {
        nextId = makeId(raw.type.replace(/-/g, '_'));
      }
      existingIds.add(nextId);
      idMap.set(raw.id, nextId);
      addedParts.push({
        ...raw,
        id: nextId,
        position: [
          Math.round((raw.position[0] + offsetX) * 100) / 100,
          raw.position[1],
          raw.position[2],
        ],
      });
    }
    const addedWires: WireConnection[] = [];
    for (const w of data.wires) {
      if (wires.length + addedWires.length >= 180) break;
      addedWires.push({
        ...w,
        id: makeId('w'),
        fromPartId: idMap.get(w.fromPartId) ?? w.fromPartId,
        toPartId: idMap.get(w.toPartId) ?? w.toPartId,
      });
    }
    const newBoardCodes: Record<string, string> = {};
    let firstAddedMcu: string | null = null;
    for (const raw of data.components) {
      if (!isMcuType(raw.type)) continue;
      const mapped = idMap.get(raw.id);
      if (!mapped) continue;
      const src = data.boardCodes?.[raw.id] ?? data.code;
      newBoardCodes[mapped] = src;
      if (!firstAddedMcu) firstAddedMcu = mapped;
    }
    setParts((prev) => [...prev, ...addedParts]);
    setWires((prev) => [...prev, ...addedWires]);
    setBoardCodes((prev) => ({ ...prev, ...newBoardCodes }));
    if (firstAddedMcu) {
      setActiveMcuId(firstAddedMcu);
      setCode(newBoardCodes[firstAddedMcu]);
    }
    setPresetType('custom');
    setMode('build');
    setFrameNonce((n) => n + 1);
    pushSerial('info', `Added "${data.name}" side-by-side (+${addedParts.length} parts).`, 0);
  }, [parts, wires, pushSerial]);

  const handleLoadCloudProject = useCallback((proj: SavedRobotProject) => {
    if (parts.length > 0) {
      recordHistorySnapshot('Before Load');
    }
    const firstMcu = proj.components.find((p) => isMcuType(p.type));
    const nextBoardCodes =
      proj.boardCodes && Object.keys(proj.boardCodes).length > 0
        ? { ...proj.boardCodes }
        : firstMcu
        ? { [firstMcu.id]: proj.code }
        : {};
    setProjectId(proj.id);
    setProjectName(proj.name);
    setPresetType(proj.presetType);
    setParts(proj.components);
    setWires(proj.wires);
    setBoardCodes(nextBoardCodes);
    setActiveMcuId(firstMcu?.id ?? null);
    setCode(firstMcu ? nextBoardCodes[firstMcu.id] ?? proj.code : proj.code);
    setCodeError(null);
    setSelectedPartId(null);
    setPendingPin(null);
    setSerialLogs([]);
    resetRecording();
    setMode('build');
    setResetNonce((n) => n + 1);
    setFrameNonce((n) => n + 1);
  }, [resetRecording, parts.length, recordHistorySnapshot]);

  const handleRestoreHistory = useCallback((entry: BuildHistoryRecord) => {
    if (entry.kind === 'pcb' && entry.pcbData) {
      const uid = user?.uid ?? null;
      const restored: CustomPcbDesign = { ...entry.pcbData, updatedAt: Date.now() };
      setCustomBoards((prev) => {
        const idx = prev.findIndex((b) => b.id === restored.id);
        const next = idx >= 0 ? prev.map((b, i) => (i === idx ? restored : b)) : [restored, ...prev];
        saveLocalUserPcbs(uid, next);
        return next;
      });
      setActivePcbDesign(restored);
      setMode('pcb');
      pushSerial('info', `Restored custom PCB "${restored.name}" from History.`, 0);
      return;
    }
    const firstMcu = entry.components.find((p) => isMcuType(p.type));
    const nextBoardCodes =
      entry.boardCodes && Object.keys(entry.boardCodes).length > 0
        ? { ...entry.boardCodes }
        : firstMcu
        ? { [firstMcu.id]: entry.code }
        : {};
    setProjectId(null);
    setProjectName(entry.name);
    setPresetType(entry.presetType);
    setParts(entry.components);
    setWires(entry.wires);
    setBoardCodes(nextBoardCodes);
    setActiveMcuId(firstMcu?.id ?? null);
    setCode(firstMcu ? nextBoardCodes[firstMcu.id] ?? entry.code : entry.code);
    setCodeError(null);
    setSelectedPartId(null);
    setPendingPin(null);
    setSerialLogs([]);
    resetRecording();
    setMode('build');
    setResetNonce((n) => n + 1);
    setFrameNonce((n) => n + 1);
    pushSerial('info', `Restored "${entry.name}" (${entry.action}) from History.`, 0);
  }, [user?.uid, resetRecording, pushSerial]);

  const addPart = useCallback((type: PartType, customPos?: [number, number, number]) => {
    const def = getPartDef(type);
    const id = makeId(type.replace(/-/g, '_'));
    const hasChassis = parts.some(
      (p) =>
        p.type === '4wd-chassis' ||
        p.type === 'quad-chassis' ||
        p.type === 'robodog-chassis' ||
        p.type === 'hexapod-chassis'
    );
    const isMechanicalBase =
      type === '4wd-chassis' ||
      type === 'quad-chassis' ||
      type === 'robodog-chassis' ||
      type === 'hexapod-chassis' ||
      type === 'bo-motor-wheel' ||
      type === 'mecanum-wheel' ||
      type === 'robot-leg-3dof' ||
      type === 'brushless-rotor';
    const mountY = !hasChassis && !isMechanicalBase ? 0.02 : def.defaultMountHeight;
    let position: [number, number, number];
    if (customPos) {
      position = [customPos[0], mountY, customPos[2]];
    } else if (!hasChassis && !isMechanicalBase) {
      const col = parts.length % 4;
      const row = Math.floor(parts.length / 4);
      position = [
        Math.round((-0.9 + col * 0.62) * 100) / 100,
        mountY,
        Math.round((-0.35 + row * 0.56) * 100) / 100,
      ];
    } else {
      const offset = (parts.length % 5) * 0.12 - 0.24;
      position = [Math.round(offset * 100) / 100, mountY, 0];
    }
    setParts((prev) => {
      if (prev.length >= 100) return prev;
      return [...prev, { id, type, label: def.name.split(' ')[0], position, rotationY: 0 }];
    });
    if (isMcuType(type)) {
      const starter = `// ${def.name} Node\nvoid setup() {\n  Serial.begin(115200);\n  Serial.println("${def.name} ready.");\n}\n\nvoid loop() {\n  var msg = readMsg("bus");\n  if (msg) Serial.println("RX: " + msg);\n}\n`;
      setBoardCodes((prev) => ({ ...prev, [id]: starter }));
      setActiveMcuId(id);
      setCode(starter);
    }
    setSelectedPartId(id);
    setPresetType('custom');
  }, [parts]);

  const handleSaveCustomBoard = useCallback((board: CustomPcbDesign) => {
    const uid = user?.uid ?? null;
    const updated: CustomPcbDesign = { ...board, updatedAt: Date.now() };
    setCustomBoards((prev) => {
      const idx = prev.findIndex((b) => b.id === updated.id);
      const next =
        idx >= 0
          ? prev.map((b, i) => (i === idx ? updated : b))
          : [updated, ...prev];
      saveLocalUserPcbs(uid, next);
      return next;
    });
    setActivePcbDesign(updated);
    if (uid) {
      saveUserPcbToCloud(updated).catch(() => {});
    }
    recordHistorySnapshot('Custom PCB', {
      kind: 'pcb',
      name: updated.name,
      presetType: 'custom',
      code: '',
      components: [],
      wires: [],
      pcbData: updated,
    });
  }, [user?.uid, recordHistorySnapshot]);

  const handleDeleteCustomBoard = useCallback((boardId: string) => {
    const uid = user?.uid ?? null;
    setCustomBoards((prev) => {
      const next = prev.filter((b) => b.id !== boardId);
      saveLocalUserPcbs(uid, next);
      return next;
    });
    setParts((prev) => prev.filter((p) => p.customBoardId !== boardId));
    if (uid) {
      deleteUserPcbFromCloud(boardId).catch(() => {});
    }
  }, [user?.uid]);

  const handleAddCustomBoardToRobot = useCallback((board: CustomPcbDesign) => {
    const uid = user?.uid ?? null;
    // Ensure board is persisted in library so Viewport3D always resolves its geometry/texture
    const updated: CustomPcbDesign = { ...board, updatedAt: Date.now() };
    setCustomBoards((prev) => {
      const idx = prev.findIndex((b) => b.id === updated.id);
      const next =
        idx >= 0
          ? prev.map((b, i) => (i === idx ? updated : b))
          : [updated, ...prev];
      saveLocalUserPcbs(uid, next);
      return next;
    });
    if (uid) {
      saveUserPcbToCloud(updated).catch(() => {});
    }
    setActivePcbDesign(updated);
    const id = makeId('pcb');
    setParts((prev) => {
      if (prev.length >= 100) return prev;
      return [
        ...prev,
        {
          id,
          type: 'custom-pcb',
          customBoardId: updated.id,
          label: updated.name.slice(0, 22) || 'Custom PCB',
          position: [0, 0.44, 0],
          rotationY: 0,
        },
      ];
    });
    setSelectedPartId(id);
    setPresetType('custom');
    setMode('build');
    setFrameNonce((n) => n + 1);
    pushSerial('info', `Added custom PCB "${updated.name}" to workbench.`, 0);
  }, [pushSerial]);

  const handleApplyAiBuildPlan = useCallback((plan: AiBuildPlan) => {
    if (plan.actionMode === 'replace' && parts.length > 0) {
      recordHistorySnapshot('Before AI Build');
    }
    if (plan.actionMode === 'replace') {
      const firstMcu = plan.components.find((p) => isMcuType(p.type));
      setProjectId(null);
      setProjectName(plan.projectName || 'AI Custom Build');
      setPresetType(plan.presetType || 'custom');
      setParts(plan.components.slice(0, 100));
      setWires(plan.wires.slice(0, 180));
      setActiveMcuId(firstMcu?.id ?? null);
      setBoardCodes(firstMcu && plan.code ? { [firstMcu.id]: plan.code } : {});
      setSelectedPartId(null);
      setPendingPin(null);
      setSerialLogs([]);
      resetRecording();
      setUltrasonicHistory(Array(32).fill(400));
    } else {
      const idMap = new Map<string, string>();
      setParts((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const additions: PlacedPart[] = [];
        for (const raw of plan.components) {
          if (prev.length + additions.length >= 100) break;
          let nextId = raw.id;
          while (existingIds.has(nextId)) {
            nextId = makeId(raw.type.replace(/-/g, '_'));
          }
          existingIds.add(nextId);
          idMap.set(raw.id, nextId);
          additions.push({ ...raw, id: nextId });
        }
        return [...prev, ...additions];
      });
      setWires((prev) => {
        const additions: WireConnection[] = [];
        for (const w of plan.wires) {
          if (prev.length + additions.length >= 180) break;
          const fromPartId = idMap.get(w.fromPartId) ?? w.fromPartId;
          const toPartId = idMap.get(w.toPartId) ?? w.toPartId;
          additions.push({ ...w, id: makeId('w'), fromPartId, toPartId });
        }
        return [...prev, ...additions];
      });
      if (plan.projectName) setProjectName(plan.projectName);
      setPresetType(plan.presetType || 'custom');
    }

    if (plan.code && plan.code.trim()) {
      setCode(plan.code);
    }
    setCodeError(null);
    setMode('build');
    setResetNonce((n) => n + 1);
    setFrameNonce((n) => n + 1);
    pushSerial('info', `AI Build applied: ${plan.projectName} (${plan.components.length} parts, ${plan.wires.length} wires).`, 0);
  }, [pushSerial, resetRecording, parts.length, recordHistorySnapshot]);

  const handleMovePart = useCallback((id: string, pos: [number, number, number]) => {
    setParts((prev) => prev.map((p) => (p.id === id ? { ...p, position: pos } : p)));
  }, []);

  const handleRotatePart = useCallback((id: string) => {
    setParts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, rotationY: p.rotationY + Math.PI / 2 } : p))
    );
  }, []);

  const handleDuplicatePart = useCallback((id: string) => {
    setParts((prev) => {
      if (prev.length >= 100) return prev;
      const src = prev.find((p) => p.id === id);
      if (!src) return prev;
      const copyId = makeId(src.type.replace(/-/g, '_'));
      setSelectedPartId(copyId);
      return [
        ...prev,
        {
          ...src,
          id: copyId,
          label: `${src.label} Copy`,
          position: [src.position[0] + 0.25, src.position[1], src.position[2] + 0.25],
        },
      ];
    });
  }, []);

  const handleDeletePart = useCallback((id: string) => {
    setParts((prev) => prev.filter((p) => p.id !== id));
    setWires((prev) => prev.filter((w) => w.fromPartId !== id && w.toPartId !== id));
    setSelectedPartId((cur) => (cur === id ? null : cur));
    setPendingPin((cur) => (cur?.partId === id ? null : cur));
  }, []);

  const handleDeleteWire = useCallback((id: string) => {
    setWires((prev) => prev.filter((w) => w.id !== id));
  }, []);

  const handlePinClick = useCallback((partId: string, pinId: string) => {
    setPendingPin((prev) => {
      if (!prev) return { partId, pinId };
      if (prev.partId === partId && prev.pinId === pinId) return null;
      if (prev.partId === partId) return { partId, pinId };

      const fromPart = parts.find((p) => p.id === prev.partId);
      const fromDef = fromPart ? getPartDef(fromPart.type) : null;
      const fromPin = fromDef?.pins.find((p) => p.id === prev.pinId);
      const color = fromPin?.defaultColor || '#f59e0b';

      setWires((cur) => {
        if (cur.length >= 180) return cur;
        const exists = cur.some(
          (w) =>
            (w.fromPartId === prev.partId &&
              w.fromPinId === prev.pinId &&
              w.toPartId === partId &&
              w.toPinId === pinId) ||
            (w.fromPartId === partId &&
              w.fromPinId === pinId &&
              w.toPartId === prev.partId &&
              w.toPinId === prev.pinId)
        );
        if (exists) return cur;
        return [
          ...cur,
          {
            id: makeId('w'),
            fromPartId: prev.partId,
            fromPinId: prev.pinId,
            toPartId: partId,
            toPinId: pinId,
            color,
          },
        ];
      });
      return null;
    });
  }, [parts]);

  const handleUploadAndRun = useCallback(() => {
    setSerialLogs([]);
    resetRecording();
    setMode('play');
    setManualEnabled(false);
    manualRef.current.overrideEnabled = false;
    setResetNonce((n) => n + 1);
    setRunNonce((n) => n + 1);
    setRightTab('serial');
  }, [resetRecording]);

  const toggleMode = useCallback((next: AppMode) => {
    setPendingPin(null);
    if (next === 'play') {
      setSerialLogs([]);
      resetRecording();
    }
    setMode(next);
  }, [resetRecording]);

  const pressTouchControl = useCallback((fwd: number, turn: number, dirKey: string) => {
    manualRef.current.overrideEnabled = true;
    manualRef.current.forward = fwd;
    manualRef.current.turn = turn;
    manualRef.current.pitchCmd = fwd;
    manualRef.current.rollCmd = turn;
    setManualEnabled(true);
    setActiveTouchDir(dirKey);
  }, []);

  const releaseTouchControl = useCallback(() => {
    manualRef.current.forward = 0;
    manualRef.current.turn = 0;
    manualRef.current.pitchCmd = 0;
    manualRef.current.rollCmd = 0;
    setActiveTouchDir(null);
  }, []);

  const triggerTouchStop = useCallback(() => {
    manualRef.current.overrideEnabled = true;
    manualRef.current.forward = 0;
    manualRef.current.turn = 0;
    manualRef.current.pitchCmd = 0;
    manualRef.current.rollCmd = 0;
    manualRef.current.leftMotor = 0;
    manualRef.current.rightMotor = 0;
    manualRef.current.throttle = 0;
    setManualEnabled(true);
    setActiveTouchDir(null);
  }, []);

  const cycleCameraPreset = useCallback(() => {
    setCameraPreset((cur) => {
      if (cur === 'chase') return 'orbit';
      if (cur === 'orbit') return 'fpv';
      return 'chase';
    });
  }, []);

  const handleSpawnObstacle = useCallback(
    (kind: ArenaObstacleKind, pos: [number, number, number], rotY: number) => {
      const id = makeId(`obs_${kind}`);
      setCustomObstacles((prev) => {
        if (prev.length >= 40) return prev;
        return [...prev, { id, kind, position: pos, rotationY: rotY }];
      });
      pushSerial(
        'info',
        `Spawned ${kind} at (${pos[0].toFixed(1)}, ${pos[2].toFixed(1)}).`,
        telemetry.simTime
      );
    },
    [pushSerial, telemetry.simTime]
  );

  const toggleSpawnTool = useCallback((kind: ArenaObstacleKind) => {
    setSpawnTool((cur) => (cur === kind ? null : kind));
    setPendingPin(null);
    setSelectedPartId(null);
  }, []);

  const buildPhysics = useMemo(() => analyzeRobotAssembly(parts), [parts]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return;
      if (e.code === 'Escape' && spawnTool) {
        setSpawnTool(null);
        return;
      }
      if (e.code === 'KeyR' && spawnTool && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setSpawnRotation((r) => (r + Math.PI / 2) % (Math.PI * 2));
        return;
      }
      if (mode !== 'play') return;
      if (e.code === 'KeyC' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        cycleCameraPreset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, cycleCameraPreset, spawnTool]);

  const currentZone = getZoneName(telemetry.x, telemetry.z);

  return (
    <ErrorBoundary>
      <div className="w-screen h-screen flex flex-col bg-[#111418] text-[#eef2f6] overflow-hidden select-none">
        {/* TOP IDE TOOLBAR */}
        <header className="h-12 shrink-0 px-3 border-b border-[#2a323e] bg-[#14181d] flex items-center justify-between gap-4">
          {/* Left: Brand Wordmark + Left Drawer Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            {mode !== 'pcb' && (
              <button
                type="button"
                onClick={() => setLeftOpen((v) => !v)}
                title={leftOpen ? 'Hide Components' : 'Show Components'}
                className="p-1.5 rounded hover:bg-[#232a34] text-[#98a6b8] hover:text-[#eef2f6] cursor-pointer"
              >
                {leftOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
              </button>
            )}
            <span className="font-display text-base font-semibold tracking-tight text-[#eef2f6] whitespace-nowrap shrink-0">
              RoboForge
            </span>
          </div>

          {/* Center: Load Preset Dropdown + Build/Play Toggle + Reset */}
          <div className="flex items-center gap-2.5 min-w-0">
            <select
              aria-label="Load Preset"
              value=""
              onChange={(e) => {
                const v = e.target.value as PresetKey | '';
                if (v) loadPreset(v);
              }}
              className="h-8 px-2.5 rounded-md bg-[#1c222a] border border-[#2a323e] text-xs text-[#eef2f6] cursor-pointer max-w-[190px]"
            >
              <option value="">Load Preset…</option>
              <option value="car">4WD RoboCar (Avoid)</option>
              <option value="drone">Quadcopter Drone</option>
              <option value="robodog">AI Quadruped Robo-Dog</option>
              <option value="spider">6-Leg Spider Hexapod</option>
              <option value="arm-station">4-DOF Arm & Breadboard</option>
              <option value="multi-swarm">Multi-Board Swarm (3×)</option>
              <option value="blank">Blank Workbench (Circuit / IoT)</option>
            </select>
            <select
              aria-label="Add Build Side-by-Side"
              value=""
              onChange={(e) => {
                const v = e.target.value as PresetKey | '';
                if (v) addBuildFromPreset(v);
              }}
              className="hidden sm:block h-8 px-2 rounded-md bg-[#1c222a] border border-[#2a323e] text-xs text-[#38bdf8] cursor-pointer max-w-[116px]"
              title="Append another build side-by-side so multiple boards can communicate"
            >
              <option value="">Add Build +</option>
              <option value="car">+ 4WD Car</option>
              <option value="drone">+ Drone</option>
              <option value="robodog">+ Robo-Dog</option>
              <option value="spider">+ Spider Bot</option>
              <option value="arm-station">+ Arm Lab</option>
              <option value="multi-swarm">+ 3-Node Swarm</option>
            </select>

            <div className="flex items-center p-0.5 rounded-md bg-[#1c222a] border border-[#2a323e] shrink-0">
              <button
                type="button"
                onClick={() => toggleMode('build')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'build'
                    ? 'bg-[#2c3543] text-[#eef2f6]'
                    : 'text-[#8594a6] hover:text-[#eef2f6]'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Build</span>
              </button>
              <button
                type="button"
                onClick={() => toggleMode('play')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'play'
                    ? 'bg-[#e87d2a] text-[#111418]'
                    : 'text-[#8594a6] hover:text-[#eef2f6]'
                }`}
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play</span>
              </button>
              <button
                type="button"
                onClick={() => toggleMode('pcb')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'pcb'
                    ? 'bg-[#2c3543] text-[#eef2f6]'
                    : 'text-[#8594a6] hover:text-[#eef2f6]'
                }`}
              >
                <CircuitBoard className="w-3.5 h-3.5 text-[#38bdf8]" />
                <span>PCB Lab</span>
              </button>
            </div>

            {mode === 'play' && (
              <button
                type="button"
                onClick={() => {
                  setSerialLogs([]);
                  resetRecording();
                  setResetNonce((n) => n + 1);
                }}
                title="Reset Robot Transform"
                className="flex items-center gap-1.5 h-8 px-2.5 rounded-md bg-[#1c222a] hover:bg-[#262f3b] border border-[#2a323e] text-xs text-[#cbd5e1] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
          </div>

          {/* Right: Cloud Save + Google Auth + Right Drawer Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCloudTab('history');
                setCloudOpen(true);
              }}
              title="Open Build & PCB History"
              className="flex items-center gap-1.5 h-8 px-2.5 rounded-md bg-[#1c222a] hover:bg-[#262f3b] border border-[#2a323e] text-xs text-[#cbd5e1] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <History className="w-3.5 h-3.5 text-[#38bdf8]" />
              <span className="hidden lg:inline">History</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCloudTab('saved');
                setCloudOpen(true);
              }}
              className="flex items-center gap-1.5 h-8 px-2.5 rounded-md bg-[#1c222a] hover:bg-[#262f3b] border border-[#2a323e] text-xs text-[#eef2f6] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Cloud className="w-3.5 h-3.5 text-[#e87d2a]" />
              <span className="hidden md:inline">Projects</span>
            </button>

            {user ? (
              <div className="flex items-center gap-1.5 pl-1">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Account'}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-full object-cover border border-[#3a4555]"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-[#2a323e] flex items-center justify-center text-[11px] font-semibold">
                    {(user.displayName || user.email || 'U')[0].toUpperCase()}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  title="Sign out"
                  className="p-1.5 rounded hover:bg-[#232a34] text-[#8594a6] hover:text-[#eef2f6] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void signInWithGoogle()}
                className="h-8 px-3 rounded-md bg-[#232a34] hover:bg-[#2e3745] text-xs font-medium text-[#eef2f6] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {signingIn ? 'Signing in…' : 'Sign In'}
              </button>
            )}

            {mode !== 'pcb' && (
              <button
                type="button"
                onClick={() => setRightOpen((v) => !v)}
                title={rightOpen ? 'Hide Code & Telemetry' : 'Show Code & Telemetry'}
                className="p-1.5 rounded hover:bg-[#232a34] text-[#98a6b8] hover:text-[#eef2f6] cursor-pointer"
              >
                {rightOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
              </button>
            )}
          </div>
        </header>

        {/* WORKSPACE BODY: PCB LAB or 3-PANEL ROBOTICS IDE */}
        {mode === 'pcb' ? (
          <div className="relative flex-1 flex min-h-0 overflow-hidden">
            <PcbStudio
              savedBoards={customBoards}
              activeDesign={activePcbDesign}
              onChangeDesign={setActivePcbDesign}
              onSaveBoard={handleSaveCustomBoard}
              onDeleteBoard={handleDeleteCustomBoard}
              onUseBoardIn3D={handleAddCustomBoardToRobot}
            />
          </div>
        ) : (
        <div className="relative flex-1 flex min-h-0 overflow-hidden">
          {leftOpen && (
            <LeftSidebar
              mode={mode}
              parts={parts}
              wires={wires}
              customBoards={customBoards}
              selectedPartId={selectedPartId}
              onAddPart={addPart}
              onAddCustomBoard={handleAddCustomBoardToRobot}
              onOpenPcbLab={() => toggleMode('pcb')}
              onDeleteCustomBoard={handleDeleteCustomBoard}
              onSelectPart={setSelectedPartId}
              onRotatePart={handleRotatePart}
              onMovePart={handleMovePart}
              onDuplicatePart={handleDuplicatePart}
              onDeletePart={handleDeletePart}
              onDeleteWire={handleDeleteWire}
            />
          )}

          {/* CENTER 3D VIEWPORT */}
          <main className="relative flex-1 min-w-0 h-full overflow-hidden">
            <Viewport3D
              mode={mode}
              buildTool={buildTool}
              cameraPreset={cameraPreset}
              parts={parts}
              wires={wires}
              customBoards={customBoards}
              selectedPartId={selectedPartId}
              pendingPin={pendingPin}
              code={code}
              runNonce={runNonce}
              resetNonce={resetNonce}
              snapEnabled={snapEnabled}
              frameNonce={frameNonce}
              manualRef={manualRef}
              onSelectPart={setSelectedPartId}
              onMovePart={handleMovePart}
              onDropNewPart={(type, pos) => addPart(type, pos)}
              onPinClick={handlePinClick}
              onTelemetry={handleTelemetry}
              onSerial={pushSerial}
              onCodeError={setCodeError}
              onCodeMeta={handleCodeMeta}
              soundEnabled={soundEnabled}
              soundVolume={soundVolume}
              boardCodes={boardCodes}
              activeMcuId={resolvedActiveMcuId}
              uploadBoardNonce={uploadBoardNonce}
              customObstacles={customObstacles}
              spawnTool={spawnTool}
              spawnRotation={spawnRotation}
              onSpawnObstacle={handleSpawnObstacle}
            />

            {/* Compact floating viewport tool bar (solid rgba, NO backdrop-filter over WebGL) */}
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1 p-1 rounded-md bg-[#161a20]/92 border border-[#2a323e] shadow-lg">
              {mode === 'build' ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setBuildTool('select');
                      setPendingPin(null);
                    }}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap cursor-pointer ${
                      buildTool === 'select' ? 'bg-[#e87d2a] text-[#111418]' : 'text-[#cbd5e1] hover:bg-[#232a34]'
                    }`}
                  >
                    <MousePointer2 className="w-3.5 h-3.5" />
                    <span>Select</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBuildTool('wire');
                      setSelectedPartId(null);
                    }}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap cursor-pointer ${
                      buildTool === 'wire' ? 'bg-[#e87d2a] text-[#111418]' : 'text-[#cbd5e1] hover:bg-[#232a34]'
                    }`}
                  >
                    <Cable className="w-3.5 h-3.5" />
                    <span>Wire Pins</span>
                  </button>
                  <div className="w-px h-4 bg-[#2a323e] mx-0.5" />
                  <button
                    type="button"
                    onClick={() => setSnapEnabled((s) => !s)}
                    className={`flex items-center gap-1 px-2 py-1 rounded text-xs whitespace-nowrap cursor-pointer ${
                      snapEnabled ? 'text-[#eef2f6] bg-[#262f3b]' : 'text-[#8594a6] hover:bg-[#232a34]'
                    }`}
                    title="Toggle 0.1m snap grid"
                  >
                    <Grid3x3 className="w-3.5 h-3.5" />
                    <span>Snap</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFrameNonce((n) => n + 1)}
                    className="flex items-center gap-1 px-2 py-1 rounded text-xs text-[#cbd5e1] hover:bg-[#232a34] whitespace-nowrap cursor-pointer"
                    title="Reset camera view"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Frame</span>
                  </button>
                </>
              ) : (
                <>
                  {(
                    [
                      { id: 'chase', label: 'Follow', icon: Compass },
                      { id: 'orbit', label: 'Orbit', icon: Eye },
                      { id: 'fpv', label: 'FPV', icon: Video },
                      { id: 'top', label: 'Top', icon: Grid3x3 },
                    ] as const
                  ).map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setCameraPreset(id)}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap cursor-pointer ${
                        cameraPreset === id ? 'bg-[#e87d2a] text-[#111418]' : 'text-[#cbd5e1] hover:bg-[#232a34]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                  <div className="w-px h-4 bg-[#2a323e] mx-0.5" />
                  <button
                    type="button"
                    onClick={cycleCameraPreset}
                    title="Cycle Follow / Orbit / FPV camera (shortcut: C)"
                    className="flex items-center gap-1 px-2 py-1 rounded text-xs text-[#cbd5e1] hover:bg-[#232a34] whitespace-nowrap cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span className="font-mono text-[10px]">C</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTouchPad((v) => !v)}
                    title="Toggle on-screen touch controls"
                    className={`hidden md:flex items-center gap-1 px-2 py-1 rounded text-xs whitespace-nowrap cursor-pointer ${
                      showTouchPad ? 'bg-[#e87d2a] text-[#111418]' : 'text-[#cbd5e1] hover:bg-[#232a34]'
                    }`}
                  >
                    <Gamepad2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSoundEnabled((v) => !v)}
                    title={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                    className={`flex items-center gap-1 px-2 py-1 rounded text-xs whitespace-nowrap cursor-pointer ${
                      soundEnabled ? 'text-[#e87d2a] hover:bg-[#232a34]' : 'text-[#8594a6] hover:bg-[#232a34]'
                    }`}
                  >
                    {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  </button>
                </>
              )}

              {/* Interactive Physics Obstacle Spawner (Cones, Ramps, Walls) */}
              <div className="w-px h-4 bg-[#2a323e] mx-0.5" />
              <button
                type="button"
                onClick={() => toggleSpawnTool('cone')}
                title="Spawn knockable traffic cone (click ground)"
                className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium whitespace-nowrap cursor-pointer ${
                  spawnTool === 'cone' ? 'bg-[#ff5a1f] text-white' : 'text-[#cbd5e1] hover:bg-[#232a34]'
                }`}
              >
                <Triangle className="w-3 h-3" />
                <span className="hidden lg:inline">Cone</span>
              </button>
              <button
                type="button"
                onClick={() => toggleSpawnTool('ramp')}
                title="Spawn drive-over ramp (press R to rotate)"
                className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium whitespace-nowrap cursor-pointer ${
                  spawnTool === 'ramp' ? 'bg-[#d99438] text-[#111418]' : 'text-[#cbd5e1] hover:bg-[#232a34]'
                }`}
              >
                <TrendingUp className="w-3 h-3" />
                <span className="hidden lg:inline">Ramp</span>
              </button>
              <button
                type="button"
                onClick={() => toggleSpawnTool('wall')}
                title="Spawn concrete barrier wall (press R to rotate)"
                className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium whitespace-nowrap cursor-pointer ${
                  spawnTool === 'wall' ? 'bg-[#94a3b8] text-[#111418]' : 'text-[#cbd5e1] hover:bg-[#232a34]'
                }`}
              >
                <Square className="w-3 h-3" />
                <span className="hidden lg:inline">Wall</span>
              </button>
              {spawnTool && (
                <button
                  type="button"
                  onClick={() => setSpawnRotation((r) => (r + Math.PI / 2) % (Math.PI * 2))}
                  title="Rotate obstacle 90° (shortcut: R)"
                  className="flex items-center gap-1 px-1.5 py-1 rounded text-xs text-[#38bdf8] hover:bg-[#232a34] cursor-pointer"
                >
                  <RotateCw className="w-3 h-3" />
                </button>
              )}
              {customObstacles.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCustomObstacles([])}
                  title={`Clear ${customObstacles.length} spawned obstacle(s)`}
                  className="flex items-center gap-1 px-1.5 py-1 rounded text-xs text-[#f87171] hover:bg-[#232a34] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span className="font-mono text-[10px]">{customObstacles.length}</span>
                </button>
              )}
            </div>

            {/* First-Person Robot Camera Viewfinder HUD (pointer-events-none, NO backdrop-filter) */}
            {mode === 'play' && cameraPreset === 'fpv' && (
              <div className="pointer-events-none absolute inset-0 z-10">
                {/* Corner viewfinder brackets */}
                <div className="absolute top-14 left-5 w-6 h-6 border-t-2 border-l-2 border-[#eef2f6]/75" />
                <div className="absolute top-14 right-5 w-6 h-6 border-t-2 border-r-2 border-[#eef2f6]/75" />
                <div className="absolute bottom-14 left-5 w-6 h-6 border-b-2 border-l-2 border-[#eef2f6]/75" />
                <div className="absolute bottom-14 right-5 w-6 h-6 border-b-2 border-r-2 border-[#eef2f6]/75" />

                {/* Center reticle crosshair */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10">
                  <div className="absolute top-1/2 left-0 w-3 h-px bg-[#eef2f6]/80" />
                  <div className="absolute top-1/2 right-0 w-3 h-px bg-[#eef2f6]/80" />
                  <div className="absolute left-1/2 top-0 w-px h-3 bg-[#eef2f6]/80" />
                  <div className="absolute left-1/2 bottom-0 w-px h-3 bg-[#eef2f6]/80" />
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full border border-[#e87d2a]" />
                </div>

                {/* Top FPV camera readout */}
                <div className="absolute top-14 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded bg-[#111418]/70 font-mono text-[10px] tracking-wider text-[#eef2f6] uppercase">
                  FPV · {telemetry.robotKind === 'drone' ? 'Airframe Cam' : 'Nose Cam'} · {currentZone}
                </div>
              </div>
            )}

            {/* Obstacle spawn active banner */}
            {spawnTool && (
              <div className="absolute bottom-14 left-1/2 -translate-x-1/2 z-10 px-3 py-1.5 rounded-md bg-[#161a20]/94 border border-[#38bdf8]/60 text-xs text-[#eef2f6] whitespace-nowrap">
                Click ground to place <span className="font-semibold text-[#38bdf8] uppercase">{spawnTool}</span> ·{' '}
                <span className="text-[#98a6b8]">R to rotate · Esc to exit</span>
              </div>
            )}

            {/* Wire mode prompt banner */}
            {mode === 'build' && buildTool === 'wire' && !spawnTool && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 px-3 py-1.5 rounded-md bg-[#161a20]/94 border border-[#2a323e] text-xs text-[#eef2f6] whitespace-nowrap">
                {pendingPin
                  ? `Select destination pin to connect from ${pendingPin.pinId}…`
                  : 'Click any two colored pin terminals to route a 3D jumper wire.'}
              </div>
            )}

            {/* Empty blank workbench hint */}
            {mode === 'build' && parts.length === 0 && !spawnTool && (
              <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-10 px-3.5 py-2 rounded-md bg-[#161a20]/90 border border-[#2a323e] text-xs text-[#cbd5e1] text-center max-w-[360px]">
                Blank workbench — click or drag a breadboard, board, sensor, LED, resistor, or LCD from the left panel to practice circuits.
              </div>
            )}

            {/* Build Mode live Real-World Physics & Balance readout */}
            {mode === 'build' && (
              <div className="absolute bottom-3 left-3 z-10 px-2.5 py-1.5 rounded-md bg-[#161a20]/92 border border-[#2a323e] flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums text-[#eef2f6] max-w-[340px]">
                {parts.length === 0 ? (
                  <div className="text-[#98a6b8]">Empty · Circuit &amp; IoT Workbench</div>
                ) : buildPhysics.isBenchCircuit ? (
                  <>
                    <div>
                      <span className="text-[#8594a6] mr-1">Parts</span>
                      <span>{parts.length}</span>
                    </div>
                    <div>
                      <span className="text-[#8594a6] mr-1">Mass</span>
                      <span>{buildPhysics.totalMassKg.toFixed(2)} kg</span>
                    </div>
                    <div className="text-[#38bdf8]">Circuit Bench</div>
                  </>
                ) : (
                  <>
                    <div>
                      <span className="text-[#8594a6] mr-1">Mass</span>
                      <span>{buildPhysics.totalMassKg.toFixed(2)} kg</span>
                    </div>
                    {buildPhysics.robotKind === 'drone' ? (
                      <div>
                        <span className="text-[#8594a6] mr-1">Rotors</span>
                        <span>{buildPhysics.rotors.length}/4</span>
                      </div>
                    ) : (
                      <div>
                        <span className="text-[#8594a6] mr-1">L/R</span>
                        <span>
                          {buildPhysics.drivenLeft.length}/{buildPhysics.drivenRight.length}
                        </span>
                      </div>
                    )}
                    <div
                      className={
                        buildPhysics.initialStability === 'balanced'
                          ? 'text-[#4ade80]'
                          : buildPhysics.initialStability === 'imbalanced'
                          ? 'text-[#fbbf24]'
                          : 'text-[#f87171]'
                      }
                    >
                      {buildPhysics.initialStability === 'balanced'
                        ? 'Balanced'
                        : buildPhysics.missingNotes[0] ?? 'Imbalanced'}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Compact Play Mode Telemetry Strip (solid rgba, static typography, no pulsing dots) */}
            {mode === 'play' && (
              <div className="absolute bottom-3 left-3 z-10 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-md bg-[#161a20]/92 border border-[#2a323e] flex flex-wrap items-center gap-x-3 gap-y-1 sm:gap-4 text-[11px] sm:text-xs font-mono tabular-nums text-[#eef2f6] max-w-[calc(100vw-160px)] md:max-w-none">
                <div>
                  <span className="text-[#8594a6] mr-1">Zone</span>
                  <span>{currentZone}</span>
                </div>
                <div>
                  <span className="text-[#8594a6] mr-1">Sonar</span>
                  <span>{telemetry.ultrasonicCm.toFixed(0)} cm</span>
                </div>
                {telemetry.robotKind === 'drone' ? (
                  <div>
                    <span className="text-[#8594a6] mr-1">Alt</span>
                    <span>{telemetry.altitudeM.toFixed(2)} m</span>
                  </div>
                ) : buildPhysics.isBenchCircuit ? (
                  <div>
                    <span className="text-[#8594a6] mr-1">Mode</span>
                    <span className="text-[#38bdf8]">Bench</span>
                  </div>
                ) : (
                  <div>
                    <span className="text-[#8594a6] mr-1">Spd</span>
                    <span>{telemetry.speedMs.toFixed(2)} m/s</span>
                  </div>
                )}
                {!buildPhysics.isBenchCircuit && (
                  <div className="hidden sm:block">
                    <span className="text-[#8594a6] mr-1">Hdg</span>
                    <span>{telemetry.yawDeg.toFixed(0)}°</span>
                  </div>
                )}
                {telemetry.totalMassKg !== undefined && telemetry.totalMassKg > 0 && (
                  <div className="hidden lg:block">
                    <span className="text-[#8594a6] mr-1">Mass</span>
                    <span>{telemetry.totalMassKg.toFixed(2)}kg</span>
                  </div>
                )}
                {telemetry.stabilityState && !buildPhysics.isBenchCircuit && (
                  <div
                    className={
                      telemetry.stabilityState === 'balanced'
                        ? 'text-[#4ade80]'
                        : telemetry.stabilityState === 'imbalanced'
                        ? 'text-[#fbbf24]'
                        : 'text-[#f87171]'
                    }
                  >
                    {telemetry.stabilityState === 'balanced'
                      ? 'Balanced'
                      : telemetry.stabilityState === 'imbalanced'
                      ? 'Imbalanced'
                      : telemetry.stabilityState === 'tipped'
                      ? 'Tipped'
                      : 'Grounded'}
                  </div>
                )}
                {buildPhysics.isBenchCircuit && (
                  <div className="text-[#4ade80]">Circuit Live</div>
                )}
              </div>
            )}

            {/* Mobile / Toggleable Compact On-Screen Controls (Play Mode) */}
            {mode === 'play' && (
              <div
                className={`absolute bottom-3 right-3 z-20 flex flex-col items-end gap-1.5 touch-none select-none ${
                  showTouchPad ? 'flex' : 'flex md:hidden'
                }`}
              >
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleManualEnabledChange(!manualEnabled)}
                    className={`h-7 px-2 rounded border text-[10px] font-semibold cursor-pointer ${
                      manualEnabled
                        ? 'bg-[#e87d2a] text-[#111418] border-[#e87d2a]'
                        : 'bg-[#161a20]/92 text-[#cbd5e1] border-[#2a323e]'
                    }`}
                  >
                    {manualEnabled ? 'Manual' : 'Auto'}
                  </button>
                  <button
                    type="button"
                    onClick={triggerTouchStop}
                    title="Emergency Stop"
                    className="h-7 px-2 rounded bg-[#7f1d1d]/95 hover:bg-[#991b1b] border border-[#b91c1c] text-white text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Square className="w-2.5 h-2.5 fill-current" />
                    <span>Stop</span>
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-md bg-[#161a20]/90 border border-[#2a323e] shadow-lg">
                  <div />
                  <button
                    type="button"
                    aria-label="Drive forward"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      pressTouchControl(1, 0, 'up');
                    }}
                    onPointerUp={releaseTouchControl}
                    onPointerCancel={releaseTouchControl}
                    onPointerLeave={releaseTouchControl}
                    className={`w-9 h-9 rounded border flex items-center justify-center cursor-pointer ${
                      activeTouchDir === 'up'
                        ? 'bg-[#e87d2a] text-[#111418] border-[#e87d2a]'
                        : 'bg-[#1c222a] text-[#eef2f6] border-[#2a323e]'
                    }`}
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <div />
                  <button
                    type="button"
                    aria-label="Steer left"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      pressTouchControl(0, -1, 'left');
                    }}
                    onPointerUp={releaseTouchControl}
                    onPointerCancel={releaseTouchControl}
                    onPointerLeave={releaseTouchControl}
                    className={`w-9 h-9 rounded border flex items-center justify-center cursor-pointer ${
                      activeTouchDir === 'left'
                        ? 'bg-[#e87d2a] text-[#111418] border-[#e87d2a]'
                        : 'bg-[#1c222a] text-[#eef2f6] border-[#2a323e]'
                    }`}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Drive backward"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      pressTouchControl(-1, 0, 'down');
                    }}
                    onPointerUp={releaseTouchControl}
                    onPointerCancel={releaseTouchControl}
                    onPointerLeave={releaseTouchControl}
                    className={`w-9 h-9 rounded border flex items-center justify-center cursor-pointer ${
                      activeTouchDir === 'down'
                        ? 'bg-[#e87d2a] text-[#111418] border-[#e87d2a]'
                        : 'bg-[#1c222a] text-[#eef2f6] border-[#2a323e]'
                    }`}
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Steer right"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      pressTouchControl(0, 1, 'right');
                    }}
                    onPointerUp={releaseTouchControl}
                    onPointerCancel={releaseTouchControl}
                    onPointerLeave={releaseTouchControl}
                    className={`w-9 h-9 rounded border flex items-center justify-center cursor-pointer ${
                      activeTouchDir === 'right'
                        ? 'bg-[#e87d2a] text-[#111418] border-[#e87d2a]'
                        : 'bg-[#1c222a] text-[#eef2f6] border-[#2a323e]'
                    }`}
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </main>

          {rightOpen && (
            <RightSidebar
              mode={mode}
              activeTab={rightTab}
              onTabChange={setRightTab}
              code={code}
              onCodeChange={handleCodeChange}
              codeError={codeError}
              onUploadAndRun={handleUploadAndRun}
              telemetry={telemetry}
              ultrasonicHistory={ultrasonicHistory}
              serialLogs={serialLogs}
              onClearSerial={() => setSerialLogs([])}
              manualEnabled={manualEnabled}
              onManualEnabledChange={handleManualEnabledChange}
              manualRef={manualRef}
              parts={parts}
              wires={wires}
              activeBoardType={activeBoardType}
              onChangeBoard={handleChangeBoard}
              detectedLanguage={detectedLanguage}
              codeWarnings={codeWarnings}
              recordedSampleCount={recordedCount}
              onExportTelemetryCsv={handleExportTelemetryCsv}
              onExportSerialCsv={handleExportSerialCsv}
              onExportCombinedCsv={handleExportCombinedCsv}
              customBoards={customBoards}
              onApplyBuildPlan={handleApplyAiBuildPlan}
              telemetryHistoryRef={telemetryHistoryRef}
              soundEnabled={soundEnabled}
              soundVolume={soundVolume}
              onToggleSound={() => setSoundEnabled((v) => !v)}
              onVolumeChange={setSoundVolume}
              mcuParts={mcuParts}
              activeMcuId={resolvedActiveMcuId}
              onSelectMcu={handleSelectMcu}
              onUploadSingleBoard={handleUploadSingleBoard}
            />
          )}
        </div>
        )}

        <CloudModal
          open={cloudOpen}
          initialTab={cloudTab}
          onClose={() => setCloudOpen(false)}
          currentProjectId={projectId}
          currentName={projectName}
          presetType={presetType}
          code={code}
          boardCodes={boardCodes}
          parts={parts}
          wires={wires}
          customBoards={customBoards}
          onSaved={(id, name) => {
            setProjectId(id);
            setProjectName(name);
          }}
          onLoadProject={handleLoadCloudProject}
          onRestoreHistory={handleRestoreHistory}
          onOpenPcbInLab={(board) => {
            setActivePcbDesign(board);
            setMode('pcb');
          }}
          onInsertPcbOnRobot={handleAddCustomBoardToRobot}
          onDeletePcb={handleDeleteCustomBoard}
        />
      </div>
    </ErrorBoundary>
  );
}
