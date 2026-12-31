import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildCustomPcbMesh } from '../sim/pcb3d';
import type { CustomPcbDesign } from '../types/pcb';

export function Pcb3DPreview({ design }: { design: CustomPcbDesign }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    boardGroup: THREE.Group | null;
    boardTex: THREE.CanvasTexture | null;
    controls: OrbitControls;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    render: () => void;
    isSoftwareGl: boolean;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const w = Math.max(1, container.clientWidth || 640);
    const h = Math.max(1, container.clientHeight || 480);

    const renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#141920');

    const amb = new THREE.AmbientLight(0xffffff, 0.72);
    const hemi = new THREE.HemisphereLight(0xdceeff, 0x262f3b, 0.9);
    const key = new THREE.DirectionalLight(0xfff4e0, 1.9);
    key.position.set(6, 10, 8);
    const rim = new THREE.DirectionalLight(0x8bb8f5, 0.65);
    rim.position.set(-6, 5, -6);
    scene.add(amb, hemi, key, rim);

    const grid = new THREE.GridHelper(12, 24, 0x2d3748, 0x1e2530);
    grid.position.y = -0.02;
    scene.add(grid);

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.05, 100);
    camera.position.set(0.85, 0.92, 1.12);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.04, 0);
    controls.minDistance = 0.35;
    controls.maxDistance = 6;
    controls.update();

    let rafId = 0;
    const render = () => {
      renderer.render(scene, camera);
    };
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      controls.update();
      render();
    };
    animate();

    const ro = new ResizeObserver(() => {
      const nw = Math.max(1, container.clientWidth);
      const nh = Math.max(1, container.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      render();
    });
    ro.observe(container);

    sceneRef.current = {
      scene,
      boardGroup: null,
      boardTex: null,
      controls,
      camera,
      renderer,
      render,
      isSoftwareGl,
    };

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      const s = sceneRef.current;
      if (s?.boardGroup) {
        s.boardGroup.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            o.geometry.dispose();
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            mats.forEach((m) => m.dispose());
          }
        });
      }
      s?.boardTex?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    const s = sceneRef.current;
    if (!s) return;

    if (s.boardGroup) {
      s.scene.remove(s.boardGroup);
      s.boardGroup.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => m.dispose());
        }
      });
    }
    s.boardTex?.dispose();

    const { group, texture } = buildCustomPcbMesh(design, 0.015, s.isSoftwareGl);
    s.scene.add(group);
    s.boardGroup = group;
    s.boardTex = texture;

    const span = Math.max(design.widthMm, design.heightMm) * 0.015;
    const dist = Math.max(0.85, span * 1.45);
    s.camera.position.set(dist * 0.72, dist * 0.85, dist * 0.92);
    s.controls.target.set(0, 0.03, 0);
    s.controls.update();
    s.render();
  }, [design]);

  return (
    <div ref={mountRef} className="w-full h-full relative bg-[#141920]">
      <div className="pointer-events-none absolute bottom-3 left-3 px-2.5 py-1 rounded bg-[#161a20]/90 border border-[#2a323e] text-[11px] font-mono text-[#98a6b8]">
        Drag to orbit · Scroll to zoom · {design.widthMm}×{design.heightMm}mm 2-Layer PCB
      </div>
    </div>
  );
}
