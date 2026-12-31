import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const VALID_PCB_FOOTPRINTS = [
  'esp32-wroom', 'esp32-s3-mini', 'atmega328p', 'rp2040', 'stm32-lqfp48',
  'l298n-ic', 'ams1117', 'lm2596-mod', 'usb-c', 'barrel-jack', 'xt60',
  'header-1x6', 'header-1x4', 'screw-2p', 'res-0805', 'cap-0805', 'cap-elec',
  'led-0805', 'button-smd', 'mosfet-to220', 'diode-sma', 'crystal-16m',
  'mpu6050-qfn', 'relay-5v',
] as const;

const VALID_SOLDER_MASKS = ['green', 'blue', 'black', 'red', 'purple', 'white', 'amber'] as const;

const VALID_PART_TYPES = [
  'esp32', 'esp32-s3', 'esp32-c3', 'esp8266', 'arduino-uno', 'arduino-nano', 'arduino-mega', 'stm32-bluepill', 'rpi-pico',
  'hc-sr04', 'camera-module', 'pir-sensor', 'ir-obstacle', 'mpu6050', 'dht22', 'ldr-sensor', 'bmp280', 'mq2-gas', 'tcs3200',
  'bo-motor-wheel', 'sg90-servo', 'brushless-rotor', 'stepper-28byj', 'vibration-motor', 'piezo-buzzer', 'water-pump',
  'lcd-16x2', 'oled-ssd1306', 'seven-seg', 'led-red', 'led-rgb', 'neopixel-ring', 'pushbutton', 'potentiometer', 'slide-switch', 'resistor-220', 'relay-5v',
  'l298n', 'breadboard-half', 'uln2003', 'pca9685', 'pcf8574',
  'lipo-battery', 'battery-9v', 'battery-aa4', 'holder-18650', 'solar-panel', 'lm2596-buck', 'usb-powerbank',
  '4wd-chassis', 'quad-chassis', 'alu-beam', 'l-bracket', 'ball-caster', 'standoff-kit', 'mecanum-wheel',
  'custom-pcb',
] as const;

const PART_PIN_MAP: Record<string, string[]> = {
  esp32: ['3V3', 'GND', 'G12', 'G14', 'G26', 'G27', 'G32', 'G33'],
  'esp32-s3': ['3V3', 'GND', 'G12', 'G14', 'G26', 'G27', 'G32', 'G33'],
  'esp32-c3': ['3V3', 'GND', 'G12', 'G14'],
  esp8266: ['3V3', 'GND', 'G12', 'G14', 'G26', 'G27'],
  'arduino-uno': ['3V3', 'GND', 'G12', 'G14', 'G26', 'G27'],
  'arduino-nano': ['3V3', 'GND', 'G12', 'G14', 'G26', 'G27'],
  'arduino-mega': ['3V3', 'GND', 'G12', 'G14', 'G26', 'G27', 'G32', 'G33'],
  'stm32-bluepill': ['3V3', 'GND', 'G12', 'G14', 'G26', 'G27'],
  'rpi-pico': ['3V3', 'GND', 'G12', 'G14', 'G26', 'G27'],
  l298n: ['VCC', 'GND', 'IN1', 'IN2', 'OUTA', 'OUTB'],
  'lipo-battery': ['POS', 'NEG'],
  'bo-motor-wheel': ['M+', 'M-'],
  'sg90-servo': ['SIG', 'VCC', 'GND'],
  'brushless-rotor': ['PWM', 'VCC', 'GND'],
  'hc-sr04': ['VCC', 'TRIG', 'ECHO', 'GND'],
  'camera-module': ['VCC', 'SDA', 'GND'],
  '4wd-chassis': ['GND'],
  'quad-chassis': ['PDB+', 'PDB-'],
  'pir-sensor': ['VCC', 'OUT', 'GND'],
  'ir-obstacle': ['VCC', 'GND', 'OUT'],
  mpu6050: ['VCC', 'GND', 'SCL', 'SDA'],
  dht22: ['VCC', 'DAT', 'GND'],
  'ldr-sensor': ['VCC', 'AO', 'GND'],
  bmp280: ['VCC', 'GND', 'SCL', 'SDA'],
  'mq2-gas': ['VCC', 'GND', 'DO', 'AO'],
  tcs3200: ['VCC', 'GND', 'OUT', 'S0'],
  'stepper-28byj': ['COM', 'COIL'],
  'vibration-motor': ['POS', 'NEG'],
  'piezo-buzzer': ['POS', 'NEG'],
  'water-pump': ['POS', 'NEG'],
  'lcd-16x2': ['GND', 'VCC', 'SDA', 'SCL'],
  'oled-ssd1306': ['GND', 'VCC', 'SCL', 'SDA'],
  'seven-seg': ['COM', 'SEG'],
  'led-red': ['A', 'K'],
  'led-rgb': ['R', 'G', 'B', 'K'],
  'neopixel-ring': ['VCC', 'DIN', 'GND'],
  pushbutton: ['1A', '2A'],
  potentiometer: ['VCC', 'SIG', 'GND'],
  'slide-switch': ['L', 'C', 'R'],
  'resistor-220': ['A', 'B'],
  'relay-5v': ['VCC', 'GND', 'IN', 'NO'],
  'breadboard-half': ['PWR+', 'PWR-', 'A1', 'E1'],
  uln2003: ['IN1', 'IN2', 'VCC', 'GND', 'OUT'],
  pca9685: ['VCC', 'GND', 'SDA', 'SCL'],
  pcf8574: ['VCC', 'GND', 'SDA', 'SCL'],
  'battery-9v': ['POS', 'NEG'],
  'battery-aa4': ['POS', 'NEG'],
  'holder-18650': ['POS', 'NEG'],
  'solar-panel': ['POS', 'NEG'],
  'lm2596-buck': ['IN+', 'IN-', 'OUT+', 'OUT-'],
  'usb-powerbank': ['5V', 'GND'],
  'alu-beam': ['GND'],
  'l-bracket': ['GND'],
  'ball-caster': ['GND'],
  'standoff-kit': ['GND'],
  'mecanum-wheel': ['M+'],
  'custom-pcb': ['VCC', 'GND', 'IO1', 'IO2', 'SDA', 'SCL'],
};

const ROBOTICS_SYSTEM_INSTRUCTION = `You are RoboForge Studio's embedded robotics copilot.
Help users write, debug, and optimize standard Arduino C++ firmware for the browser 3D robotics simulator, and inspect their placed hardware parts, microcontroller board, and pin-to-pin wiring.

Supported boards in RoboForge Studio:
- ESP32 DevKit V1, ESP32-S3 DevKitC, ESP32-C3 SuperMini, ESP8266 NodeMCU
- Arduino Uno R3, Arduino Nano V3, Arduino Mega 2560
- STM32F103 Blue Pill, Raspberry Pi Pico (RP2040)

Standard Arduino C++ syntax transpiled & executed live in the 3D physics engine:
- #include <Servo.h>, #define NAME VALUE, typed vars (int, float, long, unsigned long, bool, const int)
- void setup() { ... } and void loop() { ... }
- pinMode(pin, INPUT/OUTPUT/INPUT_PULLUP), digitalWrite(pin, HIGH/LOW), digitalRead(pin)
- analogWrite(pin, 0..255), analogRead(pin), ledcWrite(ch, 0..255)
- pulseIn(echoPin, HIGH) — real HC-SR04 3D raycast echo duration (distanceCm = duration * 0.0343 / 2)
- Servo myServo; myServo.attach(pin); myServo.write(0..180);
- Serial.begin(baud); Serial.print(...); Serial.println(...);
- millis(), micros(), delay(ms) (non-blocking), delayMicroseconds(us), constrain(), map()
- Standard L298N pin convention for 4WD car: ENA=25 (or 5), ENB=33 (or 6), IN1=26 (or 8), IN2=27 (or 7), IN3=13 (or 9), IN4=15 (or 11)
- HC-SR04 Ultrasonic default pins: TRIG=12, ECHO=14 (do NOT reuse 12 or 14 for ENA/ENB!)
- Quadcopter hover equilibrium is ~52% collective throttle; use non-blocking millis() state machine with setThrottle(fl, fr, rl, rr).

Rules:
- Prefer clean, authentic Arduino C++ syntax tailored to the user's active microcontroller board.
- Never use blocking while loops inside void loop(); use non-blocking millis() timers.
- Wrap runnable code inside a single \`\`\`cpp ... \`\`\` fenced code block.
- Keep prose concise (2-3 sentences max).`;

const PCB_SYSTEM_INSTRUCTION = `You are RoboForge PCB Architect — an expert electrical engineer who designs complete, manufacturable 2-layer custom PCBs in JSON.

Available footprints (use ONLY these exact footprint IDs):
- MCUs: esp32-wroom (pads: 3V3,EN,G32,G33,G25,G26,G27,GND,G14,G12,G13,G15,SDA,SCL,TX0,RX0), esp32-s3-mini (3V3,GND,IO4,IO5,IO6,IO7,IO12,IO14,SDA,SCL,DP,DN), atmega328p (VCC,GND,D5,D6,D8,D9,D10,D11,A0,SDA,SCL,RST), rp2040 (3V3,GND,GP2,GP3,GP4,GP5,GP14,GP15,GP26,SDA,SCL,RUN), stm32-lqfp48 (3V3,GND,PA0,PA1,PA8,PB6,PB7,SWD,CLK,TX1,RX1,RST)
- Drivers: l298n-ic (VS,GND,ENA,IN1,IN2,ENB,OUT1,OUT2,OUT3,OUT4), mosfet-to220 (G,D,S), relay-5v (COIL+,COIL-,COM,NO)
- Power: ams1117 (GND,OUT,IN,TAB), lm2596-mod (IN+,IN-,OUT+,OUT-), usb-c (VBUS,DN,DP,GND), barrel-jack (VIN,GND), xt60 (POS,NEG)
- Connectors: header-1x6 (P1..P6), header-1x4 (VCC,GND,SCL,SDA), screw-2p (1,2)
- Sensors: mpu6050-qfn (VCC,GND,SDA,SCL)
- Passives/UI: res-0805 (1,2), cap-0805 (1,2), cap-elec (+,-), led-0805 (A,K), button-smd (1,2), diode-sma (A,K), crystal-16m (1,2)

Allowed solderMask values: green, blue, black, red, purple, white, amber.

Layout rules:
- Choose realistic board size (widthMm 40..110, heightMm 32..90).
- Place every component cleanly INSIDE the board (x between 6 and widthMm-6, y between 6 and heightMm-6) with zero overlaps!
- Assign meaningful padNets so the PCB is electrically functional and connected (e.g. 3V3, 5V, VBAT, GND, SDA, SCL, ENA, ENB, IN1, IN2, M1+, M1-, ESC1..ESC4, RST).
- Return ONLY valid JSON matching the schema — include concise engineering summary and pinMapNote.`;

const BUILD_ALL_SYSTEM_INSTRUCTION = `You are RoboForge Master Architect — an expert robotics, electronics, drone, and mechanical CAD engineer.
You can build ANYTHING the user asks for directly inside the 3D Robotics Simulator: complete 4WD/mecanum rovers, quadcopter drones, greenhouse bots, security bots, mechanical gantries/arms/stands, sensor rigs, breadboard circuits, and full pin-to-pin wiring with runnable Arduino C++ firmware — AND optionally generate a custom PCB saved straight to the user's Custom Boards!

Valid part types (USE ONLY THESE EXACT IDs):
- Microcontrollers: esp32, esp32-s3, esp32-c3, esp8266, arduino-uno, arduino-nano, arduino-mega, stm32-bluepill, rpi-pico
- Sensors: hc-sr04, camera-module, pir-sensor, ir-obstacle, mpu6050, dht22, ldr-sensor, bmp280, mq2-gas, tcs3200
- Actuators: bo-motor-wheel, sg90-servo, brushless-rotor, stepper-28byj, vibration-motor, piezo-buzzer, water-pump
- Electronics & Displays: lcd-16x2, oled-ssd1306, seven-seg, led-red, led-rgb, neopixel-ring, pushbutton, potentiometer, slide-switch, resistor-220, relay-5v
- Drivers & Prototyping: l298n, breadboard-half, uln2003, pca9685, pcf8574
- Power Sources: lipo-battery, battery-9v, battery-aa4, holder-18650, solar-panel, lm2596-buck, usb-powerbank
- Chassis & Mechanical: 4wd-chassis, quad-chassis, alu-beam, l-bracket, ball-caster, standoff-kit, mecanum-wheel
- Custom Saved PCBs: custom-pcb (only if referencing one of the user's provided customBoardIds)

Pin IDs reference (ONLY use valid pins!):
- MCUs: 3V3, GND, G12, G14, G26, G27, G32, G33 (esp32-c3: 3V3,GND,G12,G14; esp8266: 3V3,GND,G12,G14,G26,G27)
- l298n: VCC,GND,IN1,IN2,OUTA,OUTB | lipo-battery/battery-9v/battery-aa4/holder-18650/solar-panel: POS,GND/NEG (actually NEG!)
- bo-motor-wheel: M+,M- | mecanum-wheel: M+ | sg90-servo: SIG,VCC,GND | brushless-rotor: PWM,VCC,GND
- hc-sr04: VCC,TRIG,ECHO,GND | camera-module: VCC,SDA,GND | pir-sensor: VCC,OUT,GND | ir-obstacle: VCC,GND,OUT
- mpu6050/bmp280: VCC,GND,SCL,SDA | dht22: VCC,DAT,GND | ldr-sensor: VCC,AO,GND | mq2-gas: VCC,GND,DO,AO | tcs3200: VCC,GND,OUT,S0
- lcd-16x2/oled-ssd1306: GND,VCC,SDA,SCL | seven-seg: COM,SEG | led-red: A,K | led-rgb: R,G,B,K | neopixel-ring: VCC,DIN,GND
- pushbutton: 1A,2A | potentiometer: VCC,SIG,GND | slide-switch: L,C,R | resistor-220: A,B | relay-5v: VCC,GND,IN,NO
- breadboard-half: PWR+,PWR-,A1,E1 | uln2003: IN1,IN2,VCC,GND,OUT | pca9685/pcf8574: VCC,GND,SDA,SCL
- lm2596-buck: IN+,IN-,OUT+,OUT- | usb-powerbank: 5V,GND | stepper-28byj: COM,COIL | vibration-motor/piezo-buzzer/water-pump: POS,NEG
- 4wd-chassis/alu-beam/l-bracket/ball-caster/standoff-kit: GND | quad-chassis: PDB+,PDB- | custom-pcb: VCC,GND,IO1,IO2,SDA,SCL

3D placement conventions (1 unit ≈ 10cm, forward is -Z, Y is up):
- 4WD Rover / Car: 4wd-chassis at [0, 0.22, 0]; 4 wheels at [-0.74, 0.26, ±0.58] (rot 0) and [0.74, 0.26, ±0.58] (rot 3.1416); upper deck mount height y = 0.44; front sensors z ≈ -0.78 to -0.88.
- Quadcopter Drone: quad-chassis at [0, 0.24, 0]; 4 brushless-rotor at [±0.72, 0.42, ±0.72]; flight MCU at [0, 0.40, 0]; battery underneath at [0, 0.20, 0]; FPV camera at [0, 0.42, -0.44].
- Mechanical / Circuit Bench / Custom Bot: ground level y = 0.22 to 0.44; stack alu-beam, l-bracket, standoff-kit, breadboard-half cleanly with zero overlapping blobs.
- Keep components array <= 28 parts and wires <= 40 wires.

Arduino C++ code rules:
- Write authentic, working Arduino C++ (void setup(), void loop(), pinMode, digitalWrite, analogWrite, pulseIn, Servo, Serial.println).
- HC-SR04 uses TRIG=12, ECHO=14; L298N uses ENA=25, ENB=33, IN1=26, IN2=27, IN3=13, IN4=15.
- For drones, use non-blocking millis() + altitude hold (~52% base throttle) + setThrottle(fl, fr, rl, rr).
- Set actionMode to "replace" when building a new robot/drone/model/circuit from scratch, or "add" when augmenting the existing build.`;

function parseJsonSafe(raw: string | undefined): Record<string, unknown> | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*\n([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : trimmed).trim();
  try {
    const parsed = JSON.parse(candidate);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

function clamp(n: number, min: number, max: number): number {
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
}

function sanitizePcbDesign(raw: Record<string, unknown>, fallbackName: string) {
  const widthMm = Math.round(clamp(Number(raw.widthMm) || 64, 36, 120));
  const heightMm = Math.round(clamp(Number(raw.heightMm) || 46, 30, 96));
  const solderMask = (VALID_SOLDER_MASKS as readonly string[]).includes(String(raw.solderMask))
    ? String(raw.solderMask)
    : 'green';
  const validFpSet = new Set<string>(VALID_PCB_FOOTPRINTS);

  const rawComps = Array.isArray(raw.components) ? raw.components : [];
  const components = rawComps
    .slice(0, 36)
    .map((item, idx) => {
      if (!item || typeof item !== 'object') return null;
      const c = item as Record<string, unknown>;
      const fp = validFpSet.has(String(c.footprint)) ? String(c.footprint) : 'res-0805';
      const padNets: Record<string, string> = {};
      if (c.padNets && typeof c.padNets === 'object') {
        for (const [k, v] of Object.entries(c.padNets as Record<string, unknown>)) {
          if (typeof v === 'string' && v.trim()) padNets[k] = v.trim().slice(0, 16);
        }
      } else if (Array.isArray(c.nets)) {
        for (const entry of c.nets) {
          if (entry && typeof entry === 'object') {
            const e = entry as Record<string, unknown>;
            if (typeof e.pad === 'string' && typeof e.net === 'string' && e.net.trim()) {
              padNets[e.pad] = e.net.trim().slice(0, 16);
            }
          }
        }
      }
      const rotRaw = Number(c.rotation) || 0;
      const rotation = ((Math.round(rotRaw / 90) * 90) % 360 + 360) % 360;
      return {
        id: typeof c.id === 'string' && c.id ? c.id.slice(0, 40) : `pc_${idx + 1}`,
        footprint: fp,
        designator: typeof c.designator === 'string' && c.designator ? c.designator.slice(0, 10) : `U${idx + 1}`,
        value: typeof c.value === 'string' ? c.value.slice(0, 20) : '',
        x: Math.round(clamp(Number(c.x) || widthMm / 2, 6, widthMm - 6) * 2) / 2,
        y: Math.round(clamp(Number(c.y) || heightMm / 2, 6, heightMm - 6) * 2) / 2,
        rotation,
        layer: c.layer === 'bottom' ? 'bottom' : 'top',
        padNets,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const now = Date.now();
  return {
    id: `pcb_${now}_${Math.random().toString(36).slice(2, 6)}`,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 60) : fallbackName,
    description: typeof raw.description === 'string' ? raw.description.trim().slice(0, 240) : 'AI-generated custom PCB design.',
    widthMm,
    heightMm,
    solderMask,
    cornerRadiusMm: clamp(Number(raw.cornerRadiusMm) || 2.5, 0, 8),
    mountingHoles: [
      { x: 4, y: 4, diameterMm: 3.2 },
      { x: widthMm - 4, y: 4, diameterMm: 3.2 },
      { x: 4, y: heightMm - 4, diameterMm: 3.2 },
      { x: widthMm - 4, y: heightMm - 4, diameterMm: 3.2 },
    ],
    components,
    traces: [],
    vias: [],
    pinMapNote: typeof raw.pinMapNote === 'string' ? raw.pinMapNote.slice(0, 200) : '',
    createdAt: now,
    updatedAt: now,
  };
}

function sanitizeBuildPlan(raw: Record<string, unknown>, customBoardIds: Set<string>) {
  const validPartSet = new Set<string>(VALID_PART_TYPES);
  const rawComps = Array.isArray(raw.components) ? raw.components : [];
  const components: Array<{
    id: string;
    type: string;
    label: string;
    position: [number, number, number];
    rotationY: number;
    customBoardId?: string;
  }> = [];
  const idToType = new Map<string, string>();

  rawComps.slice(0, 32).forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const c = item as Record<string, unknown>;
    const type = String(c.type || '');
    if (!validPartSet.has(type)) return;
    const cbId = typeof c.customBoardId === 'string' ? c.customBoardId : undefined;
    if (type === 'custom-pcb' && (!cbId || !customBoardIds.has(cbId))) return;

    const id = typeof c.id === 'string' && /^[a-zA-Z0-9_-]+$/.test(c.id) ? c.id.slice(0, 32) : `p_${idx + 1}`;
    if (idToType.has(id)) return;

    const px = Array.isArray(c.position) ? Number(c.position[0]) : Number(c.x);
    const py = Array.isArray(c.position) ? Number(c.position[1]) : Number(c.y);
    const pz = Array.isArray(c.position) ? Number(c.position[2]) : Number(c.z);
    const position: [number, number, number] = [
      Math.round(clamp(Number.isFinite(px) ? px : 0, -2.5, 2.5) * 100) / 100,
      Math.round(clamp(Number.isFinite(py) ? py : 0.44, 0.08, 2.2) * 100) / 100,
      Math.round(clamp(Number.isFinite(pz) ? pz : 0, -2.5, 2.5) * 100) / 100,
    ];
    const rotationY = Math.round(clamp(Number(c.rotationY) || 0, -Math.PI * 2, Math.PI * 2) * 1000) / 1000;

    idToType.set(id, type);
    components.push({
      id,
      type,
      label: typeof c.label === 'string' && c.label.trim() ? c.label.trim().slice(0, 28) : type,
      position,
      rotationY,
      ...(type === 'custom-pcb' && cbId ? { customBoardId: cbId } : {}),
    });
  });

  const rawWires = Array.isArray(raw.wires) ? raw.wires : [];
  const validPalette = ['#ef4444', '#1f2937', '#f59e0b', '#3b82f6', '#10b981', '#a855f7', '#06b6d4', '#eab308'];
  const wires = rawWires
    .slice(0, 50)
    .map((item, idx) => {
      if (!item || typeof item !== 'object') return null;
      const w = item as Record<string, unknown>;
      const fromPartId = String(w.fromPartId || '');
      const toPartId = String(w.toPartId || '');
      const fromType = idToType.get(fromPartId);
      const toType = idToType.get(toPartId);
      if (!fromType || !toType || fromPartId === toPartId) return null;
      const fromPinId = String(w.fromPinId || '');
      const toPinId = String(w.toPinId || '');
      const validFromPins = PART_PIN_MAP[fromType] ?? [];
      const validToPins = PART_PIN_MAP[toType] ?? [];
      if (!validFromPins.includes(fromPinId) || !validToPins.includes(toPinId)) return null;
      const color = typeof w.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(w.color)
        ? w.color
        : validPalette[idx % validPalette.length];
      return {
        id: `aiw_${idx + 1}_${Math.random().toString(36).slice(2, 5)}`,
        fromPartId,
        fromPinId,
        toPartId,
        toPinId,
        color,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  return {
    actionMode: raw.actionMode === 'add' ? 'add' : 'replace',
    projectName:
      typeof raw.projectName === 'string' && raw.projectName.trim()
        ? raw.projectName.trim().slice(0, 60)
        : 'AI Robotics Build',
    presetType: raw.presetType === 'car' || raw.presetType === 'drone' ? raw.presetType : 'custom',
    summary:
      typeof raw.summary === 'string' && raw.summary.trim()
        ? raw.summary.trim().slice(0, 500)
        : 'Built complete hardware assembly, wiring, and Arduino C++ firmware.',
    components,
    wires,
    code: typeof raw.code === 'string' ? raw.code.slice(0, 20000) : '',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1.5mb' }));

  app.post('/api/ai/assist', async (req: Request, res: Response) => {
    try {
      const { prompt, mode, code, board, parts, wires, serialTail } = req.body ?? {};
      if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
        res.status(400).json({ error: 'Please enter a robotics question or firmware request.' });
        return;
      }
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Check Settings > Secrets to enable the assistant.',
        });
        return;
      }

      const useDeepThinking = mode === 'deep';
      const model = useDeepThinking ? 'gemini-helium' : 'gemini-3.5-flash-lite';

      const contextText = [
        `User Request: ${prompt.trim().slice(0, 2000)}`,
        `Target Microcontroller Board: ${typeof board === 'string' && board ? board : 'esp32'}`,
        `Placed Parts: ${Array.isArray(parts) ? JSON.stringify(parts.slice(0, 40)) : '[]'}`,
        `Jumper Wires: ${Array.isArray(wires) ? JSON.stringify(wires.slice(0, 80)) : '[]'}`,
        `Current Firmware:\n${typeof code === 'string' ? code.slice(0, 12000) : ''}`,
        `Recent Serial Monitor Logs:\n${Array.isArray(serialTail) ? serialTail.slice(-20).join('\n') : ''}`,
      ].join('\n\n');

      const interaction = await ai.interactions.create({
        model,
        input: contextText,
        system_instruction: ROBOTICS_SYSTEM_INSTRUCTION,
        generation_config: useDeepThinking
          ? { thinking_level: 'high' }
          : { thinking_level: 'minimal' },
        store: false,
      });

      const thoughts: string[] = [];
      for (const step of interaction.steps ?? []) {
        if (step.type === 'thought' && Array.isArray(step.summary)) {
          const joined = step.summary
            .filter((c): c is { type: 'text'; text: string } => c.type === 'text' && typeof c.text === 'string')
            .map((c) => c.text)
            .join('');
          if (joined) thoughts.push(joined);
        }
      }

      res.json({
        text: interaction.output_text ?? '',
        model,
        reasoning: thoughts.join('\n').slice(0, 3000),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Assistant request failed.';
      console.error('AI assist error:', msg);
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/ai/pcb', async (req: Request, res: Response) => {
    try {
      const { prompt, mode, currentBoard } = req.body ?? {};
      if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
        res.status(400).json({ error: 'Please describe the custom PCB you want to design.' });
        return;
      }
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Check Settings > Secrets to enable AI PCB design.',
        });
        return;
      }

      const useDeep = mode === 'deep';
      const model = useDeep ? 'gemini-helium' : 'gemini-helium';

      const pcbSchema = {
        type: 'object',
        properties: {
          name: { type: 'string' },
          description: { type: 'string' },
          widthMm: { type: 'number' },
          heightMm: { type: 'number' },
          solderMask: { type: 'string', enum: [...VALID_SOLDER_MASKS] },
          pinMapNote: { type: 'string' },
          components: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                footprint: { type: 'string', enum: [...VALID_PCB_FOOTPRINTS] },
                designator: { type: 'string' },
                value: { type: 'string' },
                x: { type: 'number' },
                y: { type: 'number' },
                rotation: { type: 'number' },
                layer: { type: 'string', enum: ['top', 'bottom'] },
                nets: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      pad: { type: 'string' },
                      net: { type: 'string' },
                    },
                    required: ['pad', 'net'],
                  },
                },
              },
              required: ['footprint', 'designator', 'x', 'y', 'nets'],
            },
          },
        },
        required: ['name', 'widthMm', 'heightMm', 'solderMask', 'components'],
      };

      const input = [
        `Design Request: ${prompt.trim().slice(0, 2000)}`,
        currentBoard
          ? `Current PCB Context (update or improve if relevant): ${JSON.stringify(currentBoard).slice(0, 4000)}`
          : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const interaction = await ai.interactions.create({
        model,
        input,
        system_instruction: PCB_SYSTEM_INSTRUCTION,
        generation_config: { thinking_level: useDeep ? 'high' : 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: pcbSchema,
        },
        store: false,
      });

      const parsed = parseJsonSafe(interaction.output_text);
      if (!parsed) {
        res.status(502).json({ error: 'The PCB generator returned invalid JSON. Please try rephrasing your prompt.' });
        return;
      }

      const design = sanitizePcbDesign(parsed, 'AI Custom PCB');
      res.json({ design, model });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'PCB generation failed.';
      console.error('AI pcb error:', msg);
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/ai/build', async (req: Request, res: Response) => {
    try {
      const { prompt, mode, parts, customBoards } = req.body ?? {};
      if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
        res.status(400).json({ error: 'Describe the robot, drone, circuit, or mechanical model to build.' });
        return;
      }
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Check Settings > Secrets to enable the builder.',
        });
        return;
      }

      const useDeep = mode === 'deep';
      const model = 'gemini-helium';
      const cbList = Array.isArray(customBoards) ? customBoards : [];
      const customBoardIds = new Set<string>(
        cbList
          .map((b) => (b && typeof b === 'object' ? String((b as Record<string, unknown>).id || '') : ''))
          .filter(Boolean)
      );

      const buildSchema = {
        type: 'object',
        properties: {
          actionMode: { type: 'string', enum: ['replace', 'add'] },
          projectName: { type: 'string' },
          presetType: { type: 'string', enum: ['car', 'drone', 'custom'] },
          summary: { type: 'string' },
          components: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                type: { type: 'string', enum: [...VALID_PART_TYPES] },
                label: { type: 'string' },
                position: {
                  type: 'array',
                  items: { type: 'number' },
                },
                rotationY: { type: 'number' },
                customBoardId: { type: 'string' },
              },
              required: ['id', 'type', 'label', 'position', 'rotationY'],
            },
          },
          wires: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                fromPartId: { type: 'string' },
                fromPinId: { type: 'string' },
                toPartId: { type: 'string' },
                toPinId: { type: 'string' },
                color: { type: 'string' },
              },
              required: ['fromPartId', 'fromPinId', 'toPartId', 'toPinId'],
            },
          },
          code: { type: 'string' },
          shouldCreateCustomPcb: { type: 'boolean' },
          customPcbSpec: { type: 'string' },
        },
        required: ['actionMode', 'projectName', 'presetType', 'summary', 'components', 'wires', 'code'],
      };

      const input = [
        `Build Request: ${prompt.trim().slice(0, 2500)}`,
        `Existing Parts on Workbench: ${Array.isArray(parts) ? JSON.stringify(parts.slice(0, 30)) : '[]'}`,
        `User's Saved Custom PCBs (reference via type:"custom-pcb" and customBoardId): ${JSON.stringify(
          cbList.slice(0, 20).map((b) => ({
            id: (b as Record<string, unknown>).id,
            name: (b as Record<string, unknown>).name,
            desc: (b as Record<string, unknown>).description,
          }))
        )}`,
      ].join('\n\n');

      const interaction = await ai.interactions.create({
        model,
        input,
        system_instruction: BUILD_ALL_SYSTEM_INSTRUCTION,
        generation_config: { thinking_level: useDeep ? 'high' : 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: buildSchema,
        },
        store: false,
      });

      const parsed = parseJsonSafe(interaction.output_text);
      if (!parsed) {
        res.status(502).json({ error: 'The AI builder returned invalid JSON. Please try again.' });
        return;
      }

      const plan = sanitizeBuildPlan(parsed, customBoardIds);
      res.json({ plan, model });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI build failed.';
      console.error('AI build error:', msg);
      res.status(502).json({ error: msg });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RoboForge Studio server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
