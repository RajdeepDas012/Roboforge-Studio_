import { useEffect, useRef, useState } from 'react';
import { Activity, Pause, Play, RotateCcw } from 'lucide-react';
import type { AppMode, TelemetrySnapshot } from '../types/robotics';

export type ScopeSource =
  | 'motorL'
  | 'motorR'
  | 'servo'
  | 'sonarEcho'
  | 'sonarTrig'
  | 'gyroPitch'
  | 'gyroRoll'
  | 'pin13'
  | 'pin5'
  | 'pin6'
  | 'pin9'
  | 'fgSine'
  | 'fgSquare'
  | 'fgTri';

type ScopeTheme = 'dso' | 'cro';
type TrigMode = 'AUTO' | 'RISE' | 'FALL';

const SOURCE_OPTIONS: Array<{ id: ScopeSource; label: string }> = [
  { id: 'motorL', label: 'Motor L PWM' },
  { id: 'motorR', label: 'Motor R PWM' },
  { id: 'servo', label: 'Servo 50Hz' },
  { id: 'sonarEcho', label: 'Sonar Echo' },
  { id: 'sonarTrig', label: 'Sonar Trig' },
  { id: 'gyroPitch', label: 'Gyro Pitch' },
  { id: 'gyroRoll', label: 'Gyro Roll' },
  { id: 'pin13', label: 'Pin D13' },
  { id: 'pin5', label: 'Pin D5 PWM' },
  { id: 'pin6', label: 'Pin D6 PWM' },
  { id: 'pin9', label: 'Pin D9 PWM' },
  { id: 'fgSine', label: 'FuncGen Sine' },
  { id: 'fgSquare', label: 'FuncGen Sq' },
  { id: 'fgTri', label: 'FuncGen Tri' },
];

const TIMEBASES = [
  { id: 2, label: '2ms/div' },
  { id: 5, label: '5ms/div' },
  { id: 10, label: '10ms/div' },
  { id: 20, label: '20ms/div' },
];

const VOLTS_PER_DIV = [1, 2, 5];

function evaluateChannel(
  src: ScopeSource,
  tMs: number,
  tel: TelemetrySnapshot,
  playActive: boolean
): { voltage: number; freqHz: number; dutyPct: number; note: string } {
  const pinVal = (keys: string[]): number => {
    for (const k of keys) {
      if (tel.activePins[k] !== undefined) return tel.activePins[k];
    }
    return 0;
  };

  switch (src) {
    case 'motorL': {
      const duty = playActive
        ? Math.min(100, Math.max(0, Math.abs(tel.motorLeft)))
        : 55;
      const periodMs = 2.04; // ~490 Hz Arduino Uno analogWrite PWM
      const phase = ((tMs % periodMs) + periodMs) % periodMs;
      const high = phase < (periodMs * duty) / 100;
      return {
        voltage: high ? 5.0 : 0.0,
        freqHz: 490,
        dutyPct: duty,
        note: `${duty.toFixed(0)}%`,
      };
    }
    case 'motorR': {
      const duty = playActive
        ? Math.min(100, Math.max(0, Math.abs(tel.motorRight)))
        : 40;
      const periodMs = 2.04;
      const phase = ((tMs % periodMs) + periodMs) % periodMs;
      const high = phase < (periodMs * duty) / 100;
      return {
        voltage: high ? 5.0 : 0.0,
        freqHz: 490,
        dutyPct: duty,
        note: `${duty.toFixed(0)}%`,
      };
    }
    case 'servo': {
      const angle = playActive ? tel.servoAngle : 90;
      const pulseMs = 1.0 + (Math.max(0, Math.min(180, angle)) / 180) * 1.0;
      const periodMs = 20.0;
      const phase = ((tMs % periodMs) + periodMs) % periodMs;
      return {
        voltage: phase < pulseMs ? 5.0 : 0.0,
        freqHz: 50,
        dutyPct: (pulseMs / periodMs) * 100,
        note: `${Math.round(pulseMs * 1000)}µs`,
      };
    }
    case 'sonarTrig': {
      const periodMs = 12.0;
      const phase = ((tMs % periodMs) + periodMs) % periodMs;
      return {
        voltage: phase < 0.25 ? 5.0 : 0.0,
        freqHz: 83,
        dutyPct: 2.1,
        note: '10µs trig',
      };
    }
    case 'sonarEcho': {
      const cm = Math.max(2, Math.min(400, tel.ultrasonicCm));
      const echoMs = Math.min(10.5, (cm * 58) / 1000);
      const periodMs = 12.0;
      const phase = ((tMs % periodMs) + periodMs) % periodMs;
      const start = 0.55;
      const high = phase >= start && phase < start + echoMs;
      return {
        voltage: high ? 5.0 : 0.0,
        freqHz: 83,
        dutyPct: (echoMs / periodMs) * 100,
        note: `${Math.round(cm * 58)}µs`,
      };
    }
    case 'gyroPitch': {
      const v = 2.5 + Math.max(-2.4, Math.min(2.4, (tel.pitchDeg / 35) * 2.4));
      const ripple = Math.sin(tMs * 0.85) * 0.06;
      return {
        voltage: v + ripple,
        freqHz: 0,
        dutyPct: 0,
        note: `${tel.pitchDeg.toFixed(1)}°`,
      };
    }
    case 'gyroRoll': {
      const v = 2.5 + Math.max(-2.4, Math.min(2.4, (tel.rollDeg / 35) * 2.4));
      const ripple = Math.cos(tMs * 0.72) * 0.06;
      return {
        voltage: v + ripple,
        freqHz: 0,
        dutyPct: 0,
        note: `${tel.rollDeg.toFixed(1)}°`,
      };
    }
    case 'pin13':
    case 'pin5':
    case 'pin6':
    case 'pin9': {
      const raw =
        src === 'pin13'
          ? pinVal(['13', 'D13', 'G13'])
          : src === 'pin5'
          ? pinVal(['5', 'D5', 'G5'])
          : src === 'pin6'
          ? pinVal(['6', 'D6', 'G6'])
          : pinVal(['9', 'D9', 'G9']);
      const duty = raw > 1 ? Math.min(100, (raw / 255) * 100) : raw > 0 ? 100 : 0;
      const periodMs = src === 'pin13' ? 10.0 : 2.04;
      const phase = ((tMs % periodMs) + periodMs) % periodMs;
      const high = duty >= 99.5 ? true : duty <= 0.5 ? false : phase < (periodMs * duty) / 100;
      return {
        voltage: high ? 5.0 : 0.0,
        freqHz: src === 'pin13' ? 100 : 490,
        dutyPct: duty,
        note: `${duty.toFixed(0)}%`,
      };
    }
    case 'fgSine': {
      const f = 0.25; // kHz -> 250 Hz looks clean across 2-20ms/div
      return {
        voltage: 2.5 + Math.sin(2 * Math.PI * f * tMs) * 2.2,
        freqHz: 250,
        dutyPct: 50,
        note: '250Hz',
      };
    }
    case 'fgSquare': {
      const f = 0.25;
      const p = ((tMs * f) % 1 + 1) % 1;
      return {
        voltage: p < 0.5 ? 4.8 : 0.2,
        freqHz: 250,
        dutyPct: 50,
        note: '250Hz',
      };
    }
    case 'fgTri': {
      const f = 0.25;
      const p = ((tMs * f) % 1 + 1) % 1;
      const tri = p < 0.5 ? p * 2 : (1 - p) * 2;
      return {
        voltage: 0.3 + tri * 4.4,
        freqHz: 250,
        dutyPct: 50,
        note: '250Hz',
      };
    }
  }
}

interface OscilloscopePanelProps {
  mode: AppMode;
  telemetry: TelemetrySnapshot;
}

export function OscilloscopePanel({ mode, telemetry }: OscilloscopePanelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const telRef = useRef(telemetry);
  telRef.current = telemetry;

  const [expanded, setExpanded] = useState(true);
  const [running, setRunning] = useState(true);
  const [ch1, setCh1] = useState<ScopeSource>('motorL');
  const [ch2, setCh2] = useState<ScopeSource>('sonarEcho');
  const [timebaseMs, setTimebaseMs] = useState<number>(5);
  const [voltsPerDiv, setVoltsPerDiv] = useState<number>(2);
  const [trigMode, setTrigMode] = useState<TrigMode>('AUTO');
  const [theme, setTheme] = useState<ScopeTheme>('dso');
  const [readout, setReadout] = useState({ ch1Note: '55%', ch2Note: '2320µs', ch1Freq: '490Hz', ch2Freq: '83Hz' });

  const phaseRef = useRef(0);
  const lastFrameRef = useRef(performance.now());
  const lastReadoutRef = useRef(0);

  useEffect(() => {
    if (!expanded) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const draw = (now: number) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;
      if (running) {
        phaseRef.current += dtSec * (trigMode === 'AUTO' ? 4.2 : 0.0);
      }

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cssW = canvas.clientWidth || 320;
      const cssH = canvas.clientHeight || 156;
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const bg = theme === 'cro' ? '#04170f' : '#070f18';
      const gridColor = theme === 'cro' ? 'rgba(74,222,128,0.18)' : 'rgba(148,163,184,0.16)';
      const ch1Color = theme === 'cro' ? '#4ade80' : '#f59e0b';
      const ch2Color = theme === 'cro' ? '#bbf7d0' : '#38bdf8';

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cssW, cssH);

      // 8x6 DSO graticule grid
      const cols = 8;
      const rows = 6;
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      for (let i = 1; i < cols; i++) {
        const x = (i / cols) * cssW;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, cssH);
        ctx.stroke();
      }
      for (let j = 1; j < rows; j++) {
        const y = (j / rows) * cssH;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(cssW, y);
        ctx.stroke();
      }
      // Subtle center crosshairs
      ctx.strokeStyle = theme === 'cro' ? 'rgba(74,222,128,0.34)' : 'rgba(148,163,184,0.32)';
      ctx.beginPath();
      ctx.moveTo(0, cssH / 2);
      ctx.lineTo(cssW, cssH / 2);
      ctx.moveTo(cssW / 2, 0);
      ctx.lineTo(cssW / 2, cssH);
      ctx.stroke();

      const totalWindowMs = timebaseMs * cols;
      const tel = telRef.current;
      const playActive = mode === 'play';
      const samples = 260;

      const trigShiftMs = trigMode === 'FALL' ? 1.0 : 0.0;
      const baseMs = phaseRef.current + trigShiftMs;

      const plotChannel = (
        src: ScopeSource,
        color: string,
        yOffsetPx: number
      ) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = theme === 'cro' ? 2.1 : 1.85;
        ctx.shadowColor = color;
        ctx.shadowBlur = theme === 'cro' ? 6 : 2;
        ctx.beginPath();
        const pxPerVolt = (cssH / rows) / voltsPerDiv;
        let lastInfo = { voltage: 0, freqHz: 0, dutyPct: 0, note: '' };
        for (let i = 0; i <= samples; i++) {
          const x = (i / samples) * cssW;
          const tMs = baseMs + (i / samples) * totalWindowMs;
          const val = evaluateChannel(src, tMs, tel, playActive);
          lastInfo = val;
          const y = Math.max(4, Math.min(cssH - 4, yOffsetPx - val.voltage * pxPerVolt));
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
        return lastInfo;
      };

      const ch1Info = plotChannel(ch1, ch1Color, cssH * 0.44);
      const ch2Info = plotChannel(ch2, ch2Color, cssH * 0.90);

      // Left channel markers
      ctx.fillStyle = ch1Color;
      ctx.font = 'bold 9px monospace';
      ctx.fillText('1>', 3, Math.max(10, cssH * 0.44 - 2));
      ctx.fillStyle = ch2Color;
      ctx.fillText('2>', 3, Math.max(10, cssH * 0.90 - 2));

      // Top status stamp
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fillRect(cssW - 64, 4, 60, 14);
      ctx.fillStyle = running ? '#4ade80' : '#fbbf24';
      ctx.font = 'bold 9px monospace';
      ctx.fillText(running ? 'RUN' : 'HOLD', cssW - 56, 14);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(trigMode, cssW - 32, 14);

      ctx.restore();

      if (now - lastReadoutRef.current > 180) {
        lastReadoutRef.current = now;
        setReadout({
          ch1Note: ch1Info.note,
          ch2Note: ch2Info.note,
          ch1Freq: ch1Info.freqHz > 0 ? `${ch1Info.freqHz}Hz` : 'DC',
          ch2Freq: ch2Info.freqHz > 0 ? `${ch2Info.freqHz}Hz` : 'DC',
        });
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [expanded, running, ch1, ch2, timebaseMs, voltsPerDiv, trigMode, theme, mode]);

  return (
    <div className="border-b border-[#2a323e] bg-[#13171d]">
      {/* Compact Scope Header Bar */}
      <div className="px-3 py-1.5 flex items-center justify-between gap-2 bg-[#161b22]">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1.5 text-[11px] font-semibold text-[#eef2f6] cursor-pointer"
        >
          <Activity className="w-3.5 h-3.5 text-[#f59e0b]" />
          <span>Digital Oscilloscope (DSO)</span>
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dso' ? 'cro' : 'dso'))}
            className={`px-1.5 py-0.5 rounded text-[9px] font-mono border cursor-pointer ${
              theme === 'cro'
                ? 'bg-[#082c1d] border-[#22c55e]/60 text-[#4ade80]'
                : 'bg-[#1c222a] border-[#2a323e] text-[#cbd5e1]'
            }`}
            title="Switch between Digital DSO and Green Phosphor CRO mode"
          >
            {theme.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono cursor-pointer ${
              running
                ? 'bg-[#142c24] text-[#4ade80] hover:bg-[#19382d]'
                : 'bg-[#382714] text-[#fbbf24] hover:bg-[#473219]'
            }`}
          >
            {running ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
            <span>{running ? 'RUN' : 'HOLD'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              phaseRef.current = 0;
              setTimebaseMs(5);
              setVoltsPerDiv(2);
              setTrigMode('AUTO');
            }}
            title="Reset oscilloscope scale"
            className="p-1 text-[#6c7a8c] hover:text-[#eef2f6] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="px-2.5 pb-2.5 pt-1.5 space-y-1.5">
          {/* Screen */}
          <div className="rounded overflow-hidden border border-[#2a323e]">
            <canvas ref={canvasRef} className="block w-full h-[148px]" />
          </div>

          {/* Channel selectors + measurements */}
          <div className="grid grid-cols-2 gap-1.5 text-[10px]">
            <label className="flex items-center gap-1 bg-[#1b212a] border border-[#2a323e] rounded px-1.5 py-1">
              <span className={`font-mono font-bold ${theme === 'cro' ? 'text-[#4ade80]' : 'text-[#f59e0b]'}`}>CH1</span>
              <select
                value={ch1}
                onChange={(e) => setCh1(e.target.value as ScopeSource)}
                className="flex-1 min-w-0 bg-transparent text-[#eef2f6] outline-none text-[10px] cursor-pointer"
              >
                {SOURCE_OPTIONS.map((o) => (
                  <option key={o.id} value={o.id} className="bg-[#161a20]">
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-1 bg-[#1b212a] border border-[#2a323e] rounded px-1.5 py-1">
              <span className={`font-mono font-bold ${theme === 'cro' ? 'text-[#bbf7d0]' : 'text-[#38bdf8]'}`}>CH2</span>
              <select
                value={ch2}
                onChange={(e) => setCh2(e.target.value as ScopeSource)}
                className="flex-1 min-w-0 bg-transparent text-[#eef2f6] outline-none text-[10px] cursor-pointer"
              >
                {SOURCE_OPTIONS.map((o) => (
                  <option key={o.id} value={o.id} className="bg-[#161a20]">
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Scale & Trigger strip */}
          <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
            <select
              value={timebaseMs}
              onChange={(e) => setTimebaseMs(Number(e.target.value))}
              className="px-1.5 py-0.5 rounded bg-[#1b212a] border border-[#2a323e] text-[#cbd5e1] cursor-pointer"
              aria-label="Timebase"
            >
              {TIMEBASES.map((tb) => (
                <option key={tb.id} value={tb.id} className="bg-[#161a20]">
                  {tb.label}
                </option>
              ))}
            </select>
            <select
              value={voltsPerDiv}
              onChange={(e) => setVoltsPerDiv(Number(e.target.value))}
              className="px-1.5 py-0.5 rounded bg-[#1b212a] border border-[#2a323e] text-[#cbd5e1] cursor-pointer"
              aria-label="Volts per division"
            >
              {VOLTS_PER_DIV.map((v) => (
                <option key={v} value={v} className="bg-[#161a20]">
                  {v}V/div
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                setTrigMode((m) => (m === 'AUTO' ? 'RISE' : m === 'RISE' ? 'FALL' : 'AUTO'))
              }
              className="px-1.5 py-0.5 rounded bg-[#1b212a] border border-[#2a323e] text-[#cbd5e1] cursor-pointer"
              title="Cycle trigger mode"
            >
              TRIG: {trigMode}
            </button>
          </div>

          {/* Live Readouts */}
          <div className="flex items-center justify-between text-[10px] font-mono tabular-nums px-0.5 text-[#98a6b8]">
            <span>
              <span className={theme === 'cro' ? 'text-[#4ade80]' : 'text-[#f59e0b]'}>CH1</span>{' '}
              {readout.ch1Freq} · {readout.ch1Note}
            </span>
            <span>
              <span className={theme === 'cro' ? 'text-[#bbf7d0]' : 'text-[#38bdf8]'}>CH2</span>{' '}
              {readout.ch2Freq} · {readout.ch2Note}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
