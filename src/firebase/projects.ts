import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import type { CustomPcbDesign, PcbSolderMask } from '../types/pcb';
import type { PlacedPart, WireConnection } from '../types/robotics';
import type { BuildHistoryRecord } from '../sim/userStorage';
import { auth, db, handleFirestoreError, OperationType } from './config';

export interface SavedRobotProject {
  id: string;
  ownerId: string;
  name: string;
  presetType: 'car' | 'drone' | 'custom';
  code: string;
  boardCodes?: Record<string, string>;
  components: PlacedPart[];
  wires: WireConnection[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  updatedAtMs?: number;
  source?: 'cloud' | 'local';
}

const PROJECTS_COLLECTION = 'projects';
const USERS_COLLECTION = 'users';
const PCBS_SUBCOLLECTION = 'pcbs';
const HISTORY_SUBCOLLECTION = 'history';

const VALID_MASKS = new Set<PcbSolderMask>(['green', 'blue', 'black', 'red', 'purple', 'white', 'amber']);

function makeSafeId(prefix: string): string {
  const raw = `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
}

function sanitizeComponents(components: PlacedPart[]): Record<string, unknown>[] {
  return components.slice(0, 100).map((c) => {
    const clean: Record<string, unknown> = {
      id: String(c.id).slice(0, 80),
      type: c.type,
      label: String(c.label || c.type).slice(0, 60),
      position: [
        Math.round((c.position[0] || 0) * 1000) / 1000,
        Math.round((c.position[1] || 0) * 1000) / 1000,
        Math.round((c.position[2] || 0) * 1000) / 1000,
      ],
      rotationY: Math.round((c.rotationY || 0) * 1000) / 1000,
    };
    if (c.customBoardId) {
      clean.customBoardId = String(c.customBoardId).slice(0, 120);
    }
    return clean;
  });
}

function sanitizeWires(wires: WireConnection[]): Record<string, unknown>[] {
  return wires.slice(0, 180).map((w) => ({
    id: String(w.id).slice(0, 80),
    fromPartId: String(w.fromPartId).slice(0, 80),
    fromPinId: String(w.fromPinId).slice(0, 40),
    toPartId: String(w.toPartId).slice(0, 80),
    toPinId: String(w.toPinId).slice(0, 40),
    color: String(w.color || '#3b82f6').slice(0, 20),
  }));
}

function sanitizeBoardCodes(boardCodes?: Record<string, string>): Record<string, string> | undefined {
  if (!boardCodes) return undefined;
  const entries = Object.entries(boardCodes).slice(0, 12);
  if (entries.length === 0) return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of entries) {
    const cleanKey = k.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
    if (!cleanKey) continue;
    out[cleanKey] = String(v ?? '').slice(0, 16000);
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizePcbPayload(board: CustomPcbDesign): Record<string, unknown> {
  const solderMask: PcbSolderMask = VALID_MASKS.has(board.solderMask) ? board.solderMask : 'green';
  const payload: Record<string, unknown> = {
    name: String(board.name || 'Custom PCB').trim().slice(0, 100) || 'Custom PCB',
    description: String(board.description || '').slice(0, 400),
    widthMm: Math.max(10, Math.min(300, Number(board.widthMm) || 60)),
    heightMm: Math.max(10, Math.min(300, Number(board.heightMm) || 42)),
    solderMask,
    cornerRadiusMm: Math.max(0, Math.min(20, Number(board.cornerRadiusMm) || 2)),
    components: (Array.isArray(board.components) ? board.components : []).slice(0, 120).map((c) => {
      const cleanComp: Record<string, unknown> = {
        id: String(c.id).slice(0, 80),
        footprint: c.footprint,
        designator: String(c.designator || 'U1').slice(0, 24),
        value: String(c.value || '').slice(0, 40),
        x: Math.round((Number(c.x) || 0) * 100) / 100,
        y: Math.round((Number(c.y) || 0) * 100) / 100,
        rotation: Number(c.rotation) || 0,
        layer: c.layer === 'bottom' ? 'bottom' : 'top',
      };
      if (c.padNets && typeof c.padNets === 'object') {
        cleanComp.padNets = Object.fromEntries(
          Object.entries(c.padNets).slice(0, 40).map(([pk, pv]) => [pk.slice(0, 24), String(pv).slice(0, 32)])
        );
      }
      return cleanComp;
    }),
    traces: (Array.isArray(board.traces) ? board.traces : []).slice(0, 250).map((t) => ({
      id: String(t.id).slice(0, 80),
      net: String(t.net || 'SIG').slice(0, 32),
      layer: t.layer === 'bottom' ? 'bottom' : 'top',
      widthMm: Math.max(0.1, Math.min(5, Number(t.widthMm) || 0.4)),
      points: (Array.isArray(t.points) ? t.points : []).slice(0, 40).map((pt) => ({
        x: Math.round((Number(pt.x) || 0) * 100) / 100,
        y: Math.round((Number(pt.y) || 0) * 100) / 100,
      })),
    })),
    vias: (Array.isArray(board.vias) ? board.vias : []).slice(0, 120).map((v) => ({
      id: String(v.id).slice(0, 80),
      x: Math.round((Number(v.x) || 0) * 100) / 100,
      y: Math.round((Number(v.y) || 0) * 100) / 100,
      diameterMm: Number(v.diameterMm) || 0.8,
      drillMm: Number(v.drillMm) || 0.4,
      net: String(v.net || 'GND').slice(0, 32),
    })),
    mountingHoles: (Array.isArray(board.mountingHoles) ? board.mountingHoles : []).slice(0, 16).map((h) => ({
      x: Math.round((Number(h.x) || 0) * 100) / 100,
      y: Math.round((Number(h.y) || 0) * 100) / 100,
      diameterMm: Number(h.diameterMm) || 3.2,
    })),
  };
  if (board.pinMapNote) {
    payload.pinMapNote = String(board.pinMapNote).slice(0, 1000);
  }
  return payload;
}

export async function syncUserProfile(): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `${USERS_COLLECTION}/${user.uid}`;
  const ref = doc(db, USERS_COLLECTION, user.uid);
  try {
    const snap = await getDoc(ref);
    const displayName = (user.displayName || 'Robotics Engineer').slice(0, 120);
    const email = (user.email || '').slice(0, 200);
    const photoURL = (user.photoURL || '').slice(0, 500);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        email,
        photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName,
        email,
        photoURL,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listUserProjects(): Promise<SavedRobotProject[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  try {
    const q = query(
      collection(db, PROJECTS_COLLECTION),
      where('ownerId', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    const items: SavedRobotProject[] = [];
    snap.forEach((d) => {
      const data = d.data();
      const ts = data.updatedAt as Timestamp | undefined;
      items.push({
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        name: String(data.name ?? 'Untitled Robot'),
        presetType:
          data.presetType === 'car' || data.presetType === 'drone' ? data.presetType : 'custom',
        code: String(data.code ?? ''),
        boardCodes:
          data.boardCodes && typeof data.boardCodes === 'object'
            ? (data.boardCodes as Record<string, string>)
            : undefined,
        components: Array.isArray(data.components) ? (data.components as PlacedPart[]) : [],
        wires: Array.isArray(data.wires) ? (data.wires as WireConnection[]) : [],
        createdAt: data.createdAt as Timestamp | undefined,
        updatedAt: ts,
        updatedAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now(),
        source: 'cloud',
      });
    });
    return items.sort((a, b) => (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PROJECTS_COLLECTION);
  }
}

export async function saveProjectToCloud(input: {
  id?: string | null;
  name: string;
  presetType: 'car' | 'drone' | 'custom';
  code: string;
  boardCodes?: Record<string, string>;
  components: PlacedPart[];
  wires: WireConnection[];
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in with Google to save projects to the cloud.');

  const cleanName = input.name.trim().slice(0, 100) || 'Untitled Robot';
  const cleanCode = input.code.slice(0, 40000);
  const cleanComponents = sanitizeComponents(input.components);
  const cleanWires = sanitizeWires(input.wires);
  const cleanBoardCodes = sanitizeBoardCodes(input.boardCodes);

  const docId = input.id && /^[a-zA-Z0-9_-]{1,128}$/.test(input.id) ? input.id : makeSafeId('proj');
  const path = `${PROJECTS_COLLECTION}/${docId}`;
  const ref = doc(db, PROJECTS_COLLECTION, docId);

  try {
    const existing = input.id ? await getDoc(ref) : null;
    if (existing && existing.exists()) {
      const updatePayload: Record<string, unknown> = {
        name: cleanName,
        presetType: input.presetType,
        code: cleanCode,
        components: cleanComponents,
        wires: cleanWires,
        updatedAt: serverTimestamp(),
      };
      if (cleanBoardCodes) updatePayload.boardCodes = cleanBoardCodes;
      await updateDoc(ref, updatePayload);
    } else {
      const createPayload: Record<string, unknown> = {
        ownerId: uid,
        name: cleanName,
        presetType: input.presetType,
        code: cleanCode,
        components: cleanComponents,
        wires: cleanWires,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (cleanBoardCodes) createPayload.boardCodes = cleanBoardCodes;
      await setDoc(ref, createPayload);
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudProject(projectId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const path = `${PROJECTS_COLLECTION}/${projectId}`;
  try {
    await deleteDoc(doc(db, PROJECTS_COLLECTION, projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listUserPcbs(): Promise<CustomPcbDesign[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  const colPath = `${USERS_COLLECTION}/${uid}/${PCBS_SUBCOLLECTION}`;
  try {
    const q = query(
      collection(db, USERS_COLLECTION, uid, PCBS_SUBCOLLECTION),
      where('ownerId', '==', uid),
      limit(40)
    );
    const snap = await getDocs(q);
    const boards: CustomPcbDesign[] = [];
    snap.forEach((d) => {
      const data = d.data();
      const createdTs = data.createdAt as Timestamp | undefined;
      const updatedTs = data.updatedAt as Timestamp | undefined;
      boards.push({
        id: d.id,
        name: String(data.name ?? 'Custom PCB'),
        description: String(data.description ?? ''),
        widthMm: Number(data.widthMm) || 60,
        heightMm: Number(data.heightMm) || 42,
        solderMask: VALID_MASKS.has(data.solderMask as PcbSolderMask)
          ? (data.solderMask as PcbSolderMask)
          : 'green',
        cornerRadiusMm: Number(data.cornerRadiusMm) || 2,
        components: Array.isArray(data.components) ? (data.components as CustomPcbDesign['components']) : [],
        traces: Array.isArray(data.traces) ? (data.traces as CustomPcbDesign['traces']) : [],
        vias: Array.isArray(data.vias) ? (data.vias as CustomPcbDesign['vias']) : [],
        mountingHoles: Array.isArray(data.mountingHoles)
          ? (data.mountingHoles as CustomPcbDesign['mountingHoles'])
          : [],
        pinMapNote: data.pinMapNote ? String(data.pinMapNote) : undefined,
        createdAt: createdTs && typeof createdTs.toMillis === 'function' ? createdTs.toMillis() : Date.now(),
        updatedAt: updatedTs && typeof updatedTs.toMillis === 'function' ? updatedTs.toMillis() : Date.now(),
      });
    });
    return boards.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function saveUserPcbToCloud(board: CustomPcbDesign): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in with Google to save custom PCBs to your cloud account.');
  const safeId = /^[a-zA-Z0-9_-]{1,128}$/.test(board.id) ? board.id : makeSafeId('pcb');
  const path = `${USERS_COLLECTION}/${uid}/${PCBS_SUBCOLLECTION}/${safeId}`;
  const ref = doc(db, USERS_COLLECTION, uid, PCBS_SUBCOLLECTION, safeId);
  const cleanPayload = sanitizePcbPayload(board);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        ...cleanPayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...cleanPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUserPcbFromCloud(pcbId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const path = `${USERS_COLLECTION}/${uid}/${PCBS_SUBCOLLECTION}/${pcbId}`;
  try {
    await deleteDoc(doc(db, USERS_COLLECTION, uid, PCBS_SUBCOLLECTION, pcbId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listUserHistory(maxItems = 30): Promise<BuildHistoryRecord[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  const colPath = `${USERS_COLLECTION}/${uid}/${HISTORY_SUBCOLLECTION}`;
  try {
    const q = query(
      collection(db, USERS_COLLECTION, uid, HISTORY_SUBCOLLECTION),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(Math.min(40, Math.max(1, maxItems)))
    );
    const snap = await getDocs(q);
    const items: BuildHistoryRecord[] = [];
    snap.forEach((d) => {
      const data = d.data();
      const ts = data.createdAt as Timestamp | undefined;
      items.push({
        id: d.id,
        kind: data.kind === 'pcb' ? 'pcb' : 'build',
        action: String(data.action ?? 'Snapshot'),
        name: String(data.name ?? 'Untitled'),
        presetType:
          data.presetType === 'car' || data.presetType === 'drone' ? data.presetType : 'custom',
        code: String(data.code ?? ''),
        boardCodes:
          data.boardCodes && typeof data.boardCodes === 'object'
            ? (data.boardCodes as Record<string, string>)
            : undefined,
        components: Array.isArray(data.components) ? (data.components as PlacedPart[]) : [],
        wires: Array.isArray(data.wires) ? (data.wires as WireConnection[]) : [],
        pcbData: data.pcbData && typeof data.pcbData === 'object' ? (data.pcbData as CustomPcbDesign) : undefined,
        createdAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now(),
        source: 'cloud',
      });
    });
    return items;
  } catch (error) {
    // Fallback without orderBy if composite index isn't created yet
    try {
      const qFallback = query(
        collection(db, USERS_COLLECTION, uid, HISTORY_SUBCOLLECTION),
        where('ownerId', '==', uid),
        limit(Math.min(40, Math.max(1, maxItems)))
      );
      const snap = await getDocs(qFallback);
      const items: BuildHistoryRecord[] = [];
      snap.forEach((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        items.push({
          id: d.id,
          kind: data.kind === 'pcb' ? 'pcb' : 'build',
          action: String(data.action ?? 'Snapshot'),
          name: String(data.name ?? 'Untitled'),
          presetType:
            data.presetType === 'car' || data.presetType === 'drone' ? data.presetType : 'custom',
          code: String(data.code ?? ''),
          boardCodes:
            data.boardCodes && typeof data.boardCodes === 'object'
              ? (data.boardCodes as Record<string, string>)
              : undefined,
          components: Array.isArray(data.components) ? (data.components as PlacedPart[]) : [],
          wires: Array.isArray(data.wires) ? (data.wires as WireConnection[]) : [],
          pcbData: data.pcbData && typeof data.pcbData === 'object' ? (data.pcbData as CustomPcbDesign) : undefined,
          createdAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now(),
          source: 'cloud',
        });
      });
      return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
    } catch {
      handleFirestoreError(error, OperationType.LIST, colPath);
    }
  }
}

export async function saveUserHistoryToCloud(input: {
  kind: 'build' | 'pcb';
  action: string;
  name: string;
  presetType: 'car' | 'drone' | 'custom';
  code: string;
  boardCodes?: Record<string, string>;
  components: PlacedPart[];
  wires: WireConnection[];
  pcbData?: CustomPcbDesign;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in to sync history to the cloud.');
  const histId = makeSafeId('hist');
  const path = `${USERS_COLLECTION}/${uid}/${HISTORY_SUBCOLLECTION}/${histId}`;
  const ref = doc(db, USERS_COLLECTION, uid, HISTORY_SUBCOLLECTION, histId);

  const payload: Record<string, unknown> = {
    ownerId: uid,
    kind: input.kind,
    action: String(input.action || 'Snapshot').slice(0, 60),
    name: String(input.name || 'Untitled').trim().slice(0, 100) || 'Untitled',
    presetType: input.presetType,
    code: String(input.code || '').slice(0, 40000),
    components: sanitizeComponents(input.components),
    wires: sanitizeWires(input.wires),
    createdAt: serverTimestamp(),
  };
  const cleanBoardCodes = sanitizeBoardCodes(input.boardCodes);
  if (cleanBoardCodes) payload.boardCodes = cleanBoardCodes;
  if (input.pcbData) {
    payload.pcbData = {
      id: String(input.pcbData.id).slice(0, 120),
      ...sanitizePcbPayload(input.pcbData),
      createdAt: input.pcbData.createdAt || Date.now(),
      updatedAt: input.pcbData.updatedAt || Date.now(),
    };
  }

  try {
    await setDoc(ref, payload);
    return histId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUserHistoryFromCloud(historyId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const path = `${USERS_COLLECTION}/${uid}/${HISTORY_SUBCOLLECTION}/${historyId}`;
  try {
    await deleteDoc(doc(db, USERS_COLLECTION, uid, HISTORY_SUBCOLLECTION, historyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
