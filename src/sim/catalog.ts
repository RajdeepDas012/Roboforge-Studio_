import type { McuPartType, PartCategory, PartDefinition, PartType, PlacedPart, PresetKey, WireConnection } from '../types/robotics';

import { EXTRA_PART_DEFINITIONS } from './partDefinitionsExtra';

export const CATEGORY_LABELS: Record<PartCategory, string> = {
  'custom-boards': 'Custom Boards',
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
  {
    type: 'custom-pcb',
    name: 'Custom PCB Board',
    category: 'custom-boards',
    shortSpec: 'User Designed · 2-Layer',
    description: 'Custom fabricated PCB created in PCB Lab with silkscreen, copper traces, and mounted components.',
    defaultMountHeight: 0.44,
    size: [0.64, 0.12, 0.46],
    pins: [
      { id: 'VCC', label: 'VCC', localPosition: [-0.28, 0.04, -0.13], kind: 'power', defaultColor: '#ef4444' },
      { id: 'GND', label: 'GND', localPosition: [-0.28, 0.04, 0], kind: 'ground', defaultColor: '#1f2937' },
      { id: 'IO1', label: 'IO1', localPosition: [-0.28, 0.04, 0.13], kind: 'signal', defaultColor: '#f59e0b' },
      { id: 'IO2', label: 'IO2', localPosition: [0.28, 0.04, -0.13], kind: 'signal', defaultColor: '#3b82f6' },
      { id: 'SDA', label: 'SDA', localPosition: [0.28, 0.04, 0], kind: 'signal', defaultColor: '#06b6d4' },
      { id: 'SCL', label: 'SCL', localPosition: [0.28, 0.04, 0.13], kind: 'signal', defaultColor: '#eab308' },
    ],
  },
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
  boardCodes?: Record<string, string>;
}

const ROBODOG_NAV_CODE = `// Robo-Dog Navigation Brain (ESP32-S3) -> sends gait commands to STM32
#define ENA_PIN 25
#define ENB_PIN 33
#define IN1_PIN 26
#define IN2_PIN 27
#define IN3_PIN 13
#define IN4_PIN 15

unsigned long lastTx = 0;

void setup() {
  Serial.begin(115200);
  pinMode(IN1_PIN, OUTPUT);
  pinMode(IN2_PIN, OUTPUT);
  pinMode(IN3_PIN, OUTPUT);
  pinMode(IN4_PIN, OUTPUT);
  Serial.println("ESP32-S3 LiDAR Nav online.");
}

void loop() {
  long dist = readUltrasonic();
  unsigned long now = millis();
  if (dist < 130) {
    digitalWrite(IN1_PIN, HIGH); digitalWrite(IN2_PIN, LOW);
    digitalWrite(IN3_PIN, LOW);  digitalWrite(IN4_PIN, HIGH);
    analogWrite(ENA_PIN, 155);   analogWrite(ENB_PIN, 155);
    if (now - lastTx > 900) {
      lastTx = now;
      sendMsg("gait", "TURN:" + Math.round(dist) + "cm");
      Serial.println("Obstacle " + Math.round(dist) + "cm -> TURN");
    }
  } else {
    digitalWrite(IN1_PIN, HIGH); digitalWrite(IN2_PIN, LOW);
    digitalWrite(IN3_PIN, HIGH); digitalWrite(IN4_PIN, LOW);
    analogWrite(ENA_PIN, 175);   analogWrite(ENB_PIN, 175);
    if (now - lastTx > 1400) {
      lastTx = now;
      sendMsg("gait", "TROT:" + Math.round(dist) + "cm");
      Serial.println("Path clear -> TROT");
    }
  }
}
`;

const ROBODOG_GAIT_CODE = `// Robo-Dog Gait Controller (STM32 Blue Pill) <- listens on 'gait' bus
unsigned long lastBeat = 0;

void setup() {
  Serial.begin(115200);
  Serial.println("STM32 4-Leg Gait IK ready.");
}

void loop() {
  var cmd = readMsg("gait");
  if (cmd) {
    Serial.println("RX gait=" + cmd);
  }
  unsigned long now = millis();
  if (now - lastBeat > 2200) {
    lastBeat = now;
    setServoAngle(90 + sin(now * 0.002) * 35);
    espNowSend("status", "IK_OK");
  }
}
`;

const SPIDER_GAIT_CODE = `// Spider Hexapod Tripod Gait (Arduino Mega 2560)
#define ENA_PIN 5
#define ENB_PIN 6
#define IN1_PIN 8
#define IN2_PIN 7
#define IN3_PIN 9
#define IN4_PIN 11

unsigned long lastSend = 0;

void setup() {
  Serial.begin(115200);
  pinMode(IN1_PIN, OUTPUT);
  pinMode(IN2_PIN, OUTPUT);
  pinMode(IN3_PIN, OUTPUT);
  pinMode(IN4_PIN, OUTPUT);
  Serial.println("Hexapod 6-Leg Tripod Controller booted.");
}

void loop() {
  long dist = readUltrasonic();
  unsigned long now = millis();
  if (dist < 120) {
    digitalWrite(IN1_PIN, LOW);  digitalWrite(IN2_PIN, HIGH);
    digitalWrite(IN3_PIN, HIGH); digitalWrite(IN4_PIN, LOW);
    analogWrite(ENA_PIN, 145);   analogWrite(ENB_PIN, 145);
  } else {
    digitalWrite(IN1_PIN, HIGH); digitalWrite(IN2_PIN, LOW);
    digitalWrite(IN3_PIN, HIGH); digitalWrite(IN4_PIN, LOW);
    analogWrite(ENA_PIN, 150);   analogWrite(ENB_PIN, 150);
  }
  if (now - lastSend > 1300) {
    lastSend = now;
    sendMsg("telemetry", "HEX dist=" + Math.round(dist) + "cm");
  }
}
`;

const SPIDER_BRIDGE_CODE = `// Spider Wi-Fi Telemetry Bridge (ESP32-C3 SuperMini)
void setup() {
  Serial.begin(115200);
  Serial.println("ESP32-C3 Telemetry Bridge listening.");
}

void loop() {
  var msg = readMsg("telemetry");
  if (msg) {
    Serial.println("TX WiFi -> " + msg);
  }
}
`;

const ARM_STATION_CODE = `// 4-DOF Robot Arm & Full Breadboard Lab (Arduino Uno R3)
#include <Servo.h>

Servo armServo;
unsigned long lastLog = 0;

void setup() {
  Serial.begin(115200);
  pinMode(8, OUTPUT);
  armServo.attach(9);
  Serial.println("Arm Station + 830pt Breadboard Lab ready.");
}

void loop() {
  unsigned long now = millis();
  float angle = 90 + sin(now * 0.0014) * 65;
  armServo.write(angle);
  if (now - lastLog > 1600) {
    lastLog = now;
    Serial.println("Arm sweep angle=" + Math.round(angle) + " deg");
    sendMsg("arm_pos", Math.round(angle));
  }
}
`;

const SWARM_MASTER_CODE = `// Build 1: Coordinator Node (ESP32-S3 + LiDAR + OLED)
unsigned long lastPing = 0;

void setup() {
  Serial.begin(115200);
  Serial.println("Coordinator ESP32-S3 online.");
}

void loop() {
  unsigned long now = millis();
  if (now - lastPing > 1200) {
    lastPing = now;
    long d = readUltrasonic();
    sendMsg("sensor_req", "SCAN");
    sendMsg("arm_cmd", d < 180 ? "WAVE" : "IDLE");
    Serial.println("Broadcast SCAN | arm=" + (d < 180 ? "WAVE" : "IDLE"));
  }
  var reply = readMsg("sensor_ack");
  if (reply) {
    Serial.println("ACK <- " + reply);
  }
}
`;

const SWARM_SENSOR_CODE = `// Build 2: Sensor Node (Arduino Uno + HC-SR04 + Mini Breadboard)
void setup() {
  Serial.begin(115200);
  Serial.println("Sensor Node Uno online.");
}

void loop() {
  var req = readMsg("sensor_req");
  if (req) {
    long dist = readUltrasonic();
    sendMsg("sensor_ack", "UNO:" + Math.round(dist) + "cm");
    Serial.println("Measured " + Math.round(dist) + "cm -> replied");
  }
}
`;

const SWARM_ACTUATOR_CODE = `// Build 3: Actuator Node (Raspberry Pi Pico + 4-DOF Arm + RGB LED)
void setup() {
  Serial.begin(115200);
  Serial.println("Actuator Node Pico online.");
}

void loop() {
  unsigned long now = millis();
  var cmd = readMsg("arm_cmd");
  if (cmd) {
    Serial.println("Arm task: " + cmd);
  }
  setServoAngle(90 + sin(now * 0.0022) * 55);
}
`;

export function getPresetData(key: PresetKey): RobotPresetData {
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

  if (key === 'robodog') {
    const components: PlacedPart[] = [
      { id: 'dog_chassis', type: 'robodog-chassis', label: 'Robo-Dog Body', position: [0, 0.42, 0], rotationY: 0 },
      { id: 'leg_fl', type: 'robot-leg-3dof', label: 'Leg FL', position: [-0.66, 0.42, -0.58], rotationY: 0 },
      { id: 'leg_fr', type: 'robot-leg-3dof', label: 'Leg FR', position: [0.66, 0.42, -0.58], rotationY: Math.PI },
      { id: 'leg_rl', type: 'robot-leg-3dof', label: 'Leg RL', position: [-0.66, 0.42, 0.58], rotationY: 0 },
      { id: 'leg_rr', type: 'robot-leg-3dof', label: 'Leg RR', position: [0.66, 0.42, 0.58], rotationY: Math.PI },
      { id: 'lidar_1', type: 'rplidar-a1', label: 'RPLiDAR A1', position: [0, 0.66, -0.45], rotationY: 0 },
      { id: 'mcu_1', type: 'esp32-s3', label: 'ESP32-S3 Brain', position: [0, 0.66, 0.06], rotationY: 0 },
      { id: 'mcu_2', type: 'stm32-bluepill', label: 'STM32 Gait', position: [0, 0.66, 0.64], rotationY: 0 },
      { id: 'oled_1', type: 'oled-ssd1306', label: 'Status OLED', position: [-0.3, 0.66, -0.18], rotationY: 0 },
      { id: 'batt_1', type: 'lipo-battery', label: 'LiPo 3S', position: [0, 0.36, 0.08], rotationY: 0 },
    ];
    const wires: WireConnection[] = [
      { id: 'rd1', fromPartId: 'batt_1', fromPinId: 'POS', toPartId: 'dog_chassis', toPinId: 'PDB+', color: '#ef4444' },
      { id: 'rd2', fromPartId: 'batt_1', fromPinId: 'NEG', toPartId: 'dog_chassis', toPinId: 'PDB-', color: '#1f2937' },
      { id: 'rd3', fromPartId: 'mcu_1', fromPinId: '3V3', toPartId: 'oled_1', toPinId: 'VCC', color: '#ef4444' },
      { id: 'rd4', fromPartId: 'mcu_1', fromPinId: 'G12', toPartId: 'lidar_1', toPinId: 'TX', color: '#3b82f6' },
      { id: 'rd5', fromPartId: 'mcu_1', fromPinId: 'G14', toPartId: 'lidar_1', toPinId: 'RX', color: '#10b981' },
      { id: 'rd6', fromPartId: 'mcu_1', fromPinId: 'G26', toPartId: 'mcu_2', toPinId: 'G12', color: '#f59e0b' },
      { id: 'rd7', fromPartId: 'mcu_1', fromPinId: 'G27', toPartId: 'mcu_2', toPinId: 'G14', color: '#a855f7' },
      { id: 'rd8', fromPartId: 'mcu_2', fromPinId: 'G12', toPartId: 'leg_fl', toPinId: 'HIP', color: '#f59e0b' },
      { id: 'rd9', fromPartId: 'mcu_2', fromPinId: 'G14', toPartId: 'leg_fr', toPinId: 'HIP', color: '#3b82f6' },
      { id: 'rd10', fromPartId: 'mcu_2', fromPinId: 'G26', toPartId: 'leg_rl', toPinId: 'HIP', color: '#10b981' },
      { id: 'rd11', fromPartId: 'mcu_2', fromPinId: 'G27', toPartId: 'leg_rr', toPinId: 'HIP', color: '#eab308' },
    ];
    return {
      name: 'AI Quadruped Robo-Dog (Dual MCU)',
      presetType: 'car',
      components,
      wires,
      code: ROBODOG_NAV_CODE,
      boardCodes: {
        mcu_1: ROBODOG_NAV_CODE,
        mcu_2: ROBODOG_GAIT_CODE,
      },
    };
  }

  if (key === 'spider') {
    const legAngles = [0, 60, 120, 180, 240, 300];
    const legParts: PlacedPart[] = legAngles.map((deg, idx) => {
      const rad = (deg * Math.PI) / 180;
      const r = 0.88;
      return {
        id: `sleg_${idx + 1}`,
        type: 'robot-leg-3dof',
        label: `Spider Leg ${idx + 1}`,
        position: [Math.round(Math.cos(rad) * r * 100) / 100, 0.38, Math.round(Math.sin(rad) * r * 100) / 100],
        rotationY: -rad,
      };
    });
    const components: PlacedPart[] = [
      { id: 'hex_chassis', type: 'hexapod-chassis', label: 'Hexapod Core', position: [0, 0.38, 0], rotationY: 0 },
      ...legParts,
      { id: 'mcu_1', type: 'arduino-mega', label: 'Mega Gait Brain', position: [0, 0.56, 0.08], rotationY: 0 },
      { id: 'mcu_2', type: 'esp32-c3', label: 'C3 Wi-Fi Node', position: [0.34, 0.56, -0.34], rotationY: 0 },
      { id: 'imu_1', type: 'mpu6050', label: 'MPU6050 IMU', position: [-0.34, 0.56, -0.34], rotationY: 0 },
      { id: 'ring_1', type: 'neopixel-ring', label: 'NeoPixel Ring', position: [0, 0.62, -0.45], rotationY: 0 },
      { id: 'sonar_1', type: 'hc-sr04', label: 'HC-SR04 Front', position: [0, 0.54, -0.78], rotationY: 0 },
      { id: 'batt_1', type: 'lipo-battery', label: 'LiPo 3S Pack', position: [0, 0.28, 0], rotationY: 0 },
    ];
    const wires: WireConnection[] = [
      { id: 'sp1', fromPartId: 'batt_1', fromPinId: 'POS', toPartId: 'hex_chassis', toPinId: 'PDB+', color: '#ef4444' },
      { id: 'sp2', fromPartId: 'batt_1', fromPinId: 'NEG', toPartId: 'hex_chassis', toPinId: 'PDB-', color: '#1f2937' },
      { id: 'sp3', fromPartId: 'mcu_1', fromPinId: 'G12', toPartId: 'sleg_1', toPinId: 'HIP', color: '#f59e0b' },
      { id: 'sp4', fromPartId: 'mcu_1', fromPinId: 'G14', toPartId: 'sleg_2', toPinId: 'HIP', color: '#3b82f6' },
      { id: 'sp5', fromPartId: 'mcu_1', fromPinId: 'G26', toPartId: 'sleg_3', toPinId: 'HIP', color: '#10b981' },
      { id: 'sp6', fromPartId: 'mcu_1', fromPinId: 'G27', toPartId: 'sleg_4', toPinId: 'HIP', color: '#a855f7' },
      { id: 'sp7', fromPartId: 'mcu_1', fromPinId: 'G32', toPartId: 'sleg_5', toPinId: 'HIP', color: '#06b6d4' },
      { id: 'sp8', fromPartId: 'mcu_1', fromPinId: 'G33', toPartId: 'sleg_6', toPinId: 'HIP', color: '#eab308' },
      { id: 'sp9', fromPartId: 'mcu_1', fromPinId: '3V3', toPartId: 'imu_1', toPinId: 'VCC', color: '#ef4444' },
      { id: 'sp10', fromPartId: 'mcu_1', fromPinId: 'G26', toPartId: 'mcu_2', toPinId: 'G12', color: '#06b6d4' },
      { id: 'sp11', fromPartId: 'mcu_2', fromPinId: '3V3', toPartId: 'ring_1', toPinId: 'VCC', color: '#ef4444' },
      { id: 'sp12', fromPartId: 'mcu_1', fromPinId: 'G12', toPartId: 'sonar_1', toPinId: 'TRIG', color: '#3b82f6' },
    ];
    return {
      name: '6-Leg Spider Hexapod Bot (Dual MCU)',
      presetType: 'car',
      components,
      wires,
      code: SPIDER_GAIT_CODE,
      boardCodes: {
        mcu_1: SPIDER_GAIT_CODE,
        mcu_2: SPIDER_BRIDGE_CODE,
      },
    };
  }

  if (key === 'arm-station') {
    const components: PlacedPart[] = [
      { id: 'arm_1', type: 'robot-arm-4dof', label: '4-DOF Arm', position: [-0.62, 0.22, -0.22], rotationY: 0 },
      { id: 'bb_1', type: 'breadboard-full', label: '830pt Breadboard', position: [0.42, 0.22, 0.16], rotationY: 0 },
      { id: 'mcu_1', type: 'arduino-uno', label: 'Arduino Uno R3', position: [0.42, 0.24, -0.56], rotationY: 0 },
      { id: 'joy_1', type: 'joystick-module', label: 'Joystick KY-023', position: [-0.62, 0.22, 0.54], rotationY: 0 },
      { id: 'oled_1', type: 'oled-ssd1306', label: 'OLED Display', position: [-0.14, 0.24, -0.56], rotationY: 0 },
      { id: 'pot_1', type: 'potentiometer', label: 'Speed Pot', position: [0.1, 0.31, 0.14], rotationY: 0 },
      { id: 'relay_1', type: 'relay-5v', label: '5V Relay', position: [0.82, 0.31, 0.14], rotationY: 0 },
      { id: 'led_1', type: 'led-red', label: 'Status LED', position: [0.34, 0.31, 0.08], rotationY: 0 },
      { id: 'res_1', type: 'resistor-220', label: '220Ω Resistor', position: [0.5, 0.31, 0.08], rotationY: 0 },
      { id: 'buz_1', type: 'buzzer-active', label: 'Active Buzzer', position: [0.64, 0.31, 0.24], rotationY: 0 },
      { id: 'cap_1', type: 'capacitor-electrolytic', label: '1000µF Cap', position: [-0.04, 0.31, 0.26], rotationY: 0 },
    ];
    const wires: WireConnection[] = [
      { id: 'aw1', fromPartId: 'mcu_1', fromPinId: '3V3', toPartId: 'bb_1', toPinId: 'VCC', color: '#ef4444' },
      { id: 'aw2', fromPartId: 'mcu_1', fromPinId: 'GND', toPartId: 'bb_1', toPinId: 'GND', color: '#1f2937' },
      { id: 'aw3', fromPartId: 'mcu_1', fromPinId: 'G12', toPartId: 'arm_1', toPinId: 'S1', color: '#f59e0b' },
      { id: 'aw4', fromPartId: 'mcu_1', fromPinId: 'G14', toPartId: 'arm_1', toPinId: 'S2', color: '#3b82f6' },
      { id: 'aw5', fromPartId: 'mcu_1', fromPinId: 'G26', toPartId: 'arm_1', toPinId: 'S3', color: '#10b981' },
      { id: 'aw6', fromPartId: 'bb_1', fromPinId: 'VCC', toPartId: 'arm_1', toPinId: 'VCC', color: '#ef4444' },
      { id: 'aw7', fromPartId: 'bb_1', fromPinId: 'GND', toPartId: 'arm_1', toPinId: 'GND', color: '#1f2937' },
      { id: 'aw8', fromPartId: 'mcu_1', fromPinId: 'G27', toPartId: 'joy_1', toPinId: 'VRX', color: '#f59e0b' },
      { id: 'aw9', fromPartId: 'mcu_1', fromPinId: '3V3', toPartId: 'oled_1', toPinId: 'VCC', color: '#ef4444' },
      { id: 'aw10', fromPartId: 'bb_1', fromPinId: 'SIG1', toPartId: 'led_1', toPinId: 'A', color: '#ef4444' },
      { id: 'aw11', fromPartId: 'led_1', fromPinId: 'K', toPartId: 'res_1', toPinId: 'A', color: '#f59e0b' },
      { id: 'aw12', fromPartId: 'bb_1', fromPinId: 'SIG2', toPartId: 'buz_1', toPinId: 'IO', color: '#a855f7' },
      { id: 'aw13', fromPartId: 'bb_1', fromPinId: 'SIG3', toPartId: 'relay_1', toPinId: 'IN', color: '#3b82f6' },
      { id: 'aw14', fromPartId: 'bb_1', fromPinId: 'VCC', toPartId: 'cap_1', toPinId: 'POS', color: '#ef4444' },
    ];
    return {
      name: '4-DOF Robot Arm & Breadboard Lab',
      presetType: 'custom',
      components,
      wires,
      code: ARM_STATION_CODE,
      boardCodes: { mcu_1: ARM_STATION_CODE },
    };
  }

  if (key === 'multi-swarm') {
    const components: PlacedPart[] = [
      // Build 1 (Left): ESP32-S3 Coordinator + LiDAR + OLED
      { id: 'mcu_1', type: 'esp32-s3', label: 'Coordinator S3', position: [-1.45, 0.24, 0], rotationY: 0 },
      { id: 'lidar_1', type: 'rplidar-a1', label: 'RPLiDAR A1', position: [-1.45, 0.24, -0.68], rotationY: 0 },
      { id: 'oled_1', type: 'oled-ssd1306', label: 'Hub OLED', position: [-1.45, 0.24, 0.58], rotationY: 0 },
      // Build 2 (Center): Arduino Uno Sensor Node + Mini Breadboard + Ultrasonic + Buzzer
      { id: 'mcu_2', type: 'arduino-uno', label: 'Sensor Uno', position: [0, 0.24, 0.14], rotationY: 0 },
      { id: 'bb_mini', type: 'breadboard-mini', label: 'Mini Breadboard', position: [0, 0.24, -0.48], rotationY: 0 },
      { id: 'sonar_1', type: 'hc-sr04', label: 'HC-SR04 Node', position: [0, 0.34, -0.82], rotationY: 0 },
      { id: 'buz_1', type: 'buzzer-active', label: 'Alert Buzzer', position: [0.22, 0.32, -0.48], rotationY: 0 },
      // Build 3 (Right): RPi Pico Actuator Node + 4-DOF Arm + RGB LED + MOSFET
      { id: 'mcu_3', type: 'rpi-pico', label: 'Actuator Pico', position: [1.45, 0.24, 0.34], rotationY: 0 },
      { id: 'arm_1', type: 'robot-arm-4dof', label: '4-DOF Arm', position: [1.45, 0.22, -0.36], rotationY: 0 },
      { id: 'rgb_1', type: 'led-rgb', label: 'Status RGB', position: [1.14, 0.24, 0.34], rotationY: 0 },
      { id: 'mos_1', type: 'mosfet-irfz44n', label: 'IRFZ44N FET', position: [1.74, 0.24, 0.34], rotationY: 0 },
    ];
    const wires: WireConnection[] = [
      // Inter-board bus links
      { id: 'sw1', fromPartId: 'mcu_1', fromPinId: 'G26', toPartId: 'mcu_2', toPinId: 'G12', color: '#f59e0b' },
      { id: 'sw2', fromPartId: 'mcu_1', fromPinId: 'G27', toPartId: 'mcu_3', toPinId: 'G12', color: '#06b6d4' },
      { id: 'sw3', fromPartId: 'mcu_2', fromPinId: 'GND', toPartId: 'mcu_1', toPinId: 'GND', color: '#1f2937' },
      { id: 'sw4', fromPartId: 'mcu_3', fromPinId: 'GND', toPartId: 'mcu_2', toPinId: 'GND', color: '#1f2937' },
      // Node 1 peripherals
      { id: 'sw5', fromPartId: 'mcu_1', fromPinId: 'G12', toPartId: 'lidar_1', toPinId: 'TX', color: '#3b82f6' },
      { id: 'sw6', fromPartId: 'mcu_1', fromPinId: '3V3', toPartId: 'oled_1', toPinId: 'VCC', color: '#ef4444' },
      // Node 2 peripherals
      { id: 'sw7', fromPartId: 'mcu_2', fromPinId: 'G14', toPartId: 'sonar_1', toPinId: 'TRIG', color: '#10b981' },
      { id: 'sw8', fromPartId: 'mcu_2', fromPinId: '3V3', toPartId: 'sonar_1', toPinId: 'VCC', color: '#ef4444' },
      { id: 'sw9', fromPartId: 'bb_mini', fromPinId: 'A2', toPartId: 'buz_1', toPinId: 'IO', color: '#a855f7' },
      // Node 3 peripherals
      { id: 'sw10', fromPartId: 'mcu_3', fromPinId: 'G14', toPartId: 'arm_1', toPinId: 'S1', color: '#f59e0b' },
      { id: 'sw11', fromPartId: 'mcu_3', fromPinId: 'G26', toPartId: 'rgb_1', toPinId: 'G', color: '#10b981' },
      { id: 'sw12', fromPartId: 'mcu_3', fromPinId: 'G27', toPartId: 'mos_1', toPinId: 'G', color: '#3b82f6' },
    ];
    return {
      name: 'Multi-Board Swarm (3 Communicating Builds)',
      presetType: 'custom',
      components,
      wires,
      code: SWARM_MASTER_CODE,
      boardCodes: {
        mcu_1: SWARM_MASTER_CODE,
        mcu_2: SWARM_SENSOR_CODE,
        mcu_3: SWARM_ACTUATOR_CODE,
      },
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
