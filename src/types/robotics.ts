export type PartCategory = 'microcontrollers' | 'drivers' | 'actuators' | 'sensors' | 'chassis';

export type PartType =
  | 'esp32'
  | 'esp32-s3'
  | 'esp32-c3'
  | 'esp8266'
  | 'arduino-uno'
  | 'arduino-nano'
  | 'arduino-mega'
  | 'stm32-bluepill'
  | 'rpi-pico'
  | 'l298n'
  | 'lipo-battery'
  | 'bo-motor-wheel'
  | 'sg90-servo'
  | 'brushless-rotor'
  | 'hc-sr04'
  | 'camera-module'
  | '4wd-chassis'
  | 'quad-chassis';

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
