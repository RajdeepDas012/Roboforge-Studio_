import type { CustomPcbDesign, PcbComponent, PcbFootprintDef, PcbFootprintType, PcbTrace } from '../types/pcb';

function makeDualRowPads(
  countPerSide: number,
  spanMm: number,
  halfWidthMm: number,
  leftLabels: string[],
  rightLabels: string[],
  drill?: number
) {
  const pads: PcbFootprintDef['pads'] = [];
  const step = countPerSide > 1 ? spanMm / (countPerSide - 1) : 0;
  for (let i = 0; i < countPerSide; i++) {
    const dy = -spanMm / 2 + i * step;
    const lLabel = leftLabels[i] ?? `L${i + 1}`;
    const rLabel = rightLabels[i] ?? `R${i + 1}`;
    const lKind = /GND/i.test(lLabel) ? 'ground' : /3V3|5V|VCC|VIN|VBAT/i.test(lLabel) ? 'power' : 'signal';
    const rKind = /GND/i.test(rLabel) ? 'ground' : /3V3|5V|VCC|VIN|VBAT/i.test(rLabel) ? 'power' : 'signal';
    pads.push({
      id: lLabel,
      label: lLabel,
      dx: -halfWidthMm,
      dy,
      shape: drill ? 'oval' : 'rect',
      w: drill ? 1.8 : 1.5,
      h: drill ? 1.3 : 1.0,
      drill,
      kind: lKind,
    });
    pads.push({
      id: rLabel,
      label: rLabel,
      dx: halfWidthMm,
      dy,
      shape: drill ? 'oval' : 'rect',
      w: drill ? 1.8 : 1.5,
      h: drill ? 1.3 : 1.0,
      drill,
      kind: rKind,
    });
  }
  return pads;
}

export const PCB_FOOTPRINTS: PcbFootprintDef[] = [
  {
    type: 'esp32-wroom',
    name: 'ESP32-WROOM-32',
    prefix: 'U',
    category: 'mcu',
    w: 18,
    h: 25.5,
    height3d: 3.4,
    defaultValue: 'ESP32-WROOM',
    pads: makeDualRowPads(
      8,
      14.5,
      8.8,
      ['3V3', 'EN', 'G32', 'G33', 'G25', 'G26', 'G27', 'GND'],
      ['G14', 'G12', 'G13', 'G15', 'SDA', 'SCL', 'TX0', 'RX0']
    ),
  },
  {
    type: 'esp32-s3-mini',
    name: 'ESP32-S3-MINI',
    prefix: 'U',
    category: 'mcu',
    w: 13.5,
    h: 17,
    height3d: 2.8,
    defaultValue: 'ESP32-S3',
    pads: makeDualRowPads(
      6,
      10,
      6.4,
      ['3V3', 'GND', 'IO4', 'IO5', 'IO6', 'IO7'],
      ['IO12', 'IO14', 'SDA', 'SCL', 'DP', 'DN']
    ),
  },
  {
    type: 'atmega328p',
    name: 'ATmega328P TQFP',
    prefix: 'U',
    category: 'mcu',
    w: 9,
    h: 9,
    height3d: 1.4,
    defaultValue: 'ATmega328P',
    pads: makeDualRowPads(
      6,
      6.5,
      4.8,
      ['VCC', 'GND', 'D5', 'D6', 'D8', 'D9'],
      ['D10', 'D11', 'A0', 'SDA', 'SCL', 'RST']
    ),
  },
  {
    type: 'rp2040',
    name: 'RP2040 Dual ARM',
    prefix: 'U',
    category: 'mcu',
    w: 8,
    h: 8,
    height3d: 1.2,
    defaultValue: 'RP2040',
    pads: makeDualRowPads(
      6,
      5.8,
      4.4,
      ['3V3', 'GND', 'GP2', 'GP3', 'GP4', 'GP5'],
      ['GP14', 'GP15', 'GP26', 'SDA', 'SCL', 'RUN']
    ),
  },
  {
    type: 'stm32-lqfp48',
    name: 'STM32F103C8T6',
    prefix: 'U',
    category: 'mcu',
    w: 9,
    h: 9,
    height3d: 1.6,
    defaultValue: 'STM32F103',
    pads: makeDualRowPads(
      6,
      6.4,
      4.8,
      ['3V3', 'GND', 'PA0', 'PA1', 'PA8', 'PB6'],
      ['PB7', 'SWD', 'CLK', 'TX1', 'RX1', 'RST']
    ),
  },
  {
    type: 'l298n-ic',
    name: 'L298N Dual H-Bridge',
    prefix: 'U',
    category: 'driver',
    w: 14,
    h: 8.5,
    height3d: 7.5,
    defaultValue: 'L298N',
    pads: [
      { id: 'VS', label: 'VS', dx: -6, dy: 3.5, shape: 'round', w: 2, h: 2, drill: 1, kind: 'power' },
      { id: 'GND', label: 'GND', dx: -3.6, dy: 3.5, shape: 'round', w: 2, h: 2, drill: 1, kind: 'ground' },
      { id: 'ENA', label: 'ENA', dx: -1.2, dy: 3.5, shape: 'round', w: 1.8, h: 1.8, drill: 0.9, kind: 'signal' },
      { id: 'IN1', label: 'IN1', dx: 1.2, dy: 3.5, shape: 'round', w: 1.8, h: 1.8, drill: 0.9, kind: 'signal' },
      { id: 'IN2', label: 'IN2', dx: 3.6, dy: 3.5, shape: 'round', w: 1.8, h: 1.8, drill: 0.9, kind: 'signal' },
      { id: 'ENB', label: 'ENB', dx: 6, dy: 3.5, shape: 'round', w: 1.8, h: 1.8, drill: 0.9, kind: 'signal' },
      { id: 'OUT1', label: 'OUT1', dx: -4.5, dy: -3.5, shape: 'round', w: 2.2, h: 2.2, drill: 1.1, kind: 'motor' },
      { id: 'OUT2', label: 'OUT2', dx: -1.5, dy: -3.5, shape: 'round', w: 2.2, h: 2.2, drill: 1.1, kind: 'motor' },
      { id: 'OUT3', label: 'OUT3', dx: 1.5, dy: -3.5, shape: 'round', w: 2.2, h: 2.2, drill: 1.1, kind: 'motor' },
      { id: 'OUT4', label: 'OUT4', dx: 4.5, dy: -3.5, shape: 'round', w: 2.2, h: 2.2, drill: 1.1, kind: 'motor' },
    ],
  },
  {
    type: 'ams1117',
    name: 'AMS1117-3.3 Reg',
    prefix: 'VR',
    category: 'power',
    w: 6.8,
    h: 5.5,
    height3d: 1.8,
    defaultValue: '3.3V 1A',
    pads: [
      { id: 'GND', label: 'GND', dx: -2.3, dy: 2.4, shape: 'rect', w: 1.2, h: 1.6, kind: 'ground' },
      { id: 'OUT', label: '3V3', dx: 0, dy: 2.4, shape: 'rect', w: 1.2, h: 1.6, kind: 'power' },
      { id: 'IN', label: '5V', dx: 2.3, dy: 2.4, shape: 'rect', w: 1.2, h: 1.6, kind: 'power' },
      { id: 'TAB', label: '3V3', dx: 0, dy: -2.3, shape: 'rect', w: 3.4, h: 1.6, kind: 'power' },
    ],
  },
  {
    type: 'lm2596-mod',
    name: 'LM2596 Buck Block',
    prefix: 'VR',
    category: 'power',
    w: 14,
    h: 10,
    height3d: 5.2,
    defaultValue: '12V→5V 3A',
    pads: [
      { id: 'IN+', label: 'VIN', dx: -5.8, dy: 3.2, shape: 'round', w: 2.4, h: 2.4, drill: 1.1, kind: 'power' },
      { id: 'IN-', label: 'GND', dx: -5.8, dy: -3.2, shape: 'round', w: 2.4, h: 2.4, drill: 1.1, kind: 'ground' },
      { id: 'OUT+', label: '5V', dx: 5.8, dy: 3.2, shape: 'round', w: 2.4, h: 2.4, drill: 1.1, kind: 'power' },
      { id: 'OUT-', label: 'GND', dx: 5.8, dy: -3.2, shape: 'round', w: 2.4, h: 2.4, drill: 1.1, kind: 'ground' },
    ],
  },
  {
    type: 'usb-c',
    name: 'USB-C Receptacle',
    prefix: 'J',
    category: 'connector',
    w: 9.2,
    h: 7.4,
    height3d: 3.2,
    defaultValue: 'USB-C',
    pads: [
      { id: 'VBUS', label: '5V', dx: -2.6, dy: -2.6, shape: 'rect', w: 1.2, h: 1.6, kind: 'power' },
      { id: 'DN', label: 'DN', dx: -0.9, dy: -2.6, shape: 'rect', w: 0.9, h: 1.6, kind: 'signal' },
      { id: 'DP', label: 'DP', dx: 0.9, dy: -2.6, shape: 'rect', w: 0.9, h: 1.6, kind: 'signal' },
      { id: 'GND', label: 'GND', dx: 2.6, dy: -2.6, shape: 'rect', w: 1.2, h: 1.6, kind: 'ground' },
    ],
  },
  {
    type: 'barrel-jack',
    name: 'DC Barrel Jack',
    prefix: 'J',
    category: 'connector',
    w: 9.5,
    h: 13.5,
    height3d: 10,
    defaultValue: '12V DC',
    pads: [
      { id: 'VIN', label: '12V', dx: 0, dy: -5.4, shape: 'oval', w: 3.2, h: 2, drill: 1.5, kind: 'power' },
      { id: 'GND', label: 'GND', dx: 0, dy: 0.6, shape: 'oval', w: 3.2, h: 2, drill: 1.5, kind: 'ground' },
    ],
  },
  {
    type: 'xt60',
    name: 'XT60 Power Pad',
    prefix: 'J',
    category: 'connector',
    w: 11,
    h: 8,
    height3d: 7,
    defaultValue: 'XT60 3S',
    pads: [
      { id: 'POS', label: 'VBAT', dx: -3.2, dy: 0, shape: 'round', w: 3.8, h: 3.8, drill: 2.0, kind: 'power' },
      { id: 'NEG', label: 'GND', dx: 3.2, dy: 0, shape: 'round', w: 3.8, h: 3.8, drill: 2.0, kind: 'ground' },
    ],
  },
  {
    type: 'header-1x6',
    name: 'Pin Header 1×6',
    prefix: 'H',
    category: 'connector',
    w: 15.6,
    h: 3.2,
    height3d: 8.5,
    defaultValue: 'GPIO HDR',
    pads: Array.from({ length: 6 }, (_, i) => ({
      id: `P${i + 1}`,
      label: `${i + 1}`,
      dx: -6.35 + i * 2.54,
      dy: 0,
      shape: i === 0 ? 'rect' : 'round',
      w: 1.8,
      h: 1.8,
      drill: 1.0,
      kind: 'signal' as const,
    })),
  },
  {
    type: 'header-1x4',
    name: 'I2C / Sonar 1×4',
    prefix: 'H',
    category: 'connector',
    w: 10.6,
    h: 3.2,
    height3d: 8.2,
    defaultValue: 'I2C 1×4',
    pads: [
      { id: 'VCC', label: 'VCC', dx: -3.81, dy: 0, shape: 'rect', w: 1.8, h: 1.8, drill: 1.0, kind: 'power' },
      { id: 'GND', label: 'GND', dx: -1.27, dy: 0, shape: 'round', w: 1.8, h: 1.8, drill: 1.0, kind: 'ground' },
      { id: 'SCL', label: 'SCL', dx: 1.27, dy: 0, shape: 'round', w: 1.8, h: 1.8, drill: 1.0, kind: 'signal' },
      { id: 'SDA', label: 'SDA', dx: 3.81, dy: 0, shape: 'round', w: 1.8, h: 1.8, drill: 1.0, kind: 'signal' },
    ],
  },
  {
    type: 'screw-2p',
    name: 'Screw Terminal 2P',
    prefix: 'TB',
    category: 'connector',
    w: 10,
    h: 7.5,
    height3d: 9,
    defaultValue: 'MTR 2P',
    pads: [
      { id: '1', label: 'M+', dx: -2.5, dy: 0, shape: 'round', w: 2.6, h: 2.6, drill: 1.3, kind: 'motor' },
      { id: '2', label: 'M-', dx: 2.5, dy: 0, shape: 'round', w: 2.6, h: 2.6, drill: 1.3, kind: 'motor' },
    ],
  },
  {
    type: 'res-0805',
    name: 'Resistor 0805',
    prefix: 'R',
    category: 'passive',
    w: 3.4,
    h: 1.8,
    height3d: 0.7,
    defaultValue: '10kΩ',
    pads: [
      { id: '1', label: '1', dx: -1.1, dy: 0, shape: 'rect', w: 1.1, h: 1.4, kind: 'signal' },
      { id: '2', label: '2', dx: 1.1, dy: 0, shape: 'rect', w: 1.1, h: 1.4, kind: 'signal' },
    ],
  },
  {
    type: 'cap-0805',
    name: 'Capacitor 0805',
    prefix: 'C',
    category: 'passive',
    w: 3.4,
    h: 1.8,
    height3d: 0.85,
    defaultValue: '100nF',
    pads: [
      { id: '1', label: '+', dx: -1.1, dy: 0, shape: 'rect', w: 1.1, h: 1.4, kind: 'power' },
      { id: '2', label: '-', dx: 1.1, dy: 0, shape: 'rect', w: 1.1, h: 1.4, kind: 'ground' },
    ],
  },
  {
    type: 'cap-elec',
    name: 'Electrolytic Cap',
    prefix: 'C',
    category: 'passive',
    w: 6.5,
    h: 6.5,
    height3d: 7.2,
    defaultValue: '470µF',
    pads: [
      { id: '+', label: '+', dx: -1.6, dy: 0, shape: 'rect', w: 1.8, h: 1.8, drill: 0.9, kind: 'power' },
      { id: '-', label: '-', dx: 1.6, dy: 0, shape: 'round', w: 1.8, h: 1.8, drill: 0.9, kind: 'ground' },
    ],
  },
  {
    type: 'led-0805',
    name: 'LED 0805 SMD',
    prefix: 'D',
    category: 'passive',
    w: 3.6,
    h: 1.9,
    height3d: 0.9,
    defaultValue: 'GREEN',
    pads: [
      { id: 'A', label: 'A', dx: -1.15, dy: 0, shape: 'rect', w: 1.1, h: 1.4, kind: 'signal' },
      { id: 'K', label: 'K', dx: 1.15, dy: 0, shape: 'rect', w: 1.1, h: 1.4, kind: 'ground' },
    ],
  },
  {
    type: 'button-smd',
    name: 'Tactile Button SMD',
    prefix: 'SW',
    category: 'connector',
    w: 5.4,
    h: 4.4,
    height3d: 2.2,
    defaultValue: 'RST',
    pads: [
      { id: '1', label: '1', dx: -2.4, dy: -1.2, shape: 'rect', w: 1.3, h: 1.0, kind: 'signal' },
      { id: '2', label: '2', dx: 2.4, dy: -1.2, shape: 'rect', w: 1.3, h: 1.0, kind: 'ground' },
    ],
  },
  {
    type: 'mosfet-to220',
    name: 'N-Ch MOSFET',
    prefix: 'Q',
    category: 'driver',
    w: 9,
    h: 5,
    height3d: 8.5,
    defaultValue: 'IRLZ44N',
    pads: [
      { id: 'G', label: 'G', dx: -2.54, dy: 0, shape: 'rect', w: 1.9, h: 1.9, drill: 1.0, kind: 'signal' },
      { id: 'D', label: 'D', dx: 0, dy: 0, shape: 'round', w: 1.9, h: 1.9, drill: 1.0, kind: 'motor' },
      { id: 'S', label: 'S', dx: 2.54, dy: 0, shape: 'round', w: 1.9, h: 1.9, drill: 1.0, kind: 'ground' },
    ],
  },
  {
    type: 'diode-sma',
    name: 'Schottky Diode',
    prefix: 'D',
    category: 'passive',
    w: 5.2,
    h: 2.8,
    height3d: 1.9,
    defaultValue: 'SS34',
    pads: [
      { id: 'A', label: 'A', dx: -2.0, dy: 0, shape: 'rect', w: 1.5, h: 1.7, kind: 'power' },
      { id: 'K', label: 'K', dx: 2.0, dy: 0, shape: 'rect', w: 1.5, h: 1.7, kind: 'power' },
    ],
  },
  {
    type: 'crystal-16m',
    name: 'Crystal 16MHz',
    prefix: 'Y',
    category: 'passive',
    w: 5.2,
    h: 3.4,
    height3d: 1.1,
    defaultValue: '16MHz',
    pads: [
      { id: '1', label: 'X1', dx: -1.8, dy: 0, shape: 'rect', w: 1.4, h: 1.8, kind: 'signal' },
      { id: '2', label: 'X2', dx: 1.8, dy: 0, shape: 'rect', w: 1.4, h: 1.8, kind: 'signal' },
    ],
  },
  {
    type: 'mpu6050-qfn',
    name: 'MPU6050 IMU QFN',
    prefix: 'U',
    category: 'sensor',
    w: 5.2,
    h: 5.2,
    height3d: 1.0,
    defaultValue: 'MPU6050',
    pads: [
      { id: 'VCC', label: '3V3', dx: -2.2, dy: -1.2, shape: 'rect', w: 1.0, h: 0.9, kind: 'power' },
      { id: 'GND', label: 'GND', dx: -2.2, dy: 1.2, shape: 'rect', w: 1.0, h: 0.9, kind: 'ground' },
      { id: 'SDA', label: 'SDA', dx: 2.2, dy: -1.2, shape: 'rect', w: 1.0, h: 0.9, kind: 'signal' },
      { id: 'SCL', label: 'SCL', dx: 2.2, dy: 1.2, shape: 'rect', w: 1.0, h: 0.9, kind: 'signal' },
    ],
  },
  {
    type: 'relay-5v',
    name: '5V Relay SPDT',
    prefix: 'K',
    category: 'driver',
    w: 16,
    h: 12,
    height3d: 11,
    defaultValue: 'SRD-05VDC',
    pads: [
      { id: 'COIL+', label: '5V', dx: -6.2, dy: -3.8, shape: 'round', w: 2.2, h: 2.2, drill: 1.0, kind: 'power' },
      { id: 'COIL-', label: 'GND', dx: -6.2, dy: 3.8, shape: 'round', w: 2.2, h: 2.2, drill: 1.0, kind: 'ground' },
      { id: 'COM', label: 'COM', dx: 6.2, dy: 0, shape: 'round', w: 2.4, h: 2.4, drill: 1.1, kind: 'motor' },
      { id: 'NO', label: 'NO', dx: 6.2, dy: -4.2, shape: 'round', w: 2.4, h: 2.4, drill: 1.1, kind: 'motor' },
    ],
  },
];

export function getPcbFootprint(type: PcbFootprintType): PcbFootprintDef {
  return PCB_FOOTPRINTS.find((f) => f.type === type) ?? PCB_FOOTPRINTS[0];
}

export function getPadWorldPos(comp: PcbComponent, padId: string): { x: number; y: number } | null {
  const fp = getPcbFootprint(comp.footprint);
  const pad = fp.pads.find((p) => p.id === padId);
  if (!pad) return null;
  const rad = (comp.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: comp.x + pad.dx * cos - pad.dy * sin,
    y: comp.y + pad.dx * sin + pad.dy * cos,
  };
}

/**
 * Generates simple Manhattan copper traces connecting matching nets on a PCB design.
 */
export function autoRoutePcbNets(design: CustomPcbDesign): PcbTrace[] {
  const byNet = new Map<string, Array<{ x: number; y: number; kind: string }>>();
  for (const c of design.components) {
    const fp = getPcbFootprint(c.footprint);
    for (const pad of fp.pads) {
      const net = c.padNets?.[pad.id] ?? (pad.kind === 'ground' ? 'GND' : pad.label === '3V3' ? '3V3' : pad.label === '5V' ? '5V' : '');
      if (!net) continue;
      const pos = getPadWorldPos(c, pad.id);
      if (!pos) continue;
      const arr = byNet.get(net) ?? [];
      arr.push({ x: pos.x, y: pos.y, kind: pad.kind });
      byNet.set(net, arr);
    }
  }

  const traces: PcbTrace[] = [];
  let idx = 1;
  byNet.forEach((points, net) => {
    if (points.length < 2) return;
    const isPower = /^(3V3|5V|12V|VBAT|VS|VCC|GND)$/i.test(net);
    const layer = net === 'GND' ? 'bottom' : 'top';
    const widthMm = isPower ? 0.65 : 0.35;
    // Greedy minimum-spanning-tree chain for clean traces
    const visited = new Set<number>([0]);
    while (visited.size < points.length) {
      let bestDist = Infinity;
      let bestA = 0;
      let bestB = 0;
      visited.forEach((a) => {
        for (let b = 0; b < points.length; b++) {
          if (visited.has(b)) continue;
          const dx = points[a].x - points[b].x;
          const dy = points[a].y - points[b].y;
          const d = dx * dx + dy * dy;
          if (d < bestDist) {
            bestDist = d;
            bestA = a;
            bestB = b;
          }
        }
      });
      visited.add(bestB);
      const p1 = points[bestA];
      const p2 = points[bestB];
      const midX = p1.x;
      traces.push({
        id: `tr_auto_${idx++}`,
        net,
        layer,
        widthMm,
        points:
          Math.abs(p1.x - p2.x) < 0.2 || Math.abs(p1.y - p2.y) < 0.2
            ? [{ x: p1.x, y: p1.y }, { x: p2.x, y: p2.y }]
            : [
                { x: p1.x, y: p1.y },
                { x: midX, y: p2.y },
                { x: p2.x, y: p2.y },
              ],
      });
    }
  });
  return traces;
}

export function createPcbTemplate(
  key: 'blank' | 'motor-shield' | 'flight-controller' | 'sensor-carrier'
): CustomPcbDesign {
  const now = Date.now();
  const makeHoles = (w: number, h: number) => [
    { x: 4, y: 4, diameterMm: 3.2 },
    { x: w - 4, y: 4, diameterMm: 3.2 },
    { x: 4, y: h - 4, diameterMm: 3.2 },
    { x: w - 4, y: h - 4, diameterMm: 3.2 },
  ];

  if (key === 'motor-shield') {
    const base: CustomPcbDesign = {
      id: `pcb_${now}_motor`,
      name: 'ESP32 Dual Motor Shield',
      description: 'Custom 2-layer robotics carrier with ESP32-WROOM-32, L298N driver, 3.3V reg, XT60 & screw terminals.',
      widthMm: 72,
      heightMm: 52,
      solderMask: 'green',
      cornerRadiusMm: 3,
      mountingHoles: makeHoles(72, 52),
      components: [
        { id: 'c_u1', footprint: 'esp32-wroom', designator: 'U1', value: 'ESP32-WROOM', x: 22, y: 26, rotation: 0, layer: 'top', padNets: { '3V3': '3V3', GND: 'GND', G26: 'IN1', G27: 'IN2', G25: 'ENA', G33: 'ENB', SDA: 'SDA', SCL: 'SCL' } },
        { id: 'c_u2', footprint: 'l298n-ic', designator: 'U2', value: 'L298N', x: 52, y: 20, rotation: 0, layer: 'top', padNets: { VS: 'VBAT', GND: 'GND', ENA: 'ENA', IN1: 'IN1', IN2: 'IN2', ENB: 'ENB', OUT1: 'M1+', OUT2: 'M1-', OUT3: 'M2+', OUT4: 'M2-' } },
        { id: 'c_vr1', footprint: 'ams1117', designator: 'VR1', value: '3.3V 1A', x: 38, y: 41, rotation: 0, layer: 'top', padNets: { GND: 'GND', OUT: '3V3', IN: '5V', TAB: '3V3' } },
        { id: 'c_j1', footprint: 'xt60', designator: 'J1', value: 'XT60 3S', x: 54, y: 42, rotation: 0, layer: 'top', padNets: { POS: 'VBAT', NEG: 'GND' } },
        { id: 'c_tb1', footprint: 'screw-2p', designator: 'TB1', value: 'MTR L', x: 46, y: 6.5, rotation: 0, layer: 'top', padNets: { '1': 'M1+', '2': 'M1-' } },
        { id: 'c_tb2', footprint: 'screw-2p', designator: 'TB2', value: 'MTR R', x: 60, y: 6.5, rotation: 0, layer: 'top', padNets: { '1': 'M2+', '2': 'M2-' } },
        { id: 'c_h1', footprint: 'header-1x4', designator: 'H1', value: 'I2C OLED', x: 18, y: 46, rotation: 0, layer: 'top', padNets: { VCC: '3V3', GND: 'GND', SCL: 'SCL', SDA: 'SDA' } },
        { id: 'c_c1', footprint: 'cap-elec', designator: 'C1', value: '470µF', x: 40, y: 26, rotation: 0, layer: 'top', padNets: { '+': 'VBAT', '-': 'GND' } },
        { id: 'c_d1', footprint: 'led-0805', designator: 'D1', value: 'PWR', x: 20, y: 8, rotation: 0, layer: 'top', padNets: { A: '3V3', K: 'GND' } },
        { id: 'c_usb', footprint: 'usb-c', designator: 'J2', value: 'USB-C', x: 6.5, y: 26, rotation: 90, layer: 'top', padNets: { VBUS: '5V', GND: 'GND' } },
      ],
      traces: [],
      vias: [
        { id: 'v1', x: 35, y: 31, diameterMm: 0.9, drillMm: 0.45, net: 'GND' },
        { id: 'v2', x: 44, y: 15, diameterMm: 0.9, drillMm: 0.45, net: 'VBAT' },
      ],
      pinMapNote: 'ENA=G25, ENB=G33, IN1=G26, IN2=G27, I2C=SDA/SCL',
      createdAt: now,
      updatedAt: now,
    };
    base.traces = autoRoutePcbNets(base);
    return base;
  }

  if (key === 'flight-controller') {
    const base: CustomPcbDesign = {
      id: `pcb_${now}_fc`,
      name: 'RoboForge F4 Drone FC',
      description: 'Compact 45×45mm black quadcopter flight controller with ESP32-S3, MPU6050 IMU, USB-C, and 4× ESC pads.',
      widthMm: 46,
      heightMm: 46,
      solderMask: 'black',
      cornerRadiusMm: 4,
      mountingHoles: makeHoles(46, 46),
      components: [
        { id: 'fc_u1', footprint: 'esp32-s3-mini', designator: 'U1', value: 'ESP32-S3', x: 23, y: 23, rotation: 0, layer: 'top', padNets: { '3V3': '3V3', GND: 'GND', SDA: 'SDA', SCL: 'SCL', IO4: 'ESC1', IO5: 'ESC2', IO6: 'ESC3', IO7: 'ESC4' } },
        { id: 'fc_imu', footprint: 'mpu6050-qfn', designator: 'U2', value: 'MPU6050', x: 23, y: 9.5, rotation: 0, layer: 'top', padNets: { VCC: '3V3', GND: 'GND', SDA: 'SDA', SCL: 'SCL' } },
        { id: 'fc_vr', footprint: 'ams1117', designator: 'VR1', value: '3.3V', x: 35, y: 31, rotation: 90, layer: 'top', padNets: { GND: 'GND', OUT: '3V3', IN: '5V', TAB: '3V3' } },
        { id: 'fc_usb', footprint: 'usb-c', designator: 'J1', value: 'USB-C', x: 23, y: 40, rotation: 180, layer: 'top', padNets: { VBUS: '5V', GND: 'GND' } },
        { id: 'fc_h1', footprint: 'header-1x4', designator: 'H1', value: 'ESC1-4', x: 23, y: 35, rotation: 0, layer: 'top', padNets: { VCC: 'ESC1', GND: 'ESC2', SCL: 'ESC3', SDA: 'ESC4' } },
        { id: 'fc_c1', footprint: 'cap-0805', designator: 'C1', value: '100nF', x: 11, y: 20, rotation: 0, layer: 'top', padNets: { '1': '3V3', '2': 'GND' } },
        { id: 'fc_d1', footprint: 'led-0805', designator: 'D1', value: 'ARM', x: 11, y: 28, rotation: 0, layer: 'top', padNets: { A: '3V3', K: 'GND' } },
      ],
      traces: [],
      vias: [{ id: 'fv1', x: 17, y: 15, diameterMm: 0.8, drillMm: 0.4, net: 'GND' }],
      pinMapNote: 'ESC1=IO4, ESC2=IO5, ESC3=IO6, ESC4=IO7, IMU=I2C',
      createdAt: now,
      updatedAt: now,
    };
    base.traces = autoRoutePcbNets(base);
    return base;
  }

  if (key === 'sensor-carrier') {
    const base: CustomPcbDesign = {
      id: `pcb_${now}_sensor`,
      name: 'Blue Sensor Breakout Hub',
      description: 'ATmega328P carrier board with dual I2C headers, barrel power jack, crystal, and reset button.',
      widthMm: 62,
      heightMm: 44,
      solderMask: 'blue',
      cornerRadiusMm: 2.5,
      mountingHoles: makeHoles(62, 44),
      components: [
        { id: 'sc_u1', footprint: 'atmega328p', designator: 'U1', value: 'ATmega328P', x: 31, y: 22, rotation: 0, layer: 'top', padNets: { VCC: '5V', GND: 'GND', SDA: 'SDA', SCL: 'SCL', RST: 'RST' } },
        { id: 'sc_y1', footprint: 'crystal-16m', designator: 'Y1', value: '16MHz', x: 20, y: 22, rotation: 90, layer: 'top', padNets: { '1': 'XT1', '2': 'XT2' } },
        { id: 'sc_sw', footprint: 'button-smd', designator: 'SW1', value: 'RST', x: 46, y: 12, rotation: 0, layer: 'top', padNets: { '1': 'RST', '2': 'GND' } },
        { id: 'sc_h1', footprint: 'header-1x4', designator: 'H1', value: 'I2C A', x: 31, y: 7, rotation: 0, layer: 'top', padNets: { VCC: '5V', GND: 'GND', SCL: 'SCL', SDA: 'SDA' } },
        { id: 'sc_h2', footprint: 'header-1x4', designator: 'H2', value: 'I2C B', x: 31, y: 37, rotation: 0, layer: 'top', padNets: { VCC: '5V', GND: 'GND', SCL: 'SCL', SDA: 'SDA' } },
        { id: 'sc_j1', footprint: 'barrel-jack', designator: 'J1', value: '12V DC', x: 9, y: 14, rotation: 0, layer: 'top', padNets: { VIN: '5V', GND: 'GND' } },
        { id: 'sc_r1', footprint: 'res-0805', designator: 'R1', value: '10kΩ', x: 46, y: 22, rotation: 0, layer: 'top', padNets: { '1': '5V', '2': 'RST' } },
      ],
      traces: [],
      vias: [],
      pinMapNote: 'ATmega328P @ 16MHz, Dual I2C headers',
      createdAt: now,
      updatedAt: now,
    };
    base.traces = autoRoutePcbNets(base);
    return base;
  }

  return {
    id: `pcb_${now}_blank`,
    name: 'Untitled Custom PCB',
    description: 'Blank 2-layer PCB ready for components, traces, or AI generation.',
    widthMm: 60,
    heightMm: 42,
    solderMask: 'green',
    cornerRadiusMm: 2.5,
    mountingHoles: makeHoles(60, 42),
    components: [],
    traces: [],
    vias: [],
    createdAt: now,
    updatedAt: now,
  };
}

const STORAGE_KEY = 'roboforge_custom_pcbs_v1';

export function loadSavedCustomPcbs(): CustomPcbDesign[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (b): b is CustomPcbDesign =>
        Boolean(b && typeof b.id === 'string' && typeof b.name === 'string' && Array.isArray(b.components))
    );
  } catch {
    return [];
  }
}

export function persistCustomPcbs(boards: CustomPcbDesign[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(boards.slice(0, 40)));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function runBasicDrc(design: CustomPcbDesign): { ok: string[]; warn: string[] } {
  const ok: string[] = [];
  const warn: string[] = [];

  if (design.components.length === 0) {
    warn.push('No components placed on the board yet.');
    return { ok, warn };
  }
  ok.push(`${design.components.length} components placed on ${design.widthMm}×${design.heightMm}mm outline.`);

  const hasMcu = design.components.some((c) => getPcbFootprint(c.footprint).category === 'mcu');
  if (hasMcu) ok.push('Microcontroller core present.');
  else warn.push('No microcontroller footprint detected on this board.');

  const hasPower = design.components.some((c) => getPcbFootprint(c.footprint).category === 'power' || ['usb-c', 'barrel-jack', 'xt60'].includes(c.footprint));
  if (hasPower) ok.push('Power entry / regulation stage detected.');
  else warn.push('Consider adding a power connector (USB-C / XT60 / Barrel Jack) or regulator.');

  const outOfBounds = design.components.filter(
    (c) => c.x < 2 || c.y < 2 || c.x > design.widthMm - 2 || c.y > design.heightMm - 2
  );
  if (outOfBounds.length > 0) {
    warn.push(`${outOfBounds.length} component(s) near or outside board edge.`);
  } else {
    ok.push('All components comfortably inside board outline.');
  }

  if (design.traces.length > 0) {
    ok.push(`${design.traces.length} copper trace segment(s) routed (${design.vias.length} vias).`);
  } else {
    warn.push('Zero copper traces routed yet — click Auto-Route or draw manually.');
  }

  return { ok, warn };
}
