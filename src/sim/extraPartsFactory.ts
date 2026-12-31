import * as THREE from 'three';
import type { PartType } from '../types/robotics';
import type { ProceduralTextureSet } from './textures';

/**
 * Adds a row of gold male pin headers protruding from a black plastic shroud.
 */
function addHeaderStrip(
  group: THREE.Group,
  count: number,
  x: number,
  y: number,
  zCenter: number,
  spacing: number,
  axis: 'z' | 'x' = 'z'
) {
  const plasticMat = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.68, metalness: 0.05 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9b54c, metalness: 0.94, roughness: 0.22 });
  const len = count * spacing;
  const shroud = new THREE.Mesh(
    axis === 'z' ? new THREE.BoxGeometry(0.024, 0.02, len) : new THREE.BoxGeometry(len, 0.02, 0.024),
    plasticMat
  );
  shroud.position.set(x, y, zCenter);
  group.add(shroud);

  const pinGeo = new THREE.BoxGeometry(0.008, 0.052, 0.008);
  for (let i = 0; i < count; i++) {
    const off = (i - (count - 1) / 2) * spacing;
    const pin = new THREE.Mesh(pinGeo, goldMat);
    pin.position.set(
      axis === 'x' ? x + off : x,
      y + 0.022,
      axis === 'z' ? zCenter + off : zCenter
    );
    group.add(pin);
  }
}

export function createExtraPartMesh(
  type: PartType,
  textures: ProceduralTextureSet,
  group: THREE.Group
): {
  wheelPivot?: THREE.Group;
  propellerPivot?: THREE.Group;
  lidarPivot?: THREE.Group;
  legPivot?: THREE.Group;
  legKneePivot?: THREE.Group;
  armBasePivot?: THREE.Group;
  armShoulderPivot?: THREE.Group;
} {
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc89d46, metalness: 0.9, roughness: 0.26 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xc9d1d9, metalness: 0.92, roughness: 0.22 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, metalness: 0.45, roughness: 0.45 });
  const whitePlasticMat = new THREE.MeshStandardMaterial({ color: 0xeef2f6, metalness: 0.04, roughness: 0.5 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x191d23, metalness: 0.04, roughness: 0.92 });
  const pcbBlue = new THREE.MeshStandardMaterial({ color: 0x15528a, roughness: 0.42, metalness: 0.14 });
  const pcbGreen = new THREE.MeshStandardMaterial({ color: 0x165b36, roughness: 0.42, metalness: 0.12 });
  const pcbBlack = new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.38, metalness: 0.18 });
  const pcbPurple = new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.38, metalness: 0.16 });
  const amberMat = new THREE.MeshStandardMaterial({ color: 0xe87d2a, roughness: 0.36, metalness: 0.24 });
  const spotYellowMat = new THREE.MeshStandardMaterial({ color: 0xf0b429, roughness: 0.34, metalness: 0.2 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 0.88, roughness: 0.28 });

  let wheelPivot: THREE.Group | undefined;
  let lidarPivot: THREE.Group | undefined;
  let legPivot: THREE.Group | undefined;
  let legKneePivot: THREE.Group | undefined;
  let armBasePivot: THREE.Group | undefined;
  let armShoulderPivot: THREE.Group | undefined;

  switch (type) {
    // ================= SENSORS =================
    case 'pir-sensor': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.26), pcbGreen);
      pcb.position.y = 0.01;
      group.add(pcb);
      // Translucent white faceted Fresnel hemisphere dome
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.098, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({
          color: 0xf1f5f9,
          roughness: 0.42,
          metalness: 0.02,
          transparent: true,
          opacity: 0.86,
        })
      );
      dome.position.y = 0.02;
      group.add(dome);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.22), whitePlasticMat);
      collar.position.y = 0.024;
      group.add(collar);
      addHeaderStrip(group, 3, 0, 0.025, 0.115, 0.036, 'x');
      break;
    }

    case 'ir-obstacle': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.28), pcbBlue);
      pcb.position.y = 0.015;
      group.add(pcb);
      // Blue trimmer potentiometer
      const pot = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 0.048, 0.075),
        new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.42 })
      );
      pot.position.set(0, 0.048, 0.02);
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 10), steelMat);
      screw.position.set(0, 0.074, 0.02);
      group.add(pot, screw);
      // Dual IR emitter (clear) & receiver (dark tinted) bulbs facing forward (-Z)
      const irTx = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.075, 10),
        new THREE.MeshStandardMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.72, roughness: 0.15 })
      );
      irTx.rotation.x = Math.PI / 2;
      irTx.position.set(-0.036, 0.036, -0.16);
      const irRx = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.075, 10),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.18, metalness: 0.3 })
      );
      irRx.rotation.x = Math.PI / 2;
      irRx.position.set(0.036, 0.036, -0.16);
      group.add(irTx, irRx);
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, 0.012, 0.016),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.9 })
      );
      led.position.set(-0.04, 0.028, 0.08);
      group.add(led);
      addHeaderStrip(group, 3, 0, 0.02, 0.13, 0.035, 'x');
      break;
    }

    case 'mpu6050': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.17), pcbBlue);
      pcb.position.y = 0.012;
      group.add(pcb);
      const ic = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.016, 0.068), darkMat);
      ic.position.set(0, 0.028, -0.01);
      group.add(ic);
      const pwrLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, 0.01, 0.014),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.0 })
      );
      pwrLed.position.set(0.07, 0.026, -0.04);
      group.add(pwrLed);
      addHeaderStrip(group, 8, 0, 0.024, 0.065, 0.024, 'x');
      break;
    }

    case 'dht22': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.1), whitePlasticMat);
      body.position.y = 0.14;
      group.add(body);
      // Iconic front louver grille slits
      for (let i = 0; i < 6; i++) {
        const slit = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.014, 0.012), darkMat);
        slit.position.set(0, 0.08 + i * 0.03, -0.048);
        group.add(slit);
      }
      // 4 silver leads beneath
      for (let i = 0; i < 4; i++) {
        const lead = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.045, 0.01), steelMat);
        lead.position.set(-0.045 + i * 0.03, 0.01, 0);
        group.add(lead);
      }
      break;
    }

    case 'ldr-sensor': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 0.24), pcbBlue);
      pcb.position.y = 0.012;
      group.add(pcb);
      // Iconic CdS orange serpentine disc
      const ldrDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.042, 0.02, 16),
        new THREE.MeshStandardMaterial({ color: 0xe67e22, roughness: 0.35 })
      );
      ldrDisc.position.set(0, 0.042, -0.08);
      const ldrRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 8, 16), steelMat);
      ldrRing.rotation.x = Math.PI / 2;
      ldrRing.position.set(0, 0.042, -0.08);
      group.add(ldrDisc, ldrRing);
      addHeaderStrip(group, 3, 0, 0.02, 0.1, 0.032, 'x');
      break;
    }

    case 'bmp280': {
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.02, 0.15),
        new THREE.MeshStandardMaterial({ map: textures.pcbPurpleMap, roughness: 0.4, metalness: 0.14 })
      );
      pcb.position.y = 0.012;
      group.add(pcb);
      // Tiny brushed aluminum MEMS barometer can with vent hole
      const can = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.016, 0.04), steelMat);
      can.position.set(0.01, 0.028, -0.01);
      group.add(can);
      addHeaderStrip(group, 4, 0, 0.024, 0.056, 0.03, 'x');
      break;
    }

    case 'mq2-gas': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.32), pcbGreen);
      pcb.position.y = 0.012;
      group.add(pcb);
      // Cylindrical stainless steel wire-mesh flame arrestor dome
      const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.045, 20), darkMat);
      baseRing.position.set(0, 0.042, -0.04);
      const meshDome = new THREE.Mesh(
        new THREE.CylinderGeometry(0.078, 0.082, 0.11, 20),
        new THREE.MeshStandardMaterial({ color: 0xbac4cf, metalness: 0.85, roughness: 0.48 })
      );
      meshDome.position.set(0, 0.115, -0.04);
      const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.079, 0.008, 8, 20), steelMat);
      capRing.rotation.x = Math.PI / 2;
      capRing.position.set(0, 0.17, -0.04);
      group.add(baseRing, meshDome, capRing);
      addHeaderStrip(group, 4, 0, 0.024, 0.135, 0.034, 'x');
      break;
    }

    case 'tcs3200': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.26), pcbBlue);
      pcb.position.y = 0.012;
      group.add(pcb);
      // Central photodiode array housing + 4 white illumination LEDs
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.028, 0.09), darkMat);
      core.position.y = 0.032;
      group.add(core);
      const whiteLedMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xe0f2fe,
        emissiveIntensity: 0.75,
        roughness: 0.15,
      });
      for (const [lx, lz] of [
        [-0.085, -0.085],
        [0.085, -0.085],
        [-0.085, 0.085],
        [0.085, 0.085],
      ]) {
        const led = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.038, 12), whiteLedMat);
        led.position.set(lx, 0.038, lz);
        group.add(led);
      }
      addHeaderStrip(group, 4, 0, 0.024, 0.115, 0.034, 'x');
      break;
    }

    // ================= ACTUATORS =================
    case 'stepper-28byj': {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.19, 24), steelMat);
      body.position.y = 0.095;
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.15, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 })
      );
      cap.position.set(0, 0.075, 0.13);
      const earGeo = new THREE.BoxGeometry(0.42, 0.018, 0.075);
      const ears = new THREE.Mesh(earGeo, steelMat);
      ears.position.set(0, 0.18, 0);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.1, 14), brassMat);
      shaft.position.set(0, 0.23, -0.05);
      group.add(body, cap, ears, shaft);
      break;
    }

    case 'vibration-motor': {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.16, 18), steelMat);
      can.rotation.z = Math.PI / 2;
      can.position.y = 0.07;
      const endCap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.02, 18), darkMat);
      endCap.rotation.z = Math.PI / 2;
      endCap.position.set(-0.085, 0.07, 0);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 10), steelMat);
      shaft.rotation.z = Math.PI / 2;
      shaft.position.set(0.105, 0.07, 0);
      // Eccentric half-moon brass counterweight
      const weight = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.032, 12, 1, false, 0, Math.PI), brassMat);
      weight.rotation.z = Math.PI / 2;
      weight.position.set(0.135, 0.07, 0);
      group.add(can, endCap, shaft, weight);
      break;
    }

    case 'piezo-buzzer': {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.095, 24), darkMat);
      cyl.position.y = 0.048;
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 16), steelMat);
      hole.position.y = 0.092;
      const plus = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.008, 0.008), whitePlasticMat);
      plus.position.set(0.052, 0.096, 0);
      const plus2 = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.028), whitePlasticMat);
      plus2.position.set(0.052, 0.096, 0);
      group.add(cyl, hole, plus, plus2);
      break;
    }

    case 'water-pump': {
      const main = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 20), whitePlasticMat);
      main.rotation.z = Math.PI / 2;
      main.position.y = 0.11;
      const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.1, 14), whitePlasticMat);
      intake.rotation.z = Math.PI / 2;
      intake.position.set(-0.15, 0.11, 0);
      const outlet = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.14, 14), whitePlasticMat);
      outlet.position.set(0.05, 0.21, 0);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.102, 0.035, 20), darkMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(0.11, 0.11, 0);
      group.add(main, intake, outlet, cap);
      break;
    }

    // ================= ELECTRONICS & DISPLAYS =================
    case 'lcd-16x2': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.025, 0.34), pcbGreen);
      pcb.position.y = 0.015;
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.055, 0.26), darkMat);
      bezel.position.y = 0.05;
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.51, 0.17),
        new THREE.MeshStandardMaterial({
          map: textures.lcd16x2Map,
          emissive: 0x5c801c,
          emissiveMap: textures.lcd16x2Map,
          emissiveIntensity: 0.48,
          roughness: 0.18,
          metalness: 0.08,
        })
      );
      screen.rotation.x = -Math.PI / 2;
      screen.position.y = 0.079;
      group.add(pcb, bezel, screen);
      addHeaderStrip(group, 4, -0.22, 0.025, 0.14, 0.036, 'x');
      break;
    }

    case 'oled-ssd1306': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.27), pcbBlue);
      pcb.position.y = 0.012;
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.022, 0.19), pcbBlack);
      glass.position.set(0, 0.032, 0.01);
      const display = new THREE.Mesh(
        new THREE.PlaneGeometry(0.23, 0.125),
        new THREE.MeshStandardMaterial({
          map: textures.oledMap,
          emissive: 0xffffff,
          emissiveMap: textures.oledMap,
          emissiveIntensity: 0.85,
          roughness: 0.08,
        })
      );
      display.rotation.x = -Math.PI / 2;
      display.position.set(0, 0.044, 0.01);
      group.add(pcb, glass, display);
      addHeaderStrip(group, 4, 0, 0.024, -0.11, 0.034, 'x');
      break;
    }

    case 'seven-seg': {
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.23), darkMat);
      block.position.y = 0.035;
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(0.145, 0.215),
        new THREE.MeshStandardMaterial({
          map: textures.sevenSegMap,
          emissive: 0xff2222,
          emissiveMap: textures.sevenSegMap,
          emissiveIntensity: 0.6,
          roughness: 0.22,
        })
      );
      face.rotation.x = -Math.PI / 2;
      face.position.y = 0.071;
      group.add(block, face);
      break;
    }

    case 'led-red': {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({
          color: 0xef4444,
          emissive: 0xdc2626,
          emissiveIntensity: 0.9,
          transparent: true,
          opacity: 0.88,
          roughness: 0.12,
        })
      );
      dome.position.y = 0.085;
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.055, 0.06, 16),
        new THREE.MeshStandardMaterial({
          color: 0xef4444,
          emissive: 0xb91c1c,
          emissiveIntensity: 0.65,
          transparent: true,
          opacity: 0.85,
          roughness: 0.14,
        })
      );
      body.position.y = 0.055;
      const l1 = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.05, 8), steelMat);
      l1.position.set(-0.02, 0.012, 0);
      const l2 = l1.clone();
      l2.position.x = 0.02;
      group.add(dome, body, l1, l2);
      break;
    }

    case 'led-rgb': {
      const epoxyMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0x60a5fa,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.72,
        roughness: 0.1,
      });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), epoxyMat);
      dome.position.y = 0.092;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.065, 16), epoxyMat);
      body.position.y = 0.06;
      for (let i = 0; i < 4; i++) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.048, 6), steelMat);
        leg.position.set(-0.03 + i * 0.02, 0.012, 0);
        group.add(leg);
      }
      group.add(dome, body);
      break;
    }

    case 'neopixel-ring': {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.11, 0.175, 28),
        new THREE.MeshStandardMaterial({ color: 0x161b22, side: THREE.DoubleSide, roughness: 0.4 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.016;
      const edge = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.026, 8, 28), pcbBlack);
      edge.rotation.x = Math.PI / 2;
      edge.scale.set(1, 1, 0.45);
      edge.position.y = 0.012;
      group.add(ring, edge);
      const colors = [0xff3b30, 0xff9500, 0xffcc00, 0x34c759, 0x00c7be, 0x007aff, 0xaf52de, 0xff2d55];
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const led = new THREE.Mesh(
          new THREE.BoxGeometry(0.036, 0.016, 0.036),
          new THREE.MeshStandardMaterial({
            color: colors[i],
            emissive: colors[i],
            emissiveIntensity: 0.95,
            roughness: 0.18,
          })
        );
        led.position.set(Math.cos(ang) * 0.142, 0.028, Math.sin(ang) * 0.142);
        led.rotation.y = -ang;
        group.add(led);
      }
      break;
    }

    case 'pushbutton': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.036, 0.12), darkMat);
      base.position.y = 0.018;
      const capPlate = new THREE.Mesh(new THREE.BoxGeometry(0.124, 0.014, 0.124), steelMat);
      capPlate.position.y = 0.04;
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.034, 0.034, 0.045, 16),
        new THREE.MeshStandardMaterial({ color: 0xe87d2a, roughness: 0.35 })
      );
      stem.position.y = 0.068;
      group.add(base, capPlate, stem);
      break;
    }

    case 'potentiometer': {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.15, 0.11, 0.15),
        new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 })
      );
      body.position.y = 0.055;
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.03, 16), steelMat);
      collar.position.y = 0.12;
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.09, 18), darkMat);
      knob.position.y = 0.175;
      const marker = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.012, 0.038), whitePlasticMat);
      marker.position.set(0, 0.222, -0.014);
      group.add(body, collar, knob, marker);
      break;
    }

    case 'slide-switch': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.055, 0.075), steelMat);
      body.position.y = 0.028;
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.01, 0.04), darkMat);
      slot.position.y = 0.057;
      const nub = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.05, 0.042), darkMat);
      nub.position.set(-0.025, 0.08, 0);
      group.add(body, slot, nub);
      break;
    }

    case 'resistor-220': {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, 0.14, 14),
        new THREE.MeshStandardMaterial({ color: 0xd8b888, roughness: 0.52 })
      );
      body.rotation.z = Math.PI / 2;
      body.position.y = 0.035;
      const bandColors = [0xdc2626, 0xdc2626, 0x78350f, 0xd9b54c];
      const bandXs = [-0.042, -0.018, 0.006, 0.042];
      for (let i = 0; i < 4; i++) {
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0335, 0.0335, 0.012, 14),
          new THREE.MeshStandardMaterial({ color: bandColors[i], roughness: 0.4 })
        );
        band.rotation.z = Math.PI / 2;
        band.position.set(bandXs[i], 0.035, 0);
        group.add(band);
      }
      const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.28, 8), steelMat);
      lead.rotation.z = Math.PI / 2;
      lead.position.y = 0.035;
      group.add(body, lead);
      break;
    }

    case 'relay-5v': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.022, 0.48), pcbBlue);
      pcb.position.y = 0.012;
      const cube = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.21, 0.26),
        new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35 })
      );
      cube.position.set(0, 0.125, -0.04);
      const term = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.08), pcbGreen);
      term.position.set(0, 0.07, -0.19);
      group.add(pcb, cube, term);
      addHeaderStrip(group, 3, 0, 0.024, 0.2, 0.04, 'x');
      break;
    }

    // ================= DRIVERS & PROTOTYPING =================
    case 'breadboard-half': {
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.055, 0.52),
        [whitePlasticMat, whitePlasticMat, new THREE.MeshStandardMaterial({ map: textures.breadboardMap, roughness: 0.55 }), whitePlasticMat, whitePlasticMat, whitePlasticMat]
      );
      slab.position.y = 0.028;
      group.add(slab);
      break;
    }

    case 'uln2003': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.32), pcbGreen);
      pcb.position.y = 0.012;
      const dip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 0.2), darkMat);
      dip.position.set(-0.04, 0.038, 0);
      const jst = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.06), whitePlasticMat);
      jst.position.set(0, 0.046, -0.12);
      for (let i = 0; i < 4; i++) {
        const led = new THREE.Mesh(
          new THREE.BoxGeometry(0.022, 0.012, 0.018),
          new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.7 })
        );
        led.position.set(0.09, 0.028, -0.06 + i * 0.04);
        group.add(led);
      }
      group.add(pcb, dip, jst);
      addHeaderStrip(group, 4, 0, 0.024, 0.13, 0.034, 'x');
      break;
    }

    case 'pca9685': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.022, 0.28), pcbBlue);
      pcb.position.y = 0.012;
      const chip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.018, 0.09), darkMat);
      chip.position.set(0, 0.03, -0.03);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.085, 16), steelMat);
      cap.position.set(-0.2, 0.062, -0.04);
      const term = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.085, 0.075), pcbGreen);
      term.position.set(0.2, 0.06, -0.04);
      group.add(pcb, chip, cap, term);
      addHeaderStrip(group, 16, 0, 0.026, 0.09, 0.028, 'x');
      break;
    }

    case 'pcf8574': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.18), pcbBlack);
      pcb.position.y = 0.012;
      const ic = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.07), darkMat);
      ic.position.y = 0.032;
      group.add(pcb, ic);
      addHeaderStrip(group, 8, 0, 0.024, 0.065, 0.03, 'x');
      addHeaderStrip(group, 4, -0.135, 0.024, 0, 0.03, 'z');
      break;
    }

    // ================= POWER SOURCES =================
    case 'battery-9v': {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.42, 0.18),
        new THREE.MeshStandardMaterial({ map: textures.battery9vMap, roughness: 0.36, metalness: 0.25 })
      );
      body.position.y = 0.21;
      const posTerm = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.038, 6), steelMat);
      posTerm.position.set(-0.06, 0.435, 0);
      const negTerm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.038, 12), steelMat);
      negTerm.position.set(0.06, 0.435, 0);
      group.add(body, posTerm, negTerm);
      break;
    }

    case 'battery-aa4': {
      const tray = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.11, 0.48), darkMat);
      tray.position.y = 0.055;
      group.add(tray);
      const cellMat = new THREE.MeshStandardMaterial({ color: 0xd97724, roughness: 0.35, metalness: 0.35 });
      for (let i = 0; i < 4; i++) {
        const cell = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.42, 16), cellMat);
        cell.rotation.z = Math.PI / 2;
        cell.position.set(0, 0.095, -0.155 + i * 0.104);
        group.add(cell);
      }
      break;
    }

    case 'holder-18650': {
      const tray = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.34), darkMat);
      tray.position.y = 0.07;
      group.add(tray);
      const liMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.25 });
      for (const cz of [-0.085, 0.085]) {
        const cell = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.56, 20), liMat);
        cell.rotation.z = Math.PI / 2;
        cell.position.set(0, 0.125, cz);
        group.add(cell);
      }
      break;
    }

    case 'solar-panel': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.036, 0.68), steelMat);
      frame.position.y = 0.02;
      const cells = new THREE.Mesh(
        new THREE.PlaneGeometry(0.9, 0.62),
        new THREE.MeshStandardMaterial({
          map: textures.solarPanelMap,
          roughness: 0.12,
          metalness: 0.45,
        })
      );
      cells.rotation.x = -Math.PI / 2;
      cells.position.y = 0.04;
      group.add(frame, cells);
      break;
    }

    case 'lm2596-buck': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.022, 0.22), pcbBlue);
      pcb.position.y = 0.012;
      // Toroid copper inductor + dual electrolytic caps + brass multi-turn pot
      const inductor = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.022, 10, 18), copperMat);
      inductor.rotation.x = Math.PI / 2;
      inductor.position.set(0.02, 0.05, 0);
      const cap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.095, 16), steelMat);
      cap1.position.set(-0.14, 0.07, 0);
      const cap2 = cap1.clone();
      cap2.position.set(0.14, 0.07, 0);
      const pot = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.085, 0.04),
        new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.42 })
      );
      pot.position.set(-0.02, 0.06, -0.07);
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 10), brassMat);
      screw.position.set(-0.02, 0.105, -0.07);
      group.add(pcb, inductor, cap1, cap2, pot, screw);
      break;
    }

    case 'usb-powerbank': {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.14, 0.72),
        new THREE.MeshStandardMaterial({ color: 0x2c3440, roughness: 0.42, metalness: 0.65 })
      );
      body.position.y = 0.07;
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.445, 0.025, 0.08), darkMat);
      band.position.set(0, 0.07, -0.32);
      for (let i = 0; i < 4; i++) {
        const dot = new THREE.Mesh(
          new THREE.BoxGeometry(0.022, 0.012, 0.022),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.9 })
        );
        dot.position.set(-0.09 + i * 0.06, 0.142, -0.24);
        group.add(dot);
      }
      group.add(body, band);
      break;
    }

    // ================= MECHANICAL PARTS =================
    case 'alu-beam': {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 1.35), steelMat);
      beam.position.y = 0.08;
      // V-slot dark grooves on sides
      for (const [sx, sy] of [
        [0.081, 0.08],
        [-0.081, 0.08],
      ]) {
        const slot = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.042, 1.352), darkMat);
        slot.position.set(sx, sy, 0);
        group.add(slot);
      }
      const topSlot = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.012, 1.352), darkMat);
      topSlot.position.set(0, 0.161, 0);
      group.add(beam, topSlot);
      break;
    }

    case 'l-bracket': {
      const plateA = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.032, 0.24), darkMat);
      plateA.position.y = 0.016;
      const plateB = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.032), darkMat);
      plateB.position.set(0, 0.136, -0.104);
      const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.12, 0.12), darkMat);
      gusset.rotation.x = Math.PI / 4;
      gusset.position.set(0, 0.08, -0.045);
      group.add(plateA, plateB, gusset);
      break;
    }

    case 'ball-caster': {
      const flange = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.028, 0.26), steelMat);
      flange.position.y = 0.16;
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.1, 0.09, 20), steelMat);
      cup.position.y = 0.11;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.08, 20, 16), steelMat);
      ball.position.y = 0.08;
      group.add(flange, cup, ball);
      break;
    }

    case 'standoff-kit': {
      const hexGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.24, 6);
      for (const [sx, sz] of [
        [-0.08, -0.08],
        [0.08, -0.08],
        [-0.08, 0.08],
        [0.08, 0.08],
      ]) {
        const post = new THREE.Mesh(hexGeo, brassMat);
        post.position.set(sx, 0.12, sz);
        group.add(post);
      }
      break;
    }

    case 'mecanum-wheel': {
      wheelPivot = new THREE.Group();
      wheelPivot.position.y = 0.24;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.18, 24), steelMat);
      hub.rotation.z = Math.PI / 2;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.2, 16), darkMat);
      cap.rotation.z = Math.PI / 2;
      wheelPivot.add(hub, cap);
      // 8 angled 45° yellow rubber rollers around circumference
      const rollerGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.2, 12);
      const rollerMat = new THREE.MeshStandardMaterial({ color: 0xe87d2a, roughness: 0.65 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = new THREE.Mesh(rollerGeo, i % 2 === 0 ? rollerMat : rubberMat);
        r.position.set(0, Math.cos(a) * 0.2, Math.sin(a) * 0.2);
        r.rotation.set(a, Math.PI / 4, 0);
        wheelPivot.add(r);
      }
      group.add(wheelPivot);
      break;
    }

    // ================= NEW HIGH-DETAIL SENSORS =================
    case 'rplidar-a1': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.42), darkMat);
      base.position.y = 0.03;
      const mountPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.04, 24), steelMat);
      mountPlate.position.y = 0.08;
      group.add(base, mountPlate);

      // Spinning anodized laser turret
      lidarPivot = new THREE.Group();
      lidarPivot.position.y = 0.14;
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.17, 0.12, 24), darkMat);
      const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.012, 8, 24), amberMat);
      topRing.rotation.x = Math.PI / 2;
      topRing.position.y = 0.056;
      // Dual optical laser lens apertures
      const lensGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, 0.025, 14),
        new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 1.1, roughness: 0.1 })
      );
      lensGlass.rotation.x = Math.PI / 2;
      lensGlass.position.set(-0.045, 0, -0.165);
      const lensRx = lensGlass.clone();
      lensRx.position.x = 0.045;
      // Subtle translucent laser scan wedge indicator
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, 0.006, 1.1),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28 })
      );
      beam.position.set(0, 0, -0.72);
      lidarPivot.add(turret, topRing, lensGlass, lensRx, beam);
      group.add(lidarPivot);

      addHeaderStrip(group, 4, 0, 0.06, 0.2, 0.045, 'x');
      break;
    }

    case 'tof-vl53l0x': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.022, 0.18), pcbPurple);
      pcb.position.y = 0.012;
      const sensorPkg = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.026, 0.054), darkMat);
      sensorPkg.position.set(0, 0.036, -0.02);
      const eye1 = new THREE.Mesh(
        new THREE.CircleGeometry(0.014, 12),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.9 })
      );
      eye1.rotation.x = -Math.PI / 2;
      eye1.position.set(-0.018, 0.05, -0.02);
      const eye2 = eye1.clone();
      eye2.position.x = 0.018;
      group.add(pcb, sensorPkg, eye1, eye2);
      addHeaderStrip(group, 4, 0, 0.025, 0.072, 0.042, 'x');
      break;
    }

    case 'gps-neo6m': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.024, 0.28), pcbBlue);
      pcb.position.y = 0.014;
      // Iconic square beige/tan ceramic patch antenna
      const patch = new THREE.Mesh(
        new THREE.BoxGeometry(0.21, 0.052, 0.21),
        new THREE.MeshStandardMaterial({ color: 0xd6c7a9, roughness: 0.42, metalness: 0.06 })
      );
      patch.position.set(0, 0.052, -0.01);
      const silverDot = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 12), steelMat);
      silverDot.position.set(0, 0.08, -0.01);
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 0.012, 0.016),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.1 })
      );
      led.position.set(-0.09, 0.032, 0.1);
      group.add(pcb, patch, silverDot, led);
      addHeaderStrip(group, 4, 0, 0.025, 0.125, 0.045, 'x');
      break;
    }

    case 'joystick-module': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.024, 0.3), pcbBlack);
      pcb.position.y = 0.014;
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.11, 0.2), steelMat);
      housing.position.set(0, 0.08, -0.02);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.1, 12), darkMat);
      shaft.position.set(0, 0.17, -0.02);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.082, 0.042, 20), rubberMat);
      cap.position.set(0, 0.23, -0.02);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.008, 8, 20), darkMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(0, 0.252, -0.02);
      group.add(pcb, housing, shaft, cap, rim);
      addHeaderStrip(group, 4, 0, 0.025, 0.135, 0.045, 'x');
      break;
    }

    // ================= HIGH-TORQUE ACTUATORS & ARMS / LEGS =================
    case 'mg996r-servo': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.4), darkMat);
      body.position.y = 0.14;
      const flange = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.5), darkMat);
      flange.position.y = 0.21;
      const gearTop = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.092, 0.045, 20), steelMat);
      gearTop.position.set(0, 0.295, -0.1);
      const spline = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.04, 16), brassMat);
      spline.position.set(0, 0.325, -0.1);
      const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.018, 16), amberMat);
      horn.position.set(0, 0.34, -0.1);
      group.add(body, flange, gearTop, spline, horn);
      break;
    }

    case 'robot-arm-4dof': {
      // Heavy CNC base plinth
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 0.08, 24), darkMat);
      plinth.position.y = 0.04;
      group.add(plinth);

      // Rotating waist turntable
      armBasePivot = new THREE.Group();
      armBasePivot.position.y = 0.08;
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.06, 24), amberMat);
      disc.position.y = 0.03;
      const turret = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.24), darkMat);
      turret.position.y = 0.14;
      armBasePivot.add(disc, turret);

      // Articulated shoulder linkage + elbow + dual pincer gripper
      armShoulderPivot = new THREE.Group();
      armShoulderPivot.position.set(0, 0.21, 0);
      const shJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.28, 16), steelMat);
      shJoint.rotation.z = Math.PI / 2;
      const lowerArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.44, 0.09), spotYellowMat);
      lowerArm.position.set(0, 0.22, 0);
      const elbow = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.18, 16), steelMat);
      elbow.rotation.z = Math.PI / 2;
      elbow.position.set(0, 0.44, 0);
      const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.42), darkMat);
      forearm.position.set(0, 0.44, -0.2);
      const wrist = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.09), amberMat);
      wrist.position.set(0, 0.44, -0.43);
      // Dual parallel pincer fingers
      for (const side of [-0.06, 0.06]) {
        const finger = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.05, 0.16), steelMat);
        finger.position.set(side, 0.44, -0.53);
        const tip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.048, 0.04), rubberMat);
        tip.position.set(side * 0.72, 0.44, -0.61);
        armShoulderPivot.add(finger, tip);
      }
      armShoulderPivot.add(shJoint, lowerArm, elbow, forearm, wrist);
      armBasePivot.add(armShoulderPivot);
      group.add(armBasePivot);
      break;
    }

    case 'robot-leg-3dof': {
      // Hip servo bracket
      const hipMount = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.2), darkMat);
      hipMount.position.y = 0.02;
      const hipCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.14, 16), amberMat);
      hipCollar.rotation.z = Math.PI / 2;
      hipCollar.position.set(0, 0, 0);
      group.add(hipMount, hipCollar);

      // Animated thigh swing pivot
      legPivot = new THREE.Group();
      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.34, 0.115), spotYellowMat);
      thigh.position.set(0, -0.16, 0.02);
      thigh.rotation.x = -0.28;
      legPivot.add(thigh);

      // Knee actuator + carbon shin + rubberized hemispherical paw foot
      legKneePivot = new THREE.Group();
      legKneePivot.position.set(0, -0.32, 0.07);
      const kneeHub = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.125, 16), steelMat);
      kneeHub.rotation.z = Math.PI / 2;
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.38, 12), darkMat);
      shin.position.set(0, -0.18, -0.08);
      shin.rotation.x = 0.42;
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), rubberMat);
      paw.position.set(0, -0.35, -0.16);
      legKneePivot.add(kneeHub, shin, paw);
      legPivot.add(legKneePivot);
      group.add(legPivot);
      break;
    }

    // ================= BREADBOARDS & DISCRETE ELECTRONICS =================
    case 'breadboard-full': {
      const mat = new THREE.MeshStandardMaterial({ map: textures.breadboardMap, roughness: 0.48, metalness: 0.04 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.07, 0.54), [
        whitePlasticMat, whitePlasticMat, mat, whitePlasticMat, whitePlasticMat, whitePlasticMat,
      ]);
      base.position.y = 0.035;
      group.add(base);
      break;
    }

    case 'breadboard-mini': {
      const miniMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.44, metalness: 0.06 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.065, 0.28), miniMat);
      body.position.y = 0.032;
      const trough = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.012, 0.028), new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.55 }));
      trough.position.y = 0.065;
      group.add(body, trough);
      // Tiny dark tie-point grid dots
      const dotGeo = new THREE.BoxGeometry(0.014, 0.008, 0.014);
      for (let c = -5; c <= 5; c++) {
        for (const r of [-0.09, -0.055, 0.055, 0.09]) {
          const d = new THREE.Mesh(dotGeo, darkMat);
          d.position.set(c * 0.032, 0.067, r);
          group.add(d);
        }
      }
      break;
    }

    case 'capacitor-electrolytic': {
      const can = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058, 0.058, 0.16, 20),
        new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.28, metalness: 0.45 })
      );
      can.position.y = 0.13;
      const topVent = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.008, 16), steelMat);
      topVent.position.y = 0.212;
      const leg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.08, 6), steelMat);
      leg1.position.set(-0.024, 0.04, 0);
      const leg2 = leg1.clone();
      leg2.position.x = 0.024;
      group.add(can, topVent, leg1, leg2);
      break;
    }

    case 'mosfet-irfz44n': {
      const tab = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.11, 0.022), steelMat);
      tab.position.set(0, 0.19, -0.01);
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.026, 12), darkMat);
      hole.rotation.x = Math.PI / 2;
      hole.position.set(0, 0.21, -0.01);
      const epoxy = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.11, 0.056), darkMat);
      epoxy.position.set(0, 0.115, 0.005);
      for (const px of [-0.036, 0, 0.036]) {
        const pin = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.075, 0.008), steelMat);
        pin.position.set(px, 0.036, 0.005);
        group.add(pin);
      }
      group.add(tab, hole, epoxy);
      break;
    }

    case 'buzzer-active': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.022, 0.26), pcbGreen);
      pcb.position.y = 0.012;
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.11, 20), darkMat);
      can.position.set(0, 0.078, -0.025);
      const port = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 12), brassMat);
      port.position.set(0, 0.134, -0.025);
      group.add(pcb, can, port);
      addHeaderStrip(group, 3, 0, 0.025, 0.11, 0.045, 'x');
      break;
    }

    // ================= BIG PROJECT CHASSIS =================
    case 'robodog-chassis': {
      const carbonMat = new THREE.MeshStandardMaterial({
        map: textures.carbonMap,
        bumpMap: textures.carbonBump,
        bumpScale: 0.01,
        metalness: 0.35,
        roughness: 0.34,
      });
      // Main chamfered armored inner core
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.34, 1.56), darkMat);
      core.position.y = 0.2;
      // Spot-style industrial yellow upper & side carapace panels
      const shellTop = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.09, 1.62), spotYellowMat);
      shellTop.position.y = 0.38;
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 1.38), spotYellowMat);
      sideL.position.set(-0.44, 0.22, 0);
      const sideR = sideL.clone();
      sideR.position.x = 0.44;
      // Carbon top equipment rail deck (LiDAR + compute deck)
      const railDeck = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.036, 1.18), carbonMat);
      railDeck.position.y = 0.44;
      // Twin anodized grab handles
      for (const hx of [-0.36, 0.36]) {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.92, 10), steelMat);
        rail.rotation.x = Math.PI / 2;
        rail.position.set(hx, 0.47, 0.05);
        group.add(rail);
      }
      // Front stereo AI vision visor + glowing cyan eye strip
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.19, 0.14), darkMat);
      visor.position.set(0, 0.22, -0.84);
      const eyeBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.042, 0.025),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.45 })
      );
      eyeBar.position.set(0, 0.23, -0.91);
      // 4 protruding hip actuator sockets
      for (const [hx, hz] of [[-0.5, -0.58], [0.5, -0.58], [-0.5, 0.58], [0.5, 0.58]]) {
        const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.16, 18), darkMat);
        socket.rotation.z = Math.PI / 2;
        socket.position.set(hx, 0.16, hz);
        const cap = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.014, 8, 18), amberMat);
        cap.rotation.y = Math.PI / 2;
        cap.position.set(hx > 0 ? hx + 0.08 : hx - 0.08, 0.16, hz);
        group.add(socket, cap);
      }
      group.add(core, shellTop, sideL, sideR, railDeck, visor, eyeBar);
      break;
    }

    case 'hexapod-chassis': {
      const carbonMat = new THREE.MeshStandardMaterial({
        map: textures.carbonMap,
        bumpMap: textures.carbonBump,
        bumpScale: 0.012,
        metalness: 0.4,
        roughness: 0.3,
      });
      // Twin hexagonal carbon-fiber deck plates
      const hexBot = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.78, 0.044, 6), carbonMat);
      hexBot.position.y = 0.06;
      const hexTop = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.7, 0.044, 6), carbonMat);
      hexTop.position.y = 0.22;
      group.add(hexBot, hexTop);

      // 6 brass standoffs & 6 radial servo hip mount tabs
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
        const so = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.16, 6), brassMat);
        so.position.set(Math.cos(ang) * 0.56, 0.14, Math.sin(ang) * 0.56);
        const tab = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.18), amberMat);
        tab.position.set(Math.cos(ang) * 0.76, 0.14, Math.sin(ang) * 0.76);
        tab.rotation.y = -ang;
        group.add(so, tab);
      }
      // Glowing cyan AI status ring on upper deck
      const statusRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.28, 0.016, 10, 28),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.3 })
      );
      statusRing.rotation.x = Math.PI / 2;
      statusRing.position.y = 0.245;
      group.add(statusRing);
      break;
    }

    // ================= LAB INSTRUMENTS & TEST EQUIPMENT =================
    case 'dso-scope': {
      const makeDsoTex = () => {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 160;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#071018';
        ctx.fillRect(0, 0, 256, 160);
        ctx.strokeStyle = 'rgba(148,163,184,0.22)';
        ctx.lineWidth = 1;
        for (let x = 16; x < 256; x += 32) { ctx.beginPath(); ctx.moveTo(x, 12); ctx.lineTo(x, 144); ctx.stroke(); }
        for (let y = 12; y <= 144; y += 22) { ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(240, y); ctx.stroke(); }
        // CH1 Amber PWM square wave
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let x = 16; x <= 240; x += 2) {
          const p = ((x - 16) % 48) / 48;
          const y = p < 0.6 ? 34 : 74;
          if (x === 16) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        // CH2 Cyan sine echo
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let x = 16; x <= 240; x += 2) {
          const y = 112 + Math.sin((x - 16) * 0.085) * 20;
          if (x === 16) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 10px monospace';
        ctx.fillText('CH1 2V/div  60% PWM', 18, 155);
        ctx.fillStyle = '#38bdf8';
        ctx.fillText('CH2 1V', 185, 155);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      };
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.54, 0.4), new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.42, metalness: 0.1 }));
      body.position.y = 0.28;
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.38, 0.03), darkMat);
      bezel.position.set(-0.16, 0.31, 0.195);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.49, 0.31), new THREE.MeshStandardMaterial({ map: makeDsoTex(), emissive: 0x102a42, emissiveIntensity: 0.55, roughness: 0.18 }));
      screen.position.set(-0.16, 0.31, 0.212);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.025), new THREE.MeshStandardMaterial({ color: 0x262f3b, roughness: 0.45 }));
      panel.position.set(0.28, 0.28, 0.195);
      group.add(body, bezel, screen, panel);
      // Knobs + BNC connectors
      for (let i = 0; i < 4; i++) {
        const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.038, 0.032, 16), i === 0 ? amberMat : steelMat);
        knob.rotation.x = Math.PI / 2;
        knob.position.set(0.2 + (i % 2) * 0.14, 0.38 - Math.floor(i / 2) * 0.12, 0.215);
        group.add(knob);
      }
      for (const bx of [0.08, 0.2, 0.32, 0.41]) {
        const bnc = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 12), steelMat);
        bnc.rotation.x = Math.PI / 2;
        bnc.position.set(bx, 0.11, 0.22);
        group.add(bnc);
      }
      // Top carry handle
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.026, 0.045), darkMat);
      handle.position.set(0, 0.565, 0);
      group.add(handle);
      break;
    }

    case 'cro-scope': {
      const makeCroTex = () => {
        const c = document.createElement('canvas');
        c.width = 200;
        c.height = 160;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#061a12';
        ctx.fillRect(0, 0, 200, 160);
        ctx.strokeStyle = 'rgba(74,222,128,0.28)';
        for (let x = 10; x < 200; x += 22) { ctx.beginPath(); ctx.moveTo(x, 10); ctx.lineTo(x, 150); ctx.stroke(); }
        for (let y = 10; y <= 150; y += 20) { ctx.beginPath(); ctx.moveTo(10, y); ctx.lineTo(190, y); ctx.stroke(); }
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let x = 10; x <= 190; x += 2) {
          const y = 80 + Math.sin((x - 10) * 0.09) * 40;
          if (x === 10) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      };
      const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.56, 0.7), new THREE.MeshStandardMaterial({ color: 0x52606d, roughness: 0.55, metalness: 0.25 }));
      cabinet.position.y = 0.29;
      const front = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.5, 0.03), new THREE.MeshStandardMaterial({ color: 0xcbd2d9, roughness: 0.45 }));
      front.position.set(0, 0.29, 0.345);
      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.07), darkMat);
      hood.position.set(-0.18, 0.32, 0.365);
      const crt = new THREE.Mesh(new THREE.PlaneGeometry(0.39, 0.31), new THREE.MeshStandardMaterial({ map: makeCroTex(), emissive: 0x166534, emissiveIntensity: 0.7, roughness: 0.14 }));
      crt.position.set(-0.18, 0.32, 0.402);
      group.add(cabinet, front, hood, crt);
      for (let r = 0; r < 2; r++) {
        for (let col = 0; col < 3; col++) {
          const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.035, 16), col === 0 ? darkMat : steelMat);
          dial.rotation.x = Math.PI / 2;
          dial.position.set(0.14 + col * 0.115, 0.41 - r * 0.15, 0.375);
          group.add(dial);
        }
      }
      for (const bx of [0.08, 0.22, 0.35]) {
        const bnc = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 12), brassMat);
        bnc.rotation.x = Math.PI / 2;
        bnc.position.set(bx, 0.11, 0.375);
        group.add(bnc);
      }
      break;
    }

    case 'multimeter-dmm': {
      const makeDmmTex = () => {
        const c = document.createElement('canvas');
        c.width = 160;
        c.height = 96;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#9aa889';
        ctx.fillRect(0, 0, 160, 96);
        ctx.fillStyle = '#141a10';
        ctx.font = 'bold 42px monospace';
        ctx.fillText('5.02V', 14, 62);
        ctx.font = 'bold 14px monospace';
        ctx.fillText('DC AUTO  TRUE-RMS', 12, 84);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      };
      const holster = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.56), spotYellowMat);
      holster.position.y = 0.07;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.5), darkMat);
      body.position.y = 0.095;
      const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.14), new THREE.MeshStandardMaterial({ map: makeDmmTex(), roughness: 0.25 }));
      lcd.rotation.x = -Math.PI / 2;
      lcd.position.set(0, 0.158, -0.14);
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.1, 0.028, 24), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 }));
      dial.position.set(0, 0.165, 0.06);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.02, 0.16), amberMat);
      bar.position.set(0, 0.185, 0.06);
      bar.rotation.y = 0.45;
      group.add(holster, body, lcd, dial, bar);
      const jackColors = [0xf59e0b, 0x111827, 0xef4444];
      [-0.1, 0, 0.1].forEach((jx, idx) => {
        const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.025, 14), new THREE.MeshStandardMaterial({ color: jackColors[idx], roughness: 0.4 }));
        jack.position.set(jx, 0.158, 0.23);
        group.add(jack);
      });
      break;
    }

    case 'function-generator': {
      const makeFgTex = () => {
        const c = document.createElement('canvas');
        c.width = 240;
        c.height = 80;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#07141f';
        ctx.fillRect(0, 0, 240, 80);
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 34px monospace';
        ctx.fillText('1.000 kHz', 14, 48);
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 13px monospace';
        ctx.fillText('SINE  5.0 Vpp  50% DUTY', 14, 70);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      };
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.32, 0.48), new THREE.MeshStandardMaterial({ color: 0xd0d7de, roughness: 0.45, metalness: 0.15 }));
      body.position.y = 0.16;
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.15), new THREE.MeshStandardMaterial({ map: makeFgTex(), emissive: 0x0c4a6e, emissiveIntensity: 0.55 }));
      scr.position.set(-0.14, 0.21, 0.242);
      const bigDial = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.036, 20), steelMat);
      bigDial.rotation.x = Math.PI / 2;
      bigDial.position.set(0.24, 0.21, 0.258);
      group.add(body, scr, bigDial);
      for (const bx of [0.11, 0.22, 0.33]) {
        const bnc = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.036, 12), brassMat);
        bnc.rotation.x = Math.PI / 2;
        bnc.position.set(bx, 0.1, 0.255);
        group.add(bnc);
      }
      break;
    }

    case 'signal-generator': {
      const makeSgTex = () => {
        const c = document.createElement('canvas');
        c.width = 200;
        c.height = 72;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#0f0a1f';
        ctx.fillRect(0, 0, 200, 72);
        ctx.fillStyle = '#c084fc';
        ctx.font = 'bold 26px monospace';
        ctx.fillText('42.50 MHz', 14, 38);
        ctx.fillStyle = '#4ade80';
        ctx.font = 'bold 12px monospace';
        ctx.fillText('PULSE 50%  +10 dBm', 14, 60);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      };
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.26, 0.42), darkMat);
      body.position.y = 0.13;
      const oled = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.12), new THREE.MeshStandardMaterial({ map: makeSgTex(), emissive: 0x3b0764, emissiveIntensity: 0.6 }));
      oled.position.set(-0.08, 0.17, 0.212);
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, 0.032, 16), steelMat);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(0.2, 0.16, 0.225);
      group.add(body, oled, knob);
      for (const bx of [-0.08, 0.05, 0.18]) {
        const bnc = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.034, 12), brassMat);
        bnc.rotation.x = Math.PI / 2;
        bnc.position.set(bx, 0.075, 0.225);
        group.add(bnc);
      }
      break;
    }

    case 'bench-psu': {
      const makePsuTex = () => {
        const c = document.createElement('canvas');
        c.width = 200;
        c.height = 100;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#0c0d10';
        ctx.fillRect(0, 0, 200, 100);
        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 34px monospace';
        ctx.fillText('12.00 V', 18, 42);
        ctx.fillStyle = '#4ade80';
        ctx.fillText('0.85 A', 18, 86);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      };
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.46, 0.54), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.42, metalness: 0.12 }));
      body.position.y = 0.23;
      const meter = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.18), new THREE.MeshStandardMaterial({ map: makePsuTex(), emissive: 0x3f0a0a, emissiveIntensity: 0.45 }));
      meter.position.set(0, 0.34, 0.272);
      group.add(body, meter);
      for (const kx of [-0.14, 0.14]) {
        const k = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.036, 18), darkMat);
        k.rotation.x = Math.PI / 2;
        k.position.set(kx, 0.19, 0.286);
        group.add(k);
      }
      const postColors = [0xef4444, 0x16a34a, 0x111827];
      [-0.16, 0, 0.16].forEach((px, i) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.048, 12), new THREE.MeshStandardMaterial({ color: postColors[i], roughness: 0.35 }));
        post.rotation.x = Math.PI / 2;
        post.position.set(px, 0.09, 0.292);
        group.add(post);
      });
      break;
    }

    case 'transformer-ac': {
      // Laminated silicon-steel EI core
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.035, 0.36), steelMat);
      base.position.y = 0.018;
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.22), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.82, roughness: 0.38 }));
      core.position.y = 0.205;
      // Dual copper enameled winding bobbins
      const coilL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.36), copperMat);
      coilL.position.set(-0.02, 0.205, 0);
      const wrap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.37), spotYellowMat);
      wrap.position.set(-0.02, 0.205, 0);
      const stripFront = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.05), darkMat);
      stripFront.position.set(0, 0.055, 0.21);
      const stripBack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.05), darkMat);
      stripBack.position.set(0, 0.055, -0.21);
      group.add(base, core, coilL, wrap, stripFront, stripBack);
      for (const tx of [-0.16, 0, 0.16]) {
        const scr = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 10), brassMat);
        scr.position.set(tx, 0.09, 0.21);
        group.add(scr);
      }
      break;
    }

    case 'power-line-panel': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.32, 0.34), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.42 }));
      box.position.y = 0.16;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.055, 0.018), spotYellowMat);
      stripe.position.set(0, 0.27, 0.172);
      const breaker = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.05), darkMat);
      breaker.position.set(-0.24, 0.16, 0.185);
      const toggle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.06, 0.045), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }));
      toggle.position.set(-0.24, 0.18, 0.22);
      group.add(box, stripe, breaker, toggle);
      // 3 ceramic fuse tubes & bus terminals
      for (let i = 0; i < 3; i++) {
        const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.14, 12), whitePlasticMat);
        fuse.rotation.z = Math.PI / 2;
        fuse.position.set(0.14, 0.22 - i * 0.068, 0.185);
        group.add(fuse);
      }
      const termColors = [0xdc2626, 0x3b82f6, 0x16a34a];
      [-0.24, 0, 0.24].forEach((tx, idx) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.04, 12), new THREE.MeshStandardMaterial({ color: termColors[idx] }));
        post.rotation.x = Math.PI / 2;
        post.position.set(tx, 0.06, 0.188);
        group.add(post);
      });
      break;
    }

    case 'variac-autotransformer': {
      const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.36, 24), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.38 }));
      cage.position.y = 0.18;
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.06, 12, 24), copperMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.y = 0.24;
      const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.26, 0.04, 24), steelMat);
      topCap.position.y = 0.37;
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.08, 24), darkMat);
      knob.position.y = 0.43;
      const dial = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.04), whitePlasticMat);
      dial.position.set(0, 0.24, 0.27);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.46), darkMat);
      foot.position.y = 0.02;
      group.add(foot, cage, coil, topCap, knob, dial);
      break;
    }

    case 'logic-analyzer': {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.075, 0.22), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.24 }));
      pod.position.y = 0.04;
      const usb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.032, 0.06), steelMat);
      usb.position.set(0, 0.038, -0.125);
      const ledBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.012, 0.018), new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.2 }));
      ledBar.position.set(0, 0.08, 0.04);
      group.add(pod, usb, ledBar);
      addHeaderStrip(group, 4, 0, 0.038, 0.12, 0.068, 'x');
      break;
    }

    case 'lcr-meter': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.13, 0.54), new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.45 }));
      body.position.y = 0.068;
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.15), new THREE.MeshStandardMaterial({ color: 0x93c5fd, emissive: 0x1e40af, emissiveIntensity: 0.35 }));
      scr.rotation.x = -Math.PI / 2;
      scr.position.set(0, 0.136, -0.13);
      group.add(body, scr);
      for (const lx of [-0.1, 0, 0.1]) {
        const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.025, 12), lx === 0 ? pcbBlue : lx < 0 ? new THREE.MeshStandardMaterial({ color: 0xef4444 }) : darkMat);
        jack.position.set(lx, 0.14, 0.21);
        group.add(jack);
      }
      break;
    }

    case 'gyro-compass-bench': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.055, 28), darkMat);
      base.position.y = 0.028;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.035, 0.16, 16), brassMat);
      post.position.y = 0.12;
      const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.016, 12, 32), brassMat);
      outerRing.position.y = 0.34;
      const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.014, 12, 28), steelMat);
      midRing.position.y = 0.34;
      midRing.rotation.y = Math.PI / 2;
      const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 12, 24), brassMat);
      innerRing.position.y = 0.34;
      innerRing.rotation.x = Math.PI / 2;
      const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.032, 20), amberMat);
      rotor.position.y = 0.34;
      group.add(base, post, outerRing, midRing, innerRing, rotor);
      addHeaderStrip(group, 4, 0, 0.04, 0.22, 0.09, 'x');
      break;
    }

    default: {
      const fallback = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.24), pcbBlue);
      fallback.position.y = 0.06;
      group.add(fallback);
      break;
    }
  }

  return { wheelPivot, lidarPivot, legPivot, legKneePivot, armBasePivot, armShoulderPivot };
}
