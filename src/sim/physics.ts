import type { PartType, PlacedPart, StabilityState } from '../types/robotics';

/** Realistic approximate mass (kg) for every supported component */
export const PART_MASS_KG: Record<PartType, number> = {
  // Microcontrollers
  esp32: 0.025,
  'esp32-s3': 0.032,
  'esp32-c3': 0.015,
  esp8266: 0.022,
  'arduino-uno': 0.048,
  'arduino-nano': 0.018,
  'arduino-mega': 0.072,
  'stm32-bluepill': 0.02,
  'rpi-pico': 0.016,
  // Sensors
  'hc-sr04': 0.028,
  'camera-module': 0.03,
  'pir-sensor': 0.02,
  'ir-obstacle': 0.012,
  mpu6050: 0.01,
  dht22: 0.014,
  'ldr-sensor': 0.008,
  bmp280: 0.008,
  'mq2-gas': 0.026,
  tcs3200: 0.022,
  'rplidar-a1': 0.19,
  'tof-vl53l0x': 0.01,
  'gps-neo6m': 0.025,
  'joystick-module': 0.03,
  // Actuators
  'bo-motor-wheel': 0.16,
  'sg90-servo': 0.022,
  'mg996r-servo': 0.075,
  'brushless-rotor': 0.085,
  'stepper-28byj': 0.058,
  'vibration-motor': 0.014,
  'piezo-buzzer': 0.012,
  'water-pump': 0.11,
  'robot-arm-4dof': 0.58,
  'robot-leg-3dof': 0.21,
  // Electronics & Displays
  'lcd-16x2': 0.065,
  'oled-ssd1306': 0.018,
  'seven-seg': 0.02,
  'led-red': 0.004,
  'led-rgb': 0.005,
  'neopixel-ring': 0.024,
  pushbutton: 0.006,
  potentiometer: 0.015,
  'slide-switch': 0.006,
  'resistor-220': 0.002,
  'capacitor-electrolytic': 0.012,
  'mosfet-irfz44n': 0.01,
  'buzzer-active': 0.016,
  'relay-5v': 0.032,
  // Drivers & Prototyping
  l298n: 0.068,
  'breadboard-half': 0.075,
  'breadboard-full': 0.145,
  'breadboard-mini': 0.03,
  uln2003: 0.02,
  pca9685: 0.024,
  pcf8574: 0.016,
  // Power Sources
  'lipo-battery': 0.42,
  'battery-9v': 0.065,
  'battery-aa4': 0.14,
  'holder-18650': 0.16,
  'solar-panel': 0.13,
  'lm2596-buck': 0.028,
  'usb-powerbank': 0.26,
  // Chassis & Mechanical
  '4wd-chassis': 0.65,
  'quad-chassis': 0.34,
  'robodog-chassis': 1.15,
  'hexapod-chassis': 0.92,
  'alu-beam': 0.12,
  'l-bracket': 0.045,
  'ball-caster': 0.055,
  'standoff-kit': 0.025,
  'mecanum-wheel': 0.22,
  // Lab Instruments & Test Equipment
  'dso-scope': 2.6,
  'cro-scope': 5.8,
  'multimeter-dmm': 0.38,
  'function-generator': 1.9,
  'signal-generator': 1.4,
  'bench-psu': 3.4,
  'transformer-ac': 1.25,
  'power-line-panel': 0.95,
  'variac-autotransformer': 4.1,
  'logic-analyzer': 0.14,
  'lcr-meter': 0.42,
  'gyro-compass-bench': 0.52,
  // Custom PCB
  'custom-pcb': 0.065,
};

export interface ContactPoint {
  partId: string;
  type: PartType;
  x: number;
  y: number;
  z: number;
  isDriven: boolean;
  side: 'left' | 'right' | 'center';
}

export interface RotorPoint {
  partId: string;
  x: number;
  y: number;
  z: number;
  /** Index slot mapped to FL(0), FR(1), RL(2), RR(3) for flight controller mixing */
  quadSlot: 0 | 1 | 2 | 3;
  spinSign: 1 | -1;
}

export interface RobotPhysicsProfile {
  robotKind: 'car' | 'drone';
  isLegged: boolean;
  /** True when the workbench is empty or contains only electronics (breadboard, LEDs, LCD, sensors, MCUs) without a chassis, wheels, legs, or rotors */
  isBenchCircuit: boolean;
  totalMassKg: number;
  comX: number;
  comY: number;
  comZ: number;
  /** Moments of inertia around local X (pitch), Y (yaw), Z (roll) */
  inertiaPitch: number;
  inertiaRoll: number;
  inertiaYaw: number;
  /** Local bounding half-extents of chassis/assembly for collision & tipping rest angle */
  halfWidth: number;
  halfLength: number;
  chassisHeight: number;
  contacts: ContactPoint[];
  hull: Array<[number, number]>;
  drivenLeft: ContactPoint[];
  drivenRight: ContactPoint[];
  rotors: RotorPoint[];
  /** Static balance analysis with CoM projected straight down */
  isStaticallyBalanced: boolean;
  /** Signed distance from CoM to support polygon edge (positive = inside, negative = outside/tipping) */
  stabilityMargin: number;
  /** Local direction toward which gravity wants to tip the chassis (normalized x,z when tipping) */
  tipDirX: number;
  tipDirZ: number;
  /** Natural static tilt angle (rad) caused by missing wheel/leg or off-center mass */
  staticTargetPitch: number;
  staticTargetRoll: number;
  /** Missing quadrant description for clear feedback */
  missingNotes: string[];
  initialStability: StabilityState;
}

function isDrivenWheelType(t: PartType): boolean {
  return t === 'bo-motor-wheel' || t === 'mecanum-wheel';
}

function isSupportContactType(t: PartType): boolean {
  return t === 'bo-motor-wheel' || t === 'mecanum-wheel' || t === 'ball-caster' || t === 'robot-leg-3dof';
}

/** 2D Monotone Chain Convex Hull (returns CCW vertices in [x, z] plane) */
function computeConvexHull(pts: Array<[number, number]>): Array<[number, number]> {
  if (pts.length <= 2) return pts.slice();
  const sorted = pts.slice().sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));
  const cross = (o: [number, number], a: [number, number], b: [number, number]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: Array<[number, number]> = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 1e-5) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper: Array<[number, number]> = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 1e-5) {
      upper.pop();
    }
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

/**
 * Signed distance from point (px, pz) to convex hull boundary (CCW or CW safe).
 * Positive = strictly inside polygon, negative = outside (unstable / tipping!).
 * Also returns the outward unit normal from nearest hull point toward (px, pz).
 */
function evaluateHullStability(
  hull: Array<[number, number]>,
  px: number,
  pz: number
): { margin: number; tipX: number; tipZ: number } {
  if (hull.length === 0) {
    const d = Math.hypot(px, pz);
    return { margin: -0.5, tipX: d > 1e-4 ? px / d : 0, tipZ: d > 1e-4 ? pz / d : 1 };
  }
  if (hull.length === 1) {
    const dx = px - hull[0][0];
    const dz = pz - hull[0][1];
    const d = Math.hypot(dx, dz);
    if (d < 0.04) return { margin: 0.0, tipX: 0.707, tipZ: 0.707 };
    return { margin: -d, tipX: dx / d, tipZ: dz / d };
  }
  if (hull.length === 2) {
    const [a, b] = hull;
    const abx = b[0] - a[0];
    const abz = b[1] - a[1];
    const lenSq = abx * abx + abz * abz || 1e-6;
    const t = Math.max(0, Math.min(1, ((px - a[0]) * abx + (pz - a[1]) * abz) / lenSq));
    const cx = a[0] + abx * t;
    const cz = a[1] + abz * t;
    const dx = px - cx;
    const dz = pz - cz;
    const d = Math.hypot(dx, dz);
    if (d < 0.03) {
      // Even on a knife-edge line between two wheels, pick perpendicular fall direction
      const len = Math.sqrt(lenSq);
      return { margin: -0.04, tipX: -abz / len, tipZ: abx / len };
    }
    return { margin: -d, tipX: dx / d, tipZ: dz / d };
  }

  // Polygon with >= 3 vertices: compute winding orientation and check edge signed distances
  let area2 = 0;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i];
    const b = hull[(i + 1) % hull.length];
    area2 += a[0] * b[1] - b[0] * a[1];
  }
  const ccwSign = area2 >= 0 ? 1 : -1;

  let minSignedDist = Infinity;
  let worstOutX = 0;
  let worstOutZ = 0;
  let inside = true;

  for (let i = 0; i < hull.length; i++) {
    const a = hull[i];
    const b = hull[(i + 1) % hull.length];
    const ex = b[0] - a[0];
    const ez = b[1] - a[1];
    const len = Math.hypot(ex, ez) || 1e-6;
    // Outward normal for CCW polygon is (ez, -ex) / len
    const outX = (ez / len) * ccwSign;
    const outZ = (-ex / len) * ccwSign;
    // Signed distance to line: positive if outside, negative if inside
    const outDist = (px - a[0]) * outX + (pz - a[1]) * outZ;
    if (outDist > 0) inside = false;
    const marginDist = -outDist;
    if (marginDist < minSignedDist) {
      minSignedDist = marginDist;
      worstOutX = outX;
      worstOutZ = outZ;
    }
  }

  if (inside) {
    return { margin: minSignedDist, tipX: 0, tipZ: 0 };
  }
  return { margin: minSignedDist, tipX: worstOutX, tipZ: worstOutZ };
}

/**
 * Computes complete real-world physical properties directly from the user's placed 3D parts.
 * Removing wheels, rotors, legs, or shifting heavy batteries off-center immediately produces
 * accurate Center-of-Mass shifts, tipping torque, loss of traction, and asymmetric thrust.
 */
export function analyzeRobotAssembly(parts: PlacedPart[]): RobotPhysicsProfile {
  const hasChassis = parts.some(
    (p) =>
      p.type === '4wd-chassis' ||
      p.type === 'quad-chassis' ||
      p.type === 'robodog-chassis' ||
      p.type === 'hexapod-chassis'
  );
  const isDrone = parts.some((p) => p.type === 'quad-chassis' || p.type === 'brushless-rotor');
  const isLegged =
    !isDrone &&
    (parts.some((p) => p.type === 'robodog-chassis' || p.type === 'hexapod-chassis') ||
      parts.some((p) => p.type === 'robot-leg-3dof'));

  let totalMassKg = 0;
  let sumX = 0;
  let sumY = 0;
  let sumZ = 0;
  let maxAbsX = 0.45;
  let maxAbsZ = 0.55;
  let maxY = 0.45;

  const contacts: ContactPoint[] = [];
  const rotors: RotorPoint[] = [];

  for (const p of parts) {
    const m = PART_MASS_KG[p.type] ?? 0.03;
    totalMassKg += m;
    sumX += p.position[0] * m;
    sumY += p.position[1] * m;
    sumZ += p.position[2] * m;

    maxAbsX = Math.max(maxAbsX, Math.abs(p.position[0]) + 0.14);
    maxAbsZ = Math.max(maxAbsZ, Math.abs(p.position[2]) + 0.14);
    maxY = Math.max(maxY, p.position[1] + 0.12);

    if (isSupportContactType(p.type)) {
      const side: 'left' | 'right' | 'center' =
        p.position[0] < -0.12 ? 'left' : p.position[0] > 0.12 ? 'right' : 'center';
      contacts.push({
        partId: p.id,
        type: p.type,
        x: p.position[0],
        y: p.position[1],
        z: p.position[2],
        isDriven: isDrivenWheelType(p.type) || p.type === 'robot-leg-3dof',
        side,
      });
    }

    if (p.type === 'brushless-rotor') {
      const slot: 0 | 1 | 2 | 3 =
        p.position[2] <= 0
          ? p.position[0] <= 0
            ? 0
            : 1
          : p.position[0] <= 0
          ? 2
          : 3;
      const spinSign: 1 | -1 = p.position[0] * p.position[2] > 0 ? 1 : -1;
      rotors.push({
        partId: p.id,
        x: p.position[0],
        y: p.position[1],
        z: p.position[2],
        quadSlot: slot,
        spinSign,
      });
    }
  }

  const isBenchCircuit = !hasChassis && !isDrone && contacts.length === 0 && rotors.length === 0;
  const safeMass = Math.max(0.12, totalMassKg);
  const comX = parts.length > 0 ? sumX / safeMass : 0;
  const comY = parts.length > 0 ? sumY / safeMass : 0;
  const comZ = parts.length > 0 ? sumZ / safeMass : 0;

  // Approximate principal moments of inertia via parallel-axis theorem
  let inertiaPitch = 0.08;
  let inertiaRoll = 0.08;
  let inertiaYaw = 0.12;
  for (const p of parts) {
    const m = PART_MASS_KG[p.type] ?? 0.03;
    const dx = p.position[0] - comX;
    const dy = p.position[1] - comY;
    const dz = p.position[2] - comZ;
    inertiaPitch += m * (dz * dz + dy * dy + 0.04);
    inertiaRoll += m * (dx * dx + dy * dy + 0.04);
    inertiaYaw += m * (dx * dx + dz * dz + 0.05);
  }

  const drivenLeft = contacts.filter((c) => c.isDriven && c.side === 'left');
  const drivenRight = contacts.filter((c) => c.isDriven && c.side === 'right');

  // Support polygon (2D hull in X/Z plane)
  const hullPts: Array<[number, number]> = contacts.map((c) => [c.x, c.z]);
  const hull = computeConvexHull(hullPts);
  const { margin, tipX, tipZ } = evaluateHullStability(hull, comX, comZ);

  const missingNotes: string[] = [];
  let staticTargetPitch = 0;
  let staticTargetRoll = 0;
  let isStaticallyBalanced = true;
  let initialStability: StabilityState = 'balanced';

  if (isBenchCircuit) {
    isStaticallyBalanced = true;
    initialStability = 'balanced';
    staticTargetPitch = 0;
    staticTargetRoll = 0;
  } else if (isDrone) {
    if (rotors.length < 4) {
      isStaticallyBalanced = false;
      initialStability = rotors.length === 0 ? 'grounded' : 'imbalanced';
      missingNotes.push(`${rotors.length}/4 rotors attached`);
    }
    const comDist = Math.hypot(comX, comZ);
    if (comDist > 0.16 && rotors.length >= 4) {
      isStaticallyBalanced = false;
      initialStability = 'imbalanced';
      missingNotes.push(`CoM off-center (${(comDist * 100).toFixed(0)} cm)`);
    }
    staticTargetRoll = Math.max(-0.22, Math.min(0.22, -comX * 0.25));
    staticTargetPitch = Math.max(-0.22, Math.min(0.22, comZ * 0.25));
  } else {
    // Check wheel/leg quadrant balance explicitly for super intuitive tipping
    const hasFL = contacts.some((c) => c.x < -0.15 && c.z < -0.15);
    const hasFR = contacts.some((c) => c.x > 0.15 && c.z < -0.15);
    const hasRL = contacts.some((c) => c.x < -0.15 && c.z > 0.15);
    const hasRR = contacts.some((c) => c.x > 0.15 && c.z > 0.15);

    if (contacts.length === 0) {
      isStaticallyBalanced = false;
      initialStability = 'grounded';
      missingNotes.push('No wheels or legs — chassis on ground');
    } else if (contacts.length === 1) {
      isStaticallyBalanced = false;
      initialStability = 'tipped';
      missingNotes.push('Only 1 wheel/leg — will tip over');
      staticTargetRoll = Math.sign(comX - contacts[0].x || -1) * 0.42;
      staticTargetPitch = Math.sign(comZ - contacts[0].z || 1) * 0.36;
    } else if (contacts.length === 2) {
      isStaticallyBalanced = false;
      initialStability = 'tipped';
      if (drivenLeft.length === 0) {
        missingNotes.push('Missing ALL left wheels — rolls left');
        staticTargetRoll = 0.48; // roll left (positive Z rotation lifts right side, drops left side!)
      } else if (drivenRight.length === 0) {
        missingNotes.push('Missing ALL right wheels — rolls right');
        staticTargetRoll = -0.48;
      } else if (!hasFL && !hasFR) {
        missingNotes.push('Missing front wheels — nose drops');
        staticTargetPitch = -0.34;
      } else if (!hasRL && !hasRR) {
        missingNotes.push('Missing rear wheels — tail drops');
        staticTargetPitch = 0.34;
      } else {
        missingNotes.push('Only 2 diagonal supports — unstable teeter');
        const diagRoll = hasFR && hasRL ? 0.28 : -0.28;
        staticTargetRoll = diagRoll;
        staticTargetPitch = comZ >= 0 ? 0.2 : -0.2;
      }
    } else if (margin < 0.02) {
      // CoM fell outside support triangle/polygon!
      isStaticallyBalanced = false;
      initialStability = margin < -0.05 ? 'tipped' : 'imbalanced';
      missingNotes.push('CoM outside support polygon');
      staticTargetRoll = Math.max(-0.46, Math.min(0.46, -tipX * 0.44));
      staticTargetPitch = Math.max(-0.38, Math.min(0.38, -tipZ * 0.34));
    } else if (!isLegged && contacts.length === 3) {
      // 3-wheel car has a missing corner! It rests unevenly and leans into the empty corner
      isStaticallyBalanced = false;
      initialStability = 'imbalanced';
      const missing: string[] = [];
      let leanX = 0; // positive = right side drops
      let leanZ = 0; // positive = rear drops
      if (!hasFL) {
        missing.push('FL');
        leanX -= 1;
        leanZ -= 1;
      }
      if (!hasFR) {
        missing.push('FR');
        leanX += 1;
        leanZ -= 1;
      }
      if (!hasRL) {
        missing.push('RL');
        leanX -= 1;
        leanZ += 1;
      }
      if (!hasRR) {
        missing.push('RR');
        leanX += 1;
        leanZ += 1;
      }
      missingNotes.push(`Missing ${missing.join(', ')} wheel — leaning & imbalanced`);
      // Positive rotation.z tilts LEFT side down; positive rotation.x tilts REAR down / nose up
      staticTargetRoll = -leanX * 0.24 - comX * 0.14;
      staticTargetPitch = leanZ * 0.18 + comZ * 0.12;
    } else if (isLegged && contacts.length < 4) {
      isStaticallyBalanced = false;
      initialStability = 'imbalanced';
      missingNotes.push(`Only ${contacts.length} legs — limping gait`);
      staticTargetRoll = -comX * 0.35;
      staticTargetPitch = comZ * 0.28;
    } else {
      // Even with 4+ wheels, an extreme off-center heavy payload visibly compresses suspension on that side!
      const comTiltRoll = -comX * 0.18;
      const comTiltPitch = comZ * 0.12;
      staticTargetRoll = Math.max(-0.22, Math.min(0.22, comTiltRoll));
      staticTargetPitch = Math.max(-0.18, Math.min(0.18, comTiltPitch));
      if (Math.hypot(comX, comZ) > 0.22) {
        isStaticallyBalanced = false;
        initialStability = 'imbalanced';
        missingNotes.push(`Heavy CoM shift (${Math.round(Math.hypot(comX, comZ) * 100)} cm)`);
      }
    }

    // Notice height mismatch if user dragged a wheel dramatically upward off the chassis
    const wheelYs = contacts.filter((c) => isDrivenWheelType(c.type)).map((c) => c.y);
    if (wheelYs.length >= 2) {
      const minY = Math.min(...wheelYs);
      const maxWY = Math.max(...wheelYs);
      if (maxWY - minY > 0.18) {
        isStaticallyBalanced = false;
        if (initialStability === 'balanced') initialStability = 'imbalanced';
        missingNotes.push('Uneven wheel mounting heights');
        // Tilt toward the side with higher (missing-ground-contact) wheel
        const avgHighX =
          contacts
            .filter((c) => c.y > minY + 0.12)
            .reduce((acc, c) => acc + c.x, 0) /
          Math.max(1, contacts.filter((c) => c.y > minY + 0.12).length);
        staticTargetRoll = Math.max(-0.38, Math.min(0.38, staticTargetRoll - avgHighX * 0.35));
      }
    }
  }

  return {
    robotKind: isDrone ? 'drone' : 'car',
    isLegged,
    isBenchCircuit,
    totalMassKg: parts.length > 0 ? totalMassKg : 0,
    comX,
    comY,
    comZ,
    inertiaPitch,
    inertiaRoll,
    inertiaYaw,
    halfWidth: Math.min(1.8, maxAbsX),
    halfLength: Math.min(2.2, maxAbsZ),
    chassisHeight: Math.min(1.4, maxY),
    contacts,
    hull,
    drivenLeft,
    drivenRight,
    rotors,
    isStaticallyBalanced,
    stabilityMargin: margin,
    tipDirX: tipX,
    tipDirZ: tipZ,
    staticTargetPitch,
    staticTargetRoll,
    missingNotes,
    initialStability,
  };
}
