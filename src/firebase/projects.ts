import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import type { PlacedPart, WireConnection } from '../types/robotics';
import { auth, db, handleFirestoreError, OperationType } from './config';

export interface SavedRobotProject {
  id: string;
  ownerId: string;
  name: string;
  presetType: 'car' | 'drone' | 'custom';
  code: string;
  components: PlacedPart[];
  wires: WireConnection[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

const PROJECTS_COLLECTION = 'projects';
const USERS_COLLECTION = 'users';

function makeSafeId(prefix: string): string {
  const raw = `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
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
      items.push({
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        name: String(data.name ?? 'Untitled Robot'),
        presetType:
          data.presetType === 'car' || data.presetType === 'drone' ? data.presetType : 'custom',
        code: String(data.code ?? ''),
        components: Array.isArray(data.components) ? (data.components as PlacedPart[]) : [],
        wires: Array.isArray(data.wires) ? (data.wires as WireConnection[]) : [],
        createdAt: data.createdAt as Timestamp | undefined,
        updatedAt: data.updatedAt as Timestamp | undefined,
      });
    });
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PROJECTS_COLLECTION);
  }
}

export async function saveProjectToCloud(input: {
  id?: string | null;
  name: string;
  presetType: 'car' | 'drone' | 'custom';
  code: string;
  components: PlacedPart[];
  wires: WireConnection[];
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in with Google to save projects to the cloud.');

  const cleanName = input.name.trim().slice(0, 100) || 'Untitled Robot';
  const cleanCode = input.code.slice(0, 40000);
  const cleanComponents = input.components.slice(0, 40).map((c) => ({
    id: c.id,
    type: c.type,
    label: c.label.slice(0, 60),
    position: [
      Math.round(c.position[0] * 1000) / 1000,
      Math.round(c.position[1] * 1000) / 1000,
      Math.round(c.position[2] * 1000) / 1000,
    ] as [number, number, number],
    rotationY: Math.round(c.rotationY * 1000) / 1000,
  }));
  const cleanWires = input.wires.slice(0, 80).map((w) => ({
    id: w.id,
    fromPartId: w.fromPartId,
    fromPinId: w.fromPinId,
    toPartId: w.toPartId,
    toPinId: w.toPinId,
    color: w.color,
  }));

  const docId = input.id && /^[a-zA-Z0-9_-]{1,128}$/.test(input.id) ? input.id : makeSafeId('proj');
  const path = `${PROJECTS_COLLECTION}/${docId}`;
  const ref = doc(db, PROJECTS_COLLECTION, docId);

  try {
    const existing = input.id ? await getDoc(ref) : null;
    if (existing && existing.exists()) {
      await updateDoc(ref, {
        name: cleanName,
        presetType: input.presetType,
        code: cleanCode,
        components: cleanComponents,
        wires: cleanWires,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        name: cleanName,
        presetType: input.presetType,
        code: cleanCode,
        components: cleanComponents,
        wires: cleanWires,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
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
