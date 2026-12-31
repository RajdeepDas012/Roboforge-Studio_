import type { McuPartType, PartCategory, PartDefinition, PartType, PlacedPart, WireConnection } from '../types/robotics';

import { EXTRA_PART_DEFINITIONS } from './partDefinitionsExtra';

export const CATEGORY_LABELS: Record<PartCategory, string> = {
  microcontrollers: 'Microcontrollers',
  sensors: 'Sensors',
  actuators: 'Actuators',
  electronics: 'Electronics & Displays',
  drivers: 'Drivers & Boards',
  power: 'Power Sources',
  chassis: 'Chassis & Mechanical',
};

export const MCU_TYPES: McuPartType[] = [
  'esp32',
  'esp32-s3',
  'esp32-c3',
  'esp8266',
  'arduino-uno',
  'arduino-nano',
  'arduino-mega',
  'stm32-bluepill',
  'rpi-pico',
];

export const PART_CATALOG: PartDefinition[] = [
  // === MICROCONTROLLERS (9 BOARDS) ===
  {
    type: 'esp32',
    name: 'ESP32 DevKit V1',
    category: 'microcontrollers',
    shortSpec: 'Dual-Core 240MHz · Wi-Fi',
    description: '30-pin ESP32 microcontroller with RF shield, ceramic antenna, and 3.3V logic.',
    defaultMountHeight: 0.42,
    size: [0.34, 0.08, 0.56],
    pins: [
      { id: '3V3', label: '3V3', localPosition: [-0.15, 0.06, -0.18], kind: 'power', defaultColor: '#ef4444' },
      { id: 'GND', label: 'GND', localPosition: [-0.15, 0.06, -0.06], kind: 'ground', defaultColor: '#1f2937' },
      { id: 'G12', label: 'GPIO12', localPosition: [-0.15, 0.06, 0.06], kind: 'signal', defaultColor: '#f59e0b' },
      { id: 'G14', label: 'GPIO14', localPosition: [-0.15, 0.06, 0.18], kind: 'signal', defaultColor: '#3b82f6' },
      { id: 'G26', label: 'GPIO26', localPosition: [0.15, 0.06, -0.18], kind: 'signal', defaultColor: '#10b981' },
      { id: 'G27', label: 'GPIO27', localPosition: [0.15, 0.06, -0.06], kind: 'signal', defaultColor: '#a855f7' },
      { id: 'G32', label: 'GPIO32', localPosition: [0.15, 0.06, 0.06], kind: 'signal', defaultColor: '#06b6d4' },
      { id: 'G33', label: 'GPIO33', localPosition: [0.15, 0.06, 0.18], kind: 'signal', defaultColor: '#eab308' },
    ],
  },
  {
    type: 'esp32-s3',
    name: 'ESP32-S3 DevKitC',
    category: 'microcontrollers',
    shortSpec: 'AI Vector · Dual USB-C',
    description: 'Flagship ESP32-S3 board with dual USB-C ports, RGB status LED, and 44 pins.',
    defaultMountHeight: 0.42,
    size: [0.38, 0.09, 0.66],
    pins: [
      { id: '3V3', label: '3V3', localPosition: [-0.17, 0.06, -0.2], kind: 'power', defaultColor: '#ef4444' },
      { id: 'GND', label: 'GND', localPosition: [-0.17, 0.06, -0.06], kind: 'ground', defaultColor: '#1f2937' },
      { id: 'G12', label: 'GPIO12', localPosition: [-0.17, 0.06, 0.08], kind: 'signal', defaultColor: '#f59e0b' },
      { id: 'G14', label: 'GPIO14', localPosition: [-0.17, 0.06, 0.22], kind: 'signal', defaultColor: '#3b82f6' },
      { id: 'G26', label: 'GPIO4', localPosition: [0.17, 0.06, -0.2], kind: 'signal', defaultColor: '#10b981' },
      { id: 'G27', label: 'GPIO5', localPosition: [0.17, 0.06, -0.06], kind: 'signal', defaultColor: '#a855f7' },
      { id: 'G32', label: 'GPIO6', localPosition: [0.17, 0.06, 0.08], kind: 'signal', defaultColor: '#06b6d4' },
      { id: 'G33', label: 'GPIO7', localPosition: [0.17, 0.06, 0.22], kind: 'signal', defaultColor: '#eab308' },
    ],
  },
  {
    type: 'esp32-c3',
    name: 'ESP32-C3 SuperMini',
    category: 'microcontrollers',
    shortSpec: 'RISC-V · Compact USB-C',
    description: 'Ultra-compact single-core RISC-V microcontroller ideal for micro drones.',
    defaultMountHeight: 0.42,
    size: [0.24, 0.07, 0.34],
    pins: [
      { id: '3V3', label: '3V3', localPosition: [-0.11, 0.05, -0.08], kind: 'power', defaultColor: '#ef4444' },
      { id: 'GND', label: 'GND', localPosition: [-0.11, 0.05, 0.08], kind: 'ground', defaultColor: '#1f2937' },
      { id: 'G12', label: 'IO2', localPosition: [0.11, 0.05, -0.08], kind: 'signal', defaultColor: '#f59e0b' },
      { id: 'G14', label: 'IO3', localPosition: [0.11, 0.05, 0.08], kind: 'signal', defaultColor: '#3b82f6' },
    ],
  },
  {
    type: 'esp8266',
    name: 'ESP8266 NodeMCU',
    category: 'microcontrollers',
    shortSpec: '80MHz · ESP-12E Wi-Fi',
    description: 'Classic NodeMCU board with wide footprint, zigzag antenna, and micro-USB.',
    defaultMountHeight: 0.42,
    size: [0.38, 0.08, 0.62],
    pins: [
      { id: '3V3', label: '3V3', localPosition: [-0.17, 0.06, -0.18], kind: 'power', defaultColor: '#ef4444' },
      { id: 'GND', label: 'GND', localPosition: [-0.17, 0.06, -0.04], kind: 'ground', defaultColor: '#1f2937' },
      { id: 'G12', label: 'D5', localPosition: [0.17, 0.06, -0.18], kind: 'signal', defaultColor: '#f59e0b' },
      { id: 'G14', label: 'D6', localPosition: [0.17, 0.06, -0.04], kind: 'signal', defaultColor: '#3b82f6' },
      { id: 'G26', label: 'D7', localPosition: [0.17, 0.06, 0.1], kind: 'signal', defaultColor: '#10b981' },
      { id: 'G27', label: 'D8', localPosition: [0.17, 0.06, 0.22], kind: 'signal', defaultColor: '#a855f7' },
    ],
  },
  {
    type: 'arduino-uno',
    name: 'Arduino Uno R3',
    category: 'microcontrollers',
    shortSpec: 'ATmega328P · 5V Logic',
    description: 'Classic Uno development board with USB-B port, DC jack, and DIP microcontroller.',
    defaultMountHeight: 0.42,
    size: [0.54, 0.1, 0.7],
    pins: [
      { id: '3V3', label: '5V', localPosition: [-0.24, 0.065, -0.18], kind: 'power', defaultColor: '#ef4444' },
      { id: 'GND', label: 'GND', localPosition: [-0.24, 0.065, -0.04], kind: 'ground', defaultColor: '#1f2937' },
      { id: 'G12', label: 'D5 PWM', localPosition: [0.24, 0.065, -0.16], kind: 'signal', defaultColor: '#f59e0b' },
      { id: 'G14', label: 'D6 PWM', localPosition: [0.24, 0.065, -0.04], kind: 'signal', defaultColor: '#3b82f6' },
      { id: 'G26', label: 'D9', localPosition: [0.24, 0.065, 0.08], kind: 'signal', defaultColor: '#10b981' },
      { id: 'G27', label: 'D10', localPosition: [0.24, 0.065, 0.2], kind: 'signal', defaultColor: '#a855f7' },
    ],
  },
  {
    type: 'arduino-nano',
    name: 'Arduino Nano V3',
    category: 'microcontrollers',
    shortSpec: 'ATmega328P · Mini-USB',
    description: 'Breadboard-friendly slim Arduino board with Mini-USB port and 22 I/O pins.',
    defaultMountHeight: 0.42,
    size: [0.24, 0.08, 0.56],
    pins: [
      { id: '3V3', label: '5V', localPosition: [-0.11, 0.06, -0.18], kind: 'power', defaultColor: '#ef4444' },
      { id: 'GND', label: 'GND', localPosition: [-0.11, 0.06, -0.04], kind: 'ground', defaultColor: '#1f2937' },
      { id: 'G12', label: 'D5', localPosition: [0.11, 0.06, -0.18], kind: 'signal', defaultColor: '#f59e0b' },
      { id: 'G14', label: 'D6', localPosition: [0.11, 0.06, -0.04], kind: 'signal', defaultColor: '#3b82f6' },
      { id: 'G26', label: 'D9', localPosition: [0.11, 0.06, 0.1], kind: 'signal', defaultColor: '#10b981' },
      { id: 'G27', label: 'D10', localPosition: [0.11, 0.06, 0.22], kind: 'signal', defaultColor: '#a855f7' },
    ],
  },
  {
    type: 'arduino-mega',
    name: 'Arduino Mega 2560',
    category: 'microcontrollers',
    shortSpec: '54 Digital · 16 Analog',
    description: 'Extended Arduino board with ATmega2560 chip for multi-motor robotics rigs.',
    defaultMountHeight: 0.42,
    size: [0.56, 0.11, 0.96],
    pins: [
      { id: '3V3', label: '5V', localPosition: [-0.25, 0.065, -0.26], kind: 'power', defaultColor: '#ef4444' },
      { id: 'GND', label: 'GND', localPosition: [-0.25, 0.065, -0.1], kind: 'ground', defaultColor: '#1f2937' },
      { id: 'G12', label: 'D5 PWM', localPosition: [0.25, 0.065, -0.24], kind: 'signal', defaultColor: '#f59e0b' },
      { id: 'G14', label: 'D6 PWM', localPosition: [0.25, 0.065, -0.08], kind: 'signal', defaultColor: '#3b82f6' },
      { id: 'G26', label: 'D9 PWM', localPosition: [0.25, 0.065, 0.08], kind: 'signal', defaultColor: '#10b981' },
      { id: 'G27', label: 'D10', localPosition: [0.25, 0.065, 0.24], kind: 'signal', defaultColor: '#a855f7' },
      { id: 'G32', label: 'D22', localPosition: [-0.1, 0.065, 0.43], kind: 'signal', defaultColor: '#06b6d4' },
      { id: 'G33', label: 'D23', localPosition: [0.1, 0.065, 0.43], kind: 'signal', defaultColor: '#eab308' },
    ],
  },
  {
    type: 'stm32-bluepill',
    name: 'STM32F103 Blue Pill',
    category: 'microcontrollers',
    shortSpec: 'ARM Cortex-M3 · 72MHz',
    description: 'Cobalt-blue STM32 board with yellow boot jumpers and 4-pin SWD debug header.',
    defaultMountHeight: 0.42,
    size: [0.28, 0.09, 0.6],
    pins: [
      { id: '3V3', label: '3V3', localPosition: [-0.12, 0.06, -0.18], kind: 'power', defaultColor: '#ef4444' },
      { id: 'GND', label: 'GND', localPosition: [-0.12, 0.06, -0.04], kind: 'ground', defaultColor: '#1f2937' },
      { id: 'G12', label: 'PA0', localPosition: [0.12, 0.06, -0.18], kind: 'signal', defaultColor: '#f59e0b' },
      { id: 'G14', label: 'PA1', localPosition: [0.12, 0.06, -0.04], kind: 'signal', defaultColor: '#3b82f6' },
      { id: 'G26', label: 'PA8', localPosition: [0.12, 0.06, 0.1], kind: 'signal', defaultColor: '#10b981' },
      { id: 'G27', label: 'PB6', localPosition: [0.12, 0.06, 0.22], kind: 'signal', defaultColor: '#a855f7' },
    ],
  },
  {
    type: 'rpi-pico',
    name: 'Raspberry Pi Pico',
    category: 'microcontrollers',
    shortSpec: 'RP2040 Dual · 133MHz',
    description: 'Matte green RP2040 microcontroller with BOOTSEL button and castellated headers.',
    defaultMountHeight: 0.42,
    size: [0.28, 0.075, 0.58],
    pins: [
      { id: '3V3', label: '3V3', localPosition: [-0.12, 0.055, -0.18], kind: 'power', defaultColor: '#ef4444' },
      { id: 'GND', label: 'GND', localPosition: [-0.12, 0.055, -0.04], kind: 'ground', defaultColor: '#1f2937' },
      { id: 'G12', label: 'GP2', localPosition: [0.12, 0.055, -0.18], kind: 'signal', defaultColor: '#f59e0b' },
      { id: 'G14', label: 'GP3', localPosition: [0.12, 0.055, -0.04], kind: 'signal', defaultColor: '#3b82f6' },
      { id: 'G26', label: 'GP14', localPosition: [0.12, 0.055, 0.1], kind: 'signal', defaultColor: '#10b981' },
      { id: 'G27', label: 'GP15', localPosition: [0.12, 0.055, 0.22], kind: 'signal', defaultColor: '#a855f7' },
    ],
  },

  // === DRIVERS & POWER ===
  {
    type: 'l298n',
    name: 'L298N Motor Driver',
    category: 'drivers',
    shortSpec: 'Dual H-Bridge · 2A/Ch',
    description: 'High-current dual H-bridge driver with extruded aluminum heatsink and screw terminals.',
    defaultMountHeight: 0.42,
    size: [0.46, 0.22, 0.46],
    pins: [
      { id: 'VCC', label: '12V', localPosition: [-0.18, 0.08, 0.18], kind: 'power', defaultColor: '#ef4444' },
      { id: 'GND', label: 'GND', localPosition: [-0.06, 0.08, 0.18], kind: 'ground', defaultColor: '#1f2937' },
      { id: 'IN1', label: 'IN1', localPosition: [0.06, 0.08, 0.18], kind: 'signal', defaultColor: '#f59e0b' },
      { id: 'IN2', label: 'IN2', localPosition: [0.18, 0.08, 0.18], kind: 'signal', defaultColor: '#3b82f6' },
      { id: 'OUTA', label: 'OUT A', localPosition: [-0.21, 0.08, -0.06], kind: 'motor', defaultColor: '#10b981' },
      { id: 'OUTB', label: 'OUT B', localPosition: [0.21, 0.08, -0.06], kind: 'motor', defaultColor: '#a855f7' },
    ],
  },
  {
    type: 'lipo-battery',
    name: 'LiPo 3S Battery',
    category: 'power',
    shortSpec: '11.1V · 2200mAh',
    description: 'Rechargeable 3-cell lithium polymer pack with XT60 connector and balance lead.',
    defaultMountHeight: 0.26,
    size: [0.36, 0.14, 0.62],
    pins: [
      { id: 'POS', label: 'B+', localPosition: [-0.08, 0.09, -0.28], kind: 'power', defaultColor: '#ef4444' },
      { id: 'NEG', label: 'B-', localPosition: [0.08, 0.09, -0.28], kind: 'ground', defaultColor: '#1f2937' },
    ],
  },

  // === ACTUATORS ===
  {
    type: 'bo-motor-wheel',
    name: 'DC BO Motor + Wheel',
    category: 'actuators',
    shortSpec: '6V · 200 RPM Gear',
    description: 'Yellow dual-shaft BO geared motor fitted with high-grip treaded rubber wheel.',
    defaultMountHeight: 0.28,
    size: [0.26, 0.52, 0.52],
    pins: [
      { id: 'M+', label: 'M+', localPosition: [0, 0.1, 0.12], kind: 'motor', defaultColor: '#ef4444' },
      { id: 'M-', label: 'M-', localPosition: [0, 0.1, -0.12], kind: 'ground', defaultColor: '#1f2937' },
    ],
  },
  {
    type: 'sg90-servo',
    name: 'SG90 Micro Servo',
    category: 'actuators',
    shortSpec: '180° · 1.8 kg·cm',
    description: 'Micro analog servo with animated nylon horn controlled via Servo.write(deg).',
    defaultMountHeight: 0.44,
    size: [0.24, 0.28, 0.34],
    pins: [
      { id: 'SIG', label: 'PWM', localPosition: [0.08, 0.05, 0.16], kind: 'signal', defaultColor: '#f59e0b' },
      { id: 'VCC', label: '5V', localPosition: [0, 0.05, 0.16], kind: 'power', defaultColor: '#ef4444' },
      { id: 'GND', label: 'GND', localPosition: [-0.08, 0.05, 0.16], kind: 'ground', defaultColor: '#1f2937' },
    ],
  },
  {
    type: 'brushless-rotor',
    name: 'Brushless Rotor + Prop',
    category: 'actuators',
    shortSpec: '2300KV · 5" Blade',
    description: 'Outrunner brushless motor with copper stator ring and dual swept aero blades.',
    defaultMountHeight: 0.38,
    size: [0.95, 0.26, 0.95],
    pins: [
      { id: 'PWM', label: 'ESC', localPosition: [0, 0.02, 0.12], kind: 'signal', defaultColor: '#eab308' },
      { id: 'VCC', label: 'V+', localPosition: [-0.08, 0.02, 0.12], kind: 'power', defaultColor: '#ef4444' },
      { id: 'GND', label: 'GND', localPosition: [0.08, 0.02, 0.12], kind: 'ground', defaultColor: '#1f2937' },
    ],
  },

  // === SENSORS ===
  {
    type: 'hc-sr04',
    name: 'HC-SR04 Ultrasonic',
    category: 'sensors',
    shortSpec: '2–400 cm · Raycast',
    description: 'Dual-transducer ultrasonic rangefinder feeding pulseIn() in Play Mode.',
    defaultMountHeight: 0.56,
    size: [0.46, 0.22, 0.16],
    pins: [
      { id: 'VCC', label: 'VCC', localPosition: [-0.12, -0.02, 0.06], kind: 'power', defaultColor: '#ef4444' },
      { id: 'TRIG', label: 'TRIG', localPosition: [-0.04, -0.02, 0.06], kind: 'signal', defaultColor: '#3b82f6' },
      { id: 'ECHO', label: 'ECHO', localPosition: [0.04, -0.02, 0.06], kind: 'signal', defaultColor: '#10b981' },
      { id: 'GND', label: 'GND', localPosition: [0.12, -0.02, 0.06], kind: 'ground', defaultColor: '#1f2937' },
    ],
  },
  {
    type: 'camera-module',
    name: 'OV2640 Camera Module',
    category: 'sensors',
    shortSpec: '2MP · Optical Glass',
    description: 'Compact vision module with anodized barrel lens and ribbon flex cable.',
    defaultMountHeight: 0.58,
    size: [0.28, 0.26, 0.24],
    pins: [
      { id: 'VCC', label: '3V3', localPosition: [-0.08, 0.02, 0.11], kind: 'power', defaultColor: '#ef4444' },
      { id: 'SDA', label: 'SDA', localPosition: [0, 0.02, 0.11], kind: 'signal', defaultColor: '#06b6d4' },
      { id: 'GND', label: 'GND', localPosition: [0.08, 0.02, 0.11], kind: 'ground', defaultColor: '#1f2937' },
    ],
  },

  // === CHASSIS ===
  {
    type: '4wd-chassis',
    name: '4WD Car Frame',
    category: 'chassis',
    shortSpec: 'Double-Deck · Aluminum',
    description: 'Beveled double-deck rover chassis with brass hex standoffs and front bumper.',
    defaultMountHeight: 0.22,
    size: [1.32, 0.22, 1.9],
    pins: [
      { id: 'GND', label: 'CHASSIS', localPosition: [0, 0.2, 0], kind: 'ground', defaultColor: '#1f2937' },
    ],
  },
  {
    type: 'quad-chassis',
    name: 'Quadcopter X-Frame',
    category: 'chassis',
    shortSpec: 'Carbon Twill · 250mm',
    description: 'Woven carbon-fiber X-frame with landing skids and amber forward orientation bar.',
    defaultMountHeight: 0.26,
    size: [1.9, 0.34, 1.9],
    pins: [
      { id: 'PDB+', label: 'PDB+', localPosition: [-0.14, 0.18, 0], kind: 'power', defaultColor: '#ef4444' },
      { id: 'PDB-', label: 'PDB-', localPosition: [0.14, 0.18, 0], kind: 'ground', defaultColor: '#1f2937' },
    ],
  },
  ...EXTRA_PART_DEFINITIONS,
];

export function isMcuType(type: PartType): type is McuPartType {
  return (MCU_TYPES as string[]).includes(type);
}

export function getPartDef(type: PartType): PartDefinition {
  const def = PART_CATALOG.find((p) => p.type === type);
  if (!def) throw new Error(`Unknown part type: ${type}`);
  return def;
}

export const CAR_PRESET_CODE = `// 4WD Obstacle-Avoiding RoboCar (Standard Arduino C++)
#include <Servo.h>

#define TRIG_PIN 12
#define ECHO_PIN 14
#define ENA_PIN  25
#define ENB_PIN  33
#define IN1_PIN  26
#define IN2_PIN  27
#define IN3_PIN  13
#define IN4_PIN  15
#define SERVO_PIN 32

Servo scanServo;
float turnTimer = 0.0;
int turnDir = 1;
unsigned long lastLogMs = 0;

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(IN1_PIN, OUTPUT);
  pinMode(IN2_PIN, OUTPUT);
  pinMode(IN3_PIN, OUTPUT);
  pinMode(IN4_PIN, OUTPUT);
  scanServo.attach(SERVO_PIN);
  scanServo.write(90);
  Serial.println("4WD RoboCar online — HC-SR04 + L298N ready.");
}

long measureDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long duration = pulseIn(ECHO_PIN, HIGH);
  return duration * 0.0343 / 2;
}

void loop() {
  long distCm = measureDistanceCm();
  unsigned long nowMs = millis();

  // Continuous front servo sweep
  scanServo.write(90 + sin(nowMs * 0.0024) * 28);

  if (turnTimer > 0) {
    turnTimer -= 0.016;
    digitalWrite(IN1_PIN, turnDir > 0 ? HIGH : LOW);
    digitalWrite(IN2_PIN, turnDir > 0 ? LOW : HIGH);
    digitalWrite(IN3_PIN, turnDir > 0 ? LOW : HIGH);
    digitalWrite(IN4_PIN, turnDir > 0 ? HIGH : LOW);
    analogWrite(ENA_PIN, 185);
    analogWrite(ENB_PIN, 185);
    return;
  }

  if (distCm < 140) {
    turnDir = sin(nowMs * 0.0031) >= 0 ? 1 : -1;
    turnTimer = 0.58;
    digitalWrite(IN1_PIN, LOW);
    digitalWrite(IN2_PIN, HIGH);
    digitalWrite(IN3_PIN, LOW);
    digitalWrite(IN4_PIN, HIGH);
    analogWrite(ENA_PIN, 165);
    analogWrite(ENB_PIN, 165);
    Serial.println("Obstacle at " + distCm + " cm — turning " + (turnDir > 0 ? "RIGHT" : "LEFT"));
    return;
  }

  // Forward drive via L298N H-bridge pins
  int pwm = distCm < 240 ? 150 : 218;
  digitalWrite(IN1_PIN, HIGH);
  digitalWrite(IN2_PIN, LOW);
  digitalWrite(IN3_PIN, HIGH);
  digitalWrite(IN4_PIN, LOW);
  analogWrite(ENA_PIN, pwm);
  analogWrite(ENB_PIN, pwm);

  if (nowMs - lastLogMs > 1200) {
    lastLogMs = nowMs;
    Serial.println("Clear | dist=" + distCm + " cm | PWM=" + pwm);
  }
}
`;

export const DRONE_PRESET_CODE = `// Quadcopter Altitude-Stabilized Hover (Arduino C++ + Hybrid API)
#define TRIG_PIN 12
#define ECHO_PIN 14

float targetAlt = 3.2;
unsigned long lastLogMs = 0;

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  Serial.println("Quadcopter armed. Target hover: " + targetAlt.toFixed(1) + " m");
}

void loop() {
  float alt = readAltitude();
  float pitch = readPitch();
  float roll = readRoll();
  long distCm = pulseIn(ECHO_PIN, HIGH) * 0.0343 / 2;
  unsigned long nowMs = millis();

  // PD altitude stabilization loop
  float altErr = targetAlt - alt;
  float baseThrottle = 52.0 + altErr * 14.0;

  float pitchCmd = 0.0;
  float rollCmd = 0.0;
  if (alt > 1.4) {
    pitchCmd = sin(nowMs * 0.00065) * 4.2;
    rollCmd = cos(nowMs * 0.00045) * 3.5;
    if (distCm < 180) {
      pitchCmd = -6.5;
    }
  }

  float pCorr = (pitchCmd - pitch) * 0.65;
  float rCorr = (rollCmd - roll) * 0.65;

  setThrottle(
    baseThrottle - pCorr + rCorr,
    baseThrottle - pCorr - rCorr,
    baseThrottle + pCorr + rCorr,
    baseThrottle + pCorr - rCorr
  );

  if (nowMs - lastLogMs > 1400) {
    lastLogMs = nowMs;
    Serial.println("ALT " + alt.toFixed(2) + "m | P " + pitch.toFixed(1) + "° R " + roll.toFixed(1) + "°");
  }
}
`;

export const BLANK_PRESET_CODE = `// Custom Arduino C++ Sketch
#define TRIG_PIN 12
#define ECHO_PIN 14

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  Serial.println("Workbench ready.");
}

void loop() {
  long dist = pulseIn(ECHO_PIN, HIGH) * 0.0343 / 2;
  if (dist < 120) {
    analogWrite(5, 0);
    analogWrite(6, 180);
  } else {
    analogWrite(5, 190);
    analogWrite(6, 190);
  }
}
`;

export interface RobotPresetData {
  name: string;
  presetType: 'car' | 'drone' | 'custom';
  components: PlacedPart[];
  wires: WireConnection[];
  code: string;
}

export function getPresetData(key: 'car' | 'drone' | 'blank'): RobotPresetData {
  if (key === 'car') {
    const components: PlacedPart[] = [
      { id: 'chassis_1', type: '4wd-chassis', label: '4WD Frame', position: [0, 0.22, 0], rotationY: 0 },
      { id: 'wheel_fl', type: 'bo-motor-wheel', label: 'Motor FL', position: [-0.74, 0.26, -0.58], rotationY: 0 },
      { id: 'wheel_fr', type: 'bo-motor-wheel', label: 'Motor FR', position: [0.74, 0.26, -0.58], rotationY: Math.PI },
      { id: 'wheel_rl', type: 'bo-motor-wheel', label: 'Motor RL', position: [-0.74, 0.26, 0.58], rotationY: 0 },
      { id: 'wheel_rr', type: 'bo-motor-wheel', label: 'Motor RR', position: [0.74, 0.26, 0.58], rotationY: Math.PI },
      { id: 'batt_1', type: 'lipo-battery', label: 'LiPo 3S', position: [0, 0.25, 0.36], rotationY: 0 },
      { id: 'driver_1', type: 'l298n', label: 'L298N Driver', position: [0, 0.44, 0.38], rotationY: 0 },
      { id: 'mcu_1', type: 'esp32', label: 'ESP32 DevKit', position: [0, 0.44, -0.22], rotationY: 0 },
      { id: 'servo_1', type: 'sg90-servo', label: 'Pan Servo', position: [0, 0.44, -0.78], rotationY: 0 },
      { id: 'sonar_1', type: 'hc-sr04', label: 'HC-SR04 Front', position: [0, 0.68, -0.84], rotationY: 0 },
    ];
    const wires: WireConnection[] = [
      { id: 'w1', fromPartId: 'mcu_1', fromPinId: '3V3', toPartId: 'sonar_1', toPinId: 'VCC', color: '#ef4444' },
      { id: 'w2', fromPartId: 'mcu_1', fromPinId: 'GND', toPartId: 'sonar_1', toPinId: 'GND', color: '#1f2937' },
      { id: 'w3', fromPartId: 'mcu_1', fromPinId: 'G12', toPartId: 'sonar_1', toPinId: 'TRIG', color: '#3b82f6' },
      { id: 'w4', fromPartId: 'mcu_1', fromPinId: 'G14', toPartId: 'sonar_1', toPinId: 'ECHO', color: '#10b981' },
      { id: 'w5', fromPartId: 'mcu_1', fromPinId: 'G26', toPartId: 'driver_1', toPinId: 'IN1', color: '#f59e0b' },
      { id: 'w6', fromPartId: 'mcu_1', fromPinId: 'G27', toPartId: 'driver_1', toPinId: 'IN2', color: '#a855f7' },
      { id: 'w7', fromPartId: 'mcu_1', fromPinId: 'G32', toPartId: 'servo_1', toPinId: 'SIG', color: '#06b6d4' },
      { id: 'w8', fromPartId: 'batt_1', fromPinId: 'POS', toPartId: 'driver_1', toPinId: 'VCC', color: '#ef4444' },
      { id: 'w9', fromPartId: 'batt_1', fromPinId: 'NEG', toPartId: 'driver_1', toPinId: 'GND', color: '#1f2937' },
      { id: 'w10', fromPartId: 'driver_1', fromPinId: 'OUTA', toPartId: 'wheel_fl', toPinId: 'M+', color: '#10b981' },
      { id: 'w11', fromPartId: 'driver_1', fromPinId: 'OUTB', toPartId: 'wheel_fr', toPinId: 'M+', color: '#a855f7' },
    ];
    return {
      name: 'Obstacle-Avoiding 4WD RoboCar',
      presetType: 'car',
      components,
      wires,
      code: CAR_PRESET_CODE,
    };
  }

  if (key === 'drone') {
    const components: PlacedPart[] = [
      { id: 'qframe_1', type: 'quad-chassis', label: 'Carbon X-Frame', position: [0, 0.24, 0], rotationY: 0 },
      { id: 'rotor_fl', type: 'brushless-rotor', label: 'Rotor FL', position: [-0.72, 0.42, -0.72], rotationY: 0 },
      { id: 'rotor_fr', type: 'brushless-rotor', label: 'Rotor FR', position: [0.72, 0.42, -0.72], rotationY: 0 },
      { id: 'rotor_rl', type: 'brushless-rotor', label: 'Rotor RL', position: [-0.72, 0.42, 0.72], rotationY: 0 },
      { id: 'rotor_rr', type: 'brushless-rotor', label: 'Rotor RR', position: [0.72, 0.42, 0.72], rotationY: 0 },
      { id: 'mcu_1', type: 'esp32-s3', label: 'ESP32-S3 Flight', position: [0, 0.4, 0.02], rotationY: 0 },
      { id: 'batt_1', type: 'lipo-battery', label: 'LiPo 3S Pack', position: [0, 0.2, 0], rotationY: 0 },
      { id: 'cam_1', type: 'camera-module', label: 'FPV Camera', position: [0, 0.42, -0.44], rotationY: 0 },
      { id: 'sonar_1', type: 'hc-sr04', label: 'Rangefinder', position: [0, 0.34, -0.58], rotationY: 0 },
    ];
    const wires: WireConnection[] = [
      { id: 'dw1', fromPartId: 'batt_1', fromPinId: 'POS', toPartId: 'qframe_1', toPinId: 'PDB+', color: '#ef4444' },
      { id: 'dw2', fromPartId: 'batt_1', fromPinId: 'NEG', toPartId: 'qframe_1', toPinId: 'PDB-', color: '#1f2937' },
      { id: 'dw3', fromPartId: 'mcu_1', fromPinId: 'G12', toPartId: 'rotor_fl', toPinId: 'PWM', color: '#f59e0b' },
      { id: 'dw4', fromPartId: 'mcu_1', fromPinId: 'G14', toPartId: 'rotor_fr', toPinId: 'PWM', color: '#3b82f6' },
      { id: 'dw5', fromPartId: 'mcu_1', fromPinId: 'G26', toPartId: 'rotor_rl', toPinId: 'PWM', color: '#10b981' },
      { id: 'dw6', fromPartId: 'mcu_1', fromPinId: 'G27', toPartId: 'rotor_rr', toPinId: 'PWM', color: '#a855f7' },
      { id: 'dw7', fromPartId: 'mcu_1', fromPinId: '3V3', toPartId: 'cam_1', toPinId: 'VCC', color: '#ef4444' },
      { id: 'dw8', fromPartId: 'mcu_1', fromPinId: 'G32', toPartId: 'sonar_1', toPinId: 'TRIG', color: '#06b6d4' },
    ];
    return {
      name: 'Altitude-Stabilized Quadcopter',
      presetType: 'drone',
      components,
      wires,
      code: DRONE_PRESET_CODE,
    };
  }

  return {
    name: 'Untitled Robotics Build',
    presetType: 'custom',
    components: [
      { id: 'chassis_1', type: '4wd-chassis', label: '4WD Frame', position: [0, 0.22, 0], rotationY: 0 },
      { id: 'mcu_1', type: 'arduino-uno', label: 'Arduino Uno', position: [0, 0.44, -0.1], rotationY: 0 },
    ],
    wires: [],
    code: BLANK_PRESET_CODE,
  };
}
