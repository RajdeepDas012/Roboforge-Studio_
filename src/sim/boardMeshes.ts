import * as THREE from 'three';
import type { McuPartType } from '../types/robotics';
import type { ProceduralTextureSet } from './textures';

/**
 * Adds a row of individual gold male pin headers emerging from a black plastic shroud.
 */
function addMaleHeaderRow(
  group: THREE.Group,
  count: number,
  x: number,
  y: number,
  zLen: number,
  goldMat: THREE.Material,
  shroudMat: THREE.Material
) {
  const spacing = zLen / Math.max(1, count - 1);
  const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.022, zLen + 0.024), shroudMat);
  shroud.position.set(x, y, 0);
  group.add(shroud);

  const pinGeo = new THREE.BoxGeometry(0.008, 0.056, 0.008);
  for (let i = 0; i < count; i++) {
    const pz = -zLen / 2 + i * spacing;
    const pin = new THREE.Mesh(pinGeo, goldMat);
    pin.position.set(x, y + 0.024, pz);
    group.add(pin);
  }
}

/**
 * Adds a recessed metallic USB connector shell with a dark interior cavity.
 */
function addUsbConnector(
  group: THREE.Group,
  kind: 'usb-c' | 'micro' | 'mini' | 'usb-b',
  x: number,
  y: number,
  z: number,
  steelMat: THREE.Material,
  darkMat: THREE.Material
) {
  const dims: Record<typeof kind, [number, number, number]> = {
    'usb-c': [0.092, 0.034, 0.072],
    micro: [0.082, 0.028, 0.068],
    mini: [0.094, 0.042, 0.092],
    'usb-b': [0.138, 0.112, 0.165],
  };
  const [w, h, d] = dims[kind];
  const shell = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), steelMat);
  shell.position.set(x, y, z);
  const cavity = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, h * 0.48, 0.012), darkMat);
  cavity.position.set(x, y, z + (z >= 0 ? d * 0.49 : -d * 0.49));
  group.add(shell, cavity);
}

/**
 * Adds a realistic tactile SMD pushbutton switch (steel housing + actuator cap).
 */
function addTactSwitch(
  group: THREE.Group,
  x: number,
  y: number,
  z: number,
  capColor: number,
  steelMat: THREE.Material
) {
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.016, 0.03), steelMat);
  body.position.set(x, y, z);
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.014, 12),
    new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.38 })
  );
  cap.position.set(x, y + 0.012, z);
  group.add(body, cap);
}

/**
 * Adds a plated brass corner mounting hole ring with a recessed dark drill hole.
 */
function addMountingHoles(group: THREE.Group, w: number, d: number, topY: number, brassMat: THREE.Material) {
  const ringGeo = new THREE.TorusGeometry(0.016, 0.0045, 8, 16);
  const holeGeo = new THREE.CircleGeometry(0.012, 12);
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x090c10 });
  const offX = w / 2 - 0.03;
  const offZ = d / 2 - 0.03;
  for (const [hx, hz] of [
    [-offX, -offZ],
    [offX, -offZ],
    [-offX, offZ],
    [offX, offZ],
  ]) {
    const ring = new THREE.Mesh(ringGeo, brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(hx, topY + 0.001, hz);
    const hole = new THREE.Mesh(holeGeo, holeMat);
    hole.rotation.x = -Math.PI / 2;
    hole.position.set(hx, topY + 0.0012, hz);
    group.add(ring, hole);
  }
}

/**
 * Adds a glowing 0603 SMD LED.
 */
function addSmdLed(group: THREE.Group, x: number, y: number, z: number, color: number) {
  const led = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, 0.01, 0.014),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.15,
      roughness: 0.18,
    })
  );
  led.position.set(x, y, z);
  group.add(led);
}

/**
 * Adds an AMS1117 / SOT-223 linear voltage regulator with metallic cooling tab.
 */
function addVoltageRegulator(
  group: THREE.Group,
  x: number,
  y: number,
  z: number,
  darkMat: THREE.Material,
  steelMat: THREE.Material
) {
  const pkg = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.022, 0.038), darkMat);
  pkg.position.set(x, y, z);
  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.014, 0.018), steelMat);
  tab.position.set(x, y - 0.003, z - 0.026);
  group.add(pkg, tab);
}

/**
 * Adds a brushed metallic QFP/TQFP silicon IC package with lead frames on all 4 sides.
 */
function addQfpChip(
  group: THREE.Group,
  size: number,
  x: number,
  y: number,
  z: number,
  rotY: number,
  darkMat: THREE.Material,
  steelMat: THREE.Material
) {
  const holder = new THREE.Group();
  holder.position.set(x, y, z);
  holder.rotation.y = rotY;
  const die = new THREE.Mesh(new THREE.BoxGeometry(size, 0.02, size), darkMat);
  holder.add(die);
  const pinTrim = new THREE.Mesh(new THREE.BoxGeometry(size + 0.022, 0.006, size * 0.84), steelMat);
  pinTrim.position.y = -0.006;
  const pinTrim2 = new THREE.Mesh(new THREE.BoxGeometry(size * 0.84, 0.006, size + 0.022), steelMat);
  pinTrim2.position.y = -0.006;
  // Tiny pin-1 dot indent
  const dot = new THREE.Mesh(
    new THREE.CircleGeometry(0.008, 10),
    new THREE.MeshBasicMaterial({ color: 0x94a3b8 })
  );
  dot.rotation.x = -Math.PI / 2;
  dot.position.set(-size * 0.34, 0.0108, -size * 0.34);
  holder.add(pinTrim, pinTrim2, dot);
  group.add(holder);
}

/**
 * Adds an RF shield can + dark etched 2.4 GHz PCB meander antenna.
 */
function addEspRfModule(
  group: THREE.Group,
  w: number,
  d: number,
  y: number,
  z: number,
  steelMat: THREE.Material,
  goldMat: THREE.Material
) {
  const modulePcb = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.014, d + 0.09),
    new THREE.MeshStandardMaterial({ color: 0x11161d, roughness: 0.45, metalness: 0.22 })
  );
  modulePcb.position.set(0, y, z - 0.045);
  const shield = new THREE.Mesh(new THREE.BoxGeometry(w - 0.018, 0.032, d), steelMat);
  shield.position.set(0, y + 0.02, z);
  // Subtle laser-etched inner frame on RF can
  const bevel = new THREE.Mesh(new THREE.BoxGeometry(w - 0.036, 0.004, d - 0.02), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.35 }));
  bevel.position.set(0, y + 0.037, z);
  // Gold meander antenna trace bars
  for (let i = -2; i <= 2; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.004, 0.056), goldMat);
    bar.position.set(i * 0.034, y + 0.008, z - d / 2 - 0.048);
    group.add(bar);
  }
  const antCap = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.004, 0.01), goldMat);
  antCap.position.set(0, y + 0.008, z - d / 2 - 0.072);
  group.add(modulePcb, shield, bevel, antCap);
}

/**
 * Adds a miniature row of 3D SMD ceramic capacitors / thick-film resistors.
 */
function addSmdPassiveBank(
  group: THREE.Group,
  positions: Array<[number, number]>,
  y: number,
  steelMat: THREE.Material
) {
  const capMat = new THREE.MeshStandardMaterial({ color: 0xb68a4c, roughness: 0.35, metalness: 0.15 });
  const resMat = new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.5, metalness: 0.25 });
  const bodyGeo = new THREE.BoxGeometry(0.016, 0.008, 0.012);
  const endGeo = new THREE.BoxGeometry(0.005, 0.009, 0.0125);
  positions.forEach(([x, z], idx) => {
    const body = new THREE.Mesh(bodyGeo, idx % 2 === 0 ? capMat : resMat);
    body.position.set(x, y, z);
    const e1 = new THREE.Mesh(endGeo, steelMat);
    e1.position.set(x - 0.009, y, z);
    const e2 = new THREE.Mesh(endGeo, steelMat);
    e2.position.set(x + 0.009, y, z);
    group.add(body, e1, e2);
  });
}

export function buildDetailedMcuBoard(
  type: McuPartType,
  textures: ProceduralTextureSet,
  group: THREE.Group,
  isSoftwareGl: boolean
) {
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xdfb84f, metalness: 0.94, roughness: 0.18 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd0d7e0, metalness: 0.94, roughness: 0.2 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x161b22, metalness: 0.38, roughness: 0.4 });
  const shroudMat = new THREE.MeshStandardMaterial({ color: 0x1c2128, metalness: 0.06, roughness: 0.7 });

  const makePcbSlab = (w: number, h: number, d: number, topMap: THREE.CanvasTexture, sideHex: number) => {
    const topMat = isSoftwareGl
      ? new THREE.MeshStandardMaterial({
          map: topMap,
          bumpMap: textures.pcbBumpMap,
          bumpScale: 0.0035,
          roughness: 0.32,
          metalness: 0.18,
        })
      : new THREE.MeshPhysicalMaterial({
          map: topMap,
          bumpMap: textures.pcbBumpMap,
          bumpScale: 0.004,
          roughness: 0.28,
          metalness: 0.16,
          clearcoat: 0.62,
          clearcoatRoughness: 0.2,
        });
    const sideMat = new THREE.MeshStandardMaterial({ color: sideHex, roughness: 0.56, metalness: 0.14 });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
    slab.position.y = h / 2;
    group.add(slab);
    addMountingHoles(group, w, d, h, goldMat);
    return h;
  };

  switch (type) {
    case 'esp32': {
      const top = makePcbSlab(0.34, 0.03, 0.56, textures.pcbGreenMap, 0x14382c);
      addEspRfModule(group, 0.21, 0.21, top + 0.004, -0.08, steelMat, goldMat);
      addUsbConnector(group, 'micro', 0, top + 0.015, 0.255, steelMat, darkMat);
      addQfpChip(group, 0.048, -0.038, top + 0.009, 0.175, 0, darkMat, steelMat);
      addTactSwitch(group, -0.095, top + 0.008, 0.205, 0x1e242c, steelMat);
      addTactSwitch(group, 0.095, top + 0.008, 0.205, 0x1e242c, steelMat);
      addVoltageRegulator(group, 0.055, top + 0.011, 0.135, darkMat, steelMat);
      addSmdPassiveBank(
        group,
        [[-0.08, 0.09], [-0.08, 0.12], [0.09, 0.09], [-0.02, 0.08]],
        top + 0.005,
        steelMat
      );
      addSmdLed(group, -0.055, top + 0.005, 0.13, 0xef4444);
      addSmdLed(group, 0.068, top + 0.005, 0.11, 0x3b82f6);
      addMaleHeaderRow(group, 14, -0.145, top + 0.006, 0.44, goldMat, shroudMat);
      addMaleHeaderRow(group, 14, 0.145, top + 0.006, 0.44, goldMat, shroudMat);
      break;
    }

    case 'esp32-s3': {
      const top = makePcbSlab(0.38, 0.032, 0.66, textures.pcbBlackMap, 0x11161d);
      addEspRfModule(group, 0.24, 0.23, top + 0.004, -0.12, steelMat, goldMat);
      // Dual USB-C ports (UART + Native USB)
      addUsbConnector(group, 'usb-c', -0.085, top + 0.017, 0.302, steelMat, darkMat);
      addUsbConnector(group, 'usb-c', 0.085, top + 0.017, 0.302, steelMat, darkMat);
      addQfpChip(group, 0.05, 0.04, top + 0.009, 0.19, 0, darkMat, steelMat);
      addTactSwitch(group, -0.11, top + 0.008, 0.19, 0x334155, steelMat);
      addTactSwitch(group, 0.11, top + 0.008, 0.19, 0x334155, steelMat);
      addVoltageRegulator(group, -0.05, top + 0.011, 0.11, darkMat, steelMat);
      addSmdPassiveBank(
        group,
        [[-0.08, 0.06], [0.06, 0.06], [0.09, 0.09], [-0.01, 0.22]],
        top + 0.005,
        steelMat
      );
      // On-board RGB WS2812 indicator + PWR LED
      addSmdLed(group, 0, top + 0.006, 0.18, 0x38bdf8);
      addSmdLed(group, 0.07, top + 0.005, 0.1, 0xef4444);
      addMaleHeaderRow(group, 15, -0.165, top + 0.006, 0.52, goldMat, shroudMat);
      addMaleHeaderRow(group, 15, 0.165, top + 0.006, 0.52, goldMat, shroudMat);
      break;
    }

    case 'esp32-c3': {
      const top = makePcbSlab(0.24, 0.028, 0.34, textures.pcbBlackMap, 0x11161d);
      const chip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.022, 0.1), steelMat);
      chip.position.set(0, top + 0.012, -0.02);
      const ceramicAnt = new THREE.Mesh(
        new THREE.BoxGeometry(0.085, 0.016, 0.036),
        new THREE.MeshStandardMaterial({ color: 0xe87d2a, roughness: 0.32 })
      );
      ceramicAnt.position.set(0, top + 0.009, -0.125);
      addUsbConnector(group, 'usb-c', 0, top + 0.017, 0.145, steelMat, darkMat);
      addTactSwitch(group, -0.065, top + 0.008, 0.075, 0xf8fafc, steelMat);
      addTactSwitch(group, 0.065, top + 0.008, 0.075, 0xf8fafc, steelMat);
      addSmdLed(group, -0.04, top + 0.005, -0.08, 0x3b82f6);
      addMaleHeaderRow(group, 8, -0.1, top + 0.006, 0.24, goldMat, shroudMat);
      addMaleHeaderRow(group, 8, 0.1, top + 0.006, 0.24, goldMat, shroudMat);
      group.add(chip, ceramicAnt);
      break;
    }

    case 'esp8266': {
      const top = makePcbSlab(0.38, 0.03, 0.62, textures.pcbEsp8266Map, 0x171e26);
      addEspRfModule(group, 0.23, 0.22, top + 0.004, -0.09, steelMat, goldMat);
      addUsbConnector(group, 'micro', 0, top + 0.015, 0.285, steelMat, darkMat);
      addTactSwitch(group, -0.095, top + 0.008, 0.22, 0x334155, steelMat);
      addTactSwitch(group, 0.095, top + 0.008, 0.22, 0x334155, steelMat);
      addVoltageRegulator(group, 0, top + 0.011, 0.16, darkMat, steelMat);
      addSmdLed(group, 0.06, top + 0.005, -0.22, 0x38bdf8);
      addMaleHeaderRow(group, 15, -0.165, top + 0.006, 0.5, goldMat, shroudMat);
      addMaleHeaderRow(group, 15, 0.165, top + 0.006, 0.5, goldMat, shroudMat);
      break;
    }

    case 'arduino-uno': {
      const top = makePcbSlab(0.54, 0.034, 0.7, textures.pcbBlueMap, 0x0b4c6b);
      addUsbConnector(group, 'usb-b', -0.125, top + 0.056, -0.27, steelMat, darkMat);
      // Iconic DC Barrel Power Jack
      const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.105, 0.165), darkMat);
      barrel.position.set(0.145, top + 0.053, -0.265);
      const barrelHole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 16), steelMat);
      barrelHole.rotation.x = Math.PI / 2;
      barrelHole.position.set(0.145, top + 0.053, -0.348);
      // DIP-28 ATmega328P IC + socket
      const dipSocket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.024, 0.36), shroudMat);
      dipSocket.position.set(0.065, top + 0.012, 0.12);
      const dipChip = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.026, 0.335), darkMat);
      dipChip.position.set(0.065, top + 0.032, 0.12);
      // Metal 16MHz crystal can + twin electrolytic filter capacitors
      const xtal = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.075, 12), steelMat);
      xtal.rotation.x = Math.PI / 2;
      xtal.position.set(-0.045, top + 0.02, 0.06);
      const cap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.08, 16), steelMat);
      cap1.position.set(0.145, top + 0.04, -0.1);
      const cap2 = cap1.clone();
      cap2.position.set(0.06, top + 0.04, -0.1);
      // Reset button (iconic red/white) + ICSP 2x3 header + status LEDs
      addTactSwitch(group, -0.195, top + 0.008, -0.24, 0xef4444, steelMat);
      addSmdLed(group, -0.02, top + 0.005, -0.08, 0x22c55e);
      addSmdLed(group, -0.02, top + 0.005, -0.035, 0xf59e0b);
      addSmdLed(group, -0.02, top + 0.005, 0.01, 0xf59e0b);
      // Iconic black female pin header strips + 2x3 ICSP debug pins
      const fStripL = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.075, 0.46), shroudMat);
      fStripL.position.set(-0.235, top + 0.038, 0.06);
      const fStripR = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.075, 0.46), shroudMat);
      fStripR.position.set(0.235, top + 0.038, 0.06);
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 2; c++) {
          const pin = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.048, 0.01), goldMat);
          pin.position.set(-0.02 + c * 0.034, top + 0.024, 0.25 + r * 0.03);
          group.add(pin);
        }
      }
      addQfpChip(group, 0.056, -0.12, top + 0.01, -0.06, Math.PI / 4, darkMat, steelMat);
      addSmdPassiveBank(
        group,
        [[-0.08, -0.14], [-0.14, 0.08], [0.16, 0.02], [-0.14, 0.22]],
        top + 0.005,
        steelMat
      );
      group.add(barrel, barrelHole, dipSocket, dipChip, xtal, cap1, cap2, fStripL, fStripR);
      break;
    }

    case 'arduino-nano': {
      const top = makePcbSlab(0.24, 0.028, 0.56, textures.pcbNanoMap, 0x0d5073);
      addQfpChip(group, 0.092, 0, top + 0.01, -0.03, Math.PI / 4, darkMat, steelMat);
      addUsbConnector(group, 'mini', 0, top + 0.022, 0.24, steelMat, darkMat);
      addTactSwitch(group, 0, top + 0.008, -0.17, 0xf8fafc, steelMat);
      addSmdLed(group, -0.05, top + 0.005, 0.11, 0x22c55e);
      addSmdLed(group, 0.05, top + 0.005, 0.11, 0xf59e0b);
      addSmdLed(group, 0.05, top + 0.005, 0.07, 0xef4444);
      addMaleHeaderRow(group, 15, -0.098, top + 0.006, 0.46, goldMat, shroudMat);
      addMaleHeaderRow(group, 15, 0.098, top + 0.006, 0.46, goldMat, shroudMat);
      break;
    }

    case 'arduino-mega': {
      const top = makePcbSlab(0.56, 0.034, 1.04, textures.pcbMegaMap, 0x093c57);
      addUsbConnector(group, 'usb-b', -0.13, top + 0.056, -0.44, steelMat, darkMat);
      const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.105, 0.165), darkMat);
      barrel.position.set(0.15, top + 0.053, -0.44);
      addQfpChip(group, 0.18, 0.02, top + 0.012, 0.02, 0, darkMat, steelMat);
      addTactSwitch(group, -0.2, top + 0.008, -0.38, 0xef4444, steelMat);
      addSmdLed(group, -0.02, top + 0.005, -0.22, 0x22c55e);
      addSmdLed(group, -0.02, top + 0.005, -0.16, 0xf59e0b);
      const cap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.085, 16), steelMat);
      cap1.position.set(0.15, top + 0.042, -0.26);
      // Iconic dual-row rear female header block + long side headers
      const fRear = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.075, 0.068), shroudMat);
      fRear.position.set(0, top + 0.038, 0.46);
      const fL = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.075, 0.72), shroudMat);
      fL.position.set(-0.24, top + 0.038, 0.06);
      const fR = fL.clone();
      fR.position.x = 0.24;
      group.add(barrel, cap1, fRear, fL, fR);
      break;
    }

    case 'stm32-bluepill': {
      const top = makePcbSlab(0.28, 0.03, 0.64, textures.pcbStmMap, 0x163d9c);
      addQfpChip(group, 0.115, 0, top + 0.01, -0.02, Math.PI / 4, darkMat, steelMat);
      addUsbConnector(group, 'micro', 0, top + 0.015, 0.295, steelMat, darkMat);
      // Iconic yellow BOOT0 / BOOT1 jumper blocks
      const jumperMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.38 });
      const jb1 = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.038, 0.028), jumperMat);
      jb1.position.set(0, top + 0.02, 0.13);
      const jb2 = jb1.clone();
      jb2.position.set(0, top + 0.02, 0.175);
      // 8MHz metal crystal can
      const xtal = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.022, 0.026), steelMat);
      xtal.position.set(0.06, top + 0.012, -0.14);
      addTactSwitch(group, -0.055, top + 0.008, -0.145, 0xf8fafc, steelMat);
      addSmdLed(group, -0.07, top + 0.005, 0.2, 0xef4444);
      addSmdLed(group, 0.07, top + 0.005, 0.2, 0x22c55e);
      // End SWD 4-pin debug header + side 20-pin headers
      addMaleHeaderRow(group, 20, -0.12, top + 0.006, 0.52, goldMat, shroudMat);
      addMaleHeaderRow(group, 20, 0.12, top + 0.006, 0.52, goldMat, shroudMat);
      group.add(jb1, jb2, xtal);
      break;
    }

    case 'rpi-pico': {
      const top = makePcbSlab(0.26, 0.028, 0.62, textures.pcbPicoMap, 0x11592b);
      addQfpChip(group, 0.11, 0, top + 0.01, 0.01, 0, darkMat, steelMat);
      addUsbConnector(group, 'micro', 0, top + 0.015, 0.285, steelMat, darkMat);
      // Iconic white BOOTSEL tactile button
      addTactSwitch(group, 0, top + 0.008, -0.14, 0xf8fafc, steelMat);
      addSmdLed(group, -0.07, top + 0.005, 0.21, 0x4ade80);
      addMaleHeaderRow(group, 20, -0.112, top + 0.006, 0.52, goldMat, shroudMat);
      addMaleHeaderRow(group, 20, 0.112, top + 0.006, 0.52, goldMat, shroudMat);
      break;
    }
  }
}
