import * as THREE from 'three';
import { buildDetailedMcuBoard } from './boardMeshes';
import { createExtraPartMesh } from './extraPartsFactory';
import type { PartType } from '../types/robotics';
import type { ProceduralTextureSet } from './textures';

export interface BuiltPartMesh {
  group: THREE.Group;
  wheelPivot?: THREE.Group;
  propellerPivot?: THREE.Group;
  servoHornPivot?: THREE.Group;
  lidarPivot?: THREE.Group;
  legPivot?: THREE.Group;
  legKneePivot?: THREE.Group;
  armBasePivot?: THREE.Group;
  armShoulderPivot?: THREE.Group;
  pinMarkers: Map<string, THREE.Mesh>;
}

function makeRoundedRectShape(w: number, d: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hd = d / 2;
  const rad = Math.min(r, hw, hd);
  s.moveTo(-hw + rad, -hd);
  s.lineTo(hw - rad, -hd);
  s.quadraticCurveTo(hw, -hd, hw, -hd + rad);
  s.lineTo(hw, hd - rad);
  s.quadraticCurveTo(hw, hd, hw - rad, hd);
  s.lineTo(-hw + rad, hd);
  s.quadraticCurveTo(-hw, hd, -hw, hd - rad);
  s.lineTo(-hw, -hd + rad);
  s.quadraticCurveTo(-hw, -hd, -hw + rad, -hd);
  return s;
}

function setShadow(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

export function createPartMesh(
  type: PartType,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): BuiltPartMesh {
  const group = new THREE.Group();
  group.name = `part_${type}`;
  const pinMarkers = new Map<string, THREE.Mesh>();

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc89d46, metalness: 0.9, roughness: 0.28 });
  const brushedSteelMat = new THREE.MeshStandardMaterial({ color: 0xc7cdd4, metalness: 0.92, roughness: 0.22 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x242a33, metalness: 0.72, roughness: 0.36 });
  const matteRubberMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, metalness: 0.04, roughness: 0.92 });
  const amberAccentMat = new THREE.MeshStandardMaterial({ color: 0xe87d2a, metalness: 0.22, roughness: 0.42 });

  let wheelPivot: THREE.Group | undefined;
  let propellerPivot: THREE.Group | undefined;
  let servoHornPivot: THREE.Group | undefined;
  let lidarPivot: THREE.Group | undefined;
  let legPivot: THREE.Group | undefined;
  let legKneePivot: THREE.Group | undefined;
  let armBasePivot: THREE.Group | undefined;
  let armShoulderPivot: THREE.Group | undefined;

  switch (type) {
    case '4wd-chassis': {
      // Lower beveled CNC aluminum deck with bump-mapped brushed finish
      const lowerGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(1.28, 1.86, 0.14), {
        depth: 0.052,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.014,
        bevelSegments: 2,
      });
      lowerGeo.rotateX(Math.PI / 2);
      const deckMat = new THREE.MeshStandardMaterial({
        map: textures.chassisPlateMap,
        bumpMap: textures.chassisBumpMap,
        bumpScale: 0.008,
        metalness: 0.56,
        roughness: 0.34,
      });
      const lower = new THREE.Mesh(lowerGeo, deckMat);
      lower.position.y = 0.026;
      group.add(lower);

      // Upper beveled aluminum electronics deck
      const upperGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(1.08, 1.5, 0.12), {
        depth: 0.044,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 2,
      });
      upperGeo.rotateX(Math.PI / 2);
      const upper = new THREE.Mesh(upperGeo, deckMat);
      upper.position.y = 0.215;
      group.add(upper);

      // 6 Brass M3 hex standoffs with stainless socket-head screw caps
      const standoffGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.19, 6);
      const boltGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.018, 10);
      const corners: [number, number][] = [
        [-0.45, -0.6],
        [0.45, -0.6],
        [-0.45, 0],
        [0.45, 0],
        [-0.45, 0.6],
        [0.45, 0.6],
      ];
      for (const [cx, cz] of corners) {
        const s = new THREE.Mesh(standoffGeo, brassMat);
        s.position.set(cx, 0.112, cz);
        const cap = new THREE.Mesh(boltGeo, brushedSteelMat);
        cap.position.set(cx, 0.228, cz);
        group.add(s, cap);
      }

      // Machined side rail guards
      for (const sx of [-0.62, 0.62]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.055, 1.38), darkMetalMat);
        rail.position.set(sx, 0.065, 0);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.012, 1.05), amberAccentMat);
        stripe.position.set(sx, 0.065, 0);
        group.add(rail, stripe);
      }

      // Sculpted front rubberized bumper + dual amber end caps + LED headlights
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.072, 0.092), matteRubberMat);
      bumper.position.set(0, 0.042, -0.96);
      const bumperBar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.038, 0.024), amberAccentMat);
      bumperBar.position.set(0, 0.046, -1.005);
      const headlightMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0xe0f2fe,
        emissiveIntensity: 1.35,
        roughness: 0.15,
      });
      for (const hx of [-0.42, 0.42]) {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.05, 12), brushedSteelMat);
        pod.rotation.x = Math.PI / 2;
        pod.position.set(hx, 0.088, -0.93);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.03, 12), headlightMat);
        lens.rotation.y = Math.PI;
        lens.position.set(hx, 0.088, -0.956);
        group.add(pod, lens);
      }
      group.add(bumper, bumperBar);

      const bracketGeo = new THREE.BoxGeometry(0.08, 0.05, 0.18);
      const bL = new THREE.Mesh(bracketGeo, brushedSteelMat);
      bL.position.set(-0.32, 0.042, -0.89);
      const bR = bL.clone();
      bR.position.x = 0.32;
      group.add(bL, bR);

      // Rear anodized roll-bar + red LED taillight strip
      const rearBar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.88, 12), brushedSteelMat);
      rearBar.rotation.z = Math.PI / 2;
      rearBar.position.set(0, 0.285, 0.67);
      for (const px of [-0.42, 0.42]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.08, 10), brushedSteelMat);
        post.position.set(px, 0.25, 0.67);
        group.add(post);
      }
      const tailLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, 0.022, 0.022),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.25 })
      );
      tailLed.position.set(0, 0.048, 0.94);
      group.add(rearBar, tailLed);
      break;
    }

    case 'quad-chassis': {
      const carbonMat = new THREE.MeshStandardMaterial({
        map: textures.carbonMap,
        bumpMap: textures.carbonBump,
        bumpScale: 0.012,
        metalness: 0.38,
        roughness: 0.3,
      });

      // Central beveled carbon-fiber twin hub plates
      const hubGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(0.64, 0.78, 0.14), {
        depth: 0.044,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
        bevelSegments: 2,
      });
      hubGeo.rotateX(Math.PI / 2);
      const bottomHub = new THREE.Mesh(hubGeo, carbonMat);
      bottomHub.position.y = 0.06;
      const topHub = new THREE.Mesh(hubGeo, carbonMat);
      topHub.position.y = 0.19;
      group.add(bottomHub, topHub);

      // Forward FPV camera roll cage brackets
      for (const cx of [-0.18, 0.18]) {
        const cage = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.16, 0.16), amberAccentMat);
        cage.position.set(cx, 0.135, -0.34);
        group.add(cage);
      }

      // 4 diagonal X-frame carbon arms + CNC anodized clamp collars + nav LEDs
      const armAngles = [Math.PI / 4, -Math.PI / 4, (3 * Math.PI) / 4, (-3 * Math.PI) / 4];
      const armGeo = new THREE.BoxGeometry(0.115, 0.042, 1.04);
      const padGeo = new THREE.CylinderGeometry(0.155, 0.165, 0.048, 20);
      const collarGeo = new THREE.TorusGeometry(0.158, 0.014, 8, 20);
      const navRed = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.4 });
      const navGreen = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.4 });

      armAngles.forEach((ang, idx) => {
        const arm = new THREE.Mesh(armGeo, carbonMat);
        arm.position.set(Math.sin(ang) * 0.52, 0.14, Math.cos(ang) * 0.52);
        arm.rotation.y = ang;
        group.add(arm);

        const pad = new THREE.Mesh(padGeo, darkMetalMat);
        pad.position.set(Math.sin(ang) * 1.01, 0.145, Math.cos(ang) * 1.01);
        const collar = new THREE.Mesh(collarGeo, amberAccentMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.set(Math.sin(ang) * 1.01, 0.165, Math.cos(ang) * 1.01);
        group.add(pad, collar);

        // Navigation beacon LEDs under motor pads (Red port / Green starboard)
        const navLed = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.018, 0.024), idx % 2 === 0 ? navGreen : navRed);
        navLed.position.set(Math.sin(ang) * 1.01, 0.115, Math.cos(ang) * 1.01);
        group.add(navLed);

        // Anodized landing skid leg under each motor pad + rubber damper foot
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.25, 10), brushedSteelMat);
        leg.position.set(Math.sin(ang) * 0.94, 0.012, Math.cos(ang) * 0.94);
        group.add(leg);

        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.056, 0.042, 12), matteRubberMat);
        foot.position.set(Math.sin(ang) * 0.94, -0.1, Math.cos(ang) * 0.94);
        group.add(foot);
      });

      // Forward orientation amber bar + rear VTX antenna mast
      const frontBar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.036, 0.055), amberAccentMat);
      frontBar.position.set(0, 0.195, -0.36);
      const antMast = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.24, 10), darkMetalMat);
      antMast.rotation.x = 0.28;
      antMast.position.set(0, 0.29, 0.36);
      const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), amberAccentMat);
      antTip.position.set(0, 0.4, 0.39);
      group.add(frontBar, antMast, antTip);

      // 6 Anodized brass standoffs between hub plates
      const soGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.13, 6);
      for (const [sx, sz] of [[-0.24, -0.26], [0.24, -0.26], [-0.24, 0], [0.24, 0], [-0.24, 0.26], [0.24, 0.26]]) {
        const so = new THREE.Mesh(soGeo, brassMat);
        so.position.set(sx, 0.125, sz);
        group.add(so);
      }
      break;
    }

    case 'esp32':
    case 'esp32-s3':
    case 'esp32-c3':
    case 'esp8266':
    case 'arduino-uno':
    case 'arduino-nano':
    case 'arduino-mega':
    case 'stm32-bluepill':
    case 'rpi-pico': {
      buildDetailedMcuBoard(type, textures, group, isSoftwareGl);
      break;
    }

    case 'l298n': {
      const pcbMat = new THREE.MeshStandardMaterial({ map: textures.pcbRedMap, roughness: 0.55, metalness: 0.16 });
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.03, 0.44), pcbMat);
      pcb.position.y = 0.015;
      group.add(pcb);

      // Multi-fin black extruded heatsink
      const hsBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.12), darkMetalMat);
      hsBase.position.set(0, 0.115, -0.04);
      group.add(hsBase);
      for (let i = -2; i <= 2; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.18, 0.18), darkMetalMat);
        fin.position.set(i * 0.05, 0.115, -0.05);
        group.add(fin);
      }

      // Blue screw terminal blocks
      const termMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.48, metalness: 0.08 });
      const tFront = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.09), termMat);
      tFront.position.set(-0.04, 0.07, 0.16);
      const tL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.16), termMat);
      tL.position.set(-0.17, 0.07, -0.04);
      const tR = tL.clone();
      tR.position.x = 0.17;
      group.add(tFront, tL, tR);

      // Dual capacitors
      const capGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.1, 12);
      const c1 = new THREE.Mesh(capGeo, darkMetalMat);
      c1.position.set(-0.1, 0.075, 0.04);
      const c2 = c1.clone();
      c2.position.x = 0.1;
      group.add(c1, c2);
      break;
    }

    case 'lipo-battery': {
      const packMat = new THREE.MeshStandardMaterial({
        map: textures.batteryLabelMap,
        roughness: 0.42,
        metalness: 0.14,
      });
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.125, 0.6), packMat);
      pack.position.y = 0.062;
      group.add(pack);

      // Protective end caps
      const capGeo = new THREE.BoxGeometry(0.37, 0.132, 0.045);
      const c1 = new THREE.Mesh(capGeo, matteRubberMat);
      c1.position.set(0, 0.062, -0.285);
      const c2 = c1.clone();
      c2.position.z = 0.285;
      group.add(c1, c2);

      // Yellow XT60 connector
      const xt60 = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.065, 0.1),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 })
      );
      xt60.position.set(0, 0.075, -0.35);
      group.add(xt60);

      // Braided power lead curve
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.04, 0.08, -0.28),
        new THREE.Vector3(-0.05, 0.13, -0.31),
        new THREE.Vector3(-0.02, 0.09, -0.35),
      ]);
      const lead = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.014, 6, false), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 }));
      group.add(lead);
      break;
    }

    case 'bo-motor-wheel': {
      // Yellow BO gearbox housing
      const gearMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.46, metalness: 0.05 });
      const gearbox = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.28), gearMat);
      gearbox.position.set(0.14, 0, 0.06);
      group.add(gearbox);

      // Silver DC motor can
      const motorCan = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.18, 12), brushedSteelMat);
      motorCan.rotation.x = Math.PI / 2;
      motorCan.position.set(0.14, 0, 0.26);
      group.add(motorCan);

      // Brass shaft collar
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.18, 10), brassMat);
      shaft.rotation.z = Math.PI / 2;
      shaft.position.set(0.02, 0, 0);
      group.add(shaft);

      // Rotating Wheel assembly
      wheelPivot = new THREE.Group();
      wheelPivot.position.set(-0.06, 0, 0);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 24), matteRubberMat);
      tire.rotation.z = Math.PI / 2;
      wheelPivot.add(tire);

      // Tread blocks around wheel perimeter
      const treadGeo = new THREE.BoxGeometry(0.145, 0.022, 0.045);
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2;
        const tread = new THREE.Mesh(treadGeo, matteRubberMat);
        tread.position.set(0, Math.sin(ang) * 0.242, Math.cos(ang) * 0.242);
        tread.rotation.x = -ang;
        wheelPivot.add(tread);
      }

      // Bright yellow spoked rim
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.146, 16), gearMat);
      rim.rotation.z = Math.PI / 2;
      wheelPivot.add(rim);

      const spokeGeo = new THREE.BoxGeometry(0.15, 0.24, 0.035);
      for (let s = 0; s < 3; s++) {
        const spoke = new THREE.Mesh(spokeGeo, brushedSteelMat);
        spoke.rotation.x = (s / 3) * Math.PI;
        wheelPivot.add(spoke);
      }

      const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.158, 12), darkMetalMat);
      hubCap.rotation.z = Math.PI / 2;
      wheelPivot.add(hubCap);

      group.add(wheelPivot);
      break;
    }

    case 'sg90-servo': {
      const blueMat = new THREE.MeshStandardMaterial({
        color: 0x2563eb,
        roughness: 0.3,
        metalness: 0.08,
        transparent: true,
        opacity: 0.88,
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.26), blueMat);
      body.position.y = 0.1;
      group.add(body);

      const flange = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.36), blueMat);
      flange.position.y = 0.15;
      group.add(flange);

      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.04, 16), blueMat);
      dome.position.set(0, 0.21, -0.055);
      group.add(dome);

      servoHornPivot = new THREE.Group();
      servoHornPivot.position.set(0, 0.235, -0.055);
      const nylonMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45, metalness: 0.05 });
      const horn = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.048), nylonMat);
      const hornHub = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 12), nylonMat);
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.036, 8), brassMat);
      servoHornPivot.add(horn, hornHub, screw);
      group.add(servoHornPivot);
      break;
    }

    case 'brushless-rotor': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.04, 16), darkMetalMat);
      base.position.y = 0.02;
      group.add(base);

      // Visible copper stator ring
      const copperMat = new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 0.88, roughness: 0.32 });
      const stator = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.08, 16), copperMat);
      stator.position.y = 0.075;
      group.add(stator);

      // Anodized outrunner bell
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.14, 0.11, 18), darkMetalMat);
      bell.position.y = 0.13;
      group.add(bell);

      // Accent ring on bell
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.012, 8, 20), amberAccentMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.15;
      group.add(ring);

      // Rotating propeller hub + 2 swept aero blades
      propellerPivot = new THREE.Group();
      propellerPivot.position.y = 0.21;

      const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.1, 14), brushedSteelMat);
      spinner.position.y = 0.03;
      propellerPivot.add(spinner);

      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(0, -0.04);
      bladeShape.quadraticCurveTo(0.24, -0.075, 0.48, -0.025);
      bladeShape.quadraticCurveTo(0.52, 0, 0.48, 0.03);
      bladeShape.quadraticCurveTo(0.24, 0.07, 0, 0.04);
      bladeShape.closePath();

      const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.014,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.004,
        bevelSegments: 1,
      });
      bladeGeo.rotateX(Math.PI / 2);

      const bladeMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.34, metalness: 0.2 });
      const b1 = new THREE.Mesh(bladeGeo, bladeMat);
      b1.rotation.x = 0.14;
      const tip1 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.016, 0.048), amberAccentMat);
      tip1.position.set(0.45, 0, 0);
      b1.add(tip1);

      const b2 = b1.clone();
      b2.rotation.y = Math.PI;
      propellerPivot.add(b1, b2);

      group.add(propellerPivot);
      break;
    }

    case 'hc-sr04': {
      const pcbMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.52, metalness: 0.15 });
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.032), pcbMat);
      pcb.position.y = 0.1;
      group.add(pcb);

      // Dual silver aluminum ultrasonic transducer cans
      const canGeo = new THREE.CylinderGeometry(0.088, 0.088, 0.11, 20);
      const meshMat = new THREE.MeshStandardMaterial({ color: 0x11151b, roughness: 0.85, metalness: 0.25 });
      const meshGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.012, 16);

      for (const side of [-0.125, 0.125]) {
        const can = new THREE.Mesh(canGeo, brushedSteelMat);
        can.rotation.x = Math.PI / 2;
        can.position.set(side, 0.1, -0.068);
        group.add(can);

        const screen = new THREE.Mesh(meshGeo, meshMat);
        screen.rotation.x = Math.PI / 2;
        screen.position.set(side, 0.1, -0.121);
        group.add(screen);
      }

      // Small crystal oscillator between eyes
      const xtal = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.035, 0.03), brushedSteelMat);
      xtal.position.set(0, 0.165, -0.025);
      group.add(xtal);

      // 4 gold pin header legs
      const headerMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.25 });
      for (let i = 0; i < 4; i++) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.09, 6), headerMat);
        pin.position.set(-0.075 + i * 0.05, -0.03, 0.01);
        group.add(pin);
      }
      break;
    }

    case 'camera-module': {
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.22, 0.03),
        new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.65, metalness: 0.2 })
      );
      pcb.position.y = 0.11;
      group.add(pcb);

      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.08), darkMetalMat);
      housing.position.set(0, 0.11, -0.05);
      group.add(housing);

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.085, 20), darkMetalMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.11, -0.11);
      group.add(barrel);

      // Optical glass lens element (safe fallback for software WebGL)
      const lensMat = new THREE.MeshPhysicalMaterial({
        color: 0x3b82f6,
        metalness: 0.1,
        roughness: 0.05,
        ior: 1.55,
        clearcoat: 1.0,
        transmission: isSoftwareGl ? 0 : 0.72,
        transparent: true,
        opacity: isSoftwareGl ? 0.55 : 1,
      });
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), lensMat);
      lens.rotation.x = -Math.PI / 2;
      lens.position.set(0, 0.11, -0.135);
      group.add(lens);

      // Ribbon flex strip
      const ribbon = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.12, 0.008),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45 })
      );
      ribbon.position.set(0, 0.04, 0.045);
      ribbon.rotation.x = -0.7;
      group.add(ribbon);
      break;
    }

    case 'custom-pcb': {
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(0.64, 0.028, 0.46),
        new THREE.MeshStandardMaterial({ map: textures.pcbGreenMap, roughness: 0.36, metalness: 0.16 })
      );
      pcb.position.y = 0.014;
      group.add(pcb);
      const ic = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.036, 0.18), darkMetalMat);
      ic.position.set(0, 0.044, 0);
      group.add(ic);
      const hL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.045, 0.32), brassMat);
      hL.position.set(-0.28, 0.03, 0);
      const hR = hL.clone();
      hR.position.x = 0.28;
      group.add(hL, hR);
      break;
    }

    default: {
      const extra = createExtraPartMesh(type, textures, group);
      if (extra.wheelPivot) wheelPivot = extra.wheelPivot;
      if (extra.propellerPivot) propellerPivot = extra.propellerPivot;
      if (extra.lidarPivot) lidarPivot = extra.lidarPivot;
      if (extra.legPivot) legPivot = extra.legPivot;
      if (extra.legKneePivot) legKneePivot = extra.legKneePivot;
      if (extra.armBasePivot) armBasePivot = extra.armBasePivot;
      if (extra.armShoulderPivot) armShoulderPivot = extra.armShoulderPivot;
      break;
    }
  }

  setShadow(group, true, true);
  return {
    group,
    wheelPivot,
    propellerPivot,
    servoHornPivot,
    lidarPivot,
    legPivot,
    legKneePivot,
    armBasePivot,
    armShoulderPivot,
    pinMarkers,
  };
}
