import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Code2,
  Download,
  Gamepad2,
  Play,
  Send,
  Sparkles,
  Square,
  Terminal,
  Trash2,
} from 'lucide-react';
import { PART_CATALOG, isMcuType } from '../sim/catalog';
import { AnalyticsTab } from './AnalyticsTab';
import { OscilloscopePanel } from './OscilloscopePanel';
import type { CustomPcbDesign } from '../types/pcb';
import type {
  AppMode,
  ManualInputState,
  McuPartType,
  PlacedPart,
  RightTab,
  SerialEntry,
  TelemetrySnapshot,
  WireConnection,
} from '../types/robotics';

export interface AiBuildPlan {
  actionMode: 'replace' | 'add';
  projectName: string;
  presetType: 'car' | 'drone' | 'custom';
  summary: string;
  components: PlacedPart[];
  wires: WireConnection[];
  code: string;
}

interface RightSidebarProps {
  mode: AppMode;
  activeTab: RightTab;
  onTabChange: (tab: RightTab) => void;
  code: string;
  onCodeChange: (next: string) => void;
  codeError: string | null;
  onUploadAndRun: () => void;
  telemetry: TelemetrySnapshot;
  ultrasonicHistory: number[];
  serialLogs: SerialEntry[];
  onClearSerial: () => void;
  manualEnabled: boolean;
  onManualEnabledChange: (enabled: boolean) => void;
  manualRef: React.MutableRefObject<ManualInputState>;
  parts: PlacedPart[];
  wires: WireConnection[];
  activeBoardType: McuPartType;
  onChangeBoard: (type: McuPartType) => void;
  detectedLanguage: 'arduino-cpp' | 'hybrid-js';
  codeWarnings: string[];
  recordedSampleCount: number;
  onExportTelemetryCsv: () => void;
  onExportSerialCsv: () => void;
  onExportCombinedCsv: () => void;
  customBoards: CustomPcbDesign[];
  onApplyBuildPlan: (plan: AiBuildPlan) => void;
  telemetryHistoryRef: React.MutableRefObject<TelemetrySnapshot[]>;
  soundEnabled: boolean;
  soundVolume: number;
  onToggleSound: () => void;
  onVolumeChange: (v: number) => void;
  mcuParts?: PlacedPart[];
  activeMcuId?: string | null;
  onSelectMcu?: (id: string) => void;
  onUploadSingleBoard?: (id: string) => void;
}

interface AssistantMessage {
  role: 'user' | 'assistant';
  text: string;
  reasoning?: string;
  extractedCode?: string | null;
  injected?: boolean;
  buildPlan?: AiBuildPlan;
  buildApplied?: boolean;
  model?: string;
}

const BUILD_QUICK_PROMPTS = [
  'Build a 4WD mecanum rover with ESP32, OLED, buzzer, solar panel & obstacle code',
  'Build a quadcopter drone with MPU6050, BMP280, NeoPixel ring & square flight PID',
  'Build a smart greenhouse bot with DHT22, LDR, water pump, relay & LCD 16×2',
  'Build a mechanical aluminum gantry mast with L-brackets, pan servo & ultrasonic scanner',
];

const CODE_QUICK_PROMPTS = [
  'Write code to make the car avoid walls',
  'Fly the drone in a square',
  'Scan left and right with the servo',
  'Drive forward slowly and stop at 40 cm',
];

const MCU_BOARDS = PART_CATALOG.filter((p) => isMcuType(p.type));

const API_SNIPPETS = [
  { label: 'pinMode()', code: 'pinMode(12, OUTPUT);' },
  { label: 'digitalWrite()', code: 'digitalWrite(12, HIGH);' },
  { label: 'analogWrite()', code: 'analogWrite(ENA_PIN, 200);' },
  { label: 'pulseIn()', code: 'long dur = pulseIn(ECHO_PIN, HIGH);' },
  { label: 'Servo.write()', code: 'scanServo.write(90);' },
  { label: 'Serial.println()', code: 'Serial.println("status ok");' },
];

function extractCodeBlock(text: string): string | null {
  const m = text.match(/```(?:cpp|c\+\+|ino|arduino|javascript|js)?\s*\n([\s\S]*?)```/i);
  return m ? m[1].trim() : null;
}

export function RightSidebar({
  mode,
  activeTab,
  onTabChange,
  code,
  onCodeChange,
  codeError,
  onUploadAndRun,
  telemetry,
  ultrasonicHistory,
  serialLogs,
  onClearSerial,
  manualEnabled,
  onManualEnabledChange,
  manualRef,
  parts,
  wires,
  activeBoardType,
  onChangeBoard,
  detectedLanguage,
  codeWarnings,
  recordedSampleCount,
  onExportTelemetryCsv,
  onExportSerialCsv,
  onExportCombinedCsv,
  customBoards,
  onApplyBuildPlan,
  telemetryHistoryRef,
  soundEnabled,
  soundVolume,
  onToggleSound,
  onVolumeChange,
  mcuParts = [],
  activeMcuId = null,
  onSelectMcu,
  onUploadSingleBoard,
}: RightSidebarProps) {
  const [autoScroll, setAutoScroll] = useState(true);
  const serialEndRef = useRef<HTMLDivElement>(null);

  // Manual override local slider state (mirrors into manualRef for zero-rerender physics reads)
  const [leftMotor, setLeftMotor] = useState(0);
  const [rightMotor, setRightMotor] = useState(0);
  const [throttle, setThrottle] = useState(52);
  const [servoAngle, setServoAngle] = useState(90);
  const [activeKey, setActiveKey] = useState<string | null>(null);

  // Gemini AI Assistant state (supports full Build All & Code Only modes)
  const [assistantMode, setAssistantMode] = useState<'build' | 'code'>('build');
  const [assistantPrompt, setAssistantPrompt] = useState('');
  const [deepThinking, setDeepThinking] = useState(false);
  const [autoInject, setAutoInject] = useState(true);
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [assistantError, setAssistantError] = useState<string | null>(null);
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      role: 'assistant',
      text: 'Switch between Build All (creates complete robots, drones, bots, circuits, mechanical assemblies, wiring & firmware in 3D) or Code Only (writes/debugs Arduino C++ for your current build).',
    },
  ]);

  useEffect(() => {
    if (autoScroll && activeTab === 'serial') {
      serialEndRef.current?.scrollIntoView({ behavior: 'auto' });
    }
  }, [serialLogs, autoScroll, activeTab]);

  // Keyboard WASD / Arrow controls when Manual Override is enabled in Play Mode
  useEffect(() => {
    const down = new Set<string>();
    const syncKeys = () => {
      const fwd = (down.has('KeyW') || down.has('ArrowUp') ? 1 : 0) - (down.has('KeyS') || down.has('ArrowDown') ? 1 : 0);
      const turn = (down.has('KeyD') || down.has('ArrowRight') ? 1 : 0) - (down.has('KeyA') || down.has('ArrowLeft') ? 1 : 0);
      manualRef.current.forward = fwd;
      manualRef.current.turn = turn;
      manualRef.current.pitchCmd = fwd;
      manualRef.current.rollCmd = turn;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        if (manualRef.current.overrideEnabled && mode === 'play') {
          e.preventDefault();
        }
        down.add(e.code);
        setActiveKey(e.code);
        syncKeys();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      down.delete(e.code);
      if (down.size === 0) setActiveKey(null);
      syncKeys();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [manualRef, mode]);

  const pressVirtual = (fwd: number, turn: number, keyLabel: string) => {
    if (!manualEnabled) onManualEnabledChange(true);
    manualRef.current.overrideEnabled = true;
    manualRef.current.forward = fwd;
    manualRef.current.turn = turn;
    manualRef.current.pitchCmd = fwd;
    manualRef.current.rollCmd = turn;
    setActiveKey(keyLabel);
  };

  const releaseVirtual = () => {
    manualRef.current.forward = 0;
    manualRef.current.turn = 0;
    manualRef.current.pitchCmd = 0;
    manualRef.current.rollCmd = 0;
    setActiveKey(null);
  };

  const emergencyStop = () => {
    setLeftMotor(0);
    setRightMotor(0);
    setThrottle(0);
    manualRef.current.leftMotor = 0;
    manualRef.current.rightMotor = 0;
    manualRef.current.throttle = 0;
    manualRef.current.forward = 0;
    manualRef.current.turn = 0;
    manualRef.current.pitchCmd = 0;
    manualRef.current.rollCmd = 0;
    onManualEnabledChange(true);
  };

  const askAssistant = async (overridePrompt?: string) => {
    const trimmed = (overridePrompt ?? assistantPrompt).trim();
    if (!trimmed || assistantLoading) return;
    if (!overridePrompt) setAssistantPrompt('');
    setAssistantError(null);
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setAssistantLoading(true);
    try {
      if (assistantMode === 'build') {
        const resp = await fetch('/api/ai/build', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: trimmed,
            mode: deepThinking ? 'deep' : 'fast',
            parts: parts.map((p) => ({ id: p.id, type: p.type, label: p.label, position: p.position })),
            customBoards: customBoards.map((b) => ({
              id: b.id,
              name: b.name,
              description: b.description,
            })),
          }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          throw new Error(data.error || 'AI build failed.');
        }
        const plan = data.plan as AiBuildPlan;
        const shouldApply = Boolean(autoInject && plan && plan.components.length > 0);
        if (shouldApply) {
          onApplyBuildPlan(plan);
        }
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            text: `${plan.summary}\n\n(${plan.actionMode === 'replace' ? 'Built' : 'Added'} ${plan.components.length} 3D parts, ${plan.wires.length} jumper wires, and Arduino C++ firmware.)`,
            buildPlan: plan,
            buildApplied: shouldApply,
            model: data.model,
          },
        ]);
        return;
      }

      const resp = await fetch('/api/ai/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          mode: deepThinking ? 'deep' : 'fast',
          board: activeBoardType,
          code,
          parts: parts.map((p) => ({ id: p.id, type: p.type, label: p.label })),
          wires,
          serialTail: serialLogs.slice(-18).map((l) => `[${l.time.toFixed(1)}s] ${l.message}`),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Assistant request failed.');
      }
      const text = String(data.text || '');
      const extracted = extractCodeBlock(text);
      const shouldInject = Boolean(extracted && autoInject);
      if (shouldInject && extracted) {
        onCodeChange(extracted);
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text,
          reasoning: typeof data.reasoning === 'string' && data.reasoning ? data.reasoning : undefined,
          extractedCode: extracted,
          injected: shouldInject,
          model: data.model,
        },
      ]);
    } catch (err) {
      setAssistantError(err instanceof Error ? err.message : 'Unable to reach assistant.');
    } finally {
      setAssistantLoading(false);
    }
  };

  const lineCount = code.split('\n').length;

  // Build SVG sparkline polyline for ultrasonic sensor history
  const sparkPoints = ultrasonicHistory
    .map((val, idx) => {
      const x = (idx / Math.max(1, ultrasonicHistory.length - 1)) * 260;
      const y = 36 - (Math.min(400, Math.max(0, val)) / 400) * 32;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <aside className="w-[376px] max-w-[92vw] shrink-0 h-full bg-[#161a20] border-l border-[#2a323e] flex flex-col overflow-hidden max-md:absolute max-md:inset-y-0 max-md:right-0 max-md:z-30 max-md:shadow-2xl">
      {/* Tab Bar */}
      <div className="px-1.5 pt-2 border-b border-[#2a323e] flex items-center justify-between gap-0.5 bg-[#14181d] overflow-x-auto">
        {(
          [
            { id: 'code', label: 'Code', icon: Code2 },
            { id: 'serial', label: 'Serial', icon: Terminal },
            { id: 'analytics', label: 'Analytics', icon: Activity },
            { id: 'control', label: 'Control', icon: Gamepad2 },
            { id: 'assistant', label: 'AI', icon: Sparkles },
          ] as const
        ).map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onTabChange(id)}
              className={`flex items-center gap-1 px-2 py-2 text-[11px] font-medium rounded-t-md border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'border-[#e87d2a] text-[#eef2f6] bg-[#161a20]'
                  : 'border-transparent text-[#8594a6] hover:text-[#eef2f6]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: CODE EDITOR */}
      {activeTab === 'code' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-3 py-2 border-b border-[#2a323e] space-y-2 bg-[#1a1f26]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[11px] font-mono text-[#eef2f6] truncate">sketch.ino</span>
                <span className="text-[10px] font-mono text-[#8594a6] whitespace-nowrap shrink-0">
                  {detectedLanguage === 'arduino-cpp' ? 'Arduino C++' : 'Hybrid JS'}
                </span>
              </div>
              <button
                type="button"
                onClick={onUploadAndRun}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#e87d2a] hover:bg-[#f28d3b] text-[#111418] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>Upload & Run</span>
              </button>
            </div>
            {mcuParts.length > 1 && onSelectMcu && (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-[#8594a6] shrink-0">Sketch</span>
                <select
                  aria-label="Select placed board sketch"
                  value={activeMcuId ?? mcuParts[0].id}
                  onChange={(e) => onSelectMcu(e.target.value)}
                  className="flex-1 min-w-0 h-7 px-2 rounded bg-[#14181d] border border-[#2a323e] text-[11px] text-[#eef2f6] cursor-pointer"
                >
                  {mcuParts.map((m, idx) => (
                    <option key={m.id} value={m.id}>
                      {idx + 1}. {m.label} ({m.type})
                    </option>
                  ))}
                </select>
                {onUploadSingleBoard && activeMcuId && (
                  <button
                    type="button"
                    onClick={() => onUploadSingleBoard(activeMcuId)}
                    title="Upload code to this board only"
                    className="h-7 px-2 rounded bg-[#2a323e] hover:bg-[#364152] text-[10px] font-semibold text-[#eef2f6] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Upload
                  </button>
                )}
              </div>
            )}
            <label className="flex items-center gap-2 text-[11px] text-[#8594a6]">
              <span className="shrink-0">Board</span>
              <select
                aria-label="Target microcontroller board"
                value={activeBoardType}
                onChange={(e) => onChangeBoard(e.target.value as McuPartType)}
                className="flex-1 min-w-0 h-7 px-2 rounded bg-[#14181d] border border-[#2a323e] text-[11px] text-[#eef2f6] cursor-pointer"
              >
                {MCU_BOARDS.map((b) => (
                  <option key={b.type} value={b.type}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex-1 flex min-h-0 bg-[#11151b] overflow-hidden">
            {/* Line numbers */}
            <div
              aria-hidden="true"
              className="w-10 py-3 pr-2 text-right font-mono text-[12px] leading-[1.6] text-[#4e5b6c] bg-[#0e1116] border-r border-[#1f2630] select-none overflow-hidden tabular-nums"
            >
              {Array.from({ length: Math.max(lineCount, 20) }, (_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
            <textarea
              value={code}
              onChange={(e) => onCodeChange(e.target.value)}
              spellCheck={false}
              aria-label="Robot firmware code editor"
              className="flex-1 py-3 px-3 bg-transparent text-[#e2e8f0] font-mono text-[12px] leading-[1.6] resize-none outline-none overflow-auto whitespace-pre"
            />
          </div>

          {codeWarnings.length > 0 && !codeError && (
            <div className="px-3 py-1.5 bg-[#2a2315] border-t border-[#6e5218] text-[11px] font-mono text-[#fcd34d] space-y-0.5">
              {codeWarnings.map((w, i) => (
                <div key={i}>{w}</div>
              ))}
            </div>
          )}

          {codeError && (
            <div className="px-3 py-2 bg-[#381c1f] border-t border-[#7f1d1d] text-[11px] font-mono text-[#fca5a5]">
              Error: {codeError}
            </div>
          )}

          {/* Quick API reference strip */}
          <div className="px-3 py-2.5 border-t border-[#2a323e] bg-[#14181d]">
            <div className="text-[11px] text-[#8594a6] mb-1.5">Insert Arduino Call</div>
            <div className="flex flex-wrap gap-1.5">
              {API_SNIPPETS.map((snippet) => (
                <button
                  key={snippet.label}
                  type="button"
                  onClick={() => onCodeChange(`${code.trimEnd()}\n  ${snippet.code}\n`)}
                  className="px-2 py-1 rounded bg-[#1c222a] hover:bg-[#262f3b] border border-[#2a323e] text-[11px] font-mono text-[#b8c4d4] transition-colors cursor-pointer"
                >
                  {snippet.label}
                </button>
              ))}
              {mcuParts.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => onCodeChange(`${code.trimEnd()}\n  sendMsg("bus", "PING");\n`)}
                    className="px-2 py-1 rounded bg-[#1c222a] hover:bg-[#262f3b] border border-[#3a4a5e] text-[11px] font-mono text-[#38bdf8] transition-colors cursor-pointer"
                  >
                    sendMsg()
                  </button>
                  <button
                    type="button"
                    onClick={() => onCodeChange(`${code.trimEnd()}\n  var msg = readMsg("bus");\n`)}
                    className="px-2 py-1 rounded bg-[#1c222a] hover:bg-[#262f3b] border border-[#3a4a5e] text-[11px] font-mono text-[#38bdf8] transition-colors cursor-pointer"
                  >
                    readMsg()
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SERIAL MONITOR & TELEMETRY */}
      {activeTab === 'serial' && (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Live Telemetry Grid */}
          <div className="p-3 border-b border-[#2a323e] bg-[#1a1f26] space-y-2.5">
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2 rounded bg-[#14181d] border border-[#2a323e]">
                <div className="text-[10px] text-[#6c7a8c]">Ultrasonic</div>
                <div className="text-sm font-mono font-semibold tabular-nums text-[#eef2f6]">
                  {telemetry.ultrasonicCm.toFixed(0)} <span className="text-[10px] text-[#6c7a8c]">cm</span>
                </div>
              </div>
              <div className="p-2 rounded bg-[#14181d] border border-[#2a323e]">
                <div className="text-[10px] text-[#6c7a8c]">Altitude</div>
                <div className="text-sm font-mono font-semibold tabular-nums text-[#eef2f6]">
                  {telemetry.altitudeM.toFixed(2)} <span className="text-[10px] text-[#6c7a8c]">m</span>
                </div>
              </div>
              <div className="p-2 rounded bg-[#14181d] border border-[#2a323e]">
                <div className="text-[10px] text-[#6c7a8c]">Speed</div>
                <div className="text-sm font-mono font-semibold tabular-nums text-[#eef2f6]">
                  {telemetry.speedMs.toFixed(2)} <span className="text-[10px] text-[#6c7a8c]">m/s</span>
                </div>
              </div>
            </div>

            {/* Live Ultrasonic Sparkline */}
            <div className="p-2 rounded bg-[#14181d] border border-[#2a323e]">
              <div className="flex items-center justify-between text-[10px] text-[#6c7a8c] mb-1">
                <span>HC-SR04 Range Trace (0–400 cm)</span>
                <span className="font-mono tabular-nums">
                  P {telemetry.pitchDeg.toFixed(1)}° · R {telemetry.rollDeg.toFixed(1)}° · Y {telemetry.yawDeg.toFixed(0)}°
                </span>
              </div>
              <svg viewBox="0 0 260 40" className="w-full h-10">
                <line x1="0" y1="20" x2="260" y2="20" stroke="#242c38" strokeDasharray="3 3" />
                {sparkPoints && (
                  <polyline
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="1.8"
                    points={sparkPoints}
                  />
                )}
              </svg>
            </div>

            {/* Motor / Rotor Output Readout */}
            {telemetry.robotKind === 'car' ? (
              <div className="flex items-center justify-between text-[11px] font-mono text-[#98a6b8] tabular-nums">
                <span>L: {telemetry.motorLeft.toFixed(0)}%</span>
                <span>R: {telemetry.motorRight.toFixed(0)}%</span>
                <span>Servo: {telemetry.servoAngle.toFixed(0)}°</span>
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-1 text-[10px] font-mono text-[#98a6b8] tabular-nums text-center">
                <span>FL {telemetry.throttles[0].toFixed(0)}%</span>
                <span>FR {telemetry.throttles[1].toFixed(0)}%</span>
                <span>RL {telemetry.throttles[2].toFixed(0)}%</span>
                <span>RR {telemetry.throttles[3].toFixed(0)}%</span>
              </div>
            )}

            {/* Live Pin Registers */}
            {Object.keys(telemetry.activePins).length > 0 && (
              <div className="pt-1.5 border-t border-[#242c38] text-[10px] font-mono text-[#8594a6] tabular-nums leading-relaxed break-words">
                <span className="text-[#6c7a8c] mr-1.5">Pins:</span>
                {Object.entries(telemetry.activePins)
                  .slice(0, 10)
                  .map(([pin, val]) => `${pin}=${Math.round(val)}`)
                  .join(' · ')}
              </div>
            )}
          </div>

          {/* Real-Time Dual-Channel Digital Oscilloscope (DSO / CRO) */}
          <OscilloscopePanel mode={mode} telemetry={telemetry} />

          {/* Post-Run Engineering CSV Export Bar */}
          <div className="px-3 py-2 border-b border-[#2a323e] bg-[#161b22] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] text-[#8594a6] truncate">
                Recorded: <span className="font-mono tabular-nums text-[#eef2f6]">{recordedSampleCount}</span> pts ·{' '}
                <span className="font-mono tabular-nums text-[#eef2f6]">{serialLogs.length}</span> logs
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onExportTelemetryCsv}
                disabled={recordedSampleCount === 0}
                title="Download telemetry samples as CSV"
                className="flex items-center gap-1 px-2 py-1 rounded bg-[#1f2630] hover:bg-[#2a3442] border border-[#2f3a48] text-[10px] font-medium text-[#cbd5e1] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3 h-3" />
                <span>Telemetry</span>
              </button>
              <button
                type="button"
                onClick={onExportSerialCsv}
                disabled={serialLogs.length === 0}
                title="Download serial console logs as CSV"
                className="flex items-center gap-1 px-2 py-1 rounded bg-[#1f2630] hover:bg-[#2a3442] border border-[#2f3a48] text-[10px] font-medium text-[#cbd5e1] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3 h-3" />
                <span>Logs</span>
              </button>
              <button
                type="button"
                onClick={onExportCombinedCsv}
                disabled={recordedSampleCount === 0 && serialLogs.length === 0}
                title="Download merged telemetry + serial CSV for analysis"
                className="flex items-center gap-1 px-2 py-1 rounded bg-[#e87d2a] hover:bg-[#f28d3b] text-[#111418] text-[10px] font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3 h-3" />
                <span>All CSV</span>
              </button>
            </div>
          </div>

          {/* Serial Console Header */}
          <div className="px-3 py-1.5 border-b border-[#2a323e] flex items-center justify-between bg-[#14181d]">
            <span className="text-[11px] text-[#8594a6]">Serial Monitor · 115200 baud</span>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1 text-[11px] text-[#8594a6] cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoScroll}
                  onChange={(e) => setAutoScroll(e.target.checked)}
                  className="accent-[#e87d2a]"
                />
                Auto
              </label>
              <button
                type="button"
                onClick={onClearSerial}
                title="Clear console"
                className="p-1 text-[#6c7a8c] hover:text-[#eef2f6] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Log Stream */}
          <div className="flex-1 overflow-y-auto p-3 bg-[#0f1318] font-mono text-[11px] leading-relaxed space-y-1">
            {serialLogs.length === 0 ? (
              <div className="text-[#566376]">No output yet. Switch to Play Mode to start sensor and print() logs.</div>
            ) : (
              serialLogs.map((entry) => (
                <div
                  key={entry.id}
                  className={
                    entry.level === 'error'
                      ? 'text-[#f87171]'
                      : entry.level === 'warn'
                      ? 'text-[#fbbf24]'
                      : 'text-[#cbd5e1]'
                  }
                >
                  <span className="text-[#566376] tabular-nums mr-2">[{entry.time.toFixed(1)}s]</span>
                  <span>{entry.message}</span>
                </div>
              ))
            )}
            <div ref={serialEndRef} />
          </div>
        </div>
      )}

      {/* TAB 3: D3 TELEMETRY ANALYTICS */}
      {activeTab === 'analytics' && (
        <AnalyticsTab
          mode={mode}
          telemetry={telemetry}
          telemetryHistoryRef={telemetryHistoryRef}
          recordedSampleCount={recordedSampleCount}
          onExportTelemetryCsv={onExportTelemetryCsv}
          soundEnabled={soundEnabled}
          soundVolume={soundVolume}
          onToggleSound={onToggleSound}
          onVolumeChange={onVolumeChange}
        />
      )}

      {/* TAB 4: MANUAL OVERRIDE */}
      {activeTab === 'control' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="p-3 rounded-md bg-[#1c222a] border border-[#2a323e] flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-[#eef2f6]">Manual Override</div>
              <div className="text-[11px] text-[#8594a6]">
                {manualEnabled ? 'Taking direct control from code loop.' : 'Autonomous firmware is running.'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onManualEnabledChange(!manualEnabled)}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                manualEnabled
                  ? 'bg-[#e87d2a] text-[#111418]'
                  : 'bg-[#2a323e] text-[#eef2f6] hover:bg-[#364152]'
              }`}
            >
              {manualEnabled ? 'Manual On' : 'Auto Code'}
            </button>
          </div>

          {mode !== 'play' && (
            <div className="px-3 py-2 rounded bg-[#1a222d] border border-[#2d3c52] text-xs text-[#93c5fd]">
              Switch to Play Mode to drive or fly the robot with these controls.
            </div>
          )}

          {/* Virtual WASD / Arrow Pad */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {telemetry.robotKind === 'drone' ? 'Pitch / Roll Pad' : 'Drive Pad (WASD / Arrows)'}
              </span>
              <span className="text-[11px] text-[#6c7a8c]">Hold to move</span>
            </div>
            <div className="grid grid-cols-3 gap-2 w-48 mx-auto py-1">
              <div />
              <button
                type="button"
                onPointerDown={() => pressVirtual(1, 0, 'ArrowUp')}
                onPointerUp={releaseVirtual}
                onPointerLeave={releaseVirtual}
                className={`h-12 rounded-md border flex flex-col items-center justify-center transition-colors cursor-pointer ${
                  activeKey === 'ArrowUp' || activeKey === 'KeyW'
                    ? 'bg-[#e87d2a] text-[#111418] border-[#e87d2a]'
                    : 'bg-[#1c222a] text-[#eef2f6] border-[#2a323e] hover:bg-[#252d38]'
                }`}
              >
                <ArrowUp className="w-4 h-4" />
                <span className="text-[9px] font-mono">W</span>
              </button>
              <div />
              <button
                type="button"
                onPointerDown={() => pressVirtual(0, -1, 'ArrowLeft')}
                onPointerUp={releaseVirtual}
                onPointerLeave={releaseVirtual}
                className={`h-12 rounded-md border flex flex-col items-center justify-center transition-colors cursor-pointer ${
                  activeKey === 'ArrowLeft' || activeKey === 'KeyA'
                    ? 'bg-[#e87d2a] text-[#111418] border-[#e87d2a]'
                    : 'bg-[#1c222a] text-[#eef2f6] border-[#2a323e] hover:bg-[#252d38]'
                }`}
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="text-[9px] font-mono">A</span>
              </button>
              <button
                type="button"
                onPointerDown={() => pressVirtual(-1, 0, 'ArrowDown')}
                onPointerUp={releaseVirtual}
                onPointerLeave={releaseVirtual}
                className={`h-12 rounded-md border flex flex-col items-center justify-center transition-colors cursor-pointer ${
                  activeKey === 'ArrowDown' || activeKey === 'KeyS'
                    ? 'bg-[#e87d2a] text-[#111418] border-[#e87d2a]'
                    : 'bg-[#1c222a] text-[#eef2f6] border-[#2a323e] hover:bg-[#252d38]'
                }`}
              >
                <ArrowDown className="w-4 h-4" />
                <span className="text-[9px] font-mono">S</span>
              </button>
              <button
                type="button"
                onPointerDown={() => pressVirtual(0, 1, 'ArrowRight')}
                onPointerUp={releaseVirtual}
                onPointerLeave={releaseVirtual}
                className={`h-12 rounded-md border flex flex-col items-center justify-center transition-colors cursor-pointer ${
                  activeKey === 'ArrowRight' || activeKey === 'KeyD'
                    ? 'bg-[#e87d2a] text-[#111418] border-[#e87d2a]'
                    : 'bg-[#1c222a] text-[#eef2f6] border-[#2a323e] hover:bg-[#252d38]'
                }`}
              >
                <ArrowRight className="w-4 h-4" />
                <span className="text-[9px] font-mono">D</span>
              </button>
            </div>
          </div>

          {/* Sliders */}
          <div className="space-y-3 pt-2 border-t border-[#2a323e]">
            {telemetry.robotKind === 'car' ? (
              <>
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#cbd5e1]">Left Motor Speed</span>
                    <span className="font-mono tabular-nums text-[#98a6b8]">{leftMotor}%</span>
                  </div>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    value={leftMotor}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setLeftMotor(v);
                      manualRef.current.leftMotor = v;
                      if (!manualEnabled) onManualEnabledChange(true);
                    }}
                    className="w-full accent-[#e87d2a]"
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#cbd5e1]">Right Motor Speed</span>
                    <span className="font-mono tabular-nums text-[#98a6b8]">{rightMotor}%</span>
                  </div>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    value={rightMotor}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setRightMotor(v);
                      manualRef.current.rightMotor = v;
                      if (!manualEnabled) onManualEnabledChange(true);
                    }}
                    className="w-full accent-[#e87d2a]"
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#cbd5e1]">SG90 Servo Angle</span>
                    <span className="font-mono tabular-nums text-[#98a6b8]">{servoAngle}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={180}
                    value={servoAngle}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setServoAngle(v);
                      manualRef.current.servoAngle = v;
                      if (!manualEnabled) onManualEnabledChange(true);
                    }}
                    className="w-full accent-[#e87d2a]"
                  />
                </label>
              </>
            ) : (
              <label className="block space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-[#cbd5e1]">Collective Rotor Throttle</span>
                  <span className="font-mono tabular-nums text-[#98a6b8]">{throttle}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={throttle}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setThrottle(v);
                    manualRef.current.throttle = v;
                    if (!manualEnabled) onManualEnabledChange(true);
                  }}
                  className="w-full accent-[#e87d2a]"
                />
                <div className="text-[11px] text-[#6c7a8c]">Hover equilibrium is around 52%.</div>
              </label>
            )}
          </div>

          <button
            type="button"
            onClick={emergencyStop}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-md bg-[#7f1d1d] hover:bg-[#991b1b] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>Emergency Stop</span>
          </button>
        </div>
      )}

      {/* TAB 4: GEMINI AI ASSISTANT */}
      {activeTab === 'assistant' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-3 py-2 border-b border-[#2a323e] space-y-2 bg-[#1a1f26]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center p-0.5 rounded bg-[#14181d] border border-[#2a323e]">
                <button
                  type="button"
                  onClick={() => setAssistantMode('build')}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                    assistantMode === 'build' ? 'bg-[#e87d2a] text-[#111418]' : 'text-[#8594a6] hover:text-[#eef2f6]'
                  }`}
                >
                  Build All
                </button>
                <button
                  type="button"
                  onClick={() => setAssistantMode('code')}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                    assistantMode === 'code' ? 'bg-[#e87d2a] text-[#111418]' : 'text-[#8594a6] hover:text-[#eef2f6]'
                  }`}
                >
                  Code Only
                </button>
              </div>
              <div className="flex items-center gap-2.5 text-[11px] text-[#98a6b8]">
                <label className="flex items-center gap-1 cursor-pointer whitespace-nowrap" title="Automatically apply generated parts, wiring, and code">
                  <input
                    type="checkbox"
                    checked={autoInject}
                    onChange={(e) => setAutoInject(e.target.checked)}
                    className="accent-[#e87d2a]"
                  />
                  Auto-apply
                </label>
                <label className="flex items-center gap-1 cursor-pointer whitespace-nowrap" title="Use deeper reasoning">
                  <input
                    type="checkbox"
                    checked={deepThinking}
                    onChange={(e) => setDeepThinking(e.target.checked)}
                    className="accent-[#e87d2a]"
                  />
                  Deep
                </label>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`p-2.5 rounded-md text-xs leading-relaxed border ${
                  m.role === 'user'
                    ? 'bg-[#212934] border-[#334052] text-[#eef2f6] ml-6'
                    : 'bg-[#1a1f26] border-[#2a323e] text-[#cbd5e1] mr-2'
                }`}
              >
                {m.reasoning && (
                  <details className="mb-2 text-[11px] text-[#8594a6]">
                    <summary className="cursor-pointer hover:text-[#cbd5e1]">Reasoning summary</summary>
                    <p className="mt-1 whitespace-pre-wrap">{m.reasoning}</p>
                  </details>
                )}
                <div className="whitespace-pre-wrap break-words">{m.text}</div>
                {m.buildPlan && (
                  <div className="mt-2 pt-2 border-t border-[#2a323e] flex flex-wrap items-center gap-1.5">
                    {m.buildApplied ? (
                      <span className="text-[11px] font-mono text-[#6ee7b7]">Applied to 3D workbench</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onApplyBuildPlan(m.buildPlan!)}
                        className="px-2 py-1 rounded bg-[#e87d2a] hover:bg-[#f28d3b] text-[#111418] text-[11px] font-semibold cursor-pointer"
                      >
                        Apply Build
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onTabChange('code')}
                      className="px-2 py-1 rounded bg-[#2a323e] hover:bg-[#364152] text-[#eef2f6] text-[11px] font-medium cursor-pointer"
                    >
                      Code
                    </button>
                    <button
                      type="button"
                      onClick={onUploadAndRun}
                      className="flex items-center gap-1 px-2 py-1 rounded bg-[#e87d2a] hover:bg-[#f28d3b] text-[#111418] text-[11px] font-semibold cursor-pointer"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>Run Sim</span>
                    </button>
                  </div>
                )}
                {m.extractedCode && (
                  <div className="mt-2 pt-2 border-t border-[#2a323e] flex flex-wrap items-center gap-2">
                    {m.injected ? (
                      <>
                        <span className="text-[11px] font-mono text-[#6ee7b7]">Injected into sketch.ino</span>
                        <button
                          type="button"
                          onClick={() => onTabChange('code')}
                          className="px-2 py-1 rounded bg-[#2a323e] hover:bg-[#364152] text-[#eef2f6] text-[11px] font-medium cursor-pointer"
                        >
                          View Code
                        </button>
                        <button
                          type="button"
                          onClick={onUploadAndRun}
                          className="flex items-center gap-1 px-2 py-1 rounded bg-[#e87d2a] hover:bg-[#f28d3b] text-[#111418] text-[11px] font-semibold cursor-pointer"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>Run</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onCodeChange(m.extractedCode!);
                          onTabChange('code');
                        }}
                        className="px-2.5 py-1 rounded bg-[#e87d2a] hover:bg-[#f28d3b] text-[#111418] text-[11px] font-semibold cursor-pointer"
                      >
                        Apply Code to Editor
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}

            {messages.length === 1 && !assistantLoading && (
              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] text-[#6c7a8c]">
                  {assistantMode === 'build' ? 'Build a complete system:' : 'Try a firmware command:'}
                </div>
                <div className="flex flex-col gap-1.5">
                  {(assistantMode === 'build' ? BUILD_QUICK_PROMPTS : CODE_QUICK_PROMPTS).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void askAssistant(q)}
                      className="text-left px-2.5 py-1.5 rounded bg-[#1c222a] hover:bg-[#262f3b] border border-[#2a323e] text-[11px] text-[#cbd5e1] transition-colors cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {assistantLoading && (
              <div className="p-2.5 rounded-md bg-[#1a1f26] border border-[#2a323e] text-xs text-[#98a6b8]">
                {assistantMode === 'build'
                  ? 'Designing 3D parts, jumper wiring & Arduino C++ firmware…'
                  : deepThinking
                  ? 'Thinking through firmware and wiring…'
                  : 'Generating Arduino C++ firmware…'}
              </div>
            )}
            {assistantError && (
              <div className="p-2.5 rounded-md bg-[#381c1f] border border-[#7f1d1d] text-xs text-[#fca5a5]">
                {assistantError}
              </div>
            )}
          </div>

          <div className="p-2.5 border-t border-[#2a323e] bg-[#14181d] flex gap-2">
            <input
              type="text"
              value={assistantPrompt}
              onChange={(e) => setAssistantPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void askAssistant();
                }
              }}
              placeholder={
                assistantMode === 'build'
                  ? 'Build any robot, drone, circuit or model…'
                  : 'e.g. Fly the drone in a square…'
              }
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded bg-[#1c222a] border border-[#2a323e] text-xs text-[#eef2f6] placeholder:text-[#5c697a]"
            />
            <button
              type="button"
              onClick={() => void askAssistant()}
              disabled={assistantLoading || !assistantPrompt.trim()}
              title="Send prompt"
              className="px-3 py-1.5 rounded bg-[#e87d2a] hover:bg-[#f28d3b] disabled:opacity-45 text-[#111418] cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
