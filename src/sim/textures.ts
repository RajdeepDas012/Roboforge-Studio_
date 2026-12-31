import * as THREE from 'three';

export interface ProceduralTextureSet {
  concreteMap: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  carbonMap: THREE.CanvasTexture;
  carbonBump: THREE.CanvasTexture;
  pcbGreenMap: THREE.CanvasTexture;
  pcbBlueMap: THREE.CanvasTexture;
  pcbRedMap: THREE.CanvasTexture;
  pcbBlackMap: THREE.CanvasTexture;
  pcbStmMap: THREE.CanvasTexture;
  pcbPicoMap: THREE.CanvasTexture;
  pcbMegaMap: THREE.CanvasTexture;
  pcbNanoMap: THREE.CanvasTexture;
  pcbEsp8266Map: THREE.CanvasTexture;
  pcbPurpleMap: THREE.CanvasTexture;
  chassisPlateMap: THREE.CanvasTexture;
  hazardMap: THREE.CanvasTexture;
  helipadMap: THREE.CanvasTexture;
  batteryLabelMap: THREE.CanvasTexture;
  battery9vMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  asphaltMap: THREE.CanvasTexture;
  buildingFacadeMap: THREE.CanvasTexture;
  crateWoodMap: THREE.CanvasTexture;
  cardboardMap: THREE.CanvasTexture;
  warehouseFloorMap: THREE.CanvasTexture;
  lcd16x2Map: THREE.CanvasTexture;
  oledMap: THREE.CanvasTexture;
  solarPanelMap: THREE.CanvasTexture;
  breadboardMap: THREE.CanvasTexture;
  sevenSegMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Concrete proving ground tile
  const [concC, concCtx] = makeCanvas(512, 512);
  concCtx.fillStyle = '#c8cfd6';
  concCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 188 + Math.floor(Math.random() * 28);
    concCtx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    concCtx.fillRect(x, y, 2, 2);
  }
  concCtx.strokeStyle = 'rgba(72, 85, 102, 0.25)';
  concCtx.lineWidth = 3;
  concCtx.strokeRect(1.5, 1.5, 509, 509);
  concCtx.strokeStyle = 'rgba(72, 85, 102, 0.08)';
  concCtx.lineWidth = 1;
  for (let g = 128; g < 512; g += 128) {
    concCtx.beginPath();
    concCtx.moveTo(g, 0);
    concCtx.lineTo(g, 512);
    concCtx.stroke();
    concCtx.beginPath();
    concCtx.moveTo(0, g);
    concCtx.lineTo(512, g);
    concCtx.stroke();
  }
  const concreteMap = finalizeTexture(concC, true, maxAnisotropy, 28, 28);

  const [cbC, cbCtx] = makeCanvas(256, 256);
  cbCtx.fillStyle = '#808080';
  cbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2500; i++) {
    const v = 110 + Math.floor(Math.random() * 36);
    cbCtx.fillStyle = `rgb(${v},${v},${v})`;
    cbCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const concreteBump = finalizeTexture(cbC, false, maxAnisotropy, 28, 28);

  // 2. Carbon fiber twill weave
  const [cfC, cfCtx] = makeCanvas(128, 128);
  cfCtx.fillStyle = '#181c22';
  cfCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      const diag = ((x + y) / 8) % 2 === 0;
      cfCtx.fillStyle = diag ? '#2b313b' : '#161a20';
      cfCtx.fillRect(x, y, 7, 7);
      cfCtx.fillStyle = diag ? '#3c4554' : '#202630';
      cfCtx.fillRect(x + 1, y + 1, 5, 2);
    }
  }
  const carbonMap = finalizeTexture(cfC, true, maxAnisotropy, 6, 6);
  const carbonBump = finalizeTexture(cfC, false, maxAnisotropy, 6, 6);

  // 3. High-detail 512x512 photorealistic PCB silkscreen generator
  interface PcbSpec {
    bg: string;
    bgShade: string;
    trace: string;
    traceBright: string;
    title: string;
    subtitle: string;
    leftPins: string[];
    rightPins: string[];
    padColor?: string;
    showCornerHoles?: boolean;
    accentColor?: string;
  }

  function makePhotorealPcb(spec: PcbSpec): THREE.CanvasTexture {
    const [c, ctx] = makeCanvas(512, 512);
    const padColor = spec.padColor ?? '#d9b54c';

    // Subtle solder mask radial sheen gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 512, 512);
    bgGrad.addColorStop(0, spec.bg);
    bgGrad.addColorStop(0.55, spec.bgShade);
    bgGrad.addColorStop(1, spec.bg);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle FR-4 fiberglass weave under solder mask
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 0; y < 512; y += 8) {
      ctx.fillRect(0, y, 512, 2);
    }
    for (let x = 0; x < 512; x += 8) {
      ctx.fillRect(x, 0, 2, 512);
    }

    // Copper ground-pour bus stripes
    ctx.fillStyle = spec.trace;
    ctx.globalAlpha = 0.22;
    ctx.fillRect(58, 70, 396, 372);
    ctx.globalAlpha = 1;

    // Fine 45-degree mitered copper traces fanning from center IC to edge pin pads
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const leftCount = spec.leftPins.length;
    const rightCount = spec.rightPins.length;

    for (let i = 0; i < leftCount; i++) {
      const py = 72 + (i / Math.max(1, leftCount - 1)) * 368;
      const midY = py + (i < leftCount / 2 ? 16 : -16);
      ctx.strokeStyle = i % 3 === 0 ? spec.traceBright : spec.trace;
      ctx.lineWidth = i % 4 === 0 ? 4 : 2.5;
      ctx.beginPath();
      ctx.moveTo(30, py);
      ctx.lineTo(95, py);
      ctx.lineTo(132, midY);
      ctx.lineTo(220, midY);
      ctx.stroke();

      // Tiny via hole along trace
      if (i % 2 === 0) {
        ctx.fillStyle = padColor;
        ctx.beginPath();
        ctx.arc(108, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0d1117';
        ctx.beginPath();
        ctx.arc(108, py, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (let i = 0; i < rightCount; i++) {
      const py = 72 + (i / Math.max(1, rightCount - 1)) * 368;
      const midY = py + (i < rightCount / 2 ? 16 : -16);
      ctx.strokeStyle = i % 3 === 0 ? spec.traceBright : spec.trace;
      ctx.lineWidth = i % 4 === 0 ? 4 : 2.5;
      ctx.beginPath();
      ctx.moveTo(482, py);
      ctx.lineTo(417, py);
      ctx.lineTo(380, midY);
      ctx.lineTo(292, midY);
      ctx.stroke();

      if (i % 2 === 1) {
        ctx.fillStyle = padColor;
        ctx.beginPath();
        ctx.arc(404, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0d1117';
        ctx.beginPath();
        ctx.arc(404, py, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Silkscreen perimeter frame & fiducial marks
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 12, 488, 488);

    // Subtle accent divider bar
    if (spec.accentColor) {
      ctx.fillStyle = spec.accentColor;
      ctx.fillRect(18, 456, 476, 4);
    }

    // SMD component silkscreen footprints scattered naturally
    const smdPositions = [
      [148, 360],
      [176, 360],
      [330, 360],
      [358, 360],
      [152, 120],
      [348, 120],
      [152, 392],
      [338, 392],
    ];
    for (const [sx, sy] of smdPositions) {
      ctx.fillStyle = '#c9d1d9';
      ctx.fillRect(sx - 6, sy - 4, 5, 8);
      ctx.fillRect(sx + 7, sy - 4, 5, 8);
      ctx.fillStyle = '#24292f';
      ctx.fillRect(sx - 1, sy - 3.5, 8, 7);
    }

    // Gold plated edge pin pads + real pin labels
    ctx.font = 'bold 14px monospace';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < leftCount; i++) {
      const py = 72 + (i / Math.max(1, leftCount - 1)) * 368;
      // Outer gold ring
      ctx.fillStyle = padColor;
      ctx.beginPath();
      ctx.arc(28, py, 10.5, 0, Math.PI * 2);
      ctx.fill();
      // Drilled center hole
      ctx.fillStyle = '#090c10';
      ctx.beginPath();
      ctx.arc(28, py, 5.2, 0, Math.PI * 2);
      ctx.fill();
      // Silkscreen label
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.textAlign = 'left';
      ctx.fillText(spec.leftPins[i], 44, py);
    }

    for (let i = 0; i < rightCount; i++) {
      const py = 72 + (i / Math.max(1, rightCount - 1)) * 368;
      ctx.fillStyle = padColor;
      ctx.beginPath();
      ctx.arc(484, py, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090c10';
      ctx.beginPath();
      ctx.arc(484, py, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.textAlign = 'right';
      ctx.fillText(spec.rightPins[i], 468, py);
    }

    // Corner plated mounting holes
    if (spec.showCornerHoles !== false) {
      const holes = [
        [28, 28],
        [484, 28],
        [28, 484],
        [484, 484],
      ];
      for (const [hx, hy] of holes) {
        ctx.fillStyle = padColor;
        ctx.beginPath();
        ctx.arc(hx, hy, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0a0d12';
        ctx.beginPath();
        ctx.arc(hx, hy, 7.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Crisp silkscreen board title & revision stamps
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.font = 'bold 28px monospace';
    ctx.fillText(spec.title, 256, 42);
    ctx.font = 'bold 16px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.fillText(spec.subtitle, 256, 478);

    // EN / BOOT tiny button silkscreen badges
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('RST', 120, 444);
    ctx.fillText('BOOT', 392, 444);

    return finalizeTexture(c, true, maxAnisotropy);
  }

  const pcbGreenMap = makePhotorealPcb({
    bg: '#133a2d',
    bgShade: '#1a4c3b',
    trace: '#20634d',
    traceBright: '#348c6e',
    title: 'ESP32 DEVKIT',
    subtitle: 'WROOM-32 · REV 1.2',
    accentColor: '#d9b54c',
    leftPins: ['3V3', 'EN', 'VP', 'VN', '34', '35', '32', '33', '25', '26', '27', '14', '12', 'GND'],
    rightPins: ['GND', '23', '22', 'TX', 'RX', '21', '19', '18', '5', '17', '16', '4', '0', '2'],
  });

  const pcbBlackMap = makePhotorealPcb({
    bg: '#151920',
    bgShade: '#1e242e',
    trace: '#2c3543',
    traceBright: '#475569',
    title: 'ESP32-S3',
    subtitle: 'WROOM-1 · DUAL USB-C',
    accentColor: '#38bdf8',
    leftPins: ['3V3', 'RST', '4', '5', '6', '7', '15', '16', '17', '18', '8', '9', '10', 'GND'],
    rightPins: ['GND', '43', '44', '1', '2', '42', '41', '40', '39', '38', '37', '36', '35', '5V'],
  });

  const pcbEsp8266Map = makePhotorealPcb({
    bg: '#1b222c',
    bgShade: '#252f3d',
    trace: '#344256',
    traceBright: '#526785',
    title: 'NodeMCU v3',
    subtitle: 'ESP8266 · ESP-12E',
    accentColor: '#f59e0b',
    leftPins: ['A0', 'RSV', 'SD3', 'SD2', 'SD1', 'CMD', 'SD0', 'CLK', 'GND', '3V3', 'EN', 'RST'],
    rightPins: ['D0', 'D1', 'D2', 'D3', 'D4', '3V3', 'GND', 'D5', 'D6', 'D7', 'D8', 'RX'],
  });

  const pcbBlueMap = makePhotorealPcb({
    bg: '#0c5070',
    bgShade: '#12648b',
    trace: '#1979a6',
    traceBright: '#2ea0d1',
    title: 'ARDUINO UNO',
    subtitle: 'R3 · ATmega328P · 5V',
    accentColor: '#eef2f6',
    leftPins: ['IOREF', 'RST', '3V3', '5V', 'GND', 'VIN', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'],
    rightPins: ['SCL', 'SDA', 'AREF', 'GND', 'D13', 'D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6'],
  });

  const pcbMegaMap = makePhotorealPcb({
    bg: '#0b4563',
    bgShade: '#0f5c82',
    trace: '#1775a3',
    traceBright: '#2998cf',
    title: 'MEGA 2560',
    subtitle: 'R3 · 54 I/O · 16 ANA',
    accentColor: '#38bdf8',
    leftPins: ['5V', 'GND', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10', 'A11'],
    rightPins: ['D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13', 'TX', 'RX'],
  });

  const pcbNanoMap = makePhotorealPcb({
    bg: '#0d567c',
    bgShade: '#146f9e',
    trace: '#1b82b8',
    traceBright: '#33a3de',
    title: 'NANO V3',
    subtitle: 'ATmega328P · 16MHz',
    accentColor: '#e2e8f0',
    leftPins: ['D13', '3V3', 'REF', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', '5V', 'GND'],
    rightPins: ['D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'RX', 'TX'],
  });

  const pcbStmMap = makePhotorealPcb({
    bg: '#163d9c',
    bgShade: '#1e4ec4',
    trace: '#2e67eb',
    traceBright: '#60a5fa',
    title: 'STM32F103',
    subtitle: 'BLUE PILL · 72MHz ARM',
    accentColor: '#facc15',
    leftPins: ['B12', 'B13', 'B14', 'B15', 'A8', 'A9', 'A10', 'A11', 'A12', 'A15', 'B3', 'B4', 'GND'],
    rightPins: ['VB', 'C13', 'C14', 'C15', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', '3V3'],
  });

  const pcbPicoMap = makePhotorealPcb({
    bg: '#126330',
    bgShade: '#187c3d',
    trace: '#21994d',
    traceBright: '#4ade80',
    title: 'RPi PICO',
    subtitle: 'RP2040 · DUAL M0+',
    accentColor: '#f8fafc',
    leftPins: ['GP0', 'GP1', 'GND', 'GP2', 'GP3', 'GP4', 'GP5', 'GND', 'GP6', 'GP7', 'GP8', 'GP9', 'GP10'],
    rightPins: ['VBUS', 'VSYS', 'GND', '3V3', 'A2', 'A1', 'A0', 'GP22', 'GP21', 'GP20', 'GP19', 'GP18', 'GP16'],
  });

  const pcbRedMap = makePhotorealPcb({
    bg: '#6d1818',
    bgShade: '#882020',
    trace: '#a42b2b',
    traceBright: '#d44545',
    title: 'L298N',
    subtitle: 'DUAL H-BRIDGE · 2A',
    accentColor: '#facc15',
    leftPins: ['OUT1', 'OUT2', '12V', 'GND', '5V'],
    rightPins: ['OUT3', 'OUT4', 'ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'],
  });

  const pcbPurpleMap = makePhotorealPcb({
    bg: '#3f1d5c',
    bgShade: '#532678',
    trace: '#6b329b',
    traceBright: '#9355c7',
    title: 'GY-BMP280',
    subtitle: 'I2C · 3.3V',
    accentColor: '#e2e8f0',
    leftPins: ['VCC', 'GND', 'SCL', 'SDA'],
    rightPins: ['CSB', 'SDO'],
  });

  // 4. Anodized chassis deck silkscreen
  const [chC, chCtx] = makeCanvas(512, 512);
  chCtx.fillStyle = '#252d38';
  chCtx.fillRect(0, 0, 512, 512);
  chCtx.strokeStyle = 'rgba(255,255,255,0.04)';
  for (let i = 0; i < 512; i += 3) {
    chCtx.beginPath();
    chCtx.moveTo(0, i);
    chCtx.lineTo(512, i);
    chCtx.stroke();
  }
  chCtx.strokeStyle = 'rgba(232,125,42,0.55)';
  chCtx.lineWidth = 4;
  chCtx.strokeRect(18, 18, 476, 476);
  chCtx.fillStyle = '#e87d2a';
  chCtx.beginPath();
  chCtx.moveTo(256, 36);
  chCtx.lineTo(292, 82);
  chCtx.lineTo(220, 82);
  chCtx.closePath();
  chCtx.fill();
  chCtx.fillStyle = '#11161d';
  for (let x = 70; x <= 442; x += 62) {
    for (let y = 110; y <= 430; y += 64) {
      chCtx.beginPath();
      chCtx.roundRect(x - 12, y - 5, 24, 10, 5);
      chCtx.fill();
    }
  }
  const chassisPlateMap = finalizeTexture(chC, true, maxAnisotropy);

  // 5. Hazard chevron stripes
  const [hzC, hzCtx] = makeCanvas(256, 128);
  hzCtx.fillStyle = '#f0a526';
  hzCtx.fillRect(0, 0, 256, 128);
  hzCtx.fillStyle = '#20262e';
  for (let x = -128; x < 384; x += 48) {
    hzCtx.beginPath();
    hzCtx.moveTo(x, 0);
    hzCtx.lineTo(x + 24, 0);
    hzCtx.lineTo(x - 24, 128);
    hzCtx.lineTo(x - 48, 128);
    hzCtx.closePath();
    hzCtx.fill();
  }
  const hazardMap = finalizeTexture(hzC, true, maxAnisotropy, 3, 1);

  // 6. Drone Helipad
  const [hpC, hpCtx] = makeCanvas(512, 512);
  hpCtx.fillStyle = '#333d4b';
  hpCtx.fillRect(0, 0, 512, 512);
  hpCtx.strokeStyle = '#f0a526';
  hpCtx.lineWidth = 22;
  hpCtx.beginPath();
  hpCtx.arc(256, 256, 196, 0, Math.PI * 2);
  hpCtx.stroke();
  hpCtx.strokeStyle = '#eef2f6';
  hpCtx.lineWidth = 6;
  hpCtx.setLineDash([20, 16]);
  hpCtx.beginPath();
  hpCtx.arc(256, 256, 160, 0, Math.PI * 2);
  hpCtx.stroke();
  hpCtx.setLineDash([]);
  hpCtx.fillStyle = '#eef2f6';
  hpCtx.fillRect(178, 146, 36, 220);
  hpCtx.fillRect(298, 146, 36, 220);
  hpCtx.fillRect(178, 238, 156, 36);
  const helipadMap = finalizeTexture(hpC, true, maxAnisotropy);

  // 7. LiPo battery label
  const [btC, btCtx] = makeCanvas(256, 128);
  btCtx.fillStyle = '#1e293b';
  btCtx.fillRect(0, 0, 256, 128);
  btCtx.fillStyle = '#e87d2a';
  btCtx.fillRect(0, 0, 256, 22);
  btCtx.fillStyle = '#ffffff';
  btCtx.font = 'bold 28px sans-serif';
  btCtx.fillText('LiPo 3S', 18, 66);
  btCtx.fillStyle = '#cbd5e1';
  btCtx.font = 'bold 18px monospace';
  btCtx.fillText('11.1V · 2200mAh', 18, 98);
  const batteryLabelMap = finalizeTexture(btC, true, maxAnisotropy);

  // 7b. Classic 9V battery label
  const [b9C, b9Ctx] = makeCanvas(256, 256);
  b9Ctx.fillStyle = '#11161d';
  b9Ctx.fillRect(0, 0, 256, 256);
  b9Ctx.fillStyle = '#d4a02c';
  b9Ctx.fillRect(0, 0, 256, 86);
  b9Ctx.fillStyle = '#0f172a';
  b9Ctx.font = 'bold 54px sans-serif';
  b9Ctx.textAlign = 'center';
  b9Ctx.fillText('9V', 128, 62);
  b9Ctx.fillStyle = '#f8fafc';
  b9Ctx.font = 'bold 26px monospace';
  b9Ctx.fillText('ALKALINE', 128, 146);
  b9Ctx.fillStyle = '#f59e0b';
  b9Ctx.font = 'bold 22px monospace';
  b9Ctx.fillText('6LR61 · + / -', 128, 198);
  const battery9vMap = finalizeTexture(b9C, true, maxAnisotropy);

  // 8. Soft radial contact shadow
  const [csC, csCtx] = makeCanvas(128, 128);
  const grad = csCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 15, 24, 0.58)');
  grad.addColorStop(0.55, 'rgba(10, 15, 24, 0.22)');
  grad.addColorStop(1, 'rgba(10, 15, 24, 0.0)');
  csCtx.fillStyle = grad;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = finalizeTexture(csC, true, maxAnisotropy);

  // 9. City street asphalt grain
  const [asC, asCtx] = makeCanvas(256, 256);
  asCtx.fillStyle = '#363b42';
  asCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3600; i++) {
    const v = 42 + Math.floor(Math.random() * 28);
    asCtx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
    asCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const asphaltMap = finalizeTexture(asC, true, maxAnisotropy, 6, 6);

  // 10. Architectural building facade with window grid
  const [bfC, bfCtx] = makeCanvas(256, 512);
  bfCtx.fillStyle = '#cfd6de';
  bfCtx.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 64) {
    bfCtx.fillStyle = '#aeb8c4';
    bfCtx.fillRect(0, y, 256, 5);
  }
  bfCtx.fillStyle = '#637080';
  bfCtx.fillRect(0, 448, 256, 64);
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 4; col++) {
      const wx = 18 + col * 58;
      const wy = 16 + row * 64;
      const lit = (row * 7 + col * 11) % 5 === 0;
      bfCtx.fillStyle = lit ? '#e9d8a6' : '#415a77';
      bfCtx.fillRect(wx, wy, 40, 38);
      bfCtx.fillStyle = lit ? 'rgba(255,255,255,0.22)' : 'rgba(186,216,245,0.26)';
      bfCtx.fillRect(wx + 2, wy + 2, 16, 34);
      bfCtx.strokeStyle = '#8b98a8';
      bfCtx.lineWidth = 2;
      bfCtx.strokeRect(wx, wy, 40, 38);
    }
  }
  const buildingFacadeMap = finalizeTexture(bfC, true, maxAnisotropy, 1, 1);

  // 11. Wooden shipping crate
  const [cwC, cwCtx] = makeCanvas(256, 256);
  cwCtx.fillStyle = '#b98954';
  cwCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 32) {
    cwCtx.fillStyle = i % 64 === 0 ? 'rgba(85,55,25,0.12)' : 'rgba(255,230,190,0.08)';
    cwCtx.fillRect(0, i, 256, 30);
    cwCtx.strokeStyle = 'rgba(72,46,20,0.35)';
    cwCtx.lineWidth = 2;
    cwCtx.beginPath();
    cwCtx.moveTo(0, i);
    cwCtx.lineTo(256, i);
    cwCtx.stroke();
  }
  cwCtx.strokeStyle = '#8d6237';
  cwCtx.lineWidth = 22;
  cwCtx.strokeRect(11, 11, 234, 234);
  cwCtx.lineWidth = 14;
  cwCtx.beginPath();
  cwCtx.moveTo(20, 236);
  cwCtx.lineTo(236, 20);
  cwCtx.stroke();
  cwCtx.fillStyle = '#3d2814';
  cwCtx.font = 'bold 20px monospace';
  cwCtx.fillText('TEST', 34, 54);
  const crateWoodMap = finalizeTexture(cwC, true, maxAnisotropy);

  // 12. Corrugated cardboard carton
  const [cbxC, cbxCtx] = makeCanvas(256, 256);
  cbxCtx.fillStyle = '#c89b6e';
  cbxCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    cbxCtx.fillStyle = 'rgba(90,55,25,0.06)';
    cbxCtx.fillRect(Math.random() * 256, Math.random() * 256, 10, 2);
  }
  cbxCtx.fillStyle = 'rgba(235,212,175,0.75)';
  cbxCtx.fillRect(0, 112, 256, 30);
  cbxCtx.fillStyle = '#f1f5f9';
  cbxCtx.fillRect(156, 30, 74, 52);
  cbxCtx.fillStyle = '#1e293b';
  for (let b = 166; b < 220; b += 7) {
    cbxCtx.fillRect(b, 44, (b % 3) + 2, 26);
  }
  cbxCtx.fillStyle = '#5a3a1d';
  cbxCtx.fillRect(28, 198, 42, 6);
  const cardboardMap = finalizeTexture(cbxC, true, maxAnisotropy);

  // 13. Industrial epoxy warehouse bay floor
  const [wfC, wfCtx] = makeCanvas(512, 512);
  wfCtx.fillStyle = '#7e8894';
  wfCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2400; i++) {
    const v = 118 + Math.floor(Math.random() * 20);
    wfCtx.fillStyle = `rgb(${v},${v + 5},${v + 12})`;
    wfCtx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
  }
  wfCtx.strokeStyle = 'rgba(42,50,62,0.28)';
  wfCtx.lineWidth = 4;
  wfCtx.strokeRect(2, 2, 508, 508);
  wfCtx.strokeStyle = 'rgba(240,165,38,0.45)';
  wfCtx.lineWidth = 6;
  wfCtx.setLineDash([28, 22]);
  wfCtx.beginPath();
  wfCtx.moveTo(256, 0);
  wfCtx.lineTo(256, 512);
  wfCtx.stroke();
  wfCtx.setLineDash([]);
  const warehouseFloorMap = finalizeTexture(wfC, true, maxAnisotropy, 5, 8);

  // 14. 16x2 Backlit Green LCD Screen Texture
  const [lcdC, lcdCtx] = makeCanvas(512, 160);
  lcdCtx.fillStyle = '#7da82e';
  lcdCtx.fillRect(0, 0, 512, 160);
  // Subtle character matrix cell grid
  lcdCtx.fillStyle = 'rgba(20, 42, 8, 0.14)';
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 16; col++) {
      lcdCtx.fillRect(18 + col * 30, 20 + row * 66, 24, 52);
    }
  }
  lcdCtx.fillStyle = '#182b0c';
  lcdCtx.font = 'bold 34px monospace';
  lcdCtx.fillText('ROBOFORGE 16x2', 28, 58);
  lcdCtx.fillText('I2C:0x27 READY', 28, 124);
  const lcd16x2Map = finalizeTexture(lcdC, true, maxAnisotropy);

  // 15. 0.96" OLED SSD1306 dual-color display texture
  const [olC, olCtx] = makeCanvas(256, 128);
  olCtx.fillStyle = '#070a0f';
  olCtx.fillRect(0, 0, 256, 128);
  olCtx.fillStyle = '#facc15';
  olCtx.font = 'bold 20px monospace';
  olCtx.fillText('SSD1306 OLED', 14, 24);
  olCtx.strokeStyle = '#38bdf8';
  olCtx.lineWidth = 2;
  olCtx.beginPath();
  olCtx.moveTo(12, 34);
  olCtx.lineTo(244, 34);
  olCtx.stroke();
  olCtx.fillStyle = '#38bdf8';
  olCtx.font = 'bold 22px monospace';
  olCtx.fillText('SONAR: 142cm', 14, 70);
  olCtx.font = '16px monospace';
  olCtx.fillText('MODE: AUTONOMOUS', 14, 102);
  const oledMap = finalizeTexture(olC, true, maxAnisotropy);

  // 16. Monocrystalline Solar Panel 6V grid
  const [spC, spCtx] = makeCanvas(512, 512);
  spCtx.fillStyle = '#0f1d38';
  spCtx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 6; col++) {
      const cx = 12 + col * 82;
      const cy = 12 + row * 124;
      const cellGrad = spCtx.createLinearGradient(cx, cy, cx + 76, cy + 116);
      cellGrad.addColorStop(0, '#132a52');
      cellGrad.addColorStop(0.5, '#193b70');
      cellGrad.addColorStop(1, '#102447');
      spCtx.fillStyle = cellGrad;
      spCtx.fillRect(cx, cy, 76, 116);
      // Fine silver fingers
      spCtx.fillStyle = 'rgba(203,213,225,0.28)';
      for (let fy = cy + 8; fy < cy + 114; fy += 9) {
        spCtx.fillRect(cx, fy, 76, 1);
      }
      // Two bright vertical busbars
      spCtx.fillStyle = '#cbd5e1';
      spCtx.fillRect(cx + 22, cy, 2.5, 116);
      spCtx.fillRect(cx + 52, cy, 2.5, 116);
    }
  }
  const solarPanelMap = finalizeTexture(spC, true, maxAnisotropy);

  // 17. Solderless Half Breadboard (400-pt)
  const [bbC, bbCtx] = makeCanvas(512, 320);
  bbCtx.fillStyle = '#eef2f5';
  bbCtx.fillRect(0, 0, 512, 320);
  // Power rail stripes
  bbCtx.fillStyle = '#dc2626';
  bbCtx.fillRect(16, 18, 480, 4);
  bbCtx.fillRect(16, 298, 480, 4);
  bbCtx.fillStyle = '#2563eb';
  bbCtx.fillRect(16, 52, 480, 4);
  bbCtx.fillRect(16, 264, 480, 4);
  // Center DIP ravine trench
  bbCtx.fillStyle = '#d1d8e0';
  bbCtx.fillRect(16, 148, 480, 24);
  // Tie-point square holes
  bbCtx.fillStyle = '#1e242c';
  for (let col = 0; col < 30; col++) {
    const x = 24 + col * 15.8;
    // Top & bottom rails
    bbCtx.fillRect(x, 28, 6, 6);
    bbCtx.fillRect(x, 40, 6, 6);
    bbCtx.fillRect(x, 274, 6, 6);
    bbCtx.fillRect(x, 286, 6, 6);
    // Main strips A-E and F-J
    for (let r = 0; r < 5; r++) {
      bbCtx.fillRect(x, 70 + r * 14.5, 6, 6);
      bbCtx.fillRect(x, 184 + r * 14.5, 6, 6);
    }
  }
  const breadboardMap = finalizeTexture(bbC, true, maxAnisotropy);

  // 18. Single-digit red 7-segment display
  const [ssC, ssCtx] = makeCanvas(128, 192);
  ssCtx.fillStyle = '#181c22';
  ssCtx.fillRect(0, 0, 128, 192);
  const drawSeg = (x: number, y: number, w: number, h: number, on: boolean) => {
    ssCtx.fillStyle = on ? '#ef4444' : '#311a1d';
    ssCtx.fillRect(x, y, w, h);
  };
  drawSeg(32, 20, 64, 14, true); // A
  drawSeg(92, 34, 14, 54, true); // B
  drawSeg(92, 102, 14, 54, true); // C
  drawSeg(32, 156, 64, 14, true); // D
  drawSeg(22, 102, 14, 54, false); // E
  drawSeg(22, 34, 14, 54, true); // F
  drawSeg(32, 88, 64, 14, true); // G
  ssCtx.fillStyle = '#ef4444';
  ssCtx.beginPath();
  ssCtx.arc(112, 162, 6, 0, Math.PI * 2);
  ssCtx.fill();
  const sevenSegMap = finalizeTexture(ssC, true, maxAnisotropy);

  return {
    concreteMap,
    concreteBump,
    carbonMap,
    carbonBump,
    pcbGreenMap,
    pcbBlueMap,
    pcbRedMap,
    pcbBlackMap,
    pcbStmMap,
    pcbPicoMap,
    pcbMegaMap,
    pcbNanoMap,
    pcbEsp8266Map,
    pcbPurpleMap,
    chassisPlateMap,
    hazardMap,
    helipadMap,
    batteryLabelMap,
    battery9vMap,
    contactShadowMap,
    asphaltMap,
    buildingFacadeMap,
    crateWoodMap,
    cardboardMap,
    warehouseFloorMap,
    lcd16x2Map,
    oledMap,
    solarPanelMap,
    breadboardMap,
    sevenSegMap,
    dispose: () => {
      concreteMap.dispose();
      concreteBump.dispose();
      carbonMap.dispose();
      carbonBump.dispose();
      pcbGreenMap.dispose();
      pcbBlueMap.dispose();
      pcbRedMap.dispose();
      pcbBlackMap.dispose();
      pcbStmMap.dispose();
      pcbPicoMap.dispose();
      pcbMegaMap.dispose();
      pcbNanoMap.dispose();
      pcbEsp8266Map.dispose();
      pcbPurpleMap.dispose();
      chassisPlateMap.dispose();
      hazardMap.dispose();
      helipadMap.dispose();
      batteryLabelMap.dispose();
      battery9vMap.dispose();
      contactShadowMap.dispose();
      asphaltMap.dispose();
      buildingFacadeMap.dispose();
      crateWoodMap.dispose();
      cardboardMap.dispose();
      warehouseFloorMap.dispose();
      lcd16x2Map.dispose();
      oledMap.dispose();
      solarPanelMap.dispose();
      breadboardMap.dispose();
      sevenSegMap.dispose();
    },
  };
}
