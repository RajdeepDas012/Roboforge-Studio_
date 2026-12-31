export type PartCategory =
  | 'microcontrollers'
  | 'sensors'
  | 'actuators'
  | 'electronics'
  | 'drivers'
  | 'power'
  | 'chassis';

export type PartType =
  // Microcontrollers (9)
  | 'esp32'
  | 'esp32-s3'
  | 'esp32-c3'
  | 'esp8266'
  | 'arduino-uno'
  | 'arduino-nano'
  | 'arduino-mega'
  | 'stm32-bluepill'
  | 'rpi-pico'
  // Sensors (10)
  | 'hc-sr04'
  | 'camera-module'
  | 'pir-sensor'
  | 'ir-obstacle'
  | 'mpu6050'
  | 'dht22'
  | 'ldr-sensor'
  | 'bmp280'
  | 'mq2-gas'
  | 'tcs3200'
  // Actuators (7)
  | 'bo-motor-wheel'
  | 'sg90-servo'
  | 'brushless-rotor'
  | 'stepper-28byj'
  | 'vibration-motor'
  | 'piezo-buzzer'
  | 'water-pump'
  // Electronics & Displays (11)
  | 'lcd-16x2'
  | 'oled-ssd1306'
  | 'seven-seg'
  | 'led-red'
  | 'led-rgb'
  | 'neopixel-ring'
  | 'pushbutton'
  | 'potentiometer'
  | 'slide-switch'
  | 'resistor-220'
  | 'relay-5v'
  // Drivers & Prototyping (5)
  | 'l298n'
  | 'breadboard-half'
  | 'uln2003'
  | 'pca9685'
  | 'pcf8574'
  // Power Sources (7)
  | 'lipo-battery'
  | 'battery-9v'
  | 'battery-aa4'
  | 'holder-18650'
  | 'solar-panel'
  | 'lm2596-buck'
  | 'usb-powerbank'
  // Chassis & Mechanical (7)
  | '4wd-chassis'
  | 'quad-chassis'
  | 'alu-beam'
  | 'l-bracket'
  | 'ball-caster'
  | 'standoff-kit'
  | 'mecanum-wheel';

export type McuPartType =
  | 'esp32'
  | 'esp32-s3'
  | 'esp32-c3'
  | 'esp8266'
  | 'arduino-uno'
  | 'arduino-nano'
  | 'arduino-mega'
  | 'stm32-bluepill'
  | 'rpi-pico';

export interface PinDefinition {
  id: string;
  label: string;
  localPosition: [number, number, number];
  kind: 'power' | 'ground' | 'signal' | 'motor';
  defaultColor: string;
}

export interface PartDefinition {
  type: PartType;
  name: string;
  category: PartCategory;
  shortSpec: string;
  description: string;
  defaultMountHeight: number;
  size: [number, number, number];
  pins: PinDefinition[];
}

export interface PlacedPart {
  id: string;
  type: PartType;
  label: string;
  position: [number, number, number];
  rotationY: number;
}

export interface WireConnection {
  id: string;
  fromPartId: string;
  fromPinId: string;
  toPartId: string;
  toPinId: string;
  color: string;
}

export type AppMode = 'build' | 'play';
export type BuildTool = 'select' | 'wire';
export type CameraPreset = 'chase' | 'orbit' | 'fpv' | 'top';
export type RightTab = 'code' | 'serial' | 'control' | 'assistant';
export type PresetKey = 'car' | 'drone' | 'blank';

export interface TelemetrySnapshot {
  ultrasonicCm: number;
  altitudeM: number;
  speedMs: number;
  pitchDeg: number;
  rollDeg: number;
  yawDeg: number;
  motorLeft: number;
  motorRight: number;
  servoAngle: number;
  throttles: [number, number, number, number];
  simTime: number;
  x: number;
  z: number;
  robotKind: 'car' | 'drone';
  colliding: boolean;
  activePins: Record<string, number>;
}

export interface SerialEntry {
  id: number;
  time: number;
  level: 'info' | 'warn' | 'error';
  message: string;
}

export interface ManualInputState {
  overrideEnabled: boolean;
  forward: number; // -1..1
  turn: number; // -1..1
  throttle: number; // 0..100
  pitchCmd: number; // -1..1
  rollCmd: number; // -1..1
  yawCmd: number; // -1..1
  leftMotor: number; // -100..100
  rightMotor: number; // -100..100
  servoAngle: number; // 0..180
}
