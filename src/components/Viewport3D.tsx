import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildArena, type ArenaData } from '../sim/arena';
import { RobotAudioSynth } from '../sim/audioSynth';
import { getPartDef, isMcuType } from '../sim/catalog';
import { compileRobotCode, type CompiledRobotProgram } from '../sim/codeRuntime';
import { createPartMesh, type BuiltPartMesh } from '../sim/partFactory';
import { buildCustomPcbMesh, getCustomPcbWiringPins } from '../sim/pcb3d';
import { analyzeRobotAssembly, type RobotPhysicsProfile } from '../sim/physics';
import { createProceduralTextures, type ProceduralTextureSet } from '../sim/textures';
import type { CustomPcbDesign } from '../types/pcb';
import type {
  AppMode,
  ArenaObstacle,
  ArenaObstacleKind,
  BuildTool,
  CameraPreset,
  ManualInputState,
  PartType,
  PlacedPart,
  StabilityState,
  TelemetrySnapshot,
  WireConnection,
} from '../types/robotics';

export interface Viewport3DProps {
  mode: AppMode;
  buildTool: BuildTool;
  cameraPreset: CameraPreset;
  parts: PlacedPart[];
  wires: WireConnection[];
  selectedPartId: string | null;
  pendingPin: { partId: string; pinId: string } | null;
  code: string;
  runNonce: number;
  resetNonce: number;
  snapEnabled: boolean;
  frameNonce: number;
  manualRef: React.MutableRefObject<ManualInputState>;
  onSelectPart: (id: string | null) => void;
  onMovePart: (id: string, pos: [number, number, number]) => void;
  onDropNewPart: (type: PartType, pos: [number, number, number]) => void;
  onPinClick: (partId: string, pinId: string) => void;
  onTelemetry: (snap: TelemetrySnapshot) => void;
  onSerial: (level: 'info' | 'warn' | 'error', msg: string, simTime: number) => void;
  onCodeError: (err: string | null) => void;
  onCodeMeta?: (lang: 'arduino-cpp' | 'hybrid-js', warnings: string[]) => void;
  customBoards?: CustomPcbDesign[];
  soundEnabled?: boolean;
  soundVolume?: number;
  boardCodes?: Record<string, string>;
  activeMcuId?: string | null;
  uploadBoardNonce?: { boardId: string; nonce: number } | null;
  customObstacles?: ArenaObstacle[];
  spawnTool?: ArenaObstacleKind | null;
  spawnRotation?: number;
  onSpawnObstacle?: (kind: ArenaObstacleKind, pos: [number, number, number], rotY: number) => void;
}

// Pre-allocated module-level scratch math helpers (zero GC inside animation loop)
const _vecA = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _targetGoal = new THREE.Vector3();
const _fpvPos = new THREE.Vector3();
const _fpvLook = new THREE.Vector3();
const _fpvFwd = new THREE.Vector3();
const _fpvUp = new THREE.Vector3();
const _pointer = new THREE.Vector2();
const _dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _up = new THREE.Vector3(0, 1, 0);

interface SimPhysicsState {
  robotKind: 'car' | 'drone';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  roll: number;
  yawRate: number;
  pitchRate: number;
  rollRate: number;
  motorLeft: number;
  motorRight: number;
  servoAngle: number;
  throttles: [number, number, number, number];
  ultrasonicCm: number;
  speedMs: number;
  simTime: number;
  colliding: boolean;
  wheelAngleL: number;
  wheelAngleR: number;
  propAngle: number;
}

function createInitialSimState(parts: PlacedPart[]): SimPhysicsState {
  const isDrone = parts.some((p) => p.type === 'quad-chassis' || p.type === 'brushless-rotor');
  return {
    robotKind: isDrone ? 'drone' : 'car',
    x: 0,
    y: isDrone ? 0.14 : 0.02,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    pitch: 0,
    roll: 0,
    yawRate: 0,
    pitchRate: 0,
    rollRate: 0,
    motorLeft: 0,
    motorRight: 0,
    servoAngle: 90,
    throttles: [0, 0, 0, 0],
    ultrasonicCm: 400,
    speedMs: 0,
    simTime: 0,
    colliding: false,
    wheelAngleL: 0,
    wheelAngleR: 0,
    propAngle: 0,
  };
}

export function Viewport3D(props: Viewport3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);

  // Store latest props in refs so the stable WebGL lifecycle never tears down
  const propsRef = useRef(props);
  propsRef.current = props;

  // Imperative scene API exposed via ref for reactive prop sync effects
  const engineRef = useRef<{
    rebuildAssembly: () => void;
    rebuildWires: () => void;
    applyMode: (mode: AppMode) => void;
    resetSimulation: () => void;
    recompileCode: () => void;
    recompileSingleBoard: (boardId: string) => void;
    frameRobot: () => void;
    dropScreenToWorld: (clientX: number, clientY: number) => [number, number, number] | null;
    requestRender: () => void;
    setAudio: (enabled: boolean, volume: number) => void;
    unlockAudio: () => void;
    syncObstacles: (obstacles: ArenaObstacle[]) => void;
    updateSpawnGhost: (kind: ArenaObstacleKind | null, rotY: number) => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL from renderer string (never user agent)
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    const initW = Math.max(1, container.clientWidth || 800);
    const initH = Math.max(1, container.clientHeight || 600);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const audio = new RobotAudioSynth();
    audio.setEnabled(propsRef.current.soundEnabled ?? true);
    audio.setVolume(propsRef.current.soundVolume ?? 0.55);
    const unlockAudioOnGesture = () => audio.unlock();
    renderer.domElement.addEventListener('pointerdown', unlockAudioOnGesture);
    window.addEventListener('keydown', unlockAudioOnGesture);

    const scene = new THREE.Scene();
    const buildBg = new THREE.Color('#181d25');
    const playBg = new THREE.Color('#c7d9ea');
    scene.background = buildBg.clone();
    scene.fog = new THREE.Fog(buildBg.getHex(), 18, 68);

    // RoomEnvironment PBR reflections (guarded for constrained WebGL contexts)
    let envTex: THREE.Texture | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      envTex = envRT.texture;
      scene.environment = envTex;
      pmrem.dispose();
    } catch (envErr) {
      console.warn('RoomEnvironment skipped:', envErr);
    }

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures: ProceduralTextureSet = createProceduralTextures(maxAniso);

    // Balanced ambient + hemisphere + directional key/rim lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xcde2fa, 0x3b4252, 0.9);
    hemiLight.position.set(0, 40, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.85);
    keyLight.position.set(18, 28, 20);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 90;
    keyLight.shadow.camera.left = -26;
    keyLight.shadow.camera.right = 26;
    keyLight.shadow.camera.top = 26;
    keyLight.shadow.camera.bottom = -26;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);
    scene.add(keyLight.target);

    const rimLight = new THREE.DirectionalLight(0x9fc5f5, 0.55);
    rimLight.position.set(-14, 12, -16);
    scene.add(rimLight);

    // Camera & OrbitControls
    const camera = new THREE.PerspectiveCamera(46, initW / initH, 0.08, 260);
    camera.position.set(2.9, 2.35, 3.45);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 1.4;
    controls.maxDistance = 78;
    controls.target.set(0, 0.36, 0);
    controls.update();

    let userControllingCamera = false;
    let lastCameraPreset: CameraPreset = propsRef.current.cameraPreset;
    controls.addEventListener('start', () => {
      userControllingCamera = true;
    });
    controls.addEventListener('end', () => {
      userControllingCamera = false;
    });

    // Build Mode Dark Grid Floor & Workbench Build Plate
    const buildGroup = new THREE.Group();
    const studioPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 140),
      new THREE.MeshStandardMaterial({ color: 0x1e242e, roughness: 0.9, metalness: 0.08 })
    );
    studioPlane.rotation.x = -Math.PI / 2;
    studioPlane.receiveShadow = true;
    buildGroup.add(studioPlane);

    const gridHelper = new THREE.GridHelper(32, 64, 0x4b5b70, 0x2c3645);
    gridHelper.position.y = 0.005;
    buildGroup.add(gridHelper);

    const workbenchMat = new THREE.MeshStandardMaterial({
      color: 0x28313f,
      roughness: 0.62,
      metalness: 0.24,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const workbenchDisc = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.32, 0.024, 56), workbenchMat);
    workbenchDisc.position.y = 0.012;
    workbenchDisc.receiveShadow = true;
    buildGroup.add(workbenchDisc);

    // Subtle build-plate perimeter ring
    const plateRing = new THREE.Mesh(
      new THREE.RingGeometry(3.18, 3.24, 56),
      new THREE.MeshBasicMaterial({ color: 0x4b5b70, side: THREE.DoubleSide })
    );
    plateRing.rotation.x = -Math.PI / 2;
    plateRing.position.y = 0.026;
    buildGroup.add(plateRing);

    // Forward arrow marker on build plate
    const arrowMesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.28, 3),
      new THREE.MeshStandardMaterial({ color: 0xe87d2a, roughness: 0.45 })
    );
    arrowMesh.rotation.x = -Math.PI / 2;
    arrowMesh.position.set(0, 0.045, -1.78);
    buildGroup.add(arrowMesh);
    scene.add(buildGroup);

    // Play Mode Open-World Proving Ground Arena
    const arena: ArenaData = buildArena(textures);
    arena.group.visible = false;
    scene.add(arena.group);

    // Robot Root Group (shared cleanly between Build & Play Mode!)
    const robotRoot = new THREE.Group();
    robotRoot.name = 'robot_assembly';
    scene.add(robotRoot);

    const partsContainer = new THREE.Group();
    robotRoot.add(partsContainer);

    const wiresContainer = new THREE.Group();
    robotRoot.add(wiresContainer);

    // Soft radial contact shadow under robot
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 2.8),
      new THREE.MeshBasicMaterial({
        map: textures.contactShadowMap,
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.022;
    scene.add(contactShadow);

    // Selection bounding ring
    const selectRing = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.34, 32),
      new THREE.MeshBasicMaterial({ color: 0xe87d2a, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    selectRing.rotation.x = -Math.PI / 2;
    selectRing.visible = false;
    partsContainer.add(selectRing);

    // Subtle Build-Mode Center-of-Mass plumb sphere & support polygon outline
    const comOverlayGroup = new THREE.Group();
    const comSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.9, depthTest: false })
    );
    comSphere.renderOrder = 999;
    const comDropLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.4, 0)]),
      new THREE.LineBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.72, depthTest: false })
    );
    comDropLine.renderOrder = 998;
    const hullLine = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.04, 0)]),
      new THREE.LineBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.65 })
    );
    comOverlayGroup.add(comSphere, comDropLine, hullLine);
    buildGroup.add(comOverlayGroup);

    // Live translucent obstacle placement ghost preview
    const ghostGroup = new THREE.Group();
    ghostGroup.visible = false;
    const ghostMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.42,
      wireframe: false,
      depthWrite: false,
    });
    const ghostCone = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.24, 0.76, 12), ghostMat);
    ghostCone.position.y = 0.38;
    const ghostWall = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.35, 0.68), ghostMat);
    ghostWall.position.y = 0.675;
    const ghostRamp = (() => {
      const s = new THREE.Shape();
      s.moveTo(-2.1, 0);
      s.lineTo(2.1, 0);
      s.lineTo(2.1, 1.05);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: 3.3, bevelEnabled: false });
      g.translate(0, 0, -1.65);
      g.rotateY(Math.PI / 2);
      return new THREE.Mesh(g, ghostMat);
    })();
    ghostGroup.add(ghostCone, ghostWall, ghostRamp);
    scene.add(ghostGroup);

    function setGhostShape(kind: ArenaObstacleKind | null, rotY: number) {
      if (!kind) {
        ghostGroup.visible = false;
        return;
      }
      ghostCone.visible = kind === 'cone';
      ghostWall.visible = kind === 'wall';
      ghostRamp.visible = kind === 'ramp';
      ghostGroup.rotation.y = rotY;
    }

    // Live Ultrasonic Raycast Beam Visual (Play Mode)
    const sensorBeamGroup = new THREE.Group();
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    const beamCylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.14, 1, 12, 1, true), beamMat);
    beamCylinder.rotation.x = Math.PI / 2;
    beamCylinder.position.z = -0.5;
    sensorBeamGroup.add(beamCylinder);
    const beamHitRing = new THREE.Mesh(
      new THREE.RingGeometry(0.07, 0.13, 20),
      new THREE.MeshBasicMaterial({ color: 0xe87d2a, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    sensorBeamGroup.visible = false;
    scene.add(sensorBeamGroup, beamHitRing);
    beamHitRing.visible = false;

    // Registries for live animated sub-parts and raycast picking
    const partMeshes = new Map<string, BuiltPartMesh>();
    const partRootObjects: THREE.Object3D[] = [];
    const pinHitObjects: THREE.Mesh[] = [];
    const pinHitMeta = new WeakMap<THREE.Object3D, { partId: string; pinId: string }>();
    const partHitMeta = new WeakMap<THREE.Object3D, string>();

    const pinGeo = new THREE.SphereGeometry(0.044, 10, 10);
    const pinActiveGeo = new THREE.SphereGeometry(0.058, 12, 12);

    function clearGroup(g: THREE.Group, skip?: THREE.Object3D) {
      for (let i = g.children.length - 1; i >= 0; i--) {
        const ch = g.children[i];
        if (ch === skip) continue;
        g.remove(ch);
      }
    }

    function disposeMeshTree(root: THREE.Object3D) {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if (obj.geometry && obj.geometry !== pinGeo && obj.geometry !== pinActiveGeo) {
            obj.geometry.dispose();
          }
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material?.dispose();
        }
      });
    }

    function rebuildWires() {
      clearGroup(wiresContainer);
      const { wires, parts } = propsRef.current;
      const partMap = new Map(parts.map((p) => [p.id, p]));

      for (const w of wires) {
        const fromPart = partMap.get(w.fromPartId);
        const toPart = partMap.get(w.toPartId);
        if (!fromPart || !toPart) continue;
        const { customBoards = [] } = propsRef.current;
        const getPinsForPart = (part: PlacedPart) => {
          if (part.type === 'custom-pcb' && part.customBoardId) {
            const cb = customBoards.find((b) => b.id === part.customBoardId);
            if (cb) return getCustomPcbWiringPins(cb, 0.01);
          }
          return getPartDef(part.type).pins;
        };
        const fromPin = getPinsForPart(fromPart).find((p) => p.id === w.fromPinId);
        const toPin = getPinsForPart(toPart).find((p) => p.id === w.toPinId);
        if (!fromPin || !toPin) continue;

        const pStart = new THREE.Vector3(...fromPin.localPosition)
          .applyAxisAngle(_up, fromPart.rotationY)
          .add(new THREE.Vector3(...fromPart.position));
        const pEnd = new THREE.Vector3(...toPin.localPosition)
          .applyAxisAngle(_up, toPart.rotationY)
          .add(new THREE.Vector3(...toPart.position));

        const mid = pStart.clone().lerp(pEnd, 0.5);
        const dist = pStart.distanceTo(pEnd);
        mid.y += Math.max(0.14, Math.min(0.42, dist * 0.34));

        const c1 = pStart.clone().lerp(mid, 0.55);
        c1.y += 0.05;
        const c2 = pEnd.clone().lerp(mid, 0.55);
        c2.y += 0.05;

        const curve = new THREE.CatmullRomCurve3([pStart, c1, mid, c2, pEnd]);
        const tubeGeo = new THREE.TubeGeometry(curve, 18, 0.011, 6, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: w.color,
          roughness: 0.52,
          metalness: 0.08,
        });
        const wireMesh = new THREE.Mesh(tubeGeo, tubeMat);
        wireMesh.castShadow = true;
        wiresContainer.add(wireMesh);
      }
      requestRender();
    }

    function rebuildAssembly() {
      // Clean previous meshes safely
      partMeshes.forEach((built) => disposeMeshTree(built.group));
      partMeshes.clear();
      partRootObjects.length = 0;
      pinHitObjects.length = 0;
      clearGroup(partsContainer, selectRing);

      const { parts, selectedPartId, buildTool, pendingPin, mode, customBoards = [] } = propsRef.current;
      const showPins = mode === 'build' && buildTool === 'wire';

      for (const p of parts) {
        const matchedCustomBoard =
          p.type === 'custom-pcb' && p.customBoardId
            ? customBoards.find((b) => b.id === p.customBoardId)
            : undefined;
        const built: BuiltPartMesh = matchedCustomBoard
          ? (() => {
              const { group } = buildCustomPcbMesh(matchedCustomBoard, 0.01, isSoftwareGl);
              return { group, pinMarkers: new Map<string, THREE.Mesh>() };
            })()
          : createPartMesh(p.type, textures, isSoftwareGl);
        built.group.position.set(p.position[0], p.position[1], p.position[2]);
        built.group.rotation.y = p.rotationY;

        built.group.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            partHitMeta.set(child, p.id);
          }
        });

        // Pin markers (visible in Wire tool mode)
        const pins = matchedCustomBoard
          ? getCustomPcbWiringPins(matchedCustomBoard, 0.01)
          : getPartDef(p.type).pins;
        for (const pin of pins) {
          const isPending = pendingPin?.partId === p.id && pendingPin?.pinId === pin.id;
          const mat = new THREE.MeshStandardMaterial({
            color: isPending ? 0xe87d2a : pin.defaultColor,
            emissive: isPending ? 0xe87d2a : pin.defaultColor,
            emissiveIntensity: isPending ? 1.2 : 0.45,
            roughness: 0.25,
          });
          const marker = new THREE.Mesh(isPending ? pinActiveGeo : pinGeo, mat);
          marker.position.set(pin.localPosition[0], pin.localPosition[1], pin.localPosition[2]);
          marker.visible = showPins;
          pinHitMeta.set(marker, { partId: p.id, pinId: pin.id });
          built.group.add(marker);
          built.pinMarkers.set(pin.id, marker);
          pinHitObjects.push(marker);
        }

        partsContainer.add(built.group);
        partMeshes.set(p.id, built);
        partRootObjects.push(built.group);
      }

      const sel = parts.find((p) => p.id === selectedPartId);
      if (sel && mode === 'build') {
        const def = getPartDef(sel.type);
        const radius = Math.max(def.size[0], def.size[2]) * 0.62;
        selectRing.position.set(sel.position[0], Math.max(0.03, sel.position[1] - 0.01), sel.position[2]);
        selectRing.scale.setScalar(radius / 0.31);
        selectRing.visible = true;
      } else {
        selectRing.visible = false;
      }

      // Refresh Build-Mode Center-of-Mass & support polygon visualization
      const analyzed = analyzeRobotAssembly(parts);
      physicsProfile = analyzed;
      if (mode === 'build' && parts.length > 0 && !analyzed.isBenchCircuit) {
        comOverlayGroup.visible = true;
        const ok = analyzed.isStaticallyBalanced;
        const tintColor = analyzed.initialStability === 'tipped' || analyzed.initialStability === 'grounded'
          ? 0xef4444
          : ok
          ? 0x22c55e
          : 0xf59e0b;
        (comSphere.material as THREE.MeshBasicMaterial).color.setHex(tintColor);
        (comDropLine.material as THREE.LineBasicMaterial).color.setHex(tintColor);
        (hullLine.material as THREE.LineBasicMaterial).color.setHex(tintColor);
        comSphere.position.set(analyzed.comX, 0.045, analyzed.comZ);
        const linePos = new Float32Array([
          analyzed.comX, 0.04, analyzed.comZ,
          analyzed.comX, analyzed.comY, analyzed.comZ,
        ]);
        comDropLine.geometry.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
        if (analyzed.hull.length >= 2) {
          hullLine.visible = true;
          const pts = analyzed.hull.map(([hx, hz]) => new THREE.Vector3(hx, 0.04, hz));
          hullLine.geometry.dispose();
          hullLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
        } else {
          hullLine.visible = false;
        }
      } else {
        comOverlayGroup.visible = false;
      }

      rebuildWires();
      requestRender();
    }

    // Physics & Multi-Board Firmware State
    let physicsProfile: RobotPhysicsProfile = analyzeRobotAssembly(propsRef.current.parts);
    let sim = createInitialSimState(propsRef.current.parts);
    let currentStability: StabilityState = physicsProfile.initialStability;
    let prevFwdSpeed = 0;
    let lastScrapeAudioTime = -5;
    const commBus = new Map<string, string[]>();
    const lastBusLog = new Map<string, number>();
    interface BoardRuntime {
      id: string;
      label: string;
      program: CompiledRobotProgram;
      errored: boolean;
      delaySec: number;
    }
    const compiledByBoard = new Map<string, BoardRuntime>();
    let lastTelemetryPush = 0;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let isDisposed = false;
    let lastFrameTime = performance.now();

    function makeBoardApi(label: string, showPrefix: boolean) {
      return {
        setMotorSpeed: (left: number, right: number) => {
          sim.motorLeft = Math.max(-100, Math.min(100, Number(left) || 0));
          sim.motorRight = Math.max(-100, Math.min(100, Number(right) || 0));
        },
        setServoAngle: (deg: number) => {
          sim.servoAngle = Math.max(0, Math.min(180, Number(deg) || 0));
        },
        setThrottle: (fl: number, fr: number, rl: number, rr: number) => {
          sim.throttles = [
            Math.max(0, Math.min(100, Number(fl) || 0)),
            Math.max(0, Math.min(100, Number(fr) || 0)),
            Math.max(0, Math.min(100, Number(rl) || 0)),
            Math.max(0, Math.min(100, Number(rr) || 0)),
          ];
        },
        readUltrasonic: () => sim.ultrasonicCm,
        readAltitude: () => Math.max(0, sim.y - arena.sampleGroundHeight(sim.x, sim.z)),
        readPitch: () => THREE.MathUtils.radToDeg(sim.pitch),
        readRoll: () => THREE.MathUtils.radToDeg(sim.roll),
        readYaw: () => THREE.MathUtils.radToDeg(sim.yaw),
        readSpeed: () => sim.speedMs,
        readTime: () => sim.simTime,
        print: (...args: unknown[]) => {
          const text = args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ');
          propsRef.current.onSerial('info', showPrefix ? `[${label}] ${text}` : text, sim.simTime);
        },
      };
    }

    function makeCommBusApi(senderLabel: string, multiBoard: boolean) {
      return {
        send: (channel: string, payload: unknown) => {
          const ch = channel || 'default';
          const str = typeof payload === 'object' ? JSON.stringify(payload) : String(payload ?? '');
          let q = commBus.get(ch);
          if (!q) {
            q = [];
            commBus.set(ch, q);
          }
          q.push(str);
          if (q.length > 24) q.shift();
          const last = lastBusLog.get(ch) ?? -99;
          if (multiBoard && sim.simTime - last > 0.85) {
            lastBusLog.set(ch, sim.simTime);
            propsRef.current.onSerial('info', `[BUS:${ch}] ${senderLabel} → ${str}`, sim.simTime);
          }
        },
        read: (channel: string) => {
          const q = commBus.get(channel || 'default');
          if (!q || q.length === 0) return '';
          return q.shift() ?? '';
        },
        available: (channel: string) => commBus.get(channel || 'default')?.length ?? 0,
      };
    }

    function compileBoard(
      id: string,
      label: string,
      src: string,
      multiBoard: boolean,
      runSetup: boolean
    ): BoardRuntime {
      const api = makeBoardApi(label, multiBoard);
      const bus = makeCommBusApi(label, multiBoard);
      const program = compileRobotCode(src, api, {
        wires: propsRef.current.wires,
        mcuPartId: id === '__default__' ? null : id,
        robotKind: sim.robotKind,
        commBus: bus,
        boardLabel: label,
      });
      const rt: BoardRuntime = { id, label, program, errored: false, delaySec: 0 };
      if (!program.error && runSetup) {
        try {
          program.setup();
        } catch (err) {
          rt.errored = true;
          const msg = err instanceof Error ? err.message : String(err);
          propsRef.current.onCodeError(msg);
          propsRef.current.onSerial('error', `[${label}] setup() error: ${msg}`, sim.simTime);
        }
      }
      return rt;
    }

    function recompileCode() {
      commBus.clear();
      lastBusLog.clear();
      compiledByBoard.clear();

      const mcus = propsRef.current.parts.filter((p) => isMcuType(p.type));
      const boardCodes = propsRef.current.boardCodes ?? {};
      const runSetup = propsRef.current.mode === 'play';
      const activeId = propsRef.current.activeMcuId ?? mcus[0]?.id ?? '__default__';

      let reportedError: string | null = null;
      let activeLang: 'arduino-cpp' | 'hybrid-js' = 'arduino-cpp';
      let activeWarnings: string[] = [];

      if (mcus.length === 0) {
        const rt = compileBoard('__default__', 'MCU', propsRef.current.code, false, runSetup);
        compiledByBoard.set('__default__', rt);
        reportedError = rt.program.error;
        activeLang = rt.program.detectedLanguage;
        activeWarnings = rt.program.warnings;
      } else {
        const multi = mcus.length > 1;
        for (const m of mcus) {
          const src = boardCodes[m.id] ?? (m.id === activeId ? propsRef.current.code : propsRef.current.code);
          const rt = compileBoard(m.id, m.label, src, multi, runSetup);
          compiledByBoard.set(m.id, rt);
          if (m.id === activeId) {
            reportedError = rt.program.error;
            activeLang = rt.program.detectedLanguage;
            activeWarnings = rt.program.warnings;
          } else if (rt.program.error && !reportedError) {
            reportedError = `[${m.label}] ${rt.program.error}`;
          }
        }
      }

      propsRef.current.onCodeError(reportedError);
      propsRef.current.onCodeMeta?.(activeLang, activeWarnings);
    }

    function recompileSingleBoard(boardId: string) {
      const mcus = propsRef.current.parts.filter((p) => isMcuType(p.type));
      const target = mcus.find((m) => m.id === boardId);
      if (!target) {
        recompileCode();
        return;
      }
      const boardCodes = propsRef.current.boardCodes ?? {};
      const src = boardCodes[boardId] ?? propsRef.current.code;
      const multi = mcus.length > 1;
      const rt = compileBoard(target.id, target.label, src, multi, propsRef.current.mode === 'play');
      compiledByBoard.set(target.id, rt);
      propsRef.current.onCodeError(rt.program.error);
      propsRef.current.onCodeMeta?.(rt.program.detectedLanguage, rt.program.warnings);
      if (!rt.program.error) {
        propsRef.current.onSerial('info', `[${target.label}] Firmware uploaded.`, sim.simTime);
      }
    }

    function updateUltrasonicRaycast() {
      const { parts } = propsRef.current;
      const sonarPart = parts.find((p) => p.type === 'hc-sr04');

      if (sonarPart) {
        _rayOrigin.set(sonarPart.position[0], sonarPart.position[1] + 0.1, sonarPart.position[2] - 0.12);
      } else {
        _rayOrigin.set(0, 0.52, -0.85);
      }
      robotRoot.localToWorld(_rayOrigin);

      // Rotate forward (-Z) by robot orientation + servo pan if car has servo
      const panOffset =
        sim.robotKind === 'car' && parts.some((p) => p.type === 'sg90-servo')
          ? THREE.MathUtils.degToRad((sim.servoAngle - 90) * 0.55)
          : 0;
      _rayDir.set(-Math.sin(panOffset), 0, -Math.cos(panOffset));
      _rayDir.applyQuaternion(robotRoot.quaternion).normalize();

      raycaster.set(_rayOrigin, _rayDir);
      raycaster.near = 0.05;
      raycaster.far = 4.0;
      const hits = raycaster.intersectObjects(arena.raycastTargets, false);

      let distM = 4.0;
      if (hits.length > 0) {
        distM = hits[0].distance;
        beamHitRing.position.copy(hits[0].point).addScaledVector(_rayDir, -0.02);
        beamHitRing.lookAt(_rayOrigin);
        beamHitRing.visible = true;
      } else {
        beamHitRing.visible = false;
      }

      sim.ultrasonicCm = Math.max(2, Math.min(400, distM * 100));

      sensorBeamGroup.visible = true;
      sensorBeamGroup.position.copy(_rayOrigin);
      _vecC.copy(_rayOrigin).add(_rayDir);
      sensorBeamGroup.lookAt(_vecC);
      sensorBeamGroup.scale.set(1, 1, distM);
    }

    function stepPhysics(dt: number) {
      sim.simTime += dt;
      sim.colliding = false;
      let impactSpeed = 0;

      // Cast real 3D ultrasonic ray BEFORE running user firmware loop
      updateUltrasonicRaycast();

      const manual = propsRef.current.manualRef.current;
      if (manual.overrideEnabled) {
        if (sim.robotKind === 'car') {
          const base = manual.forward !== 0 || manual.turn !== 0
            ? [manual.forward * 85 + manual.turn * 65, manual.forward * 85 - manual.turn * 65]
            : [manual.leftMotor, manual.rightMotor];
          sim.motorLeft = THREE.MathUtils.clamp(base[0], -100, 100);
          sim.motorRight = THREE.MathUtils.clamp(base[1], -100, 100);
          sim.servoAngle = THREE.MathUtils.clamp(manual.servoAngle, 0, 180);
        } else {
          const base = manual.throttle;
          const p = manual.pitchCmd * 10;
          const r = manual.rollCmd * 10;
          const y = manual.yawCmd * 8;
          sim.throttles = [
            THREE.MathUtils.clamp(base - p + r + y, 0, 100),
            THREE.MathUtils.clamp(base - p - r - y, 0, 100),
            THREE.MathUtils.clamp(base + p + r - y, 0, 100),
            THREE.MathUtils.clamp(base + p - r + y, 0, 100),
          ];
        }
      } else {
        compiledByBoard.forEach((rt) => {
          if (rt.errored) return;
          if (rt.delaySec > 0) {
            rt.delaySec = Math.max(0, rt.delaySec - dt);
            return;
          }
          try {
            rt.program.loop(dt);
            const addedDelay = rt.program.consumeDelaySec();
            if (addedDelay > 0) rt.delaySec += addedDelay;
          } catch (err) {
            rt.errored = true;
            const msg = err instanceof Error ? err.message : String(err);
            propsRef.current.onCodeError(`[${rt.label}] ${msg}`);
            propsRef.current.onSerial('error', `[${rt.label}] loop() error: ${msg}`, sim.simTime);
          }
        });
      }

      if (physicsProfile.isBenchCircuit) {
        // Stationary electronics / IoT / breadboard bench: sits flat on table while running live firmware
        sim.x = 0;
        sim.y = 0.02;
        sim.z = 0;
        sim.vx = 0;
        sim.vy = 0;
        sim.vz = 0;
        sim.pitch = 0;
        sim.roll = 0;
        sim.pitchRate = 0;
        sim.rollRate = 0;
        sim.speedMs = 0;
        currentStability = 'balanced';
      } else if (sim.robotKind === 'car') {
        // Real-world rigid-body car / legged physics driven by ACTUAL placed wheels/legs & Center of Mass
        const mass = physicsProfile.totalMassKg;
        const leftCount = physicsProfile.drivenLeft.length;
        const rightCount = physicsProfile.drivenRight.length;
        const totalDriven = leftCount + rightCount;
        const expectedPerSide = physicsProfile.isLegged
          ? (physicsProfile.contacts.length > 4 ? 3 : 2)
          : 2;
        const leftFactor = Math.min(1, leftCount / Math.max(1, expectedPerSide));
        const rightFactor = Math.min(1, rightCount / Math.max(1, expectedPerSide));

        // Unwheeled/unlegged chassis sits directly on ground and scrapes with high friction!
        const hasAnySupport = physicsProfile.contacts.length > 0;
        const scrapeDrag = !hasAnySupport ? 8.5 : !physicsProfile.isStaticallyBalanced ? 2.4 : 0.0;
        const massAccelScale = Math.max(0.45, Math.min(1.4, 1.9 / mass));

        const maxSpeed = hasAnySupport ? 4.6 : 0.0;
        const vL = (sim.motorLeft / 100) * maxSpeed * leftFactor;
        const vR = (sim.motorRight / 100) * maxSpeed * rightFactor;

        // Asymmetric missing wheel drag: side with fewer wheels drags toward the damaged corner
        let dragTorque = 0;
        if (hasAnySupport && Math.abs(vL + vR) > 0.15) {
          dragTorque = (leftFactor - rightFactor) * Math.sign(vL + vR || 1) * 1.1;
        }
        const targetForwardSpeed = (vL + vR) * 0.5 * (physicsProfile.isStaticallyBalanced ? 1.0 : 0.72);
        const targetYawRate = (vR - vL) / 1.48 - dragTorque;

        const currentFwd = Math.cos(sim.yaw) * -sim.vz + Math.sin(sim.yaw) * -sim.vx;
        const blendedFwd = THREE.MathUtils.damp(
          currentFwd,
          targetForwardSpeed,
          (hasAnySupport ? 6.2 * massAccelScale : 10.0) + scrapeDrag * 0.35,
          dt
        );
        const fwdAccel = (blendedFwd - prevFwdSpeed) / Math.max(0.004, dt);
        prevFwdSpeed = blendedFwd;

        sim.yawRate = THREE.MathUtils.damp(sim.yawRate, targetYawRate, 6.8 * massAccelScale, dt);
        sim.yaw += sim.yawRate * dt;

        sim.vx = -Math.sin(sim.yaw) * blendedFwd;
        sim.vz = -Math.cos(sim.yaw) * blendedFwd;

        let nextX = sim.x + sim.vx * dt;
        let nextZ = sim.z + sim.vz * dt;

        // Radius-based collision resolution against arena obstacles, walls & curbs
        const radius = Math.max(0.72, Math.min(1.25, physicsProfile.halfWidth * 0.95));
        for (const col of arena.colliders) {
          if (sim.y > col.maxY - 0.1) continue;
          const closestX = Math.max(col.minX, Math.min(nextX, col.maxX));
          const closestZ = Math.max(col.minZ, Math.min(nextZ, col.maxZ));
          const dx = nextX - closestX;
          const dz = nextZ - closestZ;
          const dSq = dx * dx + dz * dz;
          if (dSq < radius * radius) {
            sim.colliding = true;
            impactSpeed = Math.max(impactSpeed, Math.hypot(sim.vx, sim.vz));
            const d = Math.sqrt(dSq) || 0.001;
            const nx = dx / d;
            const nz = dz / d;
            nextX = closestX + nx * radius;
            nextZ = closestZ + nz * radius;
            sim.vx *= -0.25;
            sim.vz *= -0.25;
          }
        }

        const bound = arena.arenaHalf - 1.5;
        sim.x = THREE.MathUtils.clamp(nextX, -bound, bound);
        sim.z = THREE.MathUtils.clamp(nextZ, -bound, bound);

        // Ground/ramp height sampling at front/rear/left/right wheel contacts
        const sinY = Math.sin(sim.yaw);
        const cosY = Math.cos(sim.yaw);
        const hCenter = arena.sampleGroundHeight(sim.x, sim.z);
        const hFront = arena.sampleGroundHeight(sim.x - sinY * 0.65, sim.z - cosY * 0.65);
        const hBack = arena.sampleGroundHeight(sim.x + sinY * 0.65, sim.z + cosY * 0.65);
        const hLeft = arena.sampleGroundHeight(sim.x - cosY * 0.55, sim.z + sinY * 0.55);
        const hRight = arena.sampleGroundHeight(sim.x + cosY * 0.55, sim.z - sinY * 0.55);

        const slopePitch = Math.atan2(hFront - hBack, 1.3);
        const slopeRoll = Math.atan2(hLeft - hRight, 1.1);

        // Dynamic body roll/pitch from centrifugal turning force, braking/accel & REAL CoM/missing-wheel torque!
        const lateralG = THREE.MathUtils.clamp(blendedFwd * sim.yawRate * 0.032 * (0.5 + physicsProfile.comY), -0.22, 0.22);
        const accelG = THREE.MathUtils.clamp(fwdAccel * 0.016 * (0.5 + physicsProfile.comY), -0.18, 0.18);
        // Subtle wobble/limp when driving on 3 wheels or uneven leg counts
        const limpAmp = !physicsProfile.isStaticallyBalanced && hasAnySupport && Math.abs(blendedFwd) > 0.2 ? 0.045 : 0;
        const limpOsc = Math.sin(sim.simTime * 11.5) * limpAmp;

        const targetPitch = THREE.MathUtils.clamp(
          slopePitch + physicsProfile.staticTargetPitch + accelG + limpOsc * 0.6,
          -0.68,
          0.68
        );
        const targetRoll = THREE.MathUtils.clamp(
          slopeRoll + physicsProfile.staticTargetRoll + lateralG + limpOsc,
          -0.72,
          0.72
        );

        // Spring-damper rotational dynamics weighted by moments of inertia
        const kPitch = 28 / Math.max(0.25, physicsProfile.inertiaPitch);
        const kRoll = 26 / Math.max(0.25, physicsProfile.inertiaRoll);
        sim.pitchRate = THREE.MathUtils.damp(sim.pitchRate, (targetPitch - sim.pitch) * Math.min(18, kPitch * 0.45), 9.5, dt);
        sim.rollRate = THREE.MathUtils.damp(sim.rollRate, (targetRoll - sim.roll) * Math.min(18, kRoll * 0.45), 9.5, dt);
        sim.pitch += sim.pitchRate * dt;
        sim.roll += sim.rollRate * dt;

        // Vertical drop onto bare chassis when wheels are removed or body tips hard!
        const tipSag = (Math.abs(sim.roll) * 0.34 + Math.abs(sim.pitch) * 0.22);
        const groundBase = !hasAnySupport ? -0.12 : 0.02 + Math.max(-0.14, -tipSag * 0.28);
        const targetY = Math.max(hCenter, (hFront + hBack + hLeft + hRight) * 0.25) + groundBase;
        if (sim.y > targetY + 0.06) {
          sim.vy -= 14.0 * dt;
          sim.y = Math.max(targetY, sim.y + sim.vy * dt);
          if (sim.y <= targetY && sim.vy < -0.7) {
            impactSpeed = Math.max(impactSpeed, Math.abs(sim.vy));
            sim.vy = 0;
          }
        } else {
          sim.y = THREE.MathUtils.damp(sim.y, targetY, 15, dt);
          sim.vy = 0;
        }

        // Play scraping thud when an imbalanced/missing-wheel corner drags while moving
        if (
          !physicsProfile.isStaticallyBalanced &&
          Math.abs(blendedFwd) > 0.45 &&
          sim.simTime - lastScrapeAudioTime > 0.65 &&
          (Math.abs(sim.roll) > 0.22 || totalDriven === 0)
        ) {
          lastScrapeAudioTime = sim.simTime;
          audio.playCollision(0.5);
        }

        currentStability = !hasAnySupport
          ? 'grounded'
          : Math.abs(sim.roll) > 0.36 || Math.abs(sim.pitch) > 0.32
          ? 'tipped'
          : !physicsProfile.isStaticallyBalanced || Math.abs(sim.roll) > 0.16 || Math.abs(sim.pitch) > 0.14
          ? 'imbalanced'
          : 'balanced';

        sim.speedMs = Math.hypot(sim.vx, sim.vz);
        sim.wheelAngleL += (leftCount > 0 ? (sim.motorLeft / 100) * 4.6 : 0) * dt * 3.8;
        sim.wheelAngleR += (rightCount > 0 ? (sim.motorRight / 100) * 4.6 : 0) * dt * 3.8;
      } else {
        // Real-world rigid-body quadcopter/drone physics from ACTUAL placed brushless rotors & CoM!
        const gravity = 9.81;
        const mass = physicsProfile.totalMassKg;
        const rotors = physicsProfile.rotors;
        //Calibrate so a healthy 4-rotor drone hovers around ~52% collective throttle
        const perRotorMaxThrust = (mass * gravity) / (4 * 0.52);

        let totalLift = 0;
        let torquePitch = 0;
        let torqueRoll = 0;
        let torqueYaw = 0;

        for (const r of rotors) {
          const thr = Math.max(0, Math.min(100, sim.throttles[r.quadSlot] ?? 0));
          const thrustN = (thr / 100) * perRotorMaxThrust;
          totalLift += thrustN;
          const dx = r.x - physicsProfile.comX;
          const dz = r.z - physicsProfile.comZ;
          // Lifting +X (right) creates +roll (wait: +roll lifts right side!). Lifting -Z (front) creates +pitch (nose lifts!).
          torqueRoll += thrustN * dx * 1.15;
          torquePitch += -thrustN * dz * 1.15;
          torqueYaw += thrustN * r.spinSign * 0.16;
        }

        // Restorative stabilization damping scales down severely if fewer than 4 rotors exist (real drone flips!)
        const flightCtrlGain = rotors.length >= 4 ? 3.2 : 0.45;
        const maxTilt = rotors.length >= 4 ? 0.55 : 1.45;

        const pitchAccel = (torquePitch / Math.max(0.08, physicsProfile.inertiaPitch)) - sim.pitch * flightCtrlGain;
        const rollAccel = (torqueRoll / Math.max(0.08, physicsProfile.inertiaRoll)) - sim.roll * flightCtrlGain;
        const yawAccel = (torqueYaw / Math.max(0.12, physicsProfile.inertiaYaw));

        const airborne = sim.y > arena.sampleGroundHeight(sim.x, sim.z) + 0.19;
        if (airborne || totalLift > mass * gravity * 0.55) {
          sim.pitchRate = THREE.MathUtils.damp(sim.pitchRate + pitchAccel * dt, 0, 2.8, dt);
          sim.rollRate = THREE.MathUtils.damp(sim.rollRate + rollAccel * dt, 0, 2.8, dt);
          sim.yawRate = THREE.MathUtils.damp(sim.yawRate + yawAccel * dt, 0, 3.2, dt);
          sim.pitch = THREE.MathUtils.clamp(sim.pitch + sim.pitchRate * dt, -maxTilt, maxTilt);
          sim.roll = THREE.MathUtils.clamp(sim.roll + sim.rollRate * dt, -maxTilt, maxTilt);
          sim.yaw += sim.yawRate * dt;
        }

        const liftAccel = totalLift / mass;
        const sinY = Math.sin(sim.yaw);
        const cosY = Math.cos(sim.yaw);
        const thrustFwd = -Math.sin(sim.pitch) * liftAccel;
        const thrustRight = Math.sin(sim.roll) * liftAccel;

        const ax = thrustFwd * sinY + thrustRight * cosY - sim.vx * 1.15;
        const az = thrustFwd * cosY - thrustRight * sinY - sim.vz * 1.15;
        const ay = liftAccel * Math.cos(sim.pitch) * Math.cos(sim.roll) - gravity - sim.vy * 1.25;

        sim.vx += ax * dt;
        sim.vy += ay * dt;
        sim.vz += az * dt;

        const bound = arena.arenaHalf - 1.8;
        sim.x = THREE.MathUtils.clamp(sim.x + sim.vx * dt, -bound, bound);
        sim.y = Math.min(26.0, sim.y + sim.vy * dt);
        sim.z = THREE.MathUtils.clamp(sim.z + sim.vz * dt, -bound, bound);

        const groundY = arena.sampleGroundHeight(sim.x, sim.z) + 0.14;
        if (sim.y <= groundY) {
          sim.y = groundY;
          if (sim.vy < -0.5) {
            sim.colliding = true;
            impactSpeed = Math.max(impactSpeed, Math.abs(sim.vy));
          }
          sim.vy = Math.max(0, sim.vy);
          sim.vx *= 0.85;
          sim.vz *= 0.85;
          if (rotors.length >= 4) {
            sim.pitch = THREE.MathUtils.damp(sim.pitch, physicsProfile.staticTargetPitch * 0.2, 10, dt);
            sim.roll = THREE.MathUtils.damp(sim.roll, physicsProfile.staticTargetRoll * 0.2, 10, dt);
          } else {
            // Crashed/missing-rotor drone stays tilted on ground!
            sim.pitch = THREE.MathUtils.damp(sim.pitch, THREE.MathUtils.clamp(sim.pitch, -0.55, 0.55), 5, dt);
            sim.roll = THREE.MathUtils.damp(sim.roll, THREE.MathUtils.clamp(sim.roll, -0.55, 0.55), 5, dt);
          }
          sim.pitchRate *= 0.6;
          sim.rollRate *= 0.6;
        }

        currentStability = rotors.length === 0
          ? 'grounded'
          : Math.abs(sim.roll) > 0.6 || Math.abs(sim.pitch) > 0.6
          ? 'tipped'
          : rotors.length < 4 || !physicsProfile.isStaticallyBalanced
          ? 'imbalanced'
          : 'balanced';

        const avgThr = rotors.length > 0
          ? rotors.reduce((acc, r) => acc + (sim.throttles[r.quadSlot] ?? 0), 0) / rotors.length
          : 0;
        sim.speedMs = Math.hypot(sim.vx, sim.vy, sim.vz);
        sim.propAngle += ((avgThr / 100) * 42 + (rotors.length > 0 ? 3 : 0)) * dt;
      }

      // Movable Physics Boxes: robot push impulses, box-box transfer, wall bounce & friction
      const boxes = arena.dynamicBoxes;
      const robotRadius = sim.robotKind === 'car' ? 0.92 : 0.72;
      const boxBound = arena.arenaHalf - 1.1;

      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        // Robot -> Box collision (only when robot altitude overlaps box height)
        if (sim.y < b.y + b.halfSize + 0.25 && sim.y + 0.65 > b.y - b.halfSize) {
          const dx = b.x - sim.x;
          const dz = b.z - sim.z;
          const minDist = robotRadius + b.halfSize * 0.92;
          const distSq = dx * dx + dz * dz;
          if (distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq) || 0.001;
            const nx = dx / dist;
            const nz = dz / dist;
            const overlap = minDist - dist;
            // Push box primarily so car feels responsive and tactile
            const boxShare = 0.85;
            b.x += nx * overlap * boxShare;
            b.z += nz * overlap * boxShare;
            sim.x -= nx * overlap * (1 - boxShare);
            sim.z -= nz * overlap * (1 - boxShare);

            const relVx = sim.vx - b.vx;
            const relVz = sim.vz - b.vz;
            const approach = relVx * nx + relVz * nz;
            if (approach > 0) {
              const pushImpulse = (approach * 1.35 + 0.45) / b.mass;
              b.vx += nx * pushImpulse;
              b.vz += nz * pushImpulse;
              b.yawRate += (nx * -relVz + nz * relVx) * 0.45;
              if (b.isCone) {
                // Lightweight traffic cones tip fully onto their side (~85°) when knocked!
                b.tippedAngle = Math.min(1.48, (b.tippedAngle ?? 0) + Math.max(0.55, pushImpulse * 0.7));
                b.tipDirX = nx;
                b.tipDirZ = nz;
              } else {
                b.tiltX += nz * Math.min(0.18, pushImpulse * 0.06);
                b.tiltZ -= nx * Math.min(0.18, pushImpulse * 0.06);
              }
              sim.vx *= b.isCone ? 0.94 : 0.78;
              sim.vz *= b.isCone ? 0.94 : 0.78;
              sim.colliding = true;
              impactSpeed = Math.max(impactSpeed, b.isCone ? approach * 0.45 : approach);
            }
          }
        }
      }

      // Box -> Box collision transfer
      for (let i = 0; i < boxes.length; i++) {
        const a = boxes[i];
        for (let j = i + 1; j < boxes.length; j++) {
          const b = boxes[j];
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const minDist = (a.halfSize + b.halfSize) * 1.02;
          const distSq = dx * dx + dz * dz;
          if (distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq) || 0.001;
            const nx = dx / dist;
            const nz = dz / dist;
            const overlap = (minDist - dist) * 0.5;
            a.x -= nx * overlap;
            a.z -= nz * overlap;
            b.x += nx * overlap;
            b.z += nz * overlap;

            const rvx = a.vx - b.vx;
            const rvz = a.vz - b.vz;
            const vn = rvx * nx + rvz * nz;
            if (vn > 0) {
              const imp = (vn * 0.85) / (a.mass + b.mass);
              a.vx -= nx * imp * b.mass;
              a.vz -= nz * imp * b.mass;
              b.vx += nx * imp * a.mass;
              b.vz += nz * imp * a.mass;
            }
          }
        }
      }

      // Integrate box motion, static wall collisions, ramp height & damping
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        b.x += b.vx * dt;
        b.z += b.vz * dt;
        b.yaw += b.yawRate * dt;

        // Static wall/building/curb bounce
        const br = b.halfSize * 0.94;
        for (const col of arena.colliders) {
          if (b.y - b.halfSize > col.maxY) continue;
          const cx = Math.max(col.minX, Math.min(b.x, col.maxX));
          const cz = Math.max(col.minZ, Math.min(b.z, col.maxZ));
          const dx = b.x - cx;
          const dz = b.z - cz;
          const dSq = dx * dx + dz * dz;
          if (dSq < br * br) {
            const d = Math.sqrt(dSq) || 0.001;
            const nx = dx / d;
            const nz = dz / d;
            b.x = cx + nx * br;
            b.z = cz + nz * br;
            const vn = b.vx * nx + b.vz * nz;
            if (vn < 0) {
              b.vx -= 1.35 * vn * nx;
              b.vz -= 1.35 * vn * nz;
            }
          }
        }

        b.x = THREE.MathUtils.clamp(b.x, -boxBound, boxBound);
        b.z = THREE.MathUtils.clamp(b.z, -boxBound, boxBound);

        // Friction & tilt recovery
        const friction = Math.exp(-4.8 * dt);
        b.vx *= friction;
        b.vz *= friction;
        b.yawRate *= Math.exp(-6.0 * dt);
        if (Math.abs(b.vx) < 0.01) b.vx = 0;
        if (Math.abs(b.vz) < 0.01) b.vz = 0;

        if (b.isCone) {
          // Tipped cones settle flat on their side instead of magically snapping back upright
          const targetTip = (b.tippedAngle ?? 0) > 0.35 ? 1.48 : 0;
          b.tippedAngle = THREE.MathUtils.damp(b.tippedAngle ?? 0, targetTip, 6.5, dt);
          const dirX = b.tipDirX ?? 0;
          const dirZ = b.tipDirZ ?? 1;
          b.tiltX = dirZ * b.tippedAngle;
          b.tiltZ = -dirX * b.tippedAngle;
          const groundY = arena.sampleGroundHeight(b.x, b.z) + (b.tippedAngle > 0.6 ? 0.16 : 0);
          b.y = THREE.MathUtils.damp(b.y, groundY, 16, dt);
          b.mesh.position.set(b.x, b.y, b.z);
          b.mesh.rotation.set(b.tiltX, b.yaw, b.tiltZ);
        } else {
          b.tiltX = THREE.MathUtils.damp(b.tiltX, 0, 10, dt);
          b.tiltZ = THREE.MathUtils.damp(b.tiltZ, 0, 10, dt);

          const groundY = arena.sampleGroundHeight(b.x, b.z) + b.halfSize;
          if (b.y > groundY) {
            b.vy -= 14 * dt;
            b.y += b.vy * dt;
            if (b.y < groundY) {
              b.y = groundY;
              b.vy = 0;
            }
          } else {
            b.y = THREE.MathUtils.damp(b.y, groundY, 18, dt);
            b.vy = 0;
          }

          b.mesh.position.set(b.x, b.y, b.z);
          b.mesh.rotation.set(b.tiltX, b.yaw, b.tiltZ);
        }
      }

      // Real-time Web Audio synthesizer update (motor/rotor whir, sonar pings, crashes)
      audio.updateFrame({
        active: propsRef.current.mode === 'play',
        robotKind: sim.robotKind,
        motorLeft: sim.motorLeft,
        motorRight: sim.motorRight,
        throttles: sim.throttles,
        ultrasonicCm: sim.ultrasonicCm,
        speedMs: sim.speedMs,
        simTime: sim.simTime,
      });
      if (impactSpeed > 0.28) {
        audio.playCollision(impactSpeed);
      }

      // Sync robot root transform & animated sub-parts
      robotRoot.position.set(sim.x, sim.y, sim.z);
      robotRoot.rotation.order = 'YXZ';
      robotRoot.rotation.set(sim.pitch, sim.yaw, sim.roll);

      contactShadow.position.set(sim.x, arena.sampleGroundHeight(sim.x, sim.z) + 0.032, sim.z);
      const heightFade = Math.max(0.18, 0.55 - (sim.y - arena.sampleGroundHeight(sim.x, sim.z)) * 0.06);
      (contactShadow.material as THREE.MeshBasicMaterial).opacity = heightFade;

      const { parts } = propsRef.current;
      let legIdx = 0;
      const walkAmp = Math.min(1, 0.25 + sim.speedMs * 0.42);
      for (const p of parts) {
        const built = partMeshes.get(p.id);
        if (!built) continue;
        if (built.wheelPivot) {
          const isLeft = p.position[0] < 0;
          built.wheelPivot.rotation.x = -(isLeft ? sim.wheelAngleL : sim.wheelAngleR);
        }
        if (built.propellerPivot) {
          built.propellerPivot.rotation.y = sim.propAngle * ((p.position[0] * p.position[2] > 0) ? 1 : -1);
        }
        if (built.servoHornPivot) {
          built.servoHornPivot.rotation.y = THREE.MathUtils.degToRad(sim.servoAngle - 90);
        }
        if (built.lidarPivot) {
          built.lidarPivot.rotation.y += dt * 7.5;
        }
        if (built.legPivot) {
          // Alternating diagonal trot (quadruped) or tripod gait (hexapod)
          const phase = (legIdx % 2 === 0 ? 0 : Math.PI) + sim.simTime * (4.2 + sim.speedMs * 2.2);
          built.legPivot.rotation.x = Math.sin(phase) * 0.28 * walkAmp;
          if (built.legKneePivot) {
            built.legKneePivot.rotation.x = -Math.max(0, Math.cos(phase)) * 0.34 * walkAmp;
          }
          legIdx++;
        }
        if (built.armBasePivot) {
          built.armBasePivot.rotation.y = THREE.MathUtils.degToRad((sim.servoAngle - 90) * 1.1);
        }
        if (built.armShoulderPivot) {
          built.armShoulderPivot.rotation.z = Math.sin(sim.simTime * 1.65) * 0.24;
        }
      }

      // Keep directional sun shadow frustum centered on robot for crisp open-world shadows
      keyLight.position.set(sim.x + 18, 28, sim.z + 20);
      keyLight.target.position.set(sim.x, 0, sim.z);
      keyLight.target.updateMatrixWorld();

      // Camera Mode Switching & Tracking (Follow / Free Orbit / First-Person Robot FPV / Top)
      const preset = propsRef.current.cameraPreset;
      const isFpv = preset === 'fpv';
      if (preset !== lastCameraPreset) {
        lastCameraPreset = preset;
        userControllingCamera = false;
        if (isFpv) {
          controls.enabled = false;
          camera.fov = 66;
          camera.updateProjectionMatrix();
        } else {
          controls.enabled = true;
          camera.up.set(0, 1, 0);
          camera.fov = 46;
          camera.updateProjectionMatrix();
          if (preset === 'orbit') {
            camera.position.set(sim.x + 7.5, Math.max(4.5, sim.y + 4.8), sim.z + 8.5);
            controls.target.set(sim.x, sim.y + 0.45, sim.z);
          }
        }
      }

      // Hide ultrasonic beam & mounted camera module body while inside FPV view
      sensorBeamGroup.visible = !isFpv;
      for (const p of parts) {
        if (p.type === 'camera-module') {
          const built = partMeshes.get(p.id);
          if (built) built.group.visible = !isFpv;
        }
      }

      if (isFpv) {
        const camPart = parts.find((p) => p.type === 'camera-module');
        if (camPart) {
          _fpvPos.set(camPart.position[0], camPart.position[1] + 0.14, camPart.position[2] - 0.18);
        } else if (sim.robotKind === 'drone') {
          _fpvPos.set(0, 0.54, -0.45);
        } else {
          _fpvPos.set(0, 0.72, -0.58);
        }
        robotRoot.localToWorld(_fpvPos);

        const panOffset =
          sim.robotKind === 'car' && parts.some((p) => p.type === 'sg90-servo')
            ? THREE.MathUtils.degToRad((sim.servoAngle - 90) * 0.45)
            : 0;
        _fpvFwd.set(-Math.sin(panOffset), sim.robotKind === 'drone' ? -0.1 : -0.05, -Math.cos(panOffset));
        _fpvFwd.applyQuaternion(robotRoot.quaternion).normalize();
        _fpvUp.set(0, 1, 0).applyQuaternion(robotRoot.quaternion).normalize();

        _fpvLook.copy(_fpvPos).addScaledVector(_fpvFwd, 12);
        camera.position.copy(_fpvPos);
        camera.up.copy(_fpvUp);
        camera.lookAt(_fpvLook);
      } else {
        if (!userControllingCamera) {
          if (preset === 'chase') {
            const dist = sim.robotKind === 'drone' ? 6.4 : 5.6;
            const elev = sim.robotKind === 'drone' ? 3.2 : 2.9;
            _camGoal.set(
              sim.x + Math.sin(sim.yaw) * dist,
              Math.max(1.2, sim.y + elev),
              sim.z + Math.cos(sim.yaw) * dist
            );
            _targetGoal.set(sim.x, sim.y + 0.48, sim.z);
            camera.position.lerp(_camGoal, 1 - Math.exp(-3.8 * dt));
            controls.target.lerp(_targetGoal, 1 - Math.exp(-5.4 * dt));
          } else if (preset === 'top') {
            _camGoal.set(sim.x, sim.y + 18.0, sim.z + 3.0);
            _targetGoal.set(sim.x, sim.y, sim.z);
            camera.position.lerp(_camGoal, 1 - Math.exp(-3.5 * dt));
            controls.target.lerp(_targetGoal, 1 - Math.exp(-5.0 * dt));
          }
          // In 'orbit' mode, OrbitControls stays completely free so user can roam the city/warehouse!
        }
        controls.update();
      }

      // Throttle React telemetry updates to ~12Hz
      const nowMs = performance.now();
      if (nowMs - lastTelemetryPush > 85) {
        lastTelemetryPush = nowMs;
        propsRef.current.onTelemetry({
          ultrasonicCm: sim.ultrasonicCm,
          altitudeM: Math.max(0, sim.y - arena.sampleGroundHeight(sim.x, sim.z)),
          speedMs: sim.speedMs,
          pitchDeg: THREE.MathUtils.radToDeg(sim.pitch),
          rollDeg: THREE.MathUtils.radToDeg(sim.roll),
          yawDeg: ((THREE.MathUtils.radToDeg(sim.yaw) % 360) + 360) % 360,
          motorLeft: sim.motorLeft,
          motorRight: sim.motorRight,
          servoAngle: sim.servoAngle,
          throttles: [...sim.throttles] as [number, number, number, number],
          simTime: sim.simTime,
          x: sim.x,
          z: sim.z,
          robotKind: sim.robotKind,
          colliding: sim.colliding,
          activePins: (() => {
            const activeId = propsRef.current.activeMcuId;
            const rt = (activeId && compiledByBoard.get(activeId)) || compiledByBoard.values().next().value;
            return rt ? rt.program.getPinSnapshot().pinValues : {};
          })(),
          totalMassKg: physicsProfile.totalMassKg,
          comOffset: [physicsProfile.comX, physicsProfile.comZ],
          stabilityState: currentStability,
          supportCount: physicsProfile.contacts.length,
          wheelCountL: physicsProfile.drivenLeft.length,
          wheelCountR: physicsProfile.drivenRight.length,
          rotorCount: physicsProfile.rotors.length,
        });
      }
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 32);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (isDisposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 60);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function stopLoop() {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      frameId = 0;
      renderBusy = false;
      renderDirty = false;
      audio.silenceContinuous();
    }

    function tickPlay() {
      if (isDisposed || propsRef.current.mode !== 'play') return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.004, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      stepPhysics(dt);
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tickPlay);
      else frameId = requestAnimationFrame(tickPlay);
    }

    function requestRender() {
      if (isDisposed || propsRef.current.mode === 'play') return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        frameId = 0;
        renderDirty = false;
        if (isDisposed) {
          renderBusy = false;
          return;
        }
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty && propsRef.current.mode !== 'play') requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    controls.addEventListener('change', () => {
      if (propsRef.current.mode === 'build') requestRender();
    });

    function resetSimulation() {
      physicsProfile = analyzeRobotAssembly(propsRef.current.parts);
      sim = createInitialSimState(propsRef.current.parts);
      currentStability = physicsProfile.initialStability;
      prevFwdSpeed = 0;
      lastScrapeAudioTime = -5;
      commBus.clear();
      lastBusLog.clear();
      arena.resetDynamicBoxes();
      robotRoot.position.set(0, sim.y, 0);
      robotRoot.rotation.set(0, 0, 0);
      contactShadow.position.set(0, 0.032, 0);
      (contactShadow.material as THREE.MeshBasicMaterial).opacity = 0.55;
      sensorBeamGroup.visible = false;
      beamHitRing.visible = false;

      partMeshes.forEach((built) => {
        built.group.visible = true;
        if (built.wheelPivot) built.wheelPivot.rotation.set(0, 0, 0);
        if (built.propellerPivot) built.propellerPivot.rotation.set(0, 0, 0);
        if (built.servoHornPivot) built.servoHornPivot.rotation.set(0, 0, 0);
        if (built.lidarPivot) built.lidarPivot.rotation.set(0, 0, 0);
        if (built.legPivot) built.legPivot.rotation.set(0, 0, 0);
        if (built.legKneePivot) built.legKneePivot.rotation.set(0, 0, 0);
        if (built.armBasePivot) built.armBasePivot.rotation.set(0, 0, 0);
        if (built.armShoulderPivot) built.armShoulderPivot.rotation.set(0, 0, 0);
      });

      if (propsRef.current.mode === 'play') {
        if (propsRef.current.cameraPreset !== 'fpv') {
          camera.up.set(0, 1, 0);
          camera.position.set(5.2, 3.8, 5.8);
          controls.target.set(0, 0.45, 0);
          controls.update();
        }
        recompileCode();
        if (physicsProfile.missingNotes.length > 0) {
          propsRef.current.onSerial(
            'warn',
            `Physics (${physicsProfile.totalMassKg.toFixed(2)} kg): ${physicsProfile.missingNotes.join(' · ')}`,
            0
          );
        }
      } else {
        controls.enabled = true;
        camera.up.set(0, 1, 0);
        camera.fov = 46;
        camera.updateProjectionMatrix();
        requestRender();
      }
    }

    function applyMode(nextMode: AppMode) {
      stopLoop();
      if (nextMode === 'play') {
        buildGroup.visible = false;
        arena.group.visible = true;
        selectRing.visible = false;
        scene.background = playBg.clone();
        scene.fog = new THREE.Fog(playBg.getHex(), 38, 128);
        lastCameraPreset = 'chase';
        controls.enabled = propsRef.current.cameraPreset !== 'fpv';
        camera.fov = propsRef.current.cameraPreset === 'fpv' ? 66 : 46;
        camera.updateProjectionMatrix();
        rebuildAssembly();
        resetSimulation();
        audio.unlock();
        lastFrameTime = performance.now();
        if (isSoftwareGl) afterDraw(tickPlay);
        else frameId = requestAnimationFrame(tickPlay);
      } else {
        arena.group.visible = false;
        buildGroup.visible = true;
        sensorBeamGroup.visible = false;
        beamHitRing.visible = false;
        scene.background = buildBg.clone();
        scene.fog = new THREE.Fog(buildBg.getHex(), 18, 68);
        controls.enabled = true;
        camera.up.set(0, 1, 0);
        camera.fov = 46;
        camera.updateProjectionMatrix();
        keyLight.position.set(18, 28, 20);
        keyLight.target.position.set(0, 0, 0);
        keyLight.target.updateMatrixWorld();
        resetSimulation();
        camera.position.set(2.9, 2.35, 3.45);
        controls.target.set(0, 0.36, 0);
        controls.update();
        rebuildAssembly();
        renderer.render(scene, camera);
      }
    }

    function frameRobot() {
      camera.position.set(propsRef.current.mode === 'play' ? 5.2 : 3.2, propsRef.current.mode === 'play' ? 3.5 : 2.7, propsRef.current.mode === 'play' ? 5.8 : 3.8);
      controls.target.set(sim.x, sim.y + 0.38, sim.z);
      controls.update();
      requestRender();
    }

    // Raycasting & Build-Mode Dragging
    const raycaster = new THREE.Raycaster();
    let draggingPartId: string | null = null;
    let dragStartHeight = 0.4;
    let dragOffsetX = 0;
    let dragOffsetZ = 0;
    let pointerDownX = 0;
    let pointerDownY = 0;

    function updatePointer(clientX: number, clientY: number) {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    }

    function dropScreenToWorld(clientX: number, clientY: number): [number, number, number] | null {
      updatePointer(clientX, clientY);
      raycaster.setFromCamera(_pointer, camera);
      _dragPlane.set(_up, 0);
      if (raycaster.ray.intersectPlane(_dragPlane, _vecA)) {
        const snap = propsRef.current.snapEnabled ? 0.1 : 0.01;
        return [
          Math.round(_vecA.x / snap) * snap,
          0.35,
          Math.round(_vecA.z / snap) * snap,
        ];
      }
      return null;
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      updatePointer(e.clientX, e.clientY);
      raycaster.setFromCamera(_pointer, camera);

      // Interactive obstacle spawning (works in BOTH Play & Build modes!)
      const spTool = propsRef.current.spawnTool;
      if (spTool && propsRef.current.onSpawnObstacle) {
        _dragPlane.set(_up, 0);
        if (raycaster.ray.intersectPlane(_dragPlane, _vecA)) {
          const sx = THREE.MathUtils.clamp(Math.round(_vecA.x * 2) / 2, -arena.arenaHalf + 2.5, arena.arenaHalf - 2.5);
          const sz = THREE.MathUtils.clamp(Math.round(_vecA.z * 2) / 2, -arena.arenaHalf + 2.5, arena.arenaHalf - 2.5);
          propsRef.current.onSpawnObstacle(spTool, [sx, 0, sz], propsRef.current.spawnRotation ?? 0);
          return;
        }
      }

      if (propsRef.current.mode !== 'build') return;

      if (propsRef.current.buildTool === 'wire') {
        const pinHits = raycaster.intersectObjects(pinHitObjects, false);
        if (pinHits.length > 0) {
          const meta = pinHitMeta.get(pinHits[0].object);
          if (meta) {
            propsRef.current.onPinClick(meta.partId, meta.pinId);
            return;
          }
        }
        return;
      }

      const hits = raycaster.intersectObjects(partRootObjects, true);
      if (hits.length > 0) {
        const partId = partHitMeta.get(hits[0].object);
        if (partId) {
          propsRef.current.onSelectPart(partId);
          const part = propsRef.current.parts.find((p) => p.id === partId);
          if (part) {
            draggingPartId = partId;
            dragStartHeight = part.position[1];
            _dragPlane.set(_up, -dragStartHeight);
            if (raycaster.ray.intersectPlane(_dragPlane, _vecA)) {
              dragOffsetX = part.position[0] - _vecA.x;
              dragOffsetZ = part.position[2] - _vecA.z;
            }
            controls.enabled = false;
          }
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const spTool = propsRef.current.spawnTool;
      if (spTool) {
        updatePointer(e.clientX, e.clientY);
        raycaster.setFromCamera(_pointer, camera);
        _dragPlane.set(_up, 0);
        if (raycaster.ray.intersectPlane(_dragPlane, _vecA)) {
          const sx = THREE.MathUtils.clamp(Math.round(_vecA.x * 2) / 2, -arena.arenaHalf + 2.5, arena.arenaHalf - 2.5);
          const sz = THREE.MathUtils.clamp(Math.round(_vecA.z * 2) / 2, -arena.arenaHalf + 2.5, arena.arenaHalf - 2.5);
          setGhostShape(spTool, propsRef.current.spawnRotation ?? 0);
          ghostGroup.position.set(sx, 0, sz);
          ghostGroup.visible = true;
          requestRender();
        }
        return;
      } else if (ghostGroup.visible) {
        ghostGroup.visible = false;
        requestRender();
      }

      if (!draggingPartId || propsRef.current.mode !== 'build') return;
      updatePointer(e.clientX, e.clientY);
      raycaster.setFromCamera(_pointer, camera);
      _dragPlane.set(_up, -dragStartHeight);
      if (raycaster.ray.intersectPlane(_dragPlane, _vecA)) {
        const snap = propsRef.current.snapEnabled ? 0.1 : 0.01;
        const nx = THREE.MathUtils.clamp(Math.round((_vecA.x + dragOffsetX) / snap) * snap, -6.0, 6.0);
        const nz = THREE.MathUtils.clamp(Math.round((_vecA.z + dragOffsetZ) / snap) * snap, -6.0, 6.0);
        const built = partMeshes.get(draggingPartId);
        if (built) {
          built.group.position.set(nx, dragStartHeight, nz);
          selectRing.position.set(nx, Math.max(0.03, dragStartHeight - 0.01), nz);
          requestRender();
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (draggingPartId) {
        const built = partMeshes.get(draggingPartId);
        if (built) {
          propsRef.current.onMovePart(draggingPartId, [
            Math.round(built.group.position.x * 100) / 100,
            dragStartHeight,
            Math.round(built.group.position.z * 100) / 100,
          ]);
        }
        draggingPartId = null;
        controls.enabled = true;
      } else if (
        propsRef.current.mode === 'build' &&
        propsRef.current.buildTool === 'select' &&
        Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) < 4
      ) {
        updatePointer(e.clientX, e.clientY);
        raycaster.setFromCamera(_pointer, camera);
        const hits = raycaster.intersectObjects(partRootObjects, true);
        if (hits.length === 0) propsRef.current.onSelectPart(null);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    // ResizeObserver for seamless 3-panel resizing
    const ro = new ResizeObserver(() => {
      if (isDisposed) return;
      const w = container.clientWidth || 100;
      const h = container.clientHeight || 100;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    ro.observe(container);

    // Expose imperative bridge
    engineRef.current = {
      rebuildAssembly,
      rebuildWires,
      applyMode,
      resetSimulation,
      recompileCode,
      recompileSingleBoard,
      frameRobot,
      dropScreenToWorld,
      requestRender,
      setAudio: (enabled: boolean, volume: number) => {
        audio.setEnabled(enabled);
        audio.setVolume(volume);
      },
      unlockAudio: () => audio.unlock(),
      syncObstacles: (obstacles: ArenaObstacle[]) => {
        arena.syncCustomObstacles(obstacles);
        requestRender();
      },
      updateSpawnGhost: (kind: ArenaObstacleKind | null, rotY: number) => {
        setGhostShape(kind, rotY);
        requestRender();
      },
    };

    // Initial scene setup (render frame 1 immediately so viewport is never blank on load)
    rebuildAssembly();
    recompileCode();
    if (!isSoftwareGl) {
      try {
        renderer.compile(scene, camera);
      } catch (compileErr) {
        console.warn('Initial shader precompile warning:', compileErr);
      }
    }
    controls.update();
    renderer.render(scene, camera);

    return () => {
      isDisposed = true;
      stopLoop();
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerdown', unlockAudioOnGesture);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('keydown', unlockAudioOnGesture);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      audio.dispose();
      controls.dispose();
      partMeshes.forEach((b) => disposeMeshTree(b.group));
      disposeMeshTree(wiresContainer);
      pinGeo.dispose();
      pinActiveGeo.dispose();
      textures.dispose();
      envTex?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Reactive syncs
  useEffect(() => {
    engineRef.current?.rebuildAssembly();
  }, [props.parts, props.wires, props.selectedPartId, props.buildTool, props.pendingPin, props.customBoards]);

  useEffect(() => {
    engineRef.current?.applyMode(props.mode);
  }, [props.mode]);

  useEffect(() => {
    if (props.runNonce > 0) engineRef.current?.recompileCode();
  }, [props.runNonce]);

  useEffect(() => {
    if (props.resetNonce > 0) engineRef.current?.resetSimulation();
  }, [props.resetNonce]);

  useEffect(() => {
    if (props.frameNonce > 0) engineRef.current?.frameRobot();
  }, [props.frameNonce]);

  useEffect(() => {
    engineRef.current?.setAudio(props.soundEnabled ?? true, props.soundVolume ?? 0.55);
  }, [props.soundEnabled, props.soundVolume]);

  useEffect(() => {
    if (props.uploadBoardNonce?.boardId) {
      engineRef.current?.recompileSingleBoard(props.uploadBoardNonce.boardId);
    }
  }, [props.uploadBoardNonce]);

  useEffect(() => {
    engineRef.current?.syncObstacles(props.customObstacles ?? []);
  }, [props.customObstacles]);

  useEffect(() => {
    engineRef.current?.updateSpawnGhost(props.spawnTool ?? null, props.spawnRotation ?? 0);
  }, [props.spawnTool, props.spawnRotation]);

  const handleDragOver = (e: React.DragEvent) => {
    if (props.mode !== 'build') return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e: React.DragEvent) => {
    if (props.mode !== 'build') return;
    e.preventDefault();
    const rawType = e.dataTransfer.getData('application/roboforge-part') as PartType;
    if (!rawType) return;
    const worldPos = engineRef.current?.dropScreenToWorld(e.clientX, e.clientY) ?? [0, 0.44, 0];
    props.onDropNewPart(rawType, worldPos);
  };

  return (
    <div
      className="relative w-full h-full min-h-[240px] overflow-hidden bg-[#181d25]"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#161a20]/90 text-sm text-[#eef2f6]">
          WebGL context paused. Restoring 3D viewport…
        </div>
      )}
    </div>
  );
}
