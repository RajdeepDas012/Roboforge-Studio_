import { useMemo, useRef, useState } from 'react';
import {
  Box,
  Check,
  Cpu,
  Download,
  Eye,
  Layers,
  MousePointer2,
  Plus,
  RotateCw,
  Save,
  Send,
  Sparkles,
  Trash2,
  Waypoints,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  SOLDER_MASK_COLORS,
  type CustomPcbDesign,
  type PcbComponent,
  type PcbFootprintType,
  type PcbLayer,
  type PcbSolderMask,
  type PcbTrace,
} from '../types/pcb';
import {
  autoRoutePcbNets,
  createPcbTemplate,
  getPadWorldPos,
  getPcbFootprint,
  PCB_FOOTPRINTS,
  runBasicDrc,
} from '../sim/pcbStorage';
import { Pcb3DPreview } from './Pcb3DPreview';

interface PcbStudioProps {
  savedBoards: CustomPcbDesign[];
  activeDesign: CustomPcbDesign;
  onChangeDesign: (next: CustomPcbDesign) => void;
  onSaveBoard: (board: CustomPcbDesign) => void;
  onDeleteBoard: (boardId: string) => void;
  onUseBoardIn3D: (board: CustomPcbDesign) => void;
}

type PcbTool = 'select' | 'trace' | 'via';
type PcbView = '2d' | '3d';
type PcbRightTab = 'ai' | 'inspector' | 'drc';

const PCB_AI_PROMPTS = [
  'ESP32-S3 quadcopter flight controller with MPU6050, USB-C, 3.3V reg & ESC header',
  'Arduino Nano dual L298N motor driver shield with XT60 power & screw terminals',
  'RP2040 robotics carrier with relay, MOSFET switch, I2C header & power LED',
  'Compact STM32F103 telemetry board with crystal, reset button & 6-pin header',
];

const MASK_KEYS: PcbSolderMask[] = ['green', 'blue', 'black', 'red', 'purple', 'white', 'amber'];

function exportPcbJson(design: CustomPcbDesign) {
  const blob = new Blob([JSON.stringify(design, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const slug = design.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'custom-pcb';
  a.download = `${slug}-pcb.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function PcbStudio({
  savedBoards,
  activeDesign,
  onChangeDesign,
  onSaveBoard,
  onDeleteBoard,
  onUseBoardIn3D,
}: PcbStudioProps) {
  const [tool, setTool] = useState<PcbTool>('select');
  const [view, setView] = useState<PcbView>('2d');
  const [activeLayer, setActiveLayer] = useState<PcbLayer>('top');
  const [traceWidthMm, setTraceWidthMm] = useState(0.5);
  const [zoom, setZoom] = useState(7.5); // px per mm
  const [selectedCompId, setSelectedCompId] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<PcbRightTab>('ai');
  const [savedNotice, setSavedNotice] = useState(false);

  // Layer visibility toggles
  const [showTopCu, setShowTopCu] = useState(true);
  const [showBotCu, setShowBotCu] = useState(true);
  const [showSilk, setShowSilk] = useState(true);
  const [showRatsnest, setShowRatsnest] = useState(true);

  // Trace drawing state
  const [pendingTraceStart, setPendingTraceStart] = useState<{ x: number; y: number; net: string } | null>(null);

  // Dragging state
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{ compId: string; offsetX: number; offsetY: number } | null>(null);

  // AI PCB Designer state
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiDeep, setAiDeep] = useState(false);
  const [aiAutoSave, setAiAutoSave] = useState(true);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiHistory, setAiHistory] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: 'Describe any custom PCB you need — MCU shields, drone flight controllers, motor drivers, sensor breakouts, or power boards. I will generate the board layout, footprints, netlist, and auto-routed copper traces ready for 2D/3D inspection.',
    },
  ]);

  const drc = useMemo(() => runBasicDrc(activeDesign), [activeDesign]);
  const selectedComp = activeDesign.components.find((c) => c.id === selectedCompId) ?? null;

  // Compute ratsnest edges (pairs sharing a net)
  const ratsnestLines = useMemo(() => {
    const byNet = new Map<string, Array<{ x: number; y: number }>>();
    for (const c of activeDesign.components) {
      const fp = getPcbFootprint(c.footprint);
      for (const p of fp.pads) {
        const net = c.padNets?.[p.id];
        if (!net) continue;
        const pos = getPadWorldPos(c, p.id);
        if (!pos) continue;
        const list = byNet.get(net) ?? [];
        list.push(pos);
        byNet.set(net, list);
      }
    }
    const lines: Array<{ x1: number; y1: number; x2: number; y2: number; net: string }> = [];
    byNet.forEach((pts, net) => {
      for (let i = 0; i < pts.length - 1; i++) {
        lines.push({ x1: pts[i].x, y1: pts[i].y, x2: pts[i + 1].x, y2: pts[i + 1].y, net });
      }
    });
    return lines;
  }, [activeDesign.components]);

  const netNames = useMemo(() => {
    const set = new Set<string>();
    for (const c of activeDesign.components) {
      Object.values(c.padNets ?? {}).forEach((n) => {
        if (n) set.add(n);
      });
    }
    return [...set].sort();
  }, [activeDesign.components]);

  const palette = SOLDER_MASK_COLORS[activeDesign.solderMask] ?? SOLDER_MASK_COLORS.green;
  const isLightMask = activeDesign.solderMask === 'white';
  const silkStroke = isLightMask ? '#1e293b' : '#eef2f6';

  const getSvgMmCoords = (e: React.PointerEvent<SVGSVGElement>): { x: number; y: number } => {
    const svg = svgRef.current;
    if (!svg) return { x: activeDesign.widthMm / 2, y: activeDesign.heightMm / 2 };
    const rect = svg.getBoundingClientRect();
    const padMm = 10;
    const vbW = activeDesign.widthMm + padMm * 2;
    const vbH = activeDesign.heightMm + padMm * 2;
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * vbW - padMm;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * vbH - padMm;
    return { x: Math.round(x * 2) / 2, y: Math.round(y * 2) / 2 };
  };

  const addFootprint = (fpType: PcbFootprintType) => {
    const fp = getPcbFootprint(fpType);
    const count = activeDesign.components.filter((c) => c.footprint === fpType).length;
    const samePrefix = activeDesign.components.filter((c) => getPcbFootprint(c.footprint).prefix === fp.prefix).length;
    const comp: PcbComponent = {
      id: `pc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      footprint: fpType,
      designator: `${fp.prefix}${samePrefix + 1}`,
      value: fp.defaultValue,
      x: Math.min(activeDesign.widthMm - 8, Math.max(8, activeDesign.widthMm / 2 + (count % 4) * 5 - 7.5)),
      y: Math.min(activeDesign.heightMm - 8, Math.max(8, activeDesign.heightMm / 2 + (count % 3) * 5 - 5)),
      rotation: 0,
      layer: activeLayer,
      padNets: {},
    };
    onChangeDesign({
      ...activeDesign,
      components: [...activeDesign.components, comp],
      updatedAt: Date.now(),
    });
    setSelectedCompId(comp.id);
    setView('2d');
  };

  const handleSaveClick = () => {
    const stamped = { ...activeDesign, updatedAt: Date.now() };
    onSaveBoard(stamped);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleAutoRoute = () => {
    const traces = autoRoutePcbNets(activeDesign);
    onChangeDesign({
      ...activeDesign,
      traces,
      updatedAt: Date.now(),
    });
  };

  const updateComponent = (id: string, patch: Partial<PcbComponent>) => {
    onChangeDesign({
      ...activeDesign,
      components: activeDesign.components.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      updatedAt: Date.now(),
    });
  };

  const deleteComponent = (id: string) => {
    onChangeDesign({
      ...activeDesign,
      components: activeDesign.components.filter((c) => c.id !== id),
      updatedAt: Date.now(),
    });
    if (selectedCompId === id) setSelectedCompId(null);
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const pt = getSvgMmCoords(e);
    if (tool === 'via') {
      if (pt.x < 1 || pt.y < 1 || pt.x > activeDesign.widthMm - 1 || pt.y > activeDesign.heightMm - 1) return;
      onChangeDesign({
        ...activeDesign,
        vias: [
          ...activeDesign.vias,
          { id: `v_${Date.now().toString(36)}`, x: pt.x, y: pt.y, diameterMm: 0.9, drillMm: 0.45, net: 'GND' },
        ],
        updatedAt: Date.now(),
      });
      return;
    }
    if (tool === 'trace') {
      if (!pendingTraceStart) {
        setPendingTraceStart({ x: pt.x, y: pt.y, net: 'SIG' });
      } else {
        const newTrace: PcbTrace = {
          id: `tr_${Date.now().toString(36)}`,
          net: pendingTraceStart.net,
          layer: activeLayer,
          widthMm: traceWidthMm,
          points: [
            { x: pendingTraceStart.x, y: pendingTraceStart.y },
            { x: pendingTraceStart.x, y: pt.y },
            { x: pt.x, y: pt.y },
          ],
        };
        onChangeDesign({
          ...activeDesign,
          traces: [...activeDesign.traces, newTrace],
          updatedAt: Date.now(),
        });
        setPendingTraceStart(null);
      }
      return;
    }
    setSelectedCompId(null);
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const pt = getSvgMmCoords(e);
    const nx = Math.min(activeDesign.widthMm - 3, Math.max(3, Math.round((pt.x - drag.offsetX) * 2) / 2));
    const ny = Math.min(activeDesign.heightMm - 3, Math.max(3, Math.round((pt.y - drag.offsetY) * 2) / 2));
    updateComponent(drag.compId, { x: nx, y: ny });
  };

  const handleSvgPointerUp = () => {
    dragRef.current = null;
  };

  const askPcbAi = async (promptOverride?: string) => {
    const text = (promptOverride ?? aiPrompt).trim();
    if (!text || aiLoading) return;
    if (!promptOverride) setAiPrompt('');
    setAiError(null);
    setAiHistory((prev) => [...prev, { role: 'user', text }]);
    setAiLoading(true);
    try {
      const resp = await fetch('/api/ai/pcb', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: text,
          mode: aiDeep ? 'deep' : 'fast',
          currentBoard: activeDesign.components.length > 0 ? activeDesign : null,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'AI PCB generation failed.');
      const rawDesign = data.design as CustomPcbDesign;
      const routed: CustomPcbDesign = {
        ...rawDesign,
        traces: autoRoutePcbNets(rawDesign),
      };
      onChangeDesign(routed);
      if (aiAutoSave) {
        onSaveBoard(routed);
      }
      setAiHistory((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `Designed "${routed.name}" (${routed.widthMm}×${routed.heightMm}mm, ${routed.solderMask} mask) with ${routed.components.length} components and ${routed.traces.length} auto-routed traces.${aiAutoSave ? ' Saved automatically to Custom Boards.' : ''}`,
        },
      ]);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate PCB.');
    } finally {
      setAiLoading(false);
    }
  };

  const padMm = 10;
  const vbW = activeDesign.widthMm + padMm * 2;
  const vbH = activeDesign.heightMm + padMm * 2;
  const svgW = vbW * zoom;
  const svgH = vbH * zoom;

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#111418] text-[#eef2f6] overflow-hidden">
      {/* Studio Toolbar */}
      <div className="h-11 shrink-0 px-3 border-b border-[#2a323e] bg-[#161a20] flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-2 shrink-0">
          <input
            type="text"
            value={activeDesign.name}
            onChange={(e) => onChangeDesign({ ...activeDesign, name: e.target.value })}
            aria-label="Custom PCB Name"
            className="h-7 w-44 sm:w-52 px-2 rounded bg-[#11151b] border border-[#2a323e] focus:border-[#e87d2a] outline-none text-xs font-medium text-[#eef2f6]"
          />
          <select
            aria-label="Load PCB Template"
            value=""
            onChange={(e) => {
              const v = e.target.value as 'blank' | 'motor-shield' | 'flight-controller' | 'sensor-carrier' | '';
              if (v) {
                onChangeDesign(createPcbTemplate(v));
                setSelectedCompId(null);
              }
            }}
            className="h-7 px-2 rounded bg-[#1c222a] border border-[#2a323e] text-[11px] text-[#cbd5e1] cursor-pointer"
          >
            <option value="">Templates…</option>
            <option value="motor-shield">ESP32 Motor Shield</option>
            <option value="flight-controller">Drone F4 Flight Controller</option>
            <option value="sensor-carrier">ATmega Sensor Carrier</option>
            <option value="blank">Blank 60×42mm</option>
          </select>
        </div>

        {/* Tools */}
        <div className="flex items-center gap-1 shrink-0">
          {(
            [
              { id: 'select', label: 'Move', icon: MousePointer2 },
              { id: 'trace', label: 'Trace', icon: Waypoints },
              { id: 'via', label: 'Via', icon: Plus },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTool(id);
                setPendingTraceStart(null);
              }}
              className={`flex items-center gap-1 h-7 px-2 rounded text-[11px] font-medium cursor-pointer ${
                tool === id ? 'bg-[#e87d2a] text-[#111418]' : 'bg-[#1c222a] text-[#cbd5e1] hover:bg-[#262f3b]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}

          <div className="w-px h-4 bg-[#2a323e] mx-1" />

          <button
            type="button"
            onClick={() => setActiveLayer((l) => (l === 'top' ? 'bottom' : 'top'))}
            className={`h-7 px-2 rounded text-[11px] font-mono border cursor-pointer ${
              activeLayer === 'top'
                ? 'bg-[#3b1c1f] border-[#b91c1c] text-[#fca5a5]'
                : 'bg-[#172844] border-[#2563eb] text-[#93c5fd]'
            }`}
            title="Switch active copper routing layer"
          >
            {activeLayer === 'top' ? 'F.Cu' : 'B.Cu'}
          </button>

          <button
            type="button"
            onClick={handleAutoRoute}
            className="h-7 px-2 rounded bg-[#1c222a] hover:bg-[#262f3b] border border-[#2a323e] text-[11px] text-[#cbd5e1] cursor-pointer whitespace-nowrap"
            title="Automatically route matching copper nets"
          >
            Auto-Route
          </button>

          <div className="w-px h-4 bg-[#2a323e] mx-1" />

          <button
            type="button"
            onClick={() => setView('2d')}
            className={`flex items-center gap-1 h-7 px-2 rounded text-[11px] font-medium cursor-pointer ${
              view === '2d' ? 'bg-[#2c3543] text-[#eef2f6]' : 'text-[#8594a6] hover:text-[#eef2f6]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>2D</span>
          </button>
          <button
            type="button"
            onClick={() => setView('3d')}
            className={`flex items-center gap-1 h-7 px-2 rounded text-[11px] font-medium cursor-pointer ${
              view === '3d' ? 'bg-[#2c3543] text-[#eef2f6]' : 'text-[#8594a6] hover:text-[#eef2f6]'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>3D</span>
          </button>
        </div>

        {/* Save / Export / Use in 3D */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => exportPcbJson(activeDesign)}
            title="Export PCB layout & netlist JSON"
            className="h-7 px-2 rounded bg-[#1c222a] hover:bg-[#262f3b] border border-[#2a323e] text-[11px] text-[#cbd5e1] flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Export</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onSaveBoard(activeDesign);
              onUseBoardIn3D(activeDesign);
            }}
            title="Save and place this PCB onto your 3D robot"
            className="h-7 px-2.5 rounded bg-[#1f2c3d] hover:bg-[#293a50] border border-[#365070] text-[11px] text-[#93c5fd] font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Add to Robot</span>
          </button>
          <button
            type="button"
            onClick={handleSaveClick}
            className="h-7 px-2.5 rounded bg-[#e87d2a] hover:bg-[#f28d3b] text-[#111418] text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            {savedNotice ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            <span>{savedNotice ? 'Saved' : 'Save Board'}</span>
          </button>
        </div>
      </div>

      {/* Main 3-Panel Studio Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Drawer: Footprints + Saved Custom Boards */}
        <aside className="w-[238px] shrink-0 h-full bg-[#161a20] border-r border-[#2a323e] flex flex-col overflow-hidden hidden sm:flex">
          <div className="px-3 py-2 border-b border-[#2a323e] text-xs font-semibold text-[#eef2f6]">
            PCB Footprints
          </div>
          <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
            {PCB_FOOTPRINTS.map((fp) => (
              <button
                key={fp.type}
                type="button"
                onClick={() => addFootprint(fp.type)}
                className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded bg-[#1c222a] hover:bg-[#252d38] border border-[#2a323e]/80 text-left cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-[#eef2f6] truncate">{fp.name}</div>
                  <div className="text-[10px] text-[#6c7a8c] font-mono">
                    {fp.w}×{fp.h}mm · {fp.pads.length} pads
                  </div>
                </div>
                <Plus className="w-3 h-3 text-[#8594a6] shrink-0" />
              </button>
            ))}
          </div>

          {/* Saved Custom Boards List */}
          <div className="border-t border-[#2a323e] bg-[#14181d] px-2.5 py-2 max-h-[210px] overflow-y-auto">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-[#cbd5e1]">Custom Boards</span>
              <span className="text-[10px] font-mono text-[#6c7a8c]">{savedBoards.length}</span>
            </div>
            {savedBoards.length === 0 ? (
              <p className="text-[10px] text-[#6c7a8c]">Save a board or ask AI to build one to reuse it on any robot.</p>
            ) : (
              <div className="space-y-1">
                {savedBoards.map((b) => {
                  const pal = SOLDER_MASK_COLORS[b.solderMask] ?? SOLDER_MASK_COLORS.green;
                  const active = b.id === activeDesign.id;
                  return (
                    <div
                      key={b.id}
                      className={`p-1.5 rounded border flex items-center gap-1.5 ${
                        active ? 'bg-[#222a36] border-[#e87d2a]/60' : 'bg-[#1a1f27] border-[#2a323e]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-6 rounded-sm shrink-0 border border-white/20"
                        style={{ backgroundColor: pal.hex }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onChangeDesign(b);
                          setSelectedCompId(null);
                        }}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <div className="text-[11px] font-medium text-[#eef2f6] truncate">{b.name}</div>
                        <div className="text-[9px] font-mono text-[#6c7a8c]">
                          {b.widthMm}×{b.heightMm}mm · {b.components.length} parts
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteBoard(b.id)}
                        title="Delete custom board"
                        className="p-1 text-[#6c7a8c] hover:text-[#f87171] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>

        {/* Center CAD Canvas (2D SVG or 3D Three.js Preview) */}
        <main className="relative flex-1 min-w-0 h-full overflow-hidden bg-[#10141a]">
          {view === '3d' ? (
            <Pcb3DPreview design={activeDesign} />
          ) : (
            <div className="w-full h-full overflow-auto flex items-center justify-center p-6">
              <svg
                ref={svgRef}
                width={svgW}
                height={svgH}
                viewBox={`${-padMm} ${-padMm} ${vbW} ${vbH}`}
                onPointerDown={handleSvgPointerDown}
                onPointerMove={handleSvgPointerMove}
                onPointerUp={handleSvgPointerUp}
                onPointerLeave={handleSvgPointerUp}
                className="select-none shadow-2xl bg-[#131820] border border-[#242c38] rounded"
                style={{ cursor: tool === 'trace' ? 'crosshair' : tool === 'via' ? 'cell' : 'default' }}
              >
                <defs>
                  <pattern id="pcbGrid" width="5" height="5" patternUnits="userSpaceOnUse">
                    <path d="M 5 0 L 0 0 0 5" fill="none" stroke="#1e2733" strokeWidth="0.18" />
                  </pattern>
                </defs>

                {/* Blueprint mm grid */}
                <rect x={-padMm} y={-padMm} width={vbW} height={vbH} fill="url(#pcbGrid)" />

                {/* Dimension callouts */}
                <text x={activeDesign.widthMm / 2} y={-3} textAnchor="middle" fill="#6c7a8c" fontSize="2.2" fontFamily="monospace">
                  {activeDesign.widthMm} mm
                </text>
                <text
                  x={-3.5}
                  y={activeDesign.heightMm / 2}
                  textAnchor="middle"
                  fill="#6c7a8c"
                  fontSize="2.2"
                  fontFamily="monospace"
                  transform={`rotate(-90 -3.5 ${activeDesign.heightMm / 2})`}
                >
                  {activeDesign.heightMm} mm
                </text>

                {/* FR-4 Board Substrate */}
                <rect
                  x={0}
                  y={0}
                  width={activeDesign.widthMm}
                  height={activeDesign.heightMm}
                  rx={activeDesign.cornerRadiusMm}
                  fill={palette.hex}
                  stroke="#d9b54c"
                  strokeWidth="0.3"
                />

                {/* Bottom Copper Traces (B.Cu - Blue) */}
                {showBotCu &&
                  activeDesign.traces
                    .filter((t) => t.layer === 'bottom')
                    .map((t) => (
                      <polyline
                        key={t.id}
                        fill="none"
                        stroke="#3b82f6"
                        strokeOpacity="0.82"
                        strokeWidth={t.widthMm}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={t.points.map((p) => `${p.x},${p.y}`).join(' ')}
                      />
                    ))}

                {/* Top Copper Traces (F.Cu - Red/Copper) */}
                {showTopCu &&
                  activeDesign.traces
                    .filter((t) => t.layer === 'top')
                    .map((t) => (
                      <polyline
                        key={t.id}
                        fill="none"
                        stroke="#f87171"
                        strokeOpacity="0.9"
                        strokeWidth={t.widthMm}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={t.points.map((p) => `${p.x},${p.y}`).join(' ')}
                      />
                    ))}

                {/* Ratsnest guide wires */}
                {showRatsnest &&
                  ratsnestLines.map((ln, idx) => (
                    <line
                      key={idx}
                      x1={ln.x1}
                      y1={ln.y1}
                      x2={ln.x2}
                      y2={ln.y2}
                      stroke="#cbd5e1"
                      strokeOpacity="0.28"
                      strokeWidth="0.16"
                      strokeDasharray="0.8 0.8"
                    />
                  ))}

                {/* Mounting Holes */}
                {activeDesign.mountingHoles.map((h, i) => (
                  <g key={i}>
                    <circle cx={h.x} cy={h.y} r={h.diameterMm * 0.78} fill="#c89d46" />
                    <circle cx={h.x} cy={h.y} r={h.diameterMm * 0.48} fill="#0b0e12" />
                  </g>
                ))}

                {/* Plated Vias */}
                {activeDesign.vias.map((v) => (
                  <g key={v.id}>
                    <circle cx={v.x} cy={v.y} r={v.diameterMm * 0.55} fill="#d9b54c" />
                    <circle cx={v.x} cy={v.y} r={v.drillMm * 0.5} fill="#0b0e12" />
                  </g>
                ))}

                {/* Components + Pads + Silkscreen */}
                {activeDesign.components.map((comp) => {
                  const fp = getPcbFootprint(comp.footprint);
                  const isSel = comp.id === selectedCompId;
                  return (
                    <g
                      key={comp.id}
                      transform={`translate(${comp.x} ${comp.y}) rotate(${comp.rotation})`}
                      onPointerDown={(e) => {
                        if (tool !== 'select') return;
                        e.stopPropagation();
                        const pt = getSvgMmCoords(e as unknown as React.PointerEvent<SVGSVGElement>);
                        dragRef.current = { compId: comp.id, offsetX: pt.x - comp.x, offsetY: pt.y - comp.y };
                        setSelectedCompId(comp.id);
                      }}
                      style={{ cursor: tool === 'select' ? 'move' : 'crosshair' }}
                    >
                      {/* Body courtyard */}
                      <rect
                        x={-fp.w / 2}
                        y={-fp.h / 2}
                        width={fp.w}
                        height={fp.h}
                        rx="0.4"
                        fill={comp.layer === 'top' ? '#0f1318' : '#1b2434'}
                        fillOpacity="0.62"
                        stroke={isSel ? '#e87d2a' : showSilk ? silkStroke : 'transparent'}
                        strokeWidth={isSel ? '0.48' : '0.24'}
                      />

                      {/* Pads */}
                      {fp.pads.map((pad) => (
                        <g
                          key={pad.id}
                          onPointerDown={(e) => {
                            if (tool !== 'trace') return;
                            e.stopPropagation();
                            const world = getPadWorldPos(comp, pad.id);
                            if (!world) return;
                            const padNet = comp.padNets?.[pad.id] || pad.label;
                            if (!pendingTraceStart) {
                              setPendingTraceStart({ x: world.x, y: world.y, net: padNet });
                            } else {
                              onChangeDesign({
                                ...activeDesign,
                                traces: [
                                  ...activeDesign.traces,
                                  {
                                    id: `tr_${Date.now().toString(36)}`,
                                    net: pendingTraceStart.net,
                                    layer: activeLayer,
                                    widthMm: traceWidthMm,
                                    points: [
                                      { x: pendingTraceStart.x, y: pendingTraceStart.y },
                                      { x: pendingTraceStart.x, y: world.y },
                                      { x: world.x, y: world.y },
                                    ],
                                  },
                                ],
                                updatedAt: Date.now(),
                              });
                              setPendingTraceStart(null);
                            }
                          }}
                        >
                          {pad.shape === 'round' ? (
                            <circle cx={pad.dx} cy={pad.dy} r={Math.max(pad.w, pad.h) * 0.5} fill="#d9b54c" />
                          ) : (
                            <rect
                              x={pad.dx - pad.w / 2}
                              y={pad.dy - pad.h / 2}
                              width={pad.w}
                              height={pad.h}
                              rx="0.2"
                              fill="#d9b54c"
                            />
                          )}
                          {pad.drill && <circle cx={pad.dx} cy={pad.dy} r={pad.drill * 0.42} fill="#0b0e12" />}
                        </g>
                      ))}

                      {/* Silkscreen designator & value */}
                      {showSilk && (
                        <>
                          <text
                            x={0}
                            y={-fp.h / 2 - 0.8}
                            textAnchor="middle"
                            fill={silkStroke}
                            fontSize="1.9"
                            fontWeight="bold"
                            fontFamily="monospace"
                          >
                            {comp.designator}
                          </text>
                          <text
                            x={0}
                            y={0.6}
                            textAnchor="middle"
                            fill="#cbd5e1"
                            fontSize="1.45"
                            fontFamily="monospace"
                            opacity="0.9"
                          >
                            {comp.value.slice(0, 10)}
                          </text>
                        </>
                      )}
                    </g>
                  );
                })}

                {/* Pending trace start marker */}
                {pendingTraceStart && (
                  <circle
                    cx={pendingTraceStart.x}
                    cy={pendingTraceStart.y}
                    r="1.1"
                    fill="none"
                    stroke="#e87d2a"
                    strokeWidth="0.4"
                  />
                )}

                {/* Board silkscreen title */}
                {showSilk && (
                  <text
                    x={7}
                    y={activeDesign.heightMm - 2}
                    fill={silkStroke}
                    fontSize="2.1"
                    fontWeight="bold"
                    fontFamily="monospace"
                    opacity="0.88"
                  >
                    {activeDesign.name.slice(0, 28)}
                  </text>
                )}
              </svg>
            </div>
          )}

          {/* Bottom-left Layer Visibility & Zoom Controls */}
          {view === '2d' && (
            <div className="absolute bottom-3 left-3 z-10 flex flex-wrap items-center gap-1.5 p-1 rounded bg-[#161a20]/94 border border-[#2a323e]">
              <button
                type="button"
                onClick={() => setShowTopCu((v) => !v)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer ${
                  showTopCu ? 'bg-[#3b1c1f] text-[#fca5a5]' : 'text-[#6c7a8c]'
                }`}
              >
                F.Cu
              </button>
              <button
                type="button"
                onClick={() => setShowBotCu((v) => !v)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer ${
                  showBotCu ? 'bg-[#172844] text-[#93c5fd]' : 'text-[#6c7a8c]'
                }`}
              >
                B.Cu
              </button>
              <button
                type="button"
                onClick={() => setShowSilk((v) => !v)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer ${
                  showSilk ? 'bg-[#2a323e] text-[#eef2f6]' : 'text-[#6c7a8c]'
                }`}
              >
                Silk
              </button>
              <button
                type="button"
                onClick={() => setShowRatsnest((v) => !v)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer ${
                  showRatsnest ? 'bg-[#2a323e] text-[#eef2f6]' : 'text-[#6c7a8c]'
                }`}
              >
                Nets
              </button>
              <div className="w-px h-3.5 bg-[#2a323e] mx-0.5" />
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(4, z - 1.5))}
                className="p-0.5 text-[#98a6b8] hover:text-[#eef2f6] cursor-pointer"
                title="Zoom out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[10px] font-mono text-[#8594a6] tabular-nums">{Math.round(zoom * 10)}%</span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(16, z + 1.5))}
                className="p-0.5 text-[#98a6b8] hover:text-[#eef2f6] cursor-pointer"
                title="Zoom in"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </main>

        {/* Right Panel: AI Designer + Inspector + DRC */}
        <aside className="w-[344px] shrink-0 h-full bg-[#161a20] border-l border-[#2a323e] flex flex-col overflow-hidden hidden md:flex">
          <div className="px-2 pt-2 border-b border-[#2a323e] flex items-center gap-1 bg-[#14181d]">
            {(
              [
                { id: 'ai', label: 'AI PCB Designer', icon: Sparkles },
                { id: 'inspector', label: 'Board', icon: Eye },
                { id: 'drc', label: 'DRC & Nets', icon: Check },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setRightTab(id)}
                className={`flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium border-b-2 cursor-pointer whitespace-nowrap ${
                  rightTab === id
                    ? 'border-[#e87d2a] text-[#eef2f6] bg-[#161a20]'
                    : 'border-transparent text-[#8594a6] hover:text-[#eef2f6]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {rightTab === 'ai' && (
            <div className="flex-1 flex flex-col min-h-0">
              <div className="px-3 py-2 border-b border-[#2a323e] bg-[#1a1f26] flex items-center justify-between text-[11px] text-[#98a6b8]">
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aiAutoSave}
                    onChange={(e) => setAiAutoSave(e.target.checked)}
                    className="accent-[#e87d2a]"
                  />
                  Auto-save
                </label>
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aiDeep}
                    onChange={(e) => setAiDeep(e.target.checked)}
                    className="accent-[#e87d2a]"
                  />
                  Deep design
                </label>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                {aiHistory.map((m, i) => (
                  <div
                    key={i}
                    className={`p-2.5 rounded border text-xs leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[#212934] border-[#334052] text-[#eef2f6] ml-6'
                        : 'bg-[#1a1f26] border-[#2a323e] text-[#cbd5e1] mr-2'
                    }`}
                  >
                    {m.text}
                  </div>
                ))}
                {aiHistory.length === 1 && !aiLoading && (
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] text-[#6c7a8c]">Try generating a custom PCB:</div>
                    {PCB_AI_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void askPcbAi(q)}
                        className="w-full text-left px-2.5 py-1.5 rounded bg-[#1c222a] hover:bg-[#262f3b] border border-[#2a323e] text-[11px] text-[#cbd5e1] cursor-pointer"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}
                {aiLoading && (
                  <div className="p-2.5 rounded border border-[#2a323e] bg-[#1a1f26] text-xs text-[#98a6b8]">
                    Designing footprints, netlist & routing copper traces…
                  </div>
                )}
                {aiError && (
                  <div className="p-2.5 rounded border border-[#7f1d1d] bg-[#381c1f] text-xs text-[#fca5a5]">
                    {aiError}
                  </div>
                )}
              </div>
              <div className="p-2.5 border-t border-[#2a323e] bg-[#14181d] flex gap-2">
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void askPcbAi();
                    }
                  }}
                  placeholder="Describe your custom PCB…"
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded bg-[#1c222a] border border-[#2a323e] text-xs text-[#eef2f6] placeholder:text-[#5c697a]"
                />
                <button
                  type="button"
                  disabled={aiLoading || !aiPrompt.trim()}
                  onClick={() => void askPcbAi()}
                  className="px-3 py-1.5 rounded bg-[#e87d2a] hover:bg-[#f28d3b] disabled:opacity-45 text-[#111418] cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {rightTab === 'inspector' && (
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#eef2f6]">Board Properties</div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-[11px] text-[#8594a6]">
                    Width (mm)
                    <input
                      type="number"
                      min={36}
                      max={120}
                      value={activeDesign.widthMm}
                      onChange={(e) => {
                        const w = Math.max(36, Math.min(120, Number(e.target.value) || 60));
                        onChangeDesign({
                          ...activeDesign,
                          widthMm: w,
                          mountingHoles: [
                            { x: 4, y: 4, diameterMm: 3.2 },
                            { x: w - 4, y: 4, diameterMm: 3.2 },
                            { x: 4, y: activeDesign.heightMm - 4, diameterMm: 3.2 },
                            { x: w - 4, y: activeDesign.heightMm - 4, diameterMm: 3.2 },
                          ],
                        });
                      }}
                      className="mt-1 w-full h-7 px-2 rounded bg-[#1c222a] border border-[#2a323e] font-mono text-xs text-[#eef2f6]"
                    />
                  </label>
                  <label className="block text-[11px] text-[#8594a6]">
                    Height (mm)
                    <input
                      type="number"
                      min={30}
                      max={96}
                      value={activeDesign.heightMm}
                      onChange={(e) => {
                        const h = Math.max(30, Math.min(96, Number(e.target.value) || 44));
                        onChangeDesign({
                          ...activeDesign,
                          heightMm: h,
                          mountingHoles: [
                            { x: 4, y: 4, diameterMm: 3.2 },
                            { x: activeDesign.widthMm - 4, y: 4, diameterMm: 3.2 },
                            { x: 4, y: h - 4, diameterMm: 3.2 },
                            { x: activeDesign.widthMm - 4, y: h - 4, diameterMm: 3.2 },
                          ],
                        });
                      }}
                      className="mt-1 w-full h-7 px-2 rounded bg-[#1c222a] border border-[#2a323e] font-mono text-xs text-[#eef2f6]"
                    />
                  </label>
                </div>

                <div>
                  <div className="text-[11px] text-[#8594a6] mb-1.5">Solder Mask Color</div>
                  <div className="flex flex-wrap gap-1.5">
                    {MASK_KEYS.map((mk) => {
                      const active = activeDesign.solderMask === mk;
                      return (
                        <button
                          key={mk}
                          type="button"
                          onClick={() => onChangeDesign({ ...activeDesign, solderMask: mk })}
                          title={SOLDER_MASK_COLORS[mk].label}
                          className={`w-7 h-7 rounded border-2 cursor-pointer ${
                            active ? 'border-[#e87d2a] scale-105' : 'border-[#2a323e]'
                          }`}
                          style={{ backgroundColor: SOLDER_MASK_COLORS[mk].hex }}
                        />
                      );
                    })}
                  </div>
                </div>

                <label className="block text-[11px] text-[#8594a6]">
                  Trace Width ({traceWidthMm.toFixed(2)} mm)
                  <input
                    type="range"
                    min={0.25}
                    max={1.5}
                    step={0.05}
                    value={traceWidthMm}
                    onChange={(e) => setTraceWidthMm(Number(e.target.value))}
                    className="w-full accent-[#e87d2a]"
                  />
                </label>
              </div>

              <div className="pt-3 border-t border-[#2a323e] space-y-2">
                <div className="text-xs font-semibold text-[#eef2f6]">Selected Component</div>
                {selectedComp ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-[#e87d2a]">{getPcbFootprint(selectedComp.footprint).name}</span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateComponent(selectedComp.id, {
                              rotation: (selectedComp.rotation + 90) % 360,
                            })
                          }
                          className="p-1 rounded bg-[#1c222a] hover:bg-[#2a323e] text-[#cbd5e1] cursor-pointer"
                          title="Rotate 90°"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteComponent(selectedComp.id)}
                          className="p-1 rounded bg-[#1c222a] hover:bg-[#3f1d21] text-[#cbd5e1] hover:text-[#f87171] cursor-pointer"
                          title="Delete component"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={selectedComp.designator}
                        onChange={(e) => updateComponent(selectedComp.id, { designator: e.target.value })}
                        placeholder="Designator"
                        className="h-7 px-2 rounded bg-[#1c222a] border border-[#2a323e] text-xs font-mono text-[#eef2f6]"
                      />
                      <input
                        type="text"
                        value={selectedComp.value}
                        onChange={(e) => updateComponent(selectedComp.id, { value: e.target.value })}
                        placeholder="Value"
                        className="h-7 px-2 rounded bg-[#1c222a] border border-[#2a323e] text-xs font-mono text-[#eef2f6]"
                      />
                    </div>
                    <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
                      <div className="text-[10px] text-[#6c7a8c]">Pad Net Assignments</div>
                      {getPcbFootprint(selectedComp.footprint).pads.map((pad) => (
                        <div key={pad.id} className="flex items-center gap-2 text-[11px]">
                          <span className="w-14 font-mono text-[#98a6b8] truncate">{pad.label}</span>
                          <input
                            type="text"
                            value={selectedComp.padNets?.[pad.id] ?? ''}
                            placeholder="Unconnected"
                            onChange={(e) => {
                              const nextNets = { ...(selectedComp.padNets ?? {}) };
                              nextNets[pad.id] = e.target.value.toUpperCase();
                              updateComponent(selectedComp.id, { padNets: nextNets });
                            }}
                            className="flex-1 h-6 px-2 rounded bg-[#14181d] border border-[#2a323e] font-mono text-[10px] text-[#eef2f6]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#6c7a8c]">Click a component on the PCB canvas to edit its footprint, position, or pad nets.</p>
                )}
              </div>
            </div>
          )}

          {rightTab === 'drc' && (
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#eef2f6]">Design Rule Checks</div>
                {drc.ok.map((msg, i) => (
                  <div key={i} className="px-2.5 py-1.5 rounded bg-[#12261e] border border-[#1f513b] text-[11px] text-[#6ee7b7]">
                    {msg}
                  </div>
                ))}
                {drc.warn.map((msg, i) => (
                  <div key={i} className="px-2.5 py-1.5 rounded bg-[#2a2315] border border-[#6e5218] text-[11px] text-[#fcd34d]">
                    {msg}
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-[#2a323e] space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#eef2f6]">Active Nets ({netNames.length})</span>
                  <button
                    type="button"
                    onClick={() => onChangeDesign({ ...activeDesign, traces: [], vias: [] })}
                    className="text-[10px] text-[#f87171] hover:underline cursor-pointer"
                  >
                    Clear Copper
                  </button>
                </div>
                {netNames.length === 0 ? (
                  <p className="text-[11px] text-[#6c7a8c]">Assign nets in the Board tab or generate a board with AI.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {netNames.map((n) => (
                      <span
                        key={n}
                        className="px-1.5 py-0.5 rounded bg-[#1c222a] border border-[#2a323e] text-[10px] font-mono text-[#cbd5e1]"
                      >
                        {n}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {activeDesign.pinMapNote && (
                <div className="pt-2 border-t border-[#2a323e] text-[11px] font-mono text-[#98a6b8]">
                  Pinout: {activeDesign.pinMapNote}
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
