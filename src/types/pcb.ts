export type PcbSolderMask = 'green' | 'blue' | 'black' | 'red' | 'purple' | 'white' | 'amber';
export type PcbLayer = 'top' | 'bottom';

export type PcbFootprintType =
  | 'esp32-wroom'
  | 'esp32-s3-mini'
  | 'atmega328p'
  | 'rp2040'
  | 'stm32-lqfp48'
  | 'l298n-ic'
  | 'ams1117'
  | 'lm2596-mod'
  | 'usb-c'
  | 'barrel-jack'
  | 'xt60'
  | 'header-1x6'
  | 'header-1x4'
  | 'screw-2p'
  | 'res-0805'
  | 'cap-0805'
  | 'cap-elec'
  | 'led-0805'
  | 'button-smd'
  | 'mosfet-to220'
  | 'diode-sma'
  | 'crystal-16m'
  | 'mpu6050-qfn'
  | 'relay-5v';

export interface PcbPadDef {
  id: string;
  label: string;
  /** Offset from component center in mm */
  dx: number;
  dy: number;
  shape: 'rect' | 'round' | 'oval';
  w: number;
  h: number;
  drill?: number; // through-hole drill diameter mm (undefined => SMD)
  kind: 'power' | 'ground' | 'signal' | 'motor';
  net?: string;
}

export interface PcbFootprintDef {
  type: PcbFootprintType;
  name: string;
  prefix: string;
  category: 'mcu' | 'power' | 'driver' | 'connector' | 'passive' | 'sensor';
  /** Body outline in mm */
  w: number;
  h: number;
  /** Approximate 3D extrusion height in mm */
  height3d: number;
  defaultValue: string;
  pads: PcbPadDef[];
}

export interface PcbComponent {
  id: string;
  footprint: PcbFootprintType;
  designator: string;
  value: string;
  /** Center position in mm from top-left of board */
  x: number;
  y: number;
  /** Rotation in degrees (0, 90, 180, 270) */
  rotation: number;
  layer: PcbLayer;
  /** Optional net assignments keyed by pad id */
  padNets?: Record<string, string>;
}

export interface PcbTracePoint {
  x: number;
  y: number;
}

export interface PcbTrace {
  id: string;
  net: string;
  layer: PcbLayer;
  widthMm: number;
  points: PcbTracePoint[];
}

export interface PcbVia {
  id: string;
  x: number;
  y: number;
  diameterMm: number;
  drillMm: number;
  net: string;
}

export interface PcbMountingHole {
  x: number;
  y: number;
  diameterMm: number;
}

export interface CustomPcbDesign {
  id: string;
  name: string;
  description: string;
  widthMm: number;
  heightMm: number;
  solderMask: PcbSolderMask;
  cornerRadiusMm: number;
  components: PcbComponent[];
  traces: PcbTrace[];
  vias: PcbVia[];
  mountingHoles: PcbMountingHole[];
  pinMapNote?: string;
  createdAt: number;
  updatedAt: number;
}

export const SOLDER_MASK_COLORS: Record<
  PcbSolderMask,
  { hex: string; dark: string; traceGlow: string; label: string }
> = {
  green: { hex: '#145238', dark: '#0c3322', traceGlow: '#1f7a53', label: 'Classic Green' },
  blue: { hex: '#123e73', dark: '#0b2647', traceGlow: '#1d5da8', label: 'Arduino Blue' },
  black: { hex: '#1a1e24', dark: '#101318', traceGlow: '#2c333f', label: 'Matte Black' },
  red: { hex: '#7a1c1c', dark: '#4c1010', traceGlow: '#a82828', label: 'Spark Red' },
  purple: { hex: '#4a1d6b', dark: '#2e1145', traceGlow: '#6c2c99', label: 'OSHP Purple' },
  white: { hex: '#d8dee6', dark: '#b3bcc8', traceGlow: '#eef2f6', label: 'Ceramic White' },
  amber: { hex: '#8f5b12', dark: '#59380a', traceGlow: '#b8761a', label: 'Gold Amber' },
};
