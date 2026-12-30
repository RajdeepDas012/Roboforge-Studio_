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
  chassisPlateMap: THREE.CanvasTexture;
  hazardMap: THREE.CanvasTexture;
  helipadMap: THREE.CanvasTexture;
  batteryLabelMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  asphaltMap: THREE.CanvasTexture;
  buildingFacadeMap: THREE.CanvasTexture;
  crateWoodMap: THREE.CanvasTexture;
  cardboardMap: THREE.CanvasTexture;
  warehouseFloorMap: THREE.CanvasTexture;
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

  // 3. PCB silkscreen helper
  function makePcb(bg: string, trace: string, label: string): THREE.CanvasTexture {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = trace;
    ctx.lineWidth = 2;
    for (let i = 20; i < 236; i += 18) {
      ctx.beginPath();
      ctx.moveTo(20, i);
      ctx.lineTo(90, i);
      ctx.lineTo(110, i + 8);
      ctx.lineTo(236, i + 8);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, 236, 236);
    // Gold via pads along edges
    ctx.fillStyle = '#d4af37';
    for (let i = 28; i <= 228; i += 24) {
      ctx.beginPath();
      ctx.arc(20, i, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(236, i, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, 128, 224);
    return finalizeTexture(c, true, maxAnisotropy);
  }

  const pcbGreenMap = makePcb('#173b2f', '#245847', 'ESP32-WROOM');
  const pcbBlueMap = makePcb('#134e6f', '#1c6d99', 'UNO R3');
  const pcbRedMap = makePcb('#7f1d1d', '#992b2b', 'L298N');
  const pcbBlackMap = makePcb('#181c22', '#2d3540', 'ESP32-S3');
  const pcbStmMap = makePcb('#1d4ed8', '#3b82f6', 'STM32F103');
  const pcbPicoMap = makePcb('#156c35', '#229a4f', 'RP2040 PICO');
  const pcbMegaMap = makePcb('#0f4f73', '#1d6f9e', 'MEGA 2560');
  const pcbNanoMap = makePcb('#125c82', '#207cae', 'NANO V3');
  const pcbEsp8266Map = makePcb('#1d242e', '#334155', 'ESP8266');

  // 4. Anodized chassis deck silkscreen
  const [chC, chCtx] = makeCanvas(512, 512);
  chCtx.fillStyle = '#252d38';
  chCtx.fillRect(0, 0, 512, 512);
  // subtle brushed lines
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
  // Forward chevron marking
  chCtx.fillStyle = '#e87d2a';
  chCtx.beginPath();
  chCtx.moveTo(256, 36);
  chCtx.lineTo(292, 82);
  chCtx.lineTo(220, 82);
  chCtx.closePath();
  chCtx.fill();
  // Mounting slot pattern
  chCtx.fillStyle = '#11161d';
  for (let x = 70; x <= 442; x += 62) {
    for (let y = 110; y <= 430; y += 64) {
      chCtx.beginPath();
      chCtx.roundRect(x - 12, y - 5, 24, 10, 5);
      chCtx.fill();
    }
  }
  const chassisPlateMap = finalizeTexture(chC, true, maxAnisotropy);

  // 5. Hazard chevron stripes for test arena walls/curbs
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

  // 8. Soft radial contact shadow texture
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
  // Subtle concrete floor ledges
  for (let y = 0; y < 512; y += 64) {
    bfCtx.fillStyle = '#aeb8c4';
    bfCtx.fillRect(0, y, 256, 5);
  }
  // Ground floor lobby band
  bfCtx.fillStyle = '#637080';
  bfCtx.fillRect(0, 448, 256, 64);
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 4; col++) {
      const wx = 18 + col * 58;
      const wy = 16 + row * 64;
      const lit = (row * 7 + col * 11) % 5 === 0;
      bfCtx.fillStyle = lit ? '#e9d8a6' : '#415a77';
      bfCtx.fillRect(wx, wy, 40, 38);
      // subtle mullion + sky reflection streak
      bfCtx.fillStyle = lit ? 'rgba(255,255,255,0.22)' : 'rgba(186,216,245,0.26)';
      bfCtx.fillRect(wx + 2, wy + 2, 16, 34);
      bfCtx.strokeStyle = '#8b98a8';
      bfCtx.lineWidth = 2;
      bfCtx.strokeRect(wx, wy, 40, 38);
    }
  }
  const buildingFacadeMap = finalizeTexture(bfC, true, maxAnisotropy, 1, 1);

  // 11. Wooden shipping crate texture (movable physics boxes)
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
  // Diagonal brace & outer frame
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

  // 12. Corrugated cardboard warehouse carton
  const [cbxC, cbxCtx] = makeCanvas(256, 256);
  cbxCtx.fillStyle = '#c89b6e';
  cbxCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    cbxCtx.fillStyle = 'rgba(90,55,25,0.06)';
    cbxCtx.fillRect(Math.random() * 256, Math.random() * 256, 10, 2);
  }
  // Packing tape strip across top/middle
  cbxCtx.fillStyle = 'rgba(235,212,175,0.75)';
  cbxCtx.fillRect(0, 112, 256, 30);
  // Stencil shipping label
  cbxCtx.fillStyle = '#f1f5f9';
  cbxCtx.fillRect(156, 30, 74, 52);
  cbxCtx.fillStyle = '#1e293b';
  for (let b = 166; b < 220; b += 7) {
    cbxCtx.fillRect(b, 44, (b % 3) + 2, 26);
  }
  // Up arrows stencil
  cbxCtx.fillStyle = '#5a3a1d';
  cbxCtx.fillRect(28, 198, 42, 6);
  cbxCtx.beginPath();
  cbxCtx.moveTo(38, 162);
  cbxCtx.lineTo(48, 178);
  cbxCtx.lineTo(28, 178);
  cbxCtx.closePath();
  cbxCtx.fill();
  cbxCtx.beginPath();
  cbxCtx.moveTo(60, 162);
  cbxCtx.lineTo(70, 178);
  cbxCtx.lineTo(50, 178);
  cbxCtx.closePath();
  cbxCtx.fill();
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
    chassisPlateMap,
    hazardMap,
    helipadMap,
    batteryLabelMap,
    contactShadowMap,
    asphaltMap,
    buildingFacadeMap,
    crateWoodMap,
    cardboardMap,
    warehouseFloorMap,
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
      chassisPlateMap.dispose();
      hazardMap.dispose();
      helipadMap.dispose();
      batteryLabelMap.dispose();
      contactShadowMap.dispose();
      asphaltMap.dispose();
      buildingFacadeMap.dispose();
      crateWoodMap.dispose();
      cardboardMap.dispose();
      warehouseFloorMap.dispose();
    },
  };
}
