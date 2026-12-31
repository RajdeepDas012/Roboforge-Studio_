import * as THREE from 'three';
import { SOLDER_MASK_COLORS, type CustomPcbDesign } from '../types/pcb';
import { getPcbFootprint } from './pcbStorage';

export function buildCustomPcbTexture(design: CustomPcbDesign, scalePx = 10): THREE.CanvasTexture {
  const w = Math.max(128, Math.min(1024, Math.round(design.widthMm * scalePx)));
  const h = Math.max(128, Math.min(1024, Math.round(design.heightMm * scalePx)));
  const sx = w / design.widthMm;
  const sy = h / design.heightMm;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const palette = SOLDER_MASK_COLORS[design.solderMask] ?? SOLDER_MASK_COLORS.green;
  const isLightMask = design.solderMask === 'white';
  const silkColor = isLightMask ? '#1e293b' : '#eef2f6';

  // Solder mask base + subtle FR-4 weave
  ctx.fillStyle = palette.hex;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = palette.dark;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.25;
  for (let x = 0; x < w; x += 6) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Bottom copper ghost traces (visible subtly through solder mask)
  for (const tr of design.traces) {
    if (tr.layer !== 'bottom' || tr.points.length < 2) continue;
    ctx.beginPath();
    ctx.strokeStyle = isLightMask ? '#94a3b8' : palette.dark;
    ctx.lineWidth = Math.max(1.5, tr.widthMm * sx * 1.05);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.45;
    tr.points.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x * sx, p.y * sy);
      else ctx.lineTo(p.x * sx, p.y * sy);
    });
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Top copper traces (raised lighter solder-mask color)
  for (const tr of design.traces) {
    if (tr.layer !== 'top' || tr.points.length < 2) continue;
    ctx.beginPath();
    ctx.strokeStyle = palette.traceGlow;
    ctx.lineWidth = Math.max(2, tr.widthMm * sx * 1.25);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    tr.points.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x * sx, p.y * sy);
      else ctx.lineTo(p.x * sx, p.y * sy);
    });
    ctx.stroke();
  }

  // Board perimeter silkscreen border + title
  ctx.strokeStyle = silkColor;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 2;
  ctx.strokeRect(5, 5, w - 10, h - 10);
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = silkColor;
  ctx.font = `bold ${Math.max(10, Math.round(sy * 2.1))}px monospace`;
  ctx.fillText(design.name.slice(0, 26), Math.round(8 * sx), Math.round((design.heightMm - 2.6) * sy));

  // Component footprints, gold pads, silkscreen outlines & designators
  for (const comp of design.components) {
    const fp = getPcbFootprint(comp.footprint);
    ctx.save();
    ctx.translate(comp.x * sx, comp.y * sy);
    ctx.rotate((comp.rotation * Math.PI) / 180);

    // Silkscreen courtyard
    ctx.strokeStyle = silkColor;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.85;
    ctx.strokeRect((-fp.w / 2) * sx, (-fp.h / 2) * sy, fp.w * sx, fp.h * sy);

    // Designator text
    ctx.fillStyle = silkColor;
    ctx.font = `bold ${Math.max(8, Math.round(sy * 1.7))}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(comp.designator, 0, (-fp.h / 2) * sy - 4);

    // Copper / ENIG gold pads
    for (const pad of fp.pads) {
      const pw = Math.max(4, pad.w * sx);
      const ph = Math.max(4, pad.h * sy);
      ctx.fillStyle = '#d9b54c';
      if (pad.shape === 'round') {
        ctx.beginPath();
        ctx.arc(pad.dx * sx, pad.dy * sy, Math.max(pw, ph) * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(pad.dx * sx - pw / 2, pad.dy * sy - ph / 2, pw, ph);
      }
      if (pad.drill) {
        ctx.fillStyle = '#0f1318';
        ctx.beginPath();
        ctx.arc(pad.dx * sx, pad.dy * sy, Math.max(1.5, (pad.drill * sx) * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Vias
  for (const via of design.vias) {
    ctx.fillStyle = '#d9b54c';
    ctx.beginPath();
    ctx.arc(via.x * sx, via.y * sy, Math.max(2.5, via.diameterMm * sx * 0.5), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f1318';
    ctx.beginPath();
    ctx.arc(via.x * sx, via.y * sy, Math.max(1.2, via.drillMm * sx * 0.45), 0, Math.PI * 2);
    ctx.fill();
  }

  // Mounting holes
  for (const hole of design.mountingHoles) {
    ctx.fillStyle = '#c89d46';
    ctx.beginPath();
    ctx.arc(hole.x * sx, hole.y * sy, (hole.diameterMm * 0.72) * sx, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b0e12';
    ctx.beginPath();
    ctx.arc(hole.x * sx, hole.y * sy, (hole.diameterMm * 0.48) * sx, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a procedural Three.js Group for any CustomPcbDesign.
 * `unitsPerMm` defaults to 0.01 (so a 60mm × 42mm PCB renders as 0.60 × 0.42 in the 3D robot world).
 */
export function buildCustomPcbMesh(
  design: CustomPcbDesign,
  unitsPerMm = 0.01,
  isSoftwareGl = false
): { group: THREE.Group; texture: THREE.CanvasTexture } {
  const group = new THREE.Group();
  group.name = `custom_pcb_${design.id}`;

  const w = design.widthMm * unitsPerMm;
  const d = design.heightMm * unitsPerMm;
  const t = Math.max(0.016, 1.6 * unitsPerMm);

  const palette = SOLDER_MASK_COLORS[design.solderMask] ?? SOLDER_MASK_COLORS.green;
  const tex = buildCustomPcbTexture(design, 10);

  const sideMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.dark).getHex(),
    roughness: 0.62,
    metalness: 0.14,
  });
  const topMat = isSoftwareGl
    ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34, metalness: 0.14 })
    : new THREE.MeshPhysicalMaterial({
        map: tex,
        roughness: 0.3,
        metalness: 0.12,
        clearcoat: 0.48,
        clearcoatRoughness: 0.22,
      });

  const slab = new THREE.Mesh(new THREE.BoxGeometry(w, t, d), [
    sideMat,
    sideMat,
    topMat,
    sideMat,
    sideMat,
    sideMat,
  ]);
  slab.position.y = t / 2;
  slab.castShadow = true;
  slab.receiveShadow = true;
  group.add(slab);

  // Shared PBR component materials
  const icMat = new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.48, metalness: 0.22 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.24, metalness: 0.9 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9b54c, roughness: 0.22, metalness: 0.92 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45, metalness: 0.08 });
  const tanMat = new THREE.MeshStandardMaterial({ color: 0xb98952, roughness: 0.55, metalness: 0.1 });
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 0.9,
  });
  const amberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42, metalness: 0.12 });

  for (const comp of design.components) {
    const fp = getPcbFootprint(comp.footprint);
    const cw = fp.w * unitsPerMm;
    const cd = fp.h * unitsPerMm;
    const ch = Math.max(0.008, fp.height3d * unitsPerMm);

    const cg = new THREE.Group();
    cg.position.set(
      (comp.x - design.widthMm / 2) * unitsPerMm,
      t,
      (comp.y - design.heightMm / 2) * unitsPerMm
    );
    cg.rotation.y = (-comp.rotation * Math.PI) / 180;

    let bodyMat: THREE.Material = icMat;
    if (comp.footprint === 'usb-c' || comp.footprint === 'crystal-16m') bodyMat = steelMat;
    else if (comp.footprint === 'screw-2p' || comp.footprint === 'relay-5v') bodyMat = blueMat;
    else if (comp.footprint === 'cap-0805') bodyMat = tanMat;
    else if (comp.footprint === 'led-0805') bodyMat = ledMat;
    else if (comp.footprint === 'xt60') bodyMat = amberMat;

    if (comp.footprint === 'esp32-wroom' || comp.footprint === 'esp32-s3-mini') {
      const subPcb = new THREE.Mesh(new THREE.BoxGeometry(cw, ch * 0.25, cd), icMat);
      subPcb.position.y = ch * 0.125;
      const can = new THREE.Mesh(new THREE.BoxGeometry(cw * 0.88, ch * 0.82, cd * 0.68), steelMat);
      can.position.set(0, ch * 0.56, cd * 0.1);
      cg.add(subPcb, can);
    } else if (comp.footprint === 'cap-elec') {
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(cw * 0.44, cw * 0.44, ch, 14),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.36, metalness: 0.3 })
      );
      cyl.position.y = ch / 2;
      const capTop = new THREE.Mesh(new THREE.CylinderGeometry(cw * 0.38, cw * 0.38, ch * 0.08, 12), steelMat);
      capTop.position.y = ch + ch * 0.02;
      cg.add(cyl, capTop);
    } else if (comp.footprint === 'header-1x6' || comp.footprint === 'header-1x4') {
      const shroud = new THREE.Mesh(new THREE.BoxGeometry(cw, ch * 0.32, cd), icMat);
      shroud.position.y = ch * 0.16;
      cg.add(shroud);
      for (const pad of fp.pads) {
        const pin = new THREE.Mesh(
          new THREE.BoxGeometry(0.65 * unitsPerMm, ch, 0.65 * unitsPerMm),
          goldMat
        );
        pin.position.set(pad.dx * unitsPerMm, ch / 2, pad.dy * unitsPerMm);
        cg.add(pin);
      }
    } else if (comp.footprint === 'l298n-ic') {
      const chip = new THREE.Mesh(new THREE.BoxGeometry(cw * 0.9, ch * 0.85, cd * 0.45), icMat);
      chip.position.set(0, ch * 0.42, 0);
      const tab = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cd * 0.16), steelMat);
      tab.position.set(0, ch * 0.5, -cd * 0.24);
      cg.add(chip, tab);
    } else if (comp.footprint === 'button-smd') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(cw, ch * 0.55, cd), steelMat);
      base.position.y = ch * 0.275;
      const act = new THREE.Mesh(
        new THREE.CylinderGeometry(cw * 0.26, cw * 0.26, ch * 0.55, 10),
        amberMat
      );
      act.position.y = ch * 0.72;
      cg.add(base, act);
    } else {
      const box = new THREE.Mesh(new THREE.BoxGeometry(cw * 0.92, ch, cd * 0.92), bodyMat);
      box.position.y = ch / 2;
      cg.add(box);
    }

    cg.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    group.add(cg);
  }

  return { group, texture: tex };
}

/**
 * Derives 3D wiring pins for a saved Custom PCB so it can be jumpered in Build Mode.
 */
export function getCustomPcbWiringPins(design: CustomPcbDesign, unitsPerMm = 0.01) {
  const w = design.widthMm * unitsPerMm;
  const d = design.heightMm * unitsPerMm;
  const y = 0.04;
  return [
    { id: 'VCC', label: 'VCC', localPosition: [-w * 0.44, y, -d * 0.28] as [number, number, number], kind: 'power' as const, defaultColor: '#ef4444' },
    { id: 'GND', label: 'GND', localPosition: [-w * 0.44, y, 0] as [number, number, number], kind: 'ground' as const, defaultColor: '#1f2937' },
    { id: 'IO1', label: 'IO1', localPosition: [-w * 0.44, y, d * 0.28] as [number, number, number], kind: 'signal' as const, defaultColor: '#f59e0b' },
    { id: 'IO2', label: 'IO2', localPosition: [w * 0.44, y, -d * 0.28] as [number, number, number], kind: 'signal' as const, defaultColor: '#3b82f6' },
    { id: 'SDA', label: 'SDA', localPosition: [w * 0.44, y, 0] as [number, number, number], kind: 'signal' as const, defaultColor: '#06b6d4' },
    { id: 'SCL', label: 'SCL', localPosition: [w * 0.44, y, d * 0.28] as [number, number, number], kind: 'signal' as const, defaultColor: '#eab308' },
  ];
}
