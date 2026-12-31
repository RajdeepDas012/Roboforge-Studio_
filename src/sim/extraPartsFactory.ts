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
): { wheelPivot?: THREE.Group; propellerPivot?: THREE.Group } {
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc89d46, metalness: 0.9, roughness: 0.26 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xc9d1d9, metalness: 0.92, roughness: 0.22 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, metalness: 0.45, roughness: 0.45 });
  const whitePlasticMat = new THREE.MeshStandardMaterial({ color: 0xeef2f6, metalness: 0.04, roughness: 0.5 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x191d23, metalness: 0.04, roughness: 0.92 });
  const pcbBlue = new THREE.MeshStandardMaterial({ color: 0x15528a, roughness: 0.42, metalness: 0.14 });
  const pcbGreen = new THREE.MeshStandardMaterial({ color: 0x165b36, roughness: 0.42, metalness: 0.12 });
  const pcbBlack = new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.38, metalness: 0.18 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 0.88, roughness: 0.28 });

  let wheelPivot: THREE.Group | undefined;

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

    default: {
      const fallback = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.24), pcbBlue);
      fallback.position.y = 0.06;
      group.add(fallback);
      break;
    }
  }

  return { wheelPivot };
}
