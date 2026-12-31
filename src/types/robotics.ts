export type PartCategory =
  | 'custom-boards'
  | 'microcontrollers'
  | 'sensors'
  | 'actuators'
  | 'electronics'
  | 'drivers'
  | 'power'
  | 'chassis'
  | 'lab';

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
  | 'rplidar-a1'
  | 'tof-vl53l0x'
  | 'gps-neo6m'
  | 'joystick-module'
  // Actuators (10)
  | 'bo-motor-wheel'
  | 'sg90-servo'
  | 'mg996r-servo'
  | 'brushless-rotor'
  | 'stepper-28byj'
  | 'vibration-motor'
  | 'piezo-buzzer'
  | 'water-pump'
  | 'robot-arm-4dof'
  | 'robot-leg-3dof'
  // Electronics & Displays (14)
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
  | 'capacitor-electrolytic'
  | 'mosfet-irfz44n'
  | 'buzzer-active'
  | 'relay-5v'
  // Drivers & Prototyping (7)
  | 'l298n'
  | 'breadboard-half'
  | 'breadboard-full'
  | 'breadboard-mini'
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
  // Chassis & Mechanical (9)
  | '4wd-chassis'
  | 'quad-chassis'
  | 'robodog-chassis'
  | 'hexapod-chassis'
  | 'alu-beam'
  | 'l-bracket'
  | 'ball-caster'
  | 'standoff-kit'
  | 'mecanum-wheel'
  // Lab Instruments & Test Equipment (12)
  | 'dso-scope'
  | 'cro-scope'
  | 'multimeter-dmm'
  | 'function-generator'
  | 'signal-generator'
  | 'bench-psu'
  | 'transformer-ac'
  | 'power-line-panel'
  | 'variac-autotransformer'
  | 'logic-analyzer'
  | 'lcr-meter'
  | 'gyro-compass-bench'
  // User-created custom PCBs
  | 'custom-pcb';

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
  customBoardId?: string;
}

export interface WireConnection {
  id: string;
  fromPartId: string;
  fromPinId: string;
  toPartId: string;
  toPinId: string;
  color: string;
}

export type AppMode = 'build' | 'play' | 'pcb';
export type BuildTool = 'select' | 'wire';
export type CameraPreset = 'chase' | 'orbit' | 'fpv' | 'top';
export type RightTab = 'code' | 'serial' | 'analytics' | 'control' | 'assistant';
export type PresetKey =
  | 'car'
  | 'drone'
  | 'robodog'
  | 'spider'
  | 'arm-station'
  | 'multi-swarm'
  | 'blank';

export type ArenaObstacleKind = 'cone' | 'ramp' | 'wall';

export interface ArenaObstacle {
  id: string;
  kind: ArenaObstacleKind;
  position: [number, number, number];
  rotationY: number;
}

export type StabilityState = 'balanced' | 'imbalanced' | 'tipped' | 'grounded';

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
  totalMassKg?: number;
  comOffset?: [number, number];
  stabilityState?: StabilityState;
  supportCount?: number;
  wheelCountL?: number;
  wheelCountR?: number;
  rotorCount?: number;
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
