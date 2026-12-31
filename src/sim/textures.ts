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
  pcbBumpMap: THREE.CanvasTexture;
  pcbStmMap: THREE.CanvasTexture;
  pcbPicoMap: THREE.CanvasTexture;
  pcbMegaMap: THREE.CanvasTexture;
  pcbNanoMap: THREE.CanvasTexture;
  pcbEsp8266Map: THREE.CanvasTexture;
  pcbPurpleMap: THREE.CanvasTexture;
  chassisPlateMap: THREE.CanvasTexture;
  chassisBumpMap: THREE.CanvasTexture;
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

  // 2. High-detail 2x2 diagonal twill carbon fiber weave + bump map
  const [cfC, cfCtx] = makeCanvas(256, 256);
  const [cfbC, cfbCtx] = makeCanvas(256, 256);
  cfCtx.fillStyle = '#14171c';
  cfCtx.fillRect(0, 0, 256, 256);
  cfbCtx.fillStyle = '#404040';
  cfbCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    for (let x = 0; x < 256; x += 8) {
      const phase = ((x / 8) + (y / 8)) % 4;
      const bright = phase < 2;
      const grad = cfCtx.createLinearGradient(x, y, bright ? x + 8 : x, bright ? y : y + 8);
      if (bright) {
        grad.addColorStop(0, '#1e242e');
        grad.addColorStop(0.45, '#3b4454');
        grad.addColorStop(0.55, '#4b5566');
        grad.addColorStop(1, '#1b2029');
      } else {
        grad.addColorStop(0, '#11141a');
        grad.addColorStop(0.5, '#252b36');
        grad.addColorStop(1, '#101318');
      }
      cfCtx.fillStyle = grad;
      cfCtx.fillRect(x, y, 7.5, 7.5);
      // Individual carbon tow micro-lines
      cfCtx.fillStyle = 'rgba(255,255,255,0.04)';
      if (bright) cfCtx.fillRect(x, y + 3, 7.5, 1);
      else cfCtx.fillRect(x + 3, y, 1, 7.5);

      cfbCtx.fillStyle = bright ? '#c8c8c8' : '#686868';
      cfbCtx.fillRect(x + 0.5, y + 0.5, 7, 7);
    }
  }
  const carbonMap = finalizeTexture(cfC, true, maxAnisotropy, 5, 5);
  const carbonBump = finalizeTexture(cfbC, false, maxAnisotropy, 5, 5);

  // 2b. Shared 512x512 PCB copper trace & pad bump map for realistic specular relief
  const [pbC, pbCtx] = makeCanvas(512, 512);
  pbCtx.fillStyle = '#606060';
  pbCtx.fillRect(0, 0, 512, 512);
  // Subtle FR-4 diagonal fiberglass cloth texture
  pbCtx.fillStyle = '#6a6a6a';
  for (let i = 0; i < 512; i += 6) {
    pbCtx.fillRect(0, i, 512, 1.5);
    pbCtx.fillRect(i, 0, 1.5, 512);
  }
  // Raised copper trace veins & gold edge pads
  pbCtx.strokeStyle = '#9a9a9a';
  pbCtx.lineWidth = 3;
  for (let i = 0; i < 14; i++) {
    const py = 68 + (i / 13) * 376;
    pbCtx.beginPath();
    pbCtx.moveTo(28, py);
    pbCtx.lineTo(110, py);
    pbCtx.lineTo(155, py + (i < 7 ? 14 : -14));
    pbCtx.lineTo(220, py + (i < 7 ? 14 : -14));
    pbCtx.stroke();
    pbCtx.beginPath();
    pbCtx.moveTo(484, py);
    pbCtx.lineTo(402, py);
    pbCtx.lineTo(357, py + (i < 7 ? 14 : -14));
    pbCtx.lineTo(292, py + (i < 7 ? 14 : -14));
    pbCtx.stroke();
    pbCtx.fillStyle = '#ececec';
    pbCtx.beginPath();
    pbCtx.arc(28, py, 10, 0, Math.PI * 2);
    pbCtx.arc(484, py, 10, 0, Math.PI * 2);
    pbCtx.fill();
    pbCtx.fillStyle = '#181818';
    pbCtx.beginPath();
    pbCtx.arc(28, py, 5, 0, Math.PI * 2);
    pbCtx.arc(484, py, 5, 0, Math.PI * 2);
    pbCtx.fill();
  }
  const pcbBumpMap = finalizeTexture(pbC, false, maxAnisotropy);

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
    const [c, ctx] = makeCanvas(1024, 1024);
    ctx.scale(2, 2);
    const padColor = spec.padColor ?? '#dfb84f';

    // Deep glossy solder mask gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 512, 512);
    bgGrad.addColorStop(0, spec.bg);
    bgGrad.addColorStop(0.5, spec.bgShade);
    bgGrad.addColorStop(1, spec.bg);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 512, 512);

    // Authentic FR-4 fiberglass woven core visible through solder mask
    ctx.fillStyle = 'rgba(255,255,255,0.022)';
    for (let y = 0; y < 512; y += 6) ctx.fillRect(0, y, 512, 1.5);
    for (let x = 0; x < 512; x += 6) ctx.fillRect(x, 0, 1.5, 512);

    // Ground pour plane with subtle cross-hatched copper relief
    ctx.fillStyle = spec.trace;
    ctx.globalAlpha = 0.24;
    ctx.fillRect(54, 64, 404, 384);
    ctx.strokeStyle = 'rgba(255,255,255,0.035)';
    ctx.lineWidth = 1;
    for (let h = -300; h < 600; h += 16) {
      ctx.beginPath();
      ctx.moveTo(54 + h, 64);
      ctx.lineTo(54 + h + 384, 448);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Fine 45-degree mitered serpentine copper traces + stitched via arrays
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const leftCount = spec.leftPins.length;
    const rightCount = spec.rightPins.length;

    const drawVia = (vx: number, vy: number, r = 4.2) => {
      ctx.fillStyle = padColor;
      ctx.beginPath();
      ctx.arc(vx, vy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090c10';
      ctx.beginPath();
      ctx.arc(vx, vy, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    };

    for (let i = 0; i < leftCount; i++) {
      const py = 72 + (i / Math.max(1, leftCount - 1)) * 368;
      const midY = py + (i < leftCount / 2 ? 18 : -18);
      // Darker copper halo edge for real raised-trace depth
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = (i % 4 === 0 ? 4.4 : 2.8) + 1.8;
      ctx.beginPath();
      ctx.moveTo(30, py);
      ctx.lineTo(92, py);
      ctx.lineTo(132, midY);
      ctx.lineTo(222, midY);
      ctx.stroke();

      ctx.strokeStyle = i % 3 === 0 ? spec.traceBright : spec.trace;
      ctx.lineWidth = i % 4 === 0 ? 4.0 : 2.4;
      ctx.beginPath();
      ctx.moveTo(30, py);
      ctx.lineTo(92, py);
      ctx.lineTo(132, midY);
      ctx.lineTo(222, midY);
      ctx.stroke();

      if (i % 2 === 0) drawVia(106, py, 4.4);
      if (i % 3 === 1) drawVia(144, midY, 3.6);
    }

    for (let i = 0; i < rightCount; i++) {
      const py = 72 + (i / Math.max(1, rightCount - 1)) * 368;
      const midY = py + (i < rightCount / 2 ? 18 : -18);
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = (i % 4 === 0 ? 4.4 : 2.8) + 1.8;
      ctx.beginPath();
      ctx.moveTo(482, py);
      ctx.lineTo(420, py);
      ctx.lineTo(380, midY);
      ctx.lineTo(290, midY);
      ctx.stroke();

      ctx.strokeStyle = i % 3 === 0 ? spec.traceBright : spec.trace;
      ctx.lineWidth = i % 4 === 0 ? 4.0 : 2.4;
      ctx.beginPath();
      ctx.moveTo(482, py);
      ctx.lineTo(420, py);
      ctx.lineTo(380, midY);
      ctx.lineTo(290, midY);
      ctx.stroke();

      if (i % 2 === 1) drawVia(406, py, 4.4);
      if (i % 3 === 0) drawVia(368, midY, 3.6);
    }

    // Ground plane perimeter stitching vias
    for (let s = 88; s <= 424; s += 42) {
      drawVia(s, 62, 2.8);
      drawVia(s, 450, 2.8);
    }

    // Crisp dual silkscreen border frame
    ctx.strokeStyle = 'rgba(255,255,255,0.78)';
    ctx.lineWidth = 2.6;
    ctx.strokeRect(10, 10, 492, 492);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(16, 16, 480, 480);

    // Subtle accent divider bar
    if (spec.accentColor) {
      ctx.fillStyle = spec.accentColor;
      ctx.fillRect(18, 456, 476, 3.5);
    }

    // SMD component bank silkscreens with tin solder fillets & component codes
    const smdBank: Array<[number, number, string, string]> = [
      [142, 118, '#b8860b', 'C1'],
      [172, 118, '#b8860b', 'C2'],
      [338, 118, '#1e293b', 'R1'],
      [368, 118, '#1e293b', 'R2'],
      [142, 356, '#1e293b', 'R3'],
      [172, 356, '#1e293b', 'R4'],
      [202, 356, '#b8860b', 'C3'],
      [310, 356, '#b8860b', 'C4'],
      [340, 356, '#1e293b', 'R5'],
      [370, 356, '#1e293b', 'R6'],
      [148, 392, '#b8860b', 'C5'],
      [178, 392, '#1e293b', 'D1'],
      [336, 392, '#1e293b', 'R7'],
      [366, 392, '#b8860b', 'C6'],
    ];
    ctx.font = 'bold 7.5px monospace';
    ctx.textAlign = 'center';
    for (const [sx, sy, bodyCol, ref] of smdBank) {
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(sx - 10, sy - 6.5, 24, 13);
      ctx.fillStyle = '#d1d5db';
      ctx.fillRect(sx - 8, sy - 4.5, 6, 9);
      ctx.fillRect(sx + 6, sy - 4.5, 6, 9);
      ctx.fillStyle = bodyCol;
      ctx.fillRect(sx - 2, sy - 4, 8, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillText(ref, sx + 2, sy - 9);
    }

    // Mini silkscreen QR matrix + CE/RoHS/Pb-free stamps for authentic factory look
    const qx = 236;
    const qy = 398;
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillRect(qx - 2, qy - 2, 40, 40);
    ctx.fillStyle = spec.bg;
    for (let r = 0; r < 6; r++) {
      for (let col = 0; col < 6; col++) {
        if ((r * 7 + col * 11 + spec.title.length) % 2 === 0 || (r < 2 && col < 2)) {
          ctx.fillRect(qx + col * 6, qy + r * 6, 5, 5);
        }
      }
    }
    ctx.font = 'bold 9px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.textAlign = 'left';
    ctx.fillText('CE  RoHS  Pb-FREE', 110, 424);
    ctx.textAlign = 'right';
    ctx.fillText('ENIG · 1.6mm FR4', 402, 424);

    // Gold ENIG plated edge pin pads + crisp pin labels
    ctx.font = 'bold 13.5px monospace';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < leftCount; i++) {
      const py = 72 + (i / Math.max(1, leftCount - 1)) * 368;
      // Outer ring shadow + gold pad + inner drill hole
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.arc(28, py, 12.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = padColor;
      ctx.beginPath();
      ctx.arc(28, py, 10.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090c10';
      ctx.beginPath();
      ctx.arc(28, py, 5.2, 0, Math.PI * 2);
      ctx.fill();
      // Crisp white pin silkscreen
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.textAlign = 'left';
      ctx.fillText(spec.leftPins[i], 45, py);
    }

    for (let i = 0; i < rightCount; i++) {
      const py = 72 + (i / Math.max(1, rightCount - 1)) * 368;
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.arc(484, py, 12.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = padColor;
      ctx.beginPath();
      ctx.arc(484, py, 10.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090c10';
      ctx.beginPath();
      ctx.arc(484, py, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.textAlign = 'right';
      ctx.fillText(spec.rightPins[i], 467, py);
    }

    // Corner plated M2.5 mounting holes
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
        ctx.arc(hx, hy, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0a0d12';
        ctx.beginPath();
        ctx.arc(hx, hy, 7.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Crisp silkscreen board title & revision stamps
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.97)';
    ctx.font = 'bold 28px monospace';
    ctx.fillText(spec.title, 256, 40);
    ctx.font = 'bold 15px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    ctx.fillText(spec.subtitle, 256, 478);

    // Pin 1 marker triangle & RST/BOOT legends
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(46, 54);
    ctx.lineTo(54, 46);
    ctx.lineTo(54, 62);
    ctx.closePath();
    ctx.fill();

    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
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

  // 4. Ultra-detailed 1024x1024 CNC anodized aluminum chassis deck + matching bump map
  const [chC, chCtx] = makeCanvas(1024, 1024);
  const [chbC, chbCtx] = makeCanvas(1024, 1024);
  chCtx.scale(2, 2);
  chbCtx.scale(2, 2);

  const chGrad = chCtx.createLinearGradient(0, 0, 512, 512);
  chGrad.addColorStop(0, '#2c3440');
  chGrad.addColorStop(0.5, '#202630');
  chGrad.addColorStop(1, '#2a323e');
  chCtx.fillStyle = chGrad;
  chCtx.fillRect(0, 0, 512, 512);
  chbCtx.fillStyle = '#909090';
  chbCtx.fillRect(0, 0, 512, 512);

  // Fine brushed directional aluminum grain
  for (let i = 0; i < 512; i += 2) {
    const a = 0.02 + Math.random() * 0.045;
    chCtx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    chCtx.fillRect(0, i, 512, 1);
    const bv = 136 + Math.floor(Math.random() * 18);
    chbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    chbCtx.fillRect(0, i, 512, 1);
  }

  // Chamfered perimeter border + safety orange pinstripe + corner bolt bosses
  chCtx.strokeStyle = 'rgba(232,125,42,0.72)';
  chCtx.lineWidth = 3.5;
  chCtx.strokeRect(14, 14, 484, 484);
  chCtx.strokeStyle = 'rgba(255,255,255,0.14)';
  chCtx.lineWidth = 1;
  chCtx.strokeRect(22, 22, 468, 468);

  // Subtle metric grid / laser-etched alignment ticks
  chCtx.strokeStyle = 'rgba(255,255,255,0.08)';
  chCtx.lineWidth = 1;
  for (let g = 64; g < 512; g += 64) {
    chCtx.beginPath();
    chCtx.moveTo(g, 24);
    chCtx.lineTo(g, 488);
    chCtx.stroke();
    chCtx.beginPath();
    chCtx.moveTo(24, g);
    chCtx.lineTo(488, g);
    chCtx.stroke();
  }

  // Forward heading chevron & laser-engraved chassis code
  chCtx.fillStyle = '#e87d2a';
  chCtx.beginPath();
  chCtx.moveTo(256, 30);
  chCtx.lineTo(288, 72);
  chCtx.lineTo(268, 72);
  chCtx.lineTo(256, 56);
  chCtx.lineTo(244, 72);
  chCtx.lineTo(224, 72);
  chCtx.closePath();
  chCtx.fill();

  chCtx.fillStyle = 'rgba(226,232,240,0.72)';
  chCtx.font = 'bold 14px monospace';
  chCtx.textAlign = 'center';
  chCtx.fillText('ROBOFORGE · CNC 6061-T6 · REV 3', 256, 488);

  // Metric millimeter scale ruler along left/right edges
  chCtx.fillStyle = 'rgba(226,232,240,0.5)';
  for (let ry = 80; ry <= 432; ry += 16) {
    const major = (ry - 80) % 64 === 0;
    chCtx.fillRect(26, ry, major ? 12 : 6, 1.5);
    chCtx.fillRect(486 - (major ? 12 : 6), ry, major ? 12 : 6, 1.5);
  }

  // Machined M3 slotted mounting cutouts (visible depth in both albedo & bump)
  for (let x = 72; x <= 440; x += 61.3) {
    for (let y = 104; y <= 432; y += 64) {
      chCtx.fillStyle = '#3b4554';
      chCtx.beginPath();
      chCtx.roundRect(x - 14, y - 7, 28, 14, 7);
      chCtx.fill();
      chCtx.fillStyle = '#0e1218';
      chCtx.beginPath();
      chCtx.roundRect(x - 11, y - 4.5, 22, 9, 4.5);
      chCtx.fill();

      chbCtx.fillStyle = '#202020';
      chbCtx.beginPath();
      chbCtx.roundRect(x - 12, y - 5, 24, 10, 5);
      chbCtx.fill();
    }
  }

  // Center cable pass-through grommet slot
  chCtx.fillStyle = '#141920';
  chCtx.strokeStyle = '#64748b';
  chCtx.lineWidth = 2;
  chCtx.beginPath();
  chCtx.roundRect(216, 226, 80, 60, 12);
  chCtx.fill();
  chCtx.stroke();
  chbCtx.fillStyle = '#101010';
  chbCtx.beginPath();
  chbCtx.roundRect(218, 228, 76, 56, 10);
  chbCtx.fill();

  const chassisPlateMap = finalizeTexture(chC, true, maxAnisotropy);
  const chassisBumpMap = finalizeTexture(chbC, false, maxAnisotropy);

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

  // 17. High-detail 1024x640 Solderless Breadboard with row numbers, letters & beveled tie-points
  const [bbC, bbCtx] = makeCanvas(1024, 640);
  bbCtx.scale(2, 2);
  bbCtx.fillStyle = '#eef2f5';
  bbCtx.fillRect(0, 0, 512, 320);
  // Subtle ABS mold shading on edges
  const bbEdge = bbCtx.createLinearGradient(0, 0, 0, 320);
  bbEdge.addColorStop(0, 'rgba(0,0,0,0.06)');
  bbEdge.addColorStop(0.06, 'rgba(255,255,255,0)');
  bbEdge.addColorStop(0.94, 'rgba(255,255,255,0)');
  bbEdge.addColorStop(1, 'rgba(0,0,0,0.08)');
  bbCtx.fillStyle = bbEdge;
  bbCtx.fillRect(0, 0, 512, 320);
  // Power rail stripes + polarity symbols
  bbCtx.fillStyle = '#dc2626';
  bbCtx.fillRect(16, 16, 480, 4);
  bbCtx.fillRect(16, 298, 480, 4);
  bbCtx.fillStyle = '#2563eb';
  bbCtx.fillRect(16, 52, 480, 4);
  bbCtx.fillRect(16, 264, 480, 4);
  bbCtx.font = 'bold 11px monospace';
  bbCtx.textAlign = 'center';
  bbCtx.fillStyle = '#dc2626';
  bbCtx.fillText('+', 10, 30);
  bbCtx.fillText('+', 502, 30);
  bbCtx.fillText('+', 10, 290);
  bbCtx.fillStyle = '#2563eb';
  bbCtx.fillText('-', 10, 45);
  bbCtx.fillText('-', 502, 45);
  bbCtx.fillText('-', 10, 276);
  // Center DIP IC ravine trench
  bbCtx.fillStyle = '#cbd5e1';
  bbCtx.fillRect(16, 146, 480, 28);
  bbCtx.fillStyle = '#94a3b8';
  bbCtx.fillRect(16, 146, 480, 2);
  bbCtx.fillRect(16, 172, 480, 2);
  // Printed column numbers (1, 5, 10, 15, 20, 25, 30) & row letters
  bbCtx.fillStyle = '#475569';
  bbCtx.font = 'bold 7.5px monospace';
  for (let col = 0; col < 30; col++) {
    const x = 24 + col * 15.8;
    if (col === 0 || (col + 1) % 5 === 0) {
      bbCtx.fillText(String(col + 1), x + 3, 64);
      bbCtx.fillText(String(col + 1), x + 3, 259);
    }
    // Rail holes (5 per group)
    const drawHole = (hx: number, hy: number) => {
      bbCtx.fillStyle = '#cfd6de';
      bbCtx.fillRect(hx - 1.2, hy - 1.2, 8.4, 8.4);
      bbCtx.fillStyle = '#181e26';
      bbCtx.fillRect(hx, hy, 6, 6);
      bbCtx.fillStyle = '#94a3b8';
      bbCtx.fillRect(hx + 2, hy + 2, 2, 2);
    };
    if (col % 6 !== 5) {
      drawHole(x, 26);
      drawHole(x, 38);
      drawHole(x, 274);
      drawHole(x, 286);
    }
    // Main strips A-E and F-J
    for (let r = 0; r < 5; r++) {
      drawHole(x, 70 + r * 14.5);
      drawHole(x, 182 + r * 14.5);
    }
  }
  const letters = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
  bbCtx.fillStyle = '#475569';
  bbCtx.font = 'bold 8px monospace';
  for (let r = 0; r < 5; r++) {
    bbCtx.fillText(letters[r], 11, 75 + r * 14.5);
    bbCtx.fillText(letters[r + 5], 11, 187 + r * 14.5);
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
    pcbBumpMap,
    pcbStmMap,
    pcbPicoMap,
    pcbMegaMap,
    pcbNanoMap,
    pcbEsp8266Map,
    pcbPurpleMap,
    chassisPlateMap,
    chassisBumpMap,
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
      pcbBumpMap.dispose();
      pcbStmMap.dispose();
      pcbPicoMap.dispose();
      pcbMegaMap.dispose();
      pcbNanoMap.dispose();
      pcbEsp8266Map.dispose();
      pcbPurpleMap.dispose();
      chassisPlateMap.dispose();
      chassisBumpMap.dispose();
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
