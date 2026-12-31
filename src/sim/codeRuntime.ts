import { normalizePinKey, transpileArduinoToJS } from './arduinoTranspiler';
import type { WireConnection } from '../types/robotics';

export interface RoboticsAPI {
  setMotorSpeed: (left: number, right: number) => void;
  setServoAngle: (deg: number) => void;
  setThrottle: (fl: number, fr: number, rl: number, rr: number) => void;
  readUltrasonic: () => number;
  readAltitude: () => number;
  readPitch: () => number;
  readRoll: () => number;
  readYaw: () => number;
  readSpeed: () => number;
  readTime: () => number;
  print: (...args: unknown[]) => void;
}

export interface PinBridgeSnapshot {
  pinValues: Record<string, number>;
  lastDelayMs: number;
}

export interface CommBusAPI {
  send: (channel: string, payload: unknown) => void;
  read: (channel: string) => string;
  available?: (channel: string) => number;
}

export interface CompiledRobotProgram {
  setup: () => void;
  loop: (dt: number) => void;
  error: string | null;
  warnings: string[];
  detectedLanguage: 'arduino-cpp' | 'hybrid-js';
  getPinSnapshot: () => PinBridgeSnapshot;
  consumeDelaySec: () => number;
}

/**
 * Resolves logical Arduino pin writes into 3D physics motor/servo/rotor states
 * by combining:
 *  1. Actual 3D jumper wires in the user's build (MCU -> L298N / Rotor / Servo / HC-SR04)
 *  2. Standard RoboCar / Quadcopter default pin conventions when pins aren't explicitly wired
 */
function applyArduinoPinsToHardware(
  pins: Map<string, number>,
  api: RoboticsAPI,
  wires: WireConnection[],
  mcuPartId: string | null,
  robotKind: 'car' | 'drone'
) {
  const getVal = (key: string): number | undefined => pins.get(normalizePinKey(key));
  const readAny = (keys: string[]): number | undefined => {
    for (const k of keys) {
      const v = getVal(k);
      if (v !== undefined) return v;
    }
    return undefined;
  };

  if (robotKind === 'car') {
    // Left channel: IN1/IN2 + optional ENA PWM (ESP32 25/26/27, Arduino Uno/Nano 5/8/7)
    // Right channel: IN3/IN4 + optional ENB PWM (ESP32 33/13/15, Arduino Uno/Nano 6/9/11)
    // NOTE: Pins 12 and 14 are reserved by default for HC-SR04 TRIG/ECHO in presets.
    const ena = readAny(['ENA', '25', '5']);
    const enb = readAny(['ENB', '33', '6']);
    const in1 = readAny(['IN1', '26', '8', '4']);
    const in2 = readAny(['IN2', '27', '7', '3']);
    const in3 = readAny(['IN3', '13', '9', '10']);
    const in4 = readAny(['IN4', '15', '11', '2']);

    const hasCarPins =
      in1 !== undefined || in2 !== undefined || in3 !== undefined || in4 !== undefined ||
      ena !== undefined || enb !== undefined;

    if (hasCarPins) {
      // Scale PWM (0..255) to 0..100
      const pwmToPct = (v: number | undefined, fallback: number) => {
        if (v === undefined) return fallback;
        if (v <= 1) return v > 0 ? 85 : 0;
        return Math.max(0, Math.min(100, (v / 255) * 100));
      };
      const leftMag = pwmToPct(ena, 82);
      const rightMag = pwmToPct(enb, 82);

      const dirFromPair = (a: number | undefined, b: number | undefined) => {
        const av = a ?? 0;
        const bv = b ?? 0;
        if (av > 0 && bv === 0) return 1;
        if (bv > 0 && av === 0) return -1;
        return 0;
      };

      const lDir = dirFromPair(in1, in2);
      const rDir = dirFromPair(in3, in4);

      if (lDir !== 0 || rDir !== 0) {
        api.setMotorSpeed(lDir * leftMag, rDir * rightMag);
      } else if (ena !== undefined || enb !== undefined) {
        // Direct PWM differential drive when only ENA/ENB or left/right analogWrite pins are used
        const hasSignedFwd = (ena ?? 0) === 0 && (enb ?? 0) === 0;
        if (hasSignedFwd) api.setMotorSpeed(0, 0);
        else api.setMotorSpeed(pwmToPct(ena, 0), pwmToPct(enb, 0));
      } else {
        api.setMotorSpeed(0, 0);
      }
    }

    // Check explicit jumper wire from MCU to L298N IN1/IN2 for minimal wiring builds
    if (mcuPartId && !hasCarPins) {
      const mcuToDriver = wires.filter(
        (w) => w.fromPartId === mcuPartId || w.toPartId === mcuPartId
      );
      let wLeft = 0;
      let wRight = 0;
      for (const w of mcuToDriver) {
        const isFrom = w.fromPartId === mcuPartId;
        const mcuPin = normalizePinKey(isFrom ? w.fromPinId : w.toPinId);
        const otherPin = (isFrom ? w.toPinId : w.fromPinId).toUpperCase();
        const val = pins.get(mcuPin);
        if (val === undefined) continue;
        const pct = val <= 1 ? val * 80 : Math.min(100, (val / 255) * 100);
        if (otherPin === 'IN1') wLeft = pct;
        if (otherPin === 'IN2') wRight = pct;
      }
      if (wLeft > 0 || wRight > 0) {
        api.setMotorSpeed(wLeft, wRight);
      }
    }
  } else {
    // Quadcopter 4-rotor PWM mapping (analogWrite / ledcWrite 0..255 -> 0..100% throttle)
    const fl = readAny(['FL', '3', '12', 'PA0', 'GP2']);
    const fr = readAny(['FR', '5', '14', 'PA1', 'GP3']);
    const rl = readAny(['RL', '6', '26', 'PA2', 'GP4']);
    const rr = readAny(['RR', '9', '27', 'PA3', 'GP5']);

    if (fl !== undefined || fr !== undefined || rl !== undefined || rr !== undefined) {
      const toPct = (v: number | undefined) => {
        if (v === undefined) return 0;
        if (v > 100 || v > 1) return Math.max(0, Math.min(100, (v / 255) * 100));
        return v > 0 ? 52 : 0;
      };
      api.setThrottle(toPct(fl), toPct(fr), toPct(rl), toPct(rr));
    }
  }
}

export function compileRobotCode(
  source: string,
  api: RoboticsAPI,
  options?: {
    wires?: WireConnection[];
    mcuPartId?: string | null;
    robotKind?: 'car' | 'drone';
    commBus?: CommBusAPI;
    boardLabel?: string;
  }
): CompiledRobotProgram {
  const { jsCode, detectedLanguage, warnings } = transpileArduinoToJS(source);
  const pinValues = new Map<string, number>();
  const pinModes = new Map<string, string>();
  let pendingDelaySec = 0;
  let lastDelayMs = 0;
  let pinDirty = false;
  let lastTrigHigh = false;

  const wires = options?.wires ?? [];
  const mcuPartId = options?.mcuPartId ?? null;
  const robotKind = options?.robotKind ?? 'car';
  const commBus = options?.commBus;
  const boardName = options?.boardLabel ?? mcuPartId ?? 'MCU';

  const arduinoEnv = {
    HIGH: 1,
    LOW: 0,
    INPUT: 'INPUT',
    OUTPUT: 'OUTPUT',
    INPUT_PULLUP: 'INPUT_PULLUP',
    LED_BUILTIN: 2,
    PI: Math.PI,
    TWO_PI: Math.PI * 2,
    HALF_PI: Math.PI / 2,
    DEC: 10,
    HEX: 16,
    BIN: 2,
    pinMode: (pin: unknown, mode: string) => {
      pinModes.set(normalizePinKey(pin), String(mode));
    },
    digitalWrite: (pin: unknown, val: unknown) => {
      const k = normalizePinKey(pin);
      const num = val ? 1 : 0;
      pinValues.set(k, num);
      pinDirty = true;
      if (k === 'TRIG' || k === '5' || k === '12' || k === '18') {
        lastTrigHigh = num === 1;
      }
    },
    digitalRead: (pin: unknown) => {
      const k = normalizePinKey(pin);
      if (k === 'ECHO' && api.readUltrasonic() < 150) return 1;
      return (pinValues.get(k) ?? 0) > 0 ? 1 : 0;
    },
    analogWrite: (pin: unknown, val: unknown) => {
      const k = normalizePinKey(pin);
      const num = Math.max(0, Math.min(255, Number(val) || 0));
      pinValues.set(k, num);
      pinDirty = true;
    },
    ledcWrite: (channel: unknown, duty: unknown) => {
      const k = normalizePinKey(channel);
      const num = Math.max(0, Math.min(255, Number(duty) || 0));
      pinValues.set(k, num);
      pinDirty = true;
    },
    ledcSetup: () => {},
    ledcAttachPin: () => {},
    analogRead: (pin: unknown) => {
      const k = normalizePinKey(pin);
      if (k.startsWith('A') || k === '34' || k === '36') {
        return Math.round((api.readUltrasonic() / 400) * 1023);
      }
      return Math.round(((pinValues.get(k) ?? 0) / 255) * 1023);
    },
    pulseIn: (_pin: unknown, _state?: number, _timeout?: number) => {
      // Exact HC-SR04 echo pulse width in microseconds: distance_cm = duration * 0.034 / 2
      const distCm = api.readUltrasonic();
      void lastTrigHigh;
      return Math.round((distCm * 2) / 0.0343);
    },
    delay: (ms: number) => {
      const clamped = Math.max(0, Math.min(5000, Number(ms) || 0));
      lastDelayMs = clamped;
      // Only treat meaningful delays (>= 15ms) as non-blocking pauses; ignore tiny trigger pulses (delay(2))
      if (clamped >= 15) {
        pendingDelaySec = Math.min(2.5, pendingDelaySec + clamped / 1000);
      }
    },
    delayMicroseconds: (_us: number) => {
      // Ultrasonic trigger microsecond timing completes instantaneously in virtual physics
    },
    millis: () => Math.floor(api.readTime() * 1000),
    micros: () => Math.floor(api.readTime() * 1_000_000),
    constrain: (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)),
    map: (x: number, inMin: number, inMax: number, outMin: number, outMax: number) =>
      ((x - inMin) * (outMax - outMin)) / (inMax - inMin || 1) + outMin,
    abs: Math.abs,
    min: Math.min,
    max: Math.max,
    pow: Math.pow,
    sqrt: Math.sqrt,
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    Serial: {
      begin: (_baud?: number) => {
        api.print(`Serial started (${_baud ?? 115200} baud)`);
      },
      print: (...args: unknown[]) => api.print(...args),
      println: (...args: unknown[]) => api.print(...args),
    },
    Serial1: {
      begin: (_baud?: number) => {
        api.print(`UART1 bus ready (${_baud ?? 115200} baud)`);
      },
      print: (...args: unknown[]) => {
        commBus?.send('uart1', args.map(String).join(' '));
      },
      println: (...args: unknown[]) => {
        commBus?.send('uart1', args.map(String).join(' '));
      },
      available: () => commBus?.available?.('uart1') ?? 0,
      readString: () => commBus?.read('uart1') ?? '',
    },
    boardName,
    sendMsg: (channel: unknown, payload: unknown) => {
      commBus?.send(String(channel ?? 'default'), payload);
    },
    readMsg: (channel: unknown) => commBus?.read(String(channel ?? 'default')) ?? '',
    busSend: (channel: unknown, payload: unknown) => {
      commBus?.send(String(channel ?? 'default'), payload);
    },
    busRead: (channel: unknown) => commBus?.read(String(channel ?? 'default')) ?? '',
    espNowSend: (peer: unknown, data: unknown) => {
      commBus?.send(String(peer ?? 'broadcast'), data);
    },
    espNowRead: (peer: unknown) => commBus?.read(String(peer ?? 'broadcast')) ?? '',
    __createServo: (_name: string) => ({
      attach: (_pin: unknown) => {},
      write: (deg: number) => api.setServoAngle(deg),
      read: () => 90,
      detach: () => {},
    }),
  };

  try {
    const wrapped = `
      "use strict";
      const {
        setMotorSpeed, setServoAngle, setThrottle,
        readUltrasonic, readAltitude, readPitch, readRoll, readYaw, readSpeed, readTime, print
      } = __api;
      const {
        HIGH, LOW, INPUT, OUTPUT, INPUT_PULLUP, LED_BUILTIN, PI, TWO_PI, HALF_PI, DEC, HEX, BIN,
        pinMode, digitalWrite, digitalRead, analogWrite, analogRead, ledcWrite, ledcSetup, ledcAttachPin,
        pulseIn, delay, delayMicroseconds, millis, micros, constrain, map,
        abs, min, max, pow, sqrt, sin, cos, tan, Serial, Serial1, boardName,
        sendMsg, readMsg, busSend, busRead, espNowSend, espNowRead, __createServo
      } = __ard;
      ${jsCode}
      return {
        setup: typeof setup === "function" ? setup : function() {},
        loop: typeof loop === "function" ? loop : function() {}
      };
    `;

    const factory = new Function('__api', '__ard', wrapped) as (
      a: RoboticsAPI,
      ard: typeof arduinoEnv
    ) => { setup: () => void; loop: (dt: number) => void };

    const hooks = factory(api, arduinoEnv);

    return {
      setup: () => {
        hooks.setup();
        if (pinDirty) {
          applyArduinoPinsToHardware(pinValues, api, wires, mcuPartId, robotKind);
          pinDirty = false;
        }
      },
      loop: (dt: number) => {
        hooks.loop(dt);
        if (pinDirty) {
          applyArduinoPinsToHardware(pinValues, api, wires, mcuPartId, robotKind);
          pinDirty = false;
        }
      },
      error: null,
      warnings,
      detectedLanguage,
      getPinSnapshot: () => ({
        pinValues: Object.fromEntries(pinValues.entries()),
        lastDelayMs,
      }),
      consumeDelaySec: () => {
        const d = pendingDelaySec;
        pendingDelaySec = 0;
        return d;
      },
    };
  } catch (err) {
    return {
      setup: () => {},
      loop: () => {},
      error: err instanceof Error ? err.message : String(err),
      warnings,
      detectedLanguage,
      getPinSnapshot: () => ({ pinValues: {}, lastDelayMs: 0 }),
      consumeDelaySec: () => 0,
    };
  }
}
