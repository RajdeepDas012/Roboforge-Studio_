import * as THREE from 'three';
import type { ArenaObstacle } from '../types/robotics';
import type { ProceduralTextureSet } from './textures';

export interface BoxCollider {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface RampSurface {
  x: number;
  z: number;
  halfW: number;
  halfL: number;
  height: number;
  dir: 'north' | 'south' | 'east' | 'west' | 'flat';
}

export interface DynamicBox {
  id: string;
  mesh: THREE.Object3D;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  vy: number;
  yaw: number;
  yawRate: number;
  tiltX: number;
  tiltZ: number;
  halfSize: number;
  mass: number;
  spawnX: number;
  spawnZ: number;
  spawnYaw: number;
  isCone?: boolean;
  isCustom?: boolean;
  tippedAngle?: number;
  tipDirX?: number;
  tipDirZ?: number;
}

export interface ArenaData {
  group: THREE.Group;
  raycastTargets: THREE.Object3D[];
  colliders: BoxCollider[];
  ramps: RampSurface[];
  dynamicBoxes: DynamicBox[];
  arenaHalf: number;
  sampleGroundHeight: (x: number, z: number) => number;
  resetDynamicBoxes: () => void;
  syncCustomObstacles: (obstacles: ArenaObstacle[]) => void;
}

export function buildArena(textures: ProceduralTextureSet): ArenaData {
  const group = new THREE.Group();
  group.name = 'test_arena';
  const raycastTargets: THREE.Object3D[] = [];
  const colliders: BoxCollider[] = [];
  const ramps: RampSurface[] = [];
  const dynamicBoxes: DynamicBox[] = [];
  const arenaHalf = 46;

  // Extended outdoor concrete floor so scene blends smoothly into horizon fog
  const floorGeo = new THREE.PlaneGeometry(280, 280);
  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.concreteMap,
    bumpMap: textures.concreteBump,
    bumpScale: 0.015,
    roughness: 0.88,
    metalness: 0.04,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  group.add(floor);

  // Shared materials
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x5c6878, roughness: 0.82, metalness: 0.1 });
  const hazardMat = new THREE.MeshStandardMaterial({ map: textures.hazardMap, roughness: 0.65, metalness: 0.06 });
  const crateBlueMat = new THREE.MeshStandardMaterial({ color: 0x2f6096, roughness: 0.62, metalness: 0.12 });
  const crateAmberMat = new THREE.MeshStandardMaterial({ color: 0xd97724, roughness: 0.58, metalness: 0.1 });
  const crateWoodMat = new THREE.MeshStandardMaterial({ map: textures.crateWoodMap, roughness: 0.78, metalness: 0.04 });
  const cardboardMat = new THREE.MeshStandardMaterial({ map: textures.cardboardMap, roughness: 0.88, metalness: 0.02 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x3b4656, roughness: 0.36, metalness: 0.72 });
  const steelBeamMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.42, metalness: 0.65 });
  const rampDeckMat = new THREE.MeshStandardMaterial({ color: 0xb08a57, roughness: 0.72, metalness: 0.08 });
  const rampRailMat = new THREE.MeshStandardMaterial({ color: 0xe87d2a, roughness: 0.52, metalness: 0.2 });
  const asphaltMat = new THREE.MeshStandardMaterial({ map: textures.asphaltMap, roughness: 0.9, metalness: 0.03 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xc2c9d1, roughness: 0.86, metalness: 0.02 });
  const dashYellowMat = new THREE.MeshStandardMaterial({
    color: 0xf4b942,
    roughness: 0.7,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const whiteLineMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const lampPostMat = new THREE.MeshStandardMaterial({ color: 0x2a323e, roughness: 0.48, metalness: 0.65 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffd27d,
    emissiveIntensity: 1.1,
    roughness: 0.25,
  });

  function addWallBlock(
    id: string,
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    stripedTop = true
  ) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    raycastTargets.push(mesh);

    if (stripedTop && h >= 0.75) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, 0.2, d + 0.03), hazardMat);
      band.position.set(x, 0.28, z);
      band.castShadow = true;
      band.receiveShadow = true;
      group.add(band);
      raycastTargets.push(band);
    }

    colliders.push({
      id,
      minX: x - w / 2,
      maxX: x + w / 2,
      minY: 0,
      maxY: h,
      minZ: z - d / 2,
      maxZ: z + d / 2,
    });
  }

  function addRamp(
    x: number,
    z: number,
    halfW: number,
    halfL: number,
    height: number,
    dir: 'north' | 'south' | 'east' | 'west' | 'flat',
    withRails = true
  ) {
    if (dir === 'flat') {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, height, halfL * 2), rampDeckMat);
      mesh.position.set(x, height / 2, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      raycastTargets.push(mesh);
    } else if (dir === 'north' || dir === 'south') {
      const shape = new THREE.Shape();
      if (dir === 'north') {
        shape.moveTo(-halfL, 0);
        shape.lineTo(halfL, 0);
        shape.lineTo(halfL, height);
      } else {
        shape.moveTo(-halfL, height);
        shape.lineTo(-halfL, 0);
        shape.lineTo(halfL, 0);
      }
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: halfW * 2, bevelEnabled: false });
      geo.translate(0, 0, -halfW);
      geo.rotateY(Math.PI / 2);
      const mesh = new THREE.Mesh(geo, rampDeckMat);
      mesh.position.set(x, 0, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      raycastTargets.push(mesh);
    } else {
      const shape = new THREE.Shape();
      if (dir === 'east') {
        shape.moveTo(-halfW, 0);
        shape.lineTo(halfW, 0);
        shape.lineTo(halfW, height);
      } else {
        shape.moveTo(-halfW, height);
        shape.lineTo(-halfW, 0);
        shape.lineTo(halfW, 0);
      }
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: halfL * 2, bevelEnabled: false });
      geo.translate(0, 0, -halfL);
      const mesh = new THREE.Mesh(geo, rampDeckMat);
      mesh.position.set(x, 0, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      raycastTargets.push(mesh);
    }

    if (withRails) {
      if (dir === 'north' || dir === 'south' || (dir === 'flat' && halfL > halfW)) {
        const railGeo = new THREE.BoxGeometry(0.14, 0.24, halfL * 2);
        const lRail = new THREE.Mesh(railGeo, rampRailMat);
        lRail.position.set(x - halfW + 0.08, height * (dir === 'flat' ? 1 : 0.55) + 0.12, z);
        const rRail = lRail.clone();
        rRail.position.x = x + halfW - 0.08;
        group.add(lRail, rRail);
      } else if (dir === 'east' || dir === 'west' || dir === 'flat') {
        const railGeo = new THREE.BoxGeometry(halfW * 2, 0.24, 0.14);
        const nRail = new THREE.Mesh(railGeo, rampRailMat);
        nRail.position.set(x, height * (dir === 'flat' ? 1 : 0.55) + 0.12, z - halfW * 0.0 - halfL + 0.08);
        const sRail = nRail.clone();
        sRail.position.z = z + halfL - 0.08;
        group.add(nRail, sRail);
      }
    }

    ramps.push({ x, z, halfW, halfL, height, dir });
  }

  function addDynamicBox(
    id: string,
    x: number,
    z: number,
    size: number,
    mat: THREE.Material,
    yaw = 0,
    mass = 1.0
  ) {
    const geo = new THREE.BoxGeometry(size, size, size);
    const mesh = new THREE.Mesh(geo, mat);
    const ground = sampleGroundHeight(x, z);
    mesh.position.set(x, ground + size / 2, z);
    mesh.rotation.y = yaw;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.dynamicBoxId = id;
    group.add(mesh);
    raycastTargets.push(mesh);

    dynamicBoxes.push({
      id,
      mesh,
      x,
      y: ground + size / 2,
      z,
      vx: 0,
      vz: 0,
      vy: 0,
      yaw,
      yawRate: 0,
      tiltX: 0,
      tiltZ: 0,
      halfSize: size / 2,
      mass,
      spawnX: x,
      spawnZ: z,
      spawnYaw: yaw,
    });
  }

  // Painted zone perimeter markings
  const borderWidth = 0.28;
  const zoneRingMat = new THREE.MeshStandardMaterial({
    color: 0xe87d2a,
    roughness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const northLine = new THREE.Mesh(new THREE.BoxGeometry(arenaHalf * 2, 0.02, borderWidth), zoneRingMat);
  northLine.position.set(0, 0.01, -arenaHalf);
  const southLine = northLine.clone();
  southLine.position.z = arenaHalf;
  const eastLine = new THREE.Mesh(new THREE.BoxGeometry(borderWidth, 0.02, arenaHalf * 2), zoneRingMat);
  eastLine.position.set(arenaHalf, 0.01, 0);
  const westLine = eastLine.clone();
  westLine.position.x = -arenaHalf;
  group.add(northLine, southLine, eastLine, westLine);

  // Outer perimeter safety curbs bounding 92m x 92m open-world course
  addWallBlock('curb_n', 0, -arenaHalf, arenaHalf * 2 + 0.8, 1.0, 0.9, wallMat, true);
  addWallBlock('curb_s', 0, arenaHalf, arenaHalf * 2 + 0.8, 1.0, 0.9, wallMat, true);
  addWallBlock('curb_w', -arenaHalf, 0, 0.9, 1.0, arenaHalf * 2 - 0.8, wallMat, true);
  addWallBlock('curb_e', arenaHalf, 0, 0.9, 1.0, arenaHalf * 2 - 0.8, wallMat, true);

  // ==========================================================
  // 1. CENTRAL PROVING PLAZA (Robot Spawn Zone)
  // ==========================================================
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(2.8, 2.95, 0.05, 32),
    new THREE.MeshStandardMaterial({ map: textures.helipadMap, roughness: 0.78, metalness: 0.08 })
  );
  pad.position.set(0, 0.025, 0);
  pad.receiveShadow = true;
  group.add(pad);

  // Front obstacle wall positioned right in front of car so autonomous code reacts immediately
  addWallBlock('front_wall_1', 0, -6.8, 4.4, 1.45, 0.65, wallMat);

  // Drone arch gate aligned past the front wall
  const pillarGeo = new THREE.BoxGeometry(0.5, 5.4, 0.5);
  const gLeft = new THREE.Mesh(pillarGeo, steelMat);
  gLeft.position.set(-3.4, 2.7, -14.5);
  const gRight = new THREE.Mesh(pillarGeo, steelMat);
  gRight.position.set(3.4, 2.7, -14.5);
  const gTop = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.55, 0.55), crateAmberMat);
  gTop.position.set(0, 5.4, -14.5);
  gLeft.castShadow = true;
  gRight.castShadow = true;
  gTop.castShadow = true;
  group.add(gLeft, gRight, gTop);
  raycastTargets.push(gLeft, gRight, gTop);

  // Connector road strips east/west from spawn plaza
  const plazaEW = new THREE.Mesh(new THREE.PlaneGeometry(34, 4.4), asphaltMat);
  plazaEW.rotation.x = -Math.PI / 2;
  plazaEW.position.set(0, 0.012, 0);
  plazaEW.receiveShadow = true;
  group.add(plazaEW);

  // Two pushable welcome crates right beside the spawn plaza so physics boxes are immediately inviting
  addDynamicBox('plaza_box_1', 4.6, -3.2, 1.05, crateWoodMat, 0.25, 1.0);
  addDynamicBox('plaza_box_2', -4.8, -3.0, 0.95, cardboardMat, -0.18, 0.75);

  // ==========================================================
  // 2. CITY STREET GRID (West Quadrant: x in [-44, -12])
  // ==========================================================
  const roadW = 5.4;
  // North-South avenues
  for (const ax of [-19, -34]) {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(roadW, 68), asphaltMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(ax, 0.014, 0);
    road.receiveShadow = true;
    group.add(road);

    for (let dz = -30; dz <= 30; dz += 4.2) {
      const nearCross = Math.abs(dz) < 3.6 || Math.abs(dz - 18) < 3.6 || Math.abs(dz + 18) < 3.6;
      if (nearCross) continue;
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 2.1), dashYellowMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(ax, 0.022, dz);
      group.add(dash);
    }
  }
  // East-West cross streets
  for (const az of [-18, 0, 18]) {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(34, roadW), asphaltMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(-28, 0.016, az);
    road.receiveShadow = true;
    group.add(road);

    for (let dx = -42; dx <= -13; dx += 4.2) {
      const nearCross = Math.abs(dx + 19) < 3.6 || Math.abs(dx + 34) < 3.6;
      if (nearCross) continue;
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.18), dashYellowMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(dx, 0.024, az);
      group.add(dash);
    }
  }

  // Zebra crosswalk stripes at the main city intersections
  const crosswalkCenters: Array<[number, number]> = [
    [-19, 0],
    [-19, -18],
    [-19, 18],
    [-34, 0],
  ];
  for (const [cx, cz] of crosswalkCenters) {
    for (let s = -1.8; s <= 1.81; s += 0.72) {
      const stripeN = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 1.4), whiteLineMat);
      stripeN.rotation.x = -Math.PI / 2;
      stripeN.position.set(cx + s, 0.025, cz - 3.2);
      const stripeS = stripeN.clone();
      stripeS.position.z = cz + 3.2;
      group.add(stripeN, stripeS);

      const stripeE = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.36), whiteLineMat);
      stripeE.rotation.x = -Math.PI / 2;
      stripeE.position.set(cx + 3.2, 0.025, cz + s);
      const stripeW = stripeE.clone();
      stripeW.position.x = cx - 3.2;
      group.add(stripeE, stripeW);
    }
  }

  // City buildings with sidewalks, facade texture & rooftop mechanical boxes
  const buildingSpecs: Array<{
    id: string;
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    tint: number;
  }> = [
    { id: 'bldg_nw', x: -26.5, z: -27, w: 8.0, d: 9.0, h: 10.5, tint: 0xdbe4ee },
    { id: 'bldg_mid_n', x: -26.5, z: -9, w: 8.4, d: 9.6, h: 7.4, tint: 0xe8d9c5 },
    { id: 'bldg_mid_s', x: -26.5, z: 9, w: 8.2, d: 9.4, h: 8.8, tint: 0xc8d5e3 },
    { id: 'bldg_sw', x: -26.5, z: 27, w: 8.2, d: 8.8, h: 6.2, tint: 0xd8c8bf },
    { id: 'bldg_far_n', x: -40.8, z: -9, w: 6.4, d: 9.4, h: 9.2, tint: 0xcad6df },
    { id: 'bldg_far_s', x: -40.8, z: 9, w: 6.4, d: 9.4, h: 11.8, tint: 0xdfe3e8 },
  ];

  const roofUnitMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65, metalness: 0.35 });
  for (const b of buildingSpecs) {
    // Raised concrete sidewalk apron
    const sw = new THREE.Mesh(new THREE.BoxGeometry(b.w + 1.8, 0.14, b.d + 1.8), sidewalkMat);
    sw.position.set(b.x, 0.07, b.z);
    sw.receiveShadow = true;
    group.add(sw);

    // Building facade material (tinted architectural texture)
    const facadeMat = new THREE.MeshStandardMaterial({
      map: textures.buildingFacadeMap,
      color: b.tint,
      roughness: 0.58,
      metalness: 0.14,
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x7c8794, roughness: 0.85, metalness: 0.06 });
    const mats = [facadeMat, facadeMat, roofMat, roofMat, facadeMat, facadeMat];
    const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mats);
    body.position.set(b.x, b.h / 2 + 0.14, b.z);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);
    raycastTargets.push(body);

    // Parapet trim
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.25, 0.36, b.d + 0.25), wallMat);
    parapet.position.set(b.x, b.h + 0.2, b.z);
    parapet.castShadow = true;
    group.add(parapet);

    // Rooftop HVAC unit
    const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 1.4), roofUnitMat);
    hvac.position.set(b.x + 1.2, b.h + 0.72, b.z - 0.8);
    hvac.castShadow = true;
    group.add(hvac);

    colliders.push({
      id: b.id,
      minX: b.x - b.w / 2 - 0.2,
      maxX: b.x + b.w / 2 + 0.2,
      minY: 0,
      maxY: b.h + 0.4,
      minZ: b.z - b.d / 2 - 0.2,
      maxZ: b.z + b.d / 2 + 0.2,
    });
  }

  // City Streetlights along avenue corners
  const streetLampPositions: Array<[number, number]> = [
    [-16.0, -3.4],
    [-16.0, -14.6],
    [-16.0, 14.6],
    [-22.2, 3.4],
    [-22.2, -21.4],
    [-31.0, -3.4],
    [-31.0, 14.6],
  ];
  for (let i = 0; i < streetLampPositions.length; i++) {
    const [lx, lz] = streetLampPositions[i];
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.2, 8), lampPostMat);
    pole.position.set(lx, 2.6, lz);
    pole.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 0.12), lampPostMat);
    arm.position.set(lx + (lx > -22 ? -0.55 : 0.55), 5.15, lz);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.28), lampGlowMat);
    bulb.position.set(lx + (lx > -22 ? -1.0 : 1.0), 5.04, lz);
    group.add(pole, arm, bulb);
  }

  // Low yellow safety speed bumps at city entry
  for (const bx of [-12.2, -13.6]) {
    const bump = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 4.2), rampRailMat);
    bump.position.set(bx, 0.06, 0);
    bump.receiveShadow = true;
    group.add(bump);
  }

  // ==========================================================
  // 3. WAREHOUSE OBSTACLE COURSE (East Quadrant: x in [12, 44])
  // ==========================================================
  const whCenterX = 27;
  const whWidth = 30;
  const whDepth = 52;
  const whFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(whWidth, whDepth),
    new THREE.MeshStandardMaterial({
      map: textures.warehouseFloorMap,
      roughness: 0.62,
      metalness: 0.12,
    })
  );
  whFloor.rotation.x = -Math.PI / 2;
  whFloor.position.set(whCenterX, 0.015, 0);
  whFloor.receiveShadow = true;
  group.add(whFloor);

  // Painted yellow bay perimeter lines around warehouse
  const bayBorderGeoEW = new THREE.PlaneGeometry(whWidth, 0.28);
  const bayN = new THREE.Mesh(bayBorderGeoEW, dashYellowMat);
  bayN.rotation.x = -Math.PI / 2;
  bayN.position.set(whCenterX, 0.025, -whDepth / 2);
  const bayS = bayN.clone();
  bayS.position.z = whDepth / 2;
  group.add(bayN, bayS);

  // Industrial open-roof steel portal bays (keeps Follow/Orbit cameras totally unobstructed!)
  const bayZPositions = [-22, -7.5, 7.5, 22];
  for (const bz of bayZPositions) {
    const colL = new THREE.Mesh(new THREE.BoxGeometry(0.48, 7.4, 0.48), steelBeamMat);
    colL.position.set(whCenterX - whWidth / 2 + 0.5, 3.7, bz);
    const colR = colL.clone();
    colR.position.x = whCenterX + whWidth / 2 - 0.5;
    colL.castShadow = true;
    colR.castShadow = true;
    // Open-bay overhead steel truss bar only at outer ends so aerial/orbit views stay crisp
    if (Math.abs(bz) > 20) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(whWidth - 0.6, 0.55, 0.5), steelBeamMat);
      beam.position.set(whCenterX, 7.35, bz);
      beam.castShadow = true;
      group.add(beam);
      const signBand = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.85, 0.56), crateAmberMat);
      signBand.position.set(whCenterX, 7.35, bz);
      group.add(signBand);
    }
    group.add(colL, colR);
    raycastTargets.push(colL, colR);
    colliders.push(
      {
        id: `wh_col_l_${bz}`,
        minX: colL.position.x - 0.3,
        maxX: colL.position.x + 0.3,
        minY: 0,
        maxY: 7.4,
        minZ: bz - 0.3,
        maxZ: bz + 0.3,
      },
      {
        id: `wh_col_r_${bz}`,
        minX: colR.position.x - 0.3,
        maxX: colR.position.x + 0.3,
        minY: 0,
        maxY: 7.4,
        minZ: bz - 0.3,
        maxZ: bz + 0.3,
      }
    );
  }

  // Static Pallet Racking along east warehouse wall
  const rackFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.45, metalness: 0.55 });
  const rackBeamMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5, metalness: 0.35 });
  for (let i = 0; i < 3; i++) {
    const rz = -14 + i * 14;
    const rx = 39.2;
    const rPostGeo = new THREE.BoxGeometry(0.18, 4.6, 0.18);
    for (const dx of [-1.2, 1.2]) {
      for (const dz of [-3.4, 3.4]) {
        const post = new THREE.Mesh(rPostGeo, rackFrameMat);
        post.position.set(rx + dx, 2.3, rz + dz);
        post.castShadow = true;
        group.add(post);
      }
    }
    for (const sy of [1.5, 3.0]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 7.0), rackBeamMat);
      shelf.position.set(rx, sy, rz);
      shelf.castShadow = true;
      shelf.receiveShadow = true;
      group.add(shelf);
    }
    // Static crates sitting on rack shelves
    const sBox1 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.15, 2.2), crateWoodMat);
    sBox1.position.set(rx, 2.15, rz - 1.5);
    sBox1.castShadow = true;
    const sBox2 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 1.9), cardboardMat);
    sBox2.position.set(rx, 2.12, rz + 1.6);
    sBox2.castShadow = true;
    const sBox3 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.15, 2.0), crateBlueMat);
    sBox3.position.set(rx, 3.65, rz);
    sBox3.castShadow = true;
    group.add(sBox1, sBox2, sBox3);
    raycastTargets.push(sBox1, sBox2, sBox3);

    colliders.push({
      id: `rack_${i}`,
      minX: rx - 1.4,
      maxX: rx + 1.4,
      minY: 0,
      maxY: 4.6,
      minZ: rz - 3.6,
      maxZ: rz + 3.6,
    });
  }

  // Warehouse divider barrier walls creating an obstacle slalom course
  addWallBlock('wh_div_1', 21.5, -11.5, 0.7, 1.4, 7.5, wallMat);
  addWallBlock('wh_div_2', 29.5, -2.5, 6.2, 1.4, 0.7, wallMat);

  // 16 Movable Physics Boxes inside the Warehouse Obstacle Course!
  const whBoxLayout: Array<[string, number, number, number, THREE.Material, number, number]> = [
    ['wh_box_1', 17.8, -1.2, 1.1, crateWoodMat, 0.08, 1.0],
    ['wh_box_2', 19.3, -1.0, 0.95, cardboardMat, -0.14, 0.7],
    ['wh_box_3', 18.4, 0.5, 1.05, crateAmberMat, 0.22, 0.9],
    ['wh_box_4', 24.5, -13.0, 1.15, crateWoodMat, 0.0, 1.1],
    ['wh_box_5', 26.2, -12.6, 1.0, crateBlueMat, 0.15, 0.95],
    ['wh_box_6', 25.3, -10.8, 0.95, cardboardMat, -0.2, 0.72],
    ['wh_box_7', 24.0, -5.8, 1.1, cardboardMat, 0.1, 0.75],
    ['wh_box_8', 25.7, -5.6, 1.05, crateWoodMat, -0.05, 1.0],
    ['wh_box_9', 31.8, -9.8, 1.2, crateAmberMat, 0.3, 1.15],
    ['wh_box_10', 33.4, -8.2, 1.0, crateWoodMat, -0.12, 1.0],
    ['wh_box_11', 21.8, 4.5, 1.05, crateBlueMat, 0.18, 0.9],
    ['wh_box_12', 23.4, 5.2, 0.95, cardboardMat, -0.22, 0.72],
    ['wh_box_13', 22.5, 6.8, 1.1, crateWoodMat, 0.05, 1.05],
    ['wh_box_14', 30.8, 5.2, 1.15, cardboardMat, 0.12, 0.78],
    ['wh_box_15', 32.5, 5.6, 1.0, crateAmberMat, -0.15, 0.92],
    ['wh_box_16', 28.0, 17.5, 1.0, crateWoodMat, 0.0, 1.0],
  ];
  for (const [id, bx, bz, size, mat, yaw, mass] of whBoxLayout) {
    addDynamicBox(id, bx, bz, size, mat, yaw, mass);
  }

  // ==========================================================
  // 4. ELEVATION RAMPS & OVERPASS DECKS
  // ==========================================================
  // A) North Overpass Bridge (straight ahead past the drone gate!)
  addRamp(0, -23.0, 2.8, 4.0, 1.55, 'north', true);
  addRamp(0, -31.0, 2.8, 4.0, 1.55, 'flat', true);
  addRamp(0, -39.0, 2.8, 4.0, 1.55, 'south', true);

  // B) South Proving Deck (climbable east->west bridge)
  addRamp(-6.5, 22.5, 3.8, 2.5, 1.25, 'east', true);
  addRamp(0.5, 22.5, 3.2, 2.5, 1.25, 'flat', true);
  addRamp(7.5, 22.5, 3.8, 2.5, 1.25, 'west', true);

  // C) Warehouse Loading Dock Ramp & Platform (elevated inside east bay)
  addRamp(28.0, 12.2, 2.8, 3.2, 0.95, 'south', true);
  addRamp(28.0, 18.4, 2.8, 3.0, 0.95, 'flat', false);

  // Adjust the elevated warehouse box #16 to rest accurately on top of the dock deck
  const dockBox = dynamicBoxes.find((b) => b.id === 'wh_box_16');
  if (dockBox) {
    dockBox.y = sampleGroundHeight(dockBox.x, dockBox.z) + dockBox.halfSize;
    dockBox.mesh.position.y = dockBox.y;
  }

  // ==========================================================
  // 5. DISTANT HORIZON SCENERY (Instanced pine clusters)
  // ==========================================================
  const treeCount = 44;
  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.44, 2.8, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b5344, roughness: 0.92 });
  const canopyGeo = new THREE.ConeGeometry(2.0, 4.8, 7);
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x4e6e58, roughness: 0.85 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  for (let i = 0; i < treeCount; i++) {
    const angle = (i / treeCount) * Math.PI * 2 + (i % 3) * 0.06;
    const dist = 56 + (i % 5) * 7.5;
    const tx = Math.cos(angle) * dist;
    const tz = Math.sin(angle) * dist;
    const scale = 0.9 + (i % 4) * 0.22;

    dummy.position.set(tx, 1.4 * scale, tz);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 4.6 * scale, tz);
    dummy.updateMatrix();
    canopies.setMatrixAt(i, dummy.matrix);

    tint.setHSL(0.36 + ((i % 7) - 3) * 0.015, 0.22, 0.34 + (i % 3) * 0.04);
    canopies.setColorAt(i, tint);
  }
  trunks.computeBoundingSphere();
  canopies.computeBoundingSphere();
  if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
  group.add(trunks, canopies);

  function sampleGroundHeight(x: number, z: number): number {
    let h = 0;
    for (const r of ramps) {
      if (Math.abs(x - r.x) <= r.halfW && Math.abs(z - r.z) <= r.halfL) {
        if (r.dir === 'flat') {
          h = Math.max(h, r.height);
        } else if (r.dir === 'north') {
          const t = (r.z + r.halfL - z) / (r.halfL * 2);
          h = Math.max(h, Math.max(0, Math.min(1, t)) * r.height);
        } else if (r.dir === 'south') {
          const t = (z - (r.z - r.halfL)) / (r.halfL * 2);
          h = Math.max(h, Math.max(0, Math.min(1, t)) * r.height);
        } else if (r.dir === 'east') {
          const t = (x - (r.x - r.halfW)) / (r.halfW * 2);
          h = Math.max(h, Math.max(0, Math.min(1, t)) * r.height);
        } else {
          const t = (r.x + r.halfW - x) / (r.halfW * 2);
          h = Math.max(h, Math.max(0, Math.min(1, t)) * r.height);
        }
      }
    }
    return h;
  }

  function resetDynamicBoxes() {
    for (const box of dynamicBoxes) {
      box.x = box.spawnX;
      box.z = box.spawnZ;
      box.yaw = box.spawnYaw;
      box.vx = 0;
      box.vz = 0;
      box.vy = 0;
      box.yawRate = 0;
      box.tiltX = 0;
      box.tiltZ = 0;
      box.tippedAngle = 0;
      box.tipDirX = 0;
      box.tipDirZ = 0;
      const g = sampleGroundHeight(box.x, box.z);
      box.y = box.isCone ? g : g + box.halfSize;
      box.mesh.position.set(box.x, box.y, box.z);
      box.mesh.rotation.set(0, box.yaw, 0);
    }
  }

  // Dedicated group & registries for user-spawned interactive obstacles
  const customObsGroup = new THREE.Group();
  customObsGroup.name = 'custom_obstacles';
  group.add(customObsGroup);

  const customRaycasts: THREE.Object3D[] = [];
  const customColliderIds = new Set<string>();
  const customRamps: RampSurface[] = [];

  const coneOrangeMat = new THREE.MeshStandardMaterial({ color: 0xff5a1f, roughness: 0.48, metalness: 0.04 });
  const coneStripeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.35,
    metalness: 0.12,
    emissive: 0x334155,
    emissiveIntensity: 0.25,
  });
  const coneBaseMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.85, metalness: 0.08 });
  const barrierMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8, metalness: 0.08 });
  const customRampMat = new THREE.MeshStandardMaterial({ color: 0xd99438, roughness: 0.62, metalness: 0.14 });

  function buildTrafficConeMesh(): THREE.Group {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.54), coneBaseMat);
    base.position.y = 0.03;
    base.castShadow = true;
    base.receiveShadow = true;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.22, 0.72, 16), coneOrangeMat);
    body.position.y = 0.42;
    body.castShadow = true;
    body.receiveShadow = true;
    const stripe1 = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.142, 0.12, 16), coneStripeMat);
    stripe1.position.y = 0.54;
    const stripe2 = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.188, 0.1, 16), coneStripeMat);
    stripe2.position.y = 0.32;
    g.add(base, body, stripe1, stripe2);
    return g;
  }

  function rotationToCardinalDir(rotY: number): 'north' | 'south' | 'east' | 'west' {
    const norm = (((Math.round(rotY / (Math.PI / 2)) % 4) + 4) % 4);
    if (norm === 0) return 'north';
    if (norm === 1) return 'west';
    if (norm === 2) return 'south';
    return 'east';
  }

  function syncCustomObstacles(obstacles: ArenaObstacle[]) {
    // Clean up previous custom obstacle meshes
    for (let i = customObsGroup.children.length - 1; i >= 0; i--) {
      const ch = customObsGroup.children[i];
      ch.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.geometry) {
          obj.geometry.dispose();
        }
      });
      customObsGroup.remove(ch);
    }

    // Remove previous custom raycasts, colliders, ramps, dynamic cones
    if (customRaycasts.length > 0) {
      const rmSet = new Set(customRaycasts);
      for (let i = raycastTargets.length - 1; i >= 0; i--) {
        if (rmSet.has(raycastTargets[i])) raycastTargets.splice(i, 1);
      }
      customRaycasts.length = 0;
    }
    if (customColliderIds.size > 0) {
      for (let i = colliders.length - 1; i >= 0; i--) {
        if (customColliderIds.has(colliders[i].id)) colliders.splice(i, 1);
      }
      customColliderIds.clear();
    }
    if (customRamps.length > 0) {
      const rmRamps = new Set(customRamps);
      for (let i = ramps.length - 1; i >= 0; i--) {
        if (rmRamps.has(ramps[i])) ramps.splice(i, 1);
      }
      customRamps.length = 0;
    }
    for (let i = dynamicBoxes.length - 1; i >= 0; i--) {
      if (dynamicBoxes[i].isCustom) dynamicBoxes.splice(i, 1);
    }

    // Build each user-spawned obstacle
    for (const obs of obstacles) {
      const [ox, , oz] = obs.position;
      const gY = sampleGroundHeight(ox, oz);

      if (obs.kind === 'cone') {
        const coneGroup = buildTrafficConeMesh();
        coneGroup.position.set(ox, gY, oz);
        coneGroup.rotation.y = obs.rotationY;
        customObsGroup.add(coneGroup);
        coneGroup.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            raycastTargets.push(obj);
            customRaycasts.push(obj);
          }
        });
        dynamicBoxes.push({
          id: obs.id,
          mesh: coneGroup,
          x: ox,
          y: gY,
          z: oz,
          vx: 0,
          vz: 0,
          vy: 0,
          yaw: obs.rotationY,
          yawRate: 0,
          tiltX: 0,
          tiltZ: 0,
          halfSize: 0.28,
          mass: 0.55,
          spawnX: ox,
          spawnZ: oz,
          spawnYaw: obs.rotationY,
          isCone: true,
          isCustom: true,
          tippedAngle: 0,
          tipDirX: 0,
          tipDirZ: 0,
        });
      } else if (obs.kind === 'wall') {
        const isRotated = Math.abs(Math.sin(obs.rotationY)) > 0.7;
        const w = isRotated ? 0.68 : 3.6;
        const d = isRotated ? 3.6 : 0.68;
        const h = 1.35;
        const wallMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), barrierMat);
        wallMesh.position.set(ox, h / 2, oz);
        wallMesh.castShadow = true;
        wallMesh.receiveShadow = true;
        const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.22, d + 0.04), hazardMat);
        band.position.set(ox, 0.34, oz);
        band.castShadow = true;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.1, d + 0.08), rampRailMat);
        cap.position.set(ox, h + 0.04, oz);
        customObsGroup.add(wallMesh, band, cap);
        raycastTargets.push(wallMesh, band);
        customRaycasts.push(wallMesh, band);
        colliders.push({
          id: obs.id,
          minX: ox - w / 2,
          maxX: ox + w / 2,
          minY: 0,
          maxY: h,
          minZ: oz - d / 2,
          maxZ: oz + d / 2,
        });
        customColliderIds.add(obs.id);
      } else if (obs.kind === 'ramp') {
        const dir = rotationToCardinalDir(obs.rotationY);
        const isEW = dir === 'east' || dir === 'west';
        const halfW = isEW ? 2.1 : 1.65;
        const halfL = isEW ? 1.65 : 2.1;
        const height = 1.05;

        let geo: THREE.ExtrudeGeometry;
        if (dir === 'north' || dir === 'south') {
          const shape = new THREE.Shape();
          if (dir === 'north') {
            shape.moveTo(-halfL, 0);
            shape.lineTo(halfL, 0);
            shape.lineTo(halfL, height);
          } else {
            shape.moveTo(-halfL, height);
            shape.lineTo(-halfL, 0);
            shape.lineTo(halfL, 0);
          }
          shape.closePath();
          geo = new THREE.ExtrudeGeometry(shape, { depth: halfW * 2, bevelEnabled: false });
          geo.translate(0, 0, -halfW);
          geo.rotateY(Math.PI / 2);
        } else {
          const shape = new THREE.Shape();
          if (dir === 'east') {
            shape.moveTo(-halfW, 0);
            shape.lineTo(halfW, 0);
            shape.lineTo(halfW, height);
          } else {
            shape.moveTo(-halfW, height);
            shape.lineTo(-halfW, 0);
            shape.lineTo(halfW, 0);
          }
          shape.closePath();
          geo = new THREE.ExtrudeGeometry(shape, { depth: halfL * 2, bevelEnabled: false });
          geo.translate(0, 0, -halfL);
        }
        const rampMesh = new THREE.Mesh(geo, customRampMat);
        rampMesh.position.set(ox, 0, oz);
        rampMesh.castShadow = true;
        rampMesh.receiveShadow = true;
        customObsGroup.add(rampMesh);
        raycastTargets.push(rampMesh);
        customRaycasts.push(rampMesh);

        // Edge safety curbs along the sides
        if (dir === 'north' || dir === 'south') {
          const railGeo = new THREE.BoxGeometry(0.14, 0.16, halfL * 2);
          const lRail = new THREE.Mesh(railGeo, rampRailMat);
          lRail.position.set(ox - halfW + 0.08, height * 0.55 + 0.06, oz);
          const rRail = new THREE.Mesh(railGeo.clone(), rampRailMat);
          rRail.position.set(ox + halfW - 0.08, height * 0.55 + 0.06, oz);
          customObsGroup.add(lRail, rRail);
        } else {
          const railGeo = new THREE.BoxGeometry(halfW * 2, 0.16, 0.14);
          const nRail = new THREE.Mesh(railGeo, rampRailMat);
          nRail.position.set(ox, height * 0.55 + 0.06, oz - halfL + 0.08);
          const sRail = new THREE.Mesh(railGeo.clone(), rampRailMat);
          sRail.position.set(ox, height * 0.55 + 0.06, oz + halfL - 0.08);
          customObsGroup.add(nRail, sRail);
        }

        const rampRec: RampSurface = { x: ox, z: oz, halfW, halfL, height, dir };
        ramps.push(rampRec);
        customRamps.push(rampRec);
      }
    }
  }

  return {
    group,
    raycastTargets,
    colliders,
    ramps,
    dynamicBoxes,
    arenaHalf,
    sampleGroundHeight,
    resetDynamicBoxes,
    syncCustomObstacles,
  };
}
