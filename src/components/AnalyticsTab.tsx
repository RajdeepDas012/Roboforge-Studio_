import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Download, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { AppMode, TelemetrySnapshot } from '../types/robotics';

export interface AnalyticsTabProps {
  mode: AppMode;
  telemetry: TelemetrySnapshot;
  telemetryHistoryRef: React.MutableRefObject<TelemetrySnapshot[]>;
  recordedSampleCount: number;
  onExportTelemetryCsv: () => void;
  soundEnabled: boolean;
  soundVolume: number;
  onToggleSound: () => void;
  onVolumeChange: (v: number) => void;
}

type TimeWindowKey = '15s' | '30s' | '60s' | 'all';
type GyroViewMode = 'attitude' | 'rates';

interface SeriesConfig {
  key: string;
  label: string;
  color: string;
  unit: string;
  accessor: (d: DerivedSample) => number;
}

interface DerivedSample {
  simTime: number;
  robotKind: 'car' | 'drone';
  colliding: boolean;
  ultrasonicCm: number;
  motorLeftV: number;
  motorRightV: number;
  flV: number;
  frV: number;
  rlV: number;
  rrV: number;
  estCurrentA: number;
  estPowerW: number;
  pitchDeg: number;
  rollDeg: number;
  yawWrappedDeg: number;
  pitchRate: number;
  rollRate: number;
  yawRate: number;
}

const CAR_NOMINAL_V = 6.0; // 4×AA / 2S regulated DC BO motor supply
const DRONE_NOMINAL_V = 14.8; // 4S LiPo ESC phase supply
const SONAR_WARN_CM = 35;

function wrapAngle180(deg: number): number {
  let a = ((deg + 180) % 360 + 360) % 360 - 180;
  if (a === -180 && deg > 0) a = 180;
  return a;
}

function deriveSamples(raw: TelemetrySnapshot[]): DerivedSample[] {
  const out: DerivedSample[] = new Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    const s = raw[i];
    const motorLeftV = (s.motorLeft / 100) * CAR_NOMINAL_V;
    const motorRightV = (s.motorRight / 100) * CAR_NOMINAL_V;
    const flV = (s.throttles[0] / 100) * DRONE_NOMINAL_V;
    const frV = (s.throttles[1] / 100) * DRONE_NOMINAL_V;
    const rlV = (s.throttles[2] / 100) * DRONE_NOMINAL_V;
    const rrV = (s.throttles[3] / 100) * DRONE_NOMINAL_V;

    let estCurrentA = 0;
    let estPowerW = 0;
    if (s.robotKind === 'car') {
      const dutyL = Math.abs(s.motorLeft) / 100;
      const dutyR = Math.abs(s.motorRight) / 100;
      // Logic rail (~0.18A) + two pairs of DC BO motors under load
      estCurrentA = 0.18 + (dutyL + dutyR) * 0.72 + (s.colliding ? 0.55 : 0);
      estPowerW = estCurrentA * CAR_NOMINAL_V;
    } else {
      const sumDuty =
        (s.throttles[0] + s.throttles[1] + s.throttles[2] + s.throttles[3]) / 400;
      // Quadcopter brushless draw scales roughly super-linearly with throttle
      estCurrentA = 0.35 + Math.pow(sumDuty, 1.6) * 18.0;
      estPowerW = estCurrentA * DRONE_NOMINAL_V;
    }

    let pitchRate = 0;
    let rollRate = 0;
    let yawRate = 0;
    if (i > 0) {
      const prev = raw[i - 1];
      const dt = Math.max(0.02, s.simTime - prev.simTime);
      pitchRate = (s.pitchDeg - prev.pitchDeg) / dt;
      rollRate = (s.rollDeg - prev.rollDeg) / dt;
      yawRate = wrapAngle180(s.yawDeg - prev.yawDeg) / dt;
    }

    out[i] = {
      simTime: s.simTime,
      robotKind: s.robotKind,
      colliding: s.colliding,
      ultrasonicCm: s.ultrasonicCm,
      motorLeftV,
      motorRightV,
      flV,
      frV,
      rlV,
      rrV,
      estCurrentA,
      estPowerW,
      pitchDeg: s.pitchDeg,
      rollDeg: s.rollDeg,
      yawWrappedDeg: wrapAngle180(s.yawDeg),
      pitchRate: Math.max(-240, Math.min(240, pitchRate)),
      rollRate: Math.max(-240, Math.min(240, rollRate)),
      yawRate: Math.max(-240, Math.min(240, yawRate)),
    };
  }
  return out;
}

interface D3ChartProps {
  id: string;
  data: DerivedSample[];
  series: SeriesConfig[];
  hiddenKeys: Set<string>;
  yDomain: [number, number];
  yUnit: string;
  height?: number;
  areaSeriesKey?: string;
  thresholdValue?: number;
  thresholdLabel?: string;
  showZeroLine?: boolean;
  emptyHint?: string;
  markCollisions?: boolean;
}

function D3MultiSeriesChart({
  id,
  data,
  series,
  hiddenKeys,
  yDomain,
  yUnit,
  height = 148,
  areaSeriesKey,
  thresholdValue,
  thresholdLabel,
  showZeroLine = false,
  emptyHint = 'Press Play to record telemetry',
  markCollisions = false,
}: D3ChartProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(320);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const next = Math.floor(entries[0]?.contentRect.width || 320);
      if (next > 80) setWidth(next);
    });
    ro.observe(el);
    setWidth(Math.max(120, Math.floor(el.clientWidth || 320)));
    return () => ro.disconnect();
  }, []);

  const margin = { top: 10, right: 10, bottom: 22, left: 38 };
  const innerW = Math.max(40, width - margin.left - margin.right);
  const innerH = Math.max(40, height - margin.top - margin.bottom);

  const visibleSeries = useMemo(
    () => series.filter((s) => !hiddenKeys.has(s.key)),
    [series, hiddenKeys]
  );

  const scales = useMemo(() => {
    const tMin = data.length > 0 ? data[0].simTime : 0;
    const tMax = data.length > 1 ? data[data.length - 1].simTime : tMin + 10;
    const xScale = d3.scaleLinear().domain([tMin, Math.max(tMin + 0.5, tMax)]).range([0, innerW]);
    const yScale = d3.scaleLinear().domain(yDomain).range([innerH, 0]);
    return { xScale, yScale, tMin, tMax };
  }, [data, yDomain, innerW, innerH]);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const defs = svg.append('defs');
    const clipId = `clip-${id}`;
    defs
      .append('clipPath')
      .attr('id', clipId)
      .append('rect')
      .attr('width', innerW)
      .attr('height', innerH);

    if (areaSeriesKey) {
      const areaSeries = series.find((s) => s.key === areaSeriesKey);
      if (areaSeries) {
        const grad = defs
          .append('linearGradient')
          .attr('id', `grad-${id}`)
          .attr('x1', '0%')
          .attr('y1', '0%')
          .attr('x2', '0%')
          .attr('y2', '100%');
        grad.append('stop').attr('offset', '0%').attr('stop-color', areaSeries.color).attr('stop-opacity', 0.28);
        grad.append('stop').attr('offset', '100%').attr('stop-color', areaSeries.color).attr('stop-opacity', 0.02);
      }
    }

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);
    const { xScale, yScale } = scales;

    // Horizontal gridlines
    const yTicks = yScale.ticks(4);
    g.append('g')
      .selectAll('line')
      .data(yTicks)
      .join('line')
      .attr('x1', 0)
      .attr('x2', innerW)
      .attr('y1', (d) => yScale(d))
      .attr('y2', (d) => yScale(d))
      .attr('stroke', '#1f2630')
      .attr('stroke-dasharray', '2,3');

    // Warning / danger zone band for threshold charts (e.g. ultrasonic < 35 cm)
    if (thresholdValue !== undefined) {
      const ty = yScale(thresholdValue);
      g.append('rect')
        .attr('x', 0)
        .attr('y', ty)
        .attr('width', innerW)
        .attr('height', Math.max(0, innerH - ty))
        .attr('fill', '#ef4444')
        .attr('opacity', 0.09);
      g.append('line')
        .attr('x1', 0)
        .attr('x2', innerW)
        .attr('y1', ty)
        .attr('y2', ty)
        .attr('stroke', '#ef4444')
        .attr('stroke-width', 1)
        .attr('stroke-dasharray', '4,3')
        .attr('opacity', 0.75);
      if (thresholdLabel) {
        g.append('text')
          .attr('x', innerW - 3)
          .attr('y', Math.max(10, ty - 4))
          .attr('text-anchor', 'end')
          .attr('fill', '#f87171')
          .attr('font-size', '9px')
          .attr('font-family', 'ui-monospace, SFMono-Regular, monospace')
          .text(thresholdLabel);
      }
    }

    // Zero reference line for bipolar charts (motor voltage / attitude)
    if (showZeroLine && yDomain[0] < 0 && yDomain[1] > 0) {
      const zy = yScale(0);
      g.append('line')
        .attr('x1', 0)
        .attr('x2', innerW)
        .attr('y1', zy)
        .attr('y2', zy)
        .attr('stroke', '#3a4555')
        .attr('stroke-width', 1);
    }

    // Axes
    const xAxis = d3
      .axisBottom(xScale)
      .ticks(4)
      .tickFormat((d) => `${Number(d).toFixed(0)}s`)
      .tickSizeOuter(0);
    const yAxis = d3
      .axisLeft(yScale)
      .ticks(4)
      .tickFormat((d) => `${Number(d).toFixed(yDomain[1] <= 20 ? 1 : 0)}`)
      .tickSizeOuter(0);

    const xg = g
      .append('g')
      .attr('transform', `translate(0,${innerH})`)
      .call(xAxis);
    xg.selectAll('path,line').attr('stroke', '#2a323e');
    xg.selectAll('text')
      .attr('fill', '#6c7a8c')
      .attr('font-size', '9px')
      .attr('font-family', 'ui-monospace, SFMono-Regular, monospace');

    const yg = g.append('g').call(yAxis);
    yg.selectAll('path,line').attr('stroke', '#2a323e');
    yg.selectAll('text')
      .attr('fill', '#6c7a8c')
      .attr('font-size', '9px')
      .attr('font-family', 'ui-monospace, SFMono-Regular, monospace');

    // Unit tag in top-left corner inside plot
    g.append('text')
      .attr('x', 4)
      .attr('y', 10)
      .attr('fill', '#566376')
      .attr('font-size', '9px')
      .attr('font-family', 'ui-monospace, SFMono-Regular, monospace')
      .text(yUnit);

    const plot = g.append('g').attr('clip-path', `url(#${clipId})`);

    if (data.length > 1) {
      // Optional collision markers along top edge
      if (markCollisions) {
        plot
          .selectAll('line.col-tick')
          .data(data.filter((d) => d.colliding))
          .join('line')
          .attr('class', 'col-tick')
          .attr('x1', (d) => xScale(d.simTime))
          .attr('x2', (d) => xScale(d.simTime))
          .attr('y1', 0)
          .attr('y2', innerH)
          .attr('stroke', '#ef4444')
          .attr('stroke-width', 1.2)
          .attr('opacity', 0.25);
      }

      // Optional area under primary series
      if (areaSeriesKey && !hiddenKeys.has(areaSeriesKey)) {
        const s = series.find((it) => it.key === areaSeriesKey);
        if (s) {
          const area = d3
            .area<DerivedSample>()
            .x((d) => xScale(d.simTime))
            .y0(innerH)
            .y1((d) => yScale(s.accessor(d)))
            .curve(d3.curveMonotoneX);
          plot.append('path').datum(data).attr('fill', `url(#grad-${id})`).attr('d', area);
        }
      }

      // Series lines
      for (const s of visibleSeries) {
        const line = d3
          .line<DerivedSample>()
          .x((d) => xScale(d.simTime))
          .y((d) => yScale(s.accessor(d)))
          .curve(d3.curveMonotoneX);
        plot
          .append('path')
          .datum(data)
          .attr('fill', 'none')
          .attr('stroke', s.color)
          .attr('stroke-width', 1.75)
          .attr('stroke-linejoin', 'round')
          .attr('stroke-linecap', 'round')
          .attr('d', line);
      }
    }

    // Hover crosshair & glowing dots
    if (hoverIdx !== null && data[hoverIdx]) {
      const sample = data[hoverIdx];
      const hx = xScale(sample.simTime);
      g.append('line')
        .attr('x1', hx)
        .attr('x2', hx)
        .attr('y1', 0)
        .attr('y2', innerH)
        .attr('stroke', '#cbd5e1')
        .attr('stroke-width', 1)
        .attr('stroke-dasharray', '3,2')
        .attr('opacity', 0.65);

      for (const s of visibleSeries) {
        const hy = yScale(s.accessor(sample));
        g.append('circle')
          .attr('cx', hx)
          .attr('cy', Math.max(0, Math.min(innerH, hy)))
          .attr('r', 3.5)
          .attr('fill', s.color)
          .attr('stroke', '#111418')
          .attr('stroke-width', 1.5);
      }
    }
  }, [
    id,
    data,
    series,
    visibleSeries,
    hiddenKeys,
    scales,
    innerW,
    innerH,
    margin.left,
    margin.top,
    yDomain,
    yUnit,
    areaSeriesKey,
    thresholdValue,
    thresholdLabel,
    showZeroLine,
    hoverIdx,
    markCollisions,
  ]);

  const bisectTime = useMemo(
    () => d3.bisector<DerivedSample, number>((d) => d.simTime).left,
    []
  );

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (data.length < 2) return;
    const [mx] = d3.pointer(e);
    const localX = mx - margin.left;
    if (localX < 0 || localX > innerW) {
      setHoverIdx(null);
      return;
    }
    const hoveredTime = scales.xScale.invert(localX);
    let idx = bisectTime(data, hoveredTime, 1);
    if (idx >= data.length) idx = data.length - 1;
    const d0 = data[idx - 1];
    const d1 = data[idx];
    if (d0 && d1) {
      idx = hoveredTime - d0.simTime > d1.simTime - hoveredTime ? idx : idx - 1;
    }
    setHoverIdx(idx);
  };

  const hoveredSample = hoverIdx !== null ? data[hoverIdx] : null;
  const hoverRightSide =
    hoveredSample !== null && scales.xScale(hoveredSample.simTime) > innerW * 0.55;

  return (
    <div ref={wrapRef} className="relative w-full select-none">
      <svg
        ref={svgRef}
        width={width}
        height={height}
        className="block w-full overflow-visible cursor-crosshair touch-none"
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHoverIdx(null)}
      />
      {data.length < 2 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center pl-8 pb-4 text-[10px] text-[#566376]">
          {emptyHint}
        </div>
      )}
      {hoveredSample && (
        <div
          className={`pointer-events-none absolute top-2 z-10 px-2 py-1 rounded bg-[#111418]/95 border border-[#2f3a48] shadow-lg text-[10px] font-mono tabular-nums space-y-0.5 ${
            hoverRightSide ? 'left-11' : 'right-3'
          }`}
        >
          <div className="text-[#98a6b8] border-b border-[#242c38] pb-0.5 mb-0.5">
            t = {hoveredSample.simTime.toFixed(2)}s
            {hoveredSample.colliding && (
              <span className="ml-1.5 text-[#f87171]">IMPACT</span>
            )}
          </div>
          {visibleSeries.map((s) => (
            <div key={s.key} className="flex items-center justify-between gap-2.5">
              <span className="flex items-center gap-1 text-[#cbd5e1]">
                <span
                  className="inline-block w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
                {s.label}
              </span>
              <span className="text-[#eef2f6] font-semibold">
                {s.accessor(hoveredSample).toFixed(s.unit === 'cm' ? 0 : s.unit === 'V' ? 2 : 1)}
                {s.unit}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AnalyticsTab({
  mode,
  telemetry,
  telemetryHistoryRef,
  recordedSampleCount,
  onExportTelemetryCsv,
  soundEnabled,
  soundVolume,
  onToggleSound,
  onVolumeChange,
}: AnalyticsTabProps) {
  const [windowKey, setWindowKey] = useState<TimeWindowKey>('30s');
  const [paused, setPaused] = useState(false);
  const [gyroMode, setGyroMode] = useState<GyroViewMode>('attitude');
  const [hiddenSeries, setHiddenSeries] = useState<Set<string>>(() => new Set());
  const [frozenSamples, setFrozenSamples] = useState<TelemetrySnapshot[] | null>(null);

  const toggleSeries = (key: string) => {
    setHiddenSeries((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const togglePause = () => {
    setPaused((cur) => {
      const next = !cur;
      if (next) {
        setFrozenSamples([...telemetryHistoryRef.current]);
      } else {
        setFrozenSamples(null);
      }
      return next;
    });
  };

  // Pick live ref snapshot (re-triggered whenever recordedSampleCount ticks) or frozen snapshot
  const samples = useMemo(() => {
    const source = paused && frozenSamples ? frozenSamples : telemetryHistoryRef.current;
    if (source.length === 0) return [];

    // Filter to selected time window
    const latestT = source[source.length - 1].simTime;
    const windowSec =
      windowKey === '15s' ? 15 : windowKey === '30s' ? 30 : windowKey === '60s' ? 60 : Infinity;
    const startIdx =
      windowSec === Infinity
        ? 0
        : Math.max(
            0,
            d3.bisector<TelemetrySnapshot, number>((d) => d.simTime).left(
              source,
              latestT - windowSec
            )
          );

    const sliced = source.slice(startIdx);
    // Decimate gracefully for ultra-long runs so SVG stays snappy at 60fps
    const maxPts = 280;
    if (sliced.length <= maxPts) return deriveSamples(sliced);
    const step = sliced.length / maxPts;
    const decimated: TelemetrySnapshot[] = [];
    for (let i = 0; i < maxPts; i++) {
      decimated.push(sliced[Math.min(sliced.length - 1, Math.floor(i * step))]);
    }
    decimated[decimated.length - 1] = sliced[sliced.length - 1];
    return deriveSamples(decimated);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recordedSampleCount, windowKey, paused, frozenSamples]);

  const latest = samples[samples.length - 1];
  const isDrone = (latest?.robotKind ?? telemetry.robotKind) === 'drone';

  const motorSeries: SeriesConfig[] = useMemo(() => {
    if (isDrone) {
      return [
        { key: 'flV', label: 'FL', color: '#e87d2a', unit: 'V', accessor: (d) => d.flV },
        { key: 'frV', label: 'FR', color: '#38bdf8', unit: 'V', accessor: (d) => d.frV },
        { key: 'rlV', label: 'RL', color: '#34d399', unit: 'V', accessor: (d) => d.rlV },
        { key: 'rrV', label: 'RR', color: '#a78bfa', unit: 'V', accessor: (d) => d.rrV },
      ];
    }
    return [
      { key: 'motorLeftV', label: 'Left', color: '#e87d2a', unit: 'V', accessor: (d) => d.motorLeftV },
      { key: 'motorRightV', label: 'Right', color: '#38bdf8', unit: 'V', accessor: (d) => d.motorRightV },
    ];
  }, [isDrone]);

  const sonarSeries: SeriesConfig[] = useMemo(
    () => [
      {
        key: 'ultrasonicCm',
        label: 'Distance',
        color: '#38bdf8',
        unit: 'cm',
        accessor: (d) => d.ultrasonicCm,
      },
    ],
    []
  );

  const gyroSeries: SeriesConfig[] = useMemo(() => {
    if (gyroMode === 'rates') {
      return [
        { key: 'pitchRate', label: 'Gx', color: '#f59e0b', unit: '°/s', accessor: (d) => d.pitchRate },
        { key: 'rollRate', label: 'Gy', color: '#34d399', unit: '°/s', accessor: (d) => d.rollRate },
        { key: 'yawRate', label: 'Gz', color: '#a78bfa', unit: '°/s', accessor: (d) => d.yawRate },
      ];
    }
    return [
      { key: 'pitchDeg', label: 'Pitch', color: '#f59e0b', unit: '°', accessor: (d) => d.pitchDeg },
      { key: 'rollDeg', label: 'Roll', color: '#34d399', unit: '°', accessor: (d) => d.rollDeg },
      { key: 'yawWrappedDeg', label: 'Yaw', color: '#a78bfa', unit: '°', accessor: (d) => d.yawWrappedDeg },
    ];
  }, [gyroMode]);

  const motorStats = useMemo(() => {
    if (samples.length === 0) return { peakV: 0, curA: 0, pwrW: 0 };
    let peakV = 0;
    for (const s of samples) {
      const m = isDrone
        ? Math.max(s.flV, s.frV, s.rlV, s.rrV)
        : Math.max(Math.abs(s.motorLeftV), Math.abs(s.motorRightV));
      if (m > peakV) peakV = m;
    }
    const last = samples[samples.length - 1];
    return { peakV, curA: last.estCurrentA, pwrW: last.estPowerW };
  }, [samples, isDrone]);

  const sonarStats = useMemo(() => {
    if (samples.length === 0) return { now: telemetry.ultrasonicCm, min: 0, avg: 0 };
    let min = Infinity;
    let sum = 0;
    for (const s of samples) {
      if (s.ultrasonicCm < min) min = s.ultrasonicCm;
      sum += s.ultrasonicCm;
    }
    return {
      now: samples[samples.length - 1].ultrasonicCm,
      min: min === Infinity ? 0 : min,
      avg: sum / samples.length,
    };
  }, [samples, telemetry.ultrasonicCm]);

  const gyroDomain = useMemo<[number, number]>(() => {
    if (gyroMode === 'rates') {
      const maxAbs = Math.max(
        45,
        ...samples.map((s) => Math.max(Math.abs(s.pitchRate), Math.abs(s.rollRate), Math.abs(s.yawRate)))
      );
      const rounded = Math.min(240, Math.ceil(maxAbs / 15) * 15);
      return [-rounded, rounded];
    }
    return [-180, 180];
  }, [gyroMode, samples]);

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Top Toolbar: Window Selector + Freeze + CSV */}
      <div className="px-3 py-2 border-b border-[#2a323e] bg-[#1a1f26] flex items-center justify-between gap-2">
        <div className="flex items-center p-0.5 rounded bg-[#14181d] border border-[#2a323e]">
          {(['15s', '30s', '60s', 'all'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setWindowKey(key)}
              className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium cursor-pointer ${
                windowKey === key
                  ? 'bg-[#2c3543] text-[#eef2f6]'
                  : 'text-[#8594a6] hover:text-[#eef2f6]'
              }`}
            >
              {key === 'all' ? 'All' : key}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={togglePause}
            title={paused ? 'Resume live stream' : 'Freeze charts to inspect'}
            className={`flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-semibold cursor-pointer whitespace-nowrap ${
              paused
                ? 'bg-[#e87d2a] text-[#111418] border-[#e87d2a]'
                : 'bg-[#1f2630] text-[#cbd5e1] border-[#2f3a48] hover:bg-[#2a3442]'
            }`}
          >
            {paused ? <Play className="w-2.5 h-2.5 fill-current" /> : <Pause className="w-2.5 h-2.5" />}
            <span>{paused ? 'Resume' : 'Live'}</span>
          </button>
          <button
            type="button"
            onClick={onExportTelemetryCsv}
            disabled={recordedSampleCount === 0}
            title="Export telemetry CSV"
            className="flex items-center gap-1 px-2 py-1 rounded bg-[#1f2630] hover:bg-[#2a3442] border border-[#2f3a48] text-[10px] font-medium text-[#cbd5e1] disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3 h-3" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Scrollable D3 Chart Stack */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-[#12161c]">
        {/* CHART 1: REAL-TIME MOTOR VOLTAGE */}
        <section className="rounded-md bg-[#161a20] border border-[#2a323e] overflow-hidden">
          <div className="px-2.5 py-2 border-b border-[#242c38] flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold text-[#eef2f6]">
                {isDrone ? 'ESC Rotor Voltage' : 'Motor Voltage'}
              </div>
              <div className="text-[9px] font-mono tabular-nums text-[#6c7a8c]">
                Peak {motorStats.peakV.toFixed(1)}V · {motorStats.curA.toFixed(2)}A · {motorStats.pwrW.toFixed(1)}W
              </div>
            </div>
            <div className="flex items-center gap-1 flex-wrap justify-end">
              {motorSeries.map((s) => {
                const off = hiddenSeries.has(s.key);
                return (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => toggleSeries(s.key)}
                    className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono border cursor-pointer transition-opacity ${
                      off ? 'opacity-35 border-[#2a323e]' : 'border-[#334052] bg-[#1c222a]'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: s.color }} />
                    <span className="text-[#cbd5e1]">{s.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="px-1 pt-2 pb-1">
            <D3MultiSeriesChart
              id="motor-voltage"
              data={samples}
              series={motorSeries}
              hiddenKeys={hiddenSeries}
              yDomain={isDrone ? [0, DRONE_NOMINAL_V + 1.2] : [-CAR_NOMINAL_V - 0.5, CAR_NOMINAL_V + 0.5]}
              yUnit="V"
              showZeroLine={!isDrone}
              markCollisions
              emptyHint={mode === 'play' ? 'Collecting voltage samples…' : 'Press Play to stream voltage'}
            />
          </div>
        </section>

        {/* CHART 2: ULTRASONIC DISTANCE HISTORY */}
        <section className="rounded-md bg-[#161a20] border border-[#2a323e] overflow-hidden">
          <div className="px-2.5 py-2 border-b border-[#242c38] flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold text-[#eef2f6]">Ultrasonic Range History</div>
              <div className="text-[9px] font-mono tabular-nums text-[#6c7a8c]">
                Now {sonarStats.now.toFixed(0)} cm · Min {sonarStats.min.toFixed(0)} cm · Avg {sonarStats.avg.toFixed(0)} cm
              </div>
            </div>
            <span className="text-[9px] font-mono text-[#6c7a8c] whitespace-nowrap">HC-SR04</span>
          </div>
          <div className="px-1 pt-2 pb-1">
            <D3MultiSeriesChart
              id="ultrasonic-range"
              data={samples}
              series={sonarSeries}
              hiddenKeys={hiddenSeries}
              yDomain={[0, 410]}
              yUnit="cm"
              areaSeriesKey="ultrasonicCm"
              thresholdValue={SONAR_WARN_CM}
              thresholdLabel="35cm alert"
              markCollisions
              emptyHint={mode === 'play' ? 'Collecting sonar echoes…' : 'Press Play to trace distance'}
            />
          </div>
        </section>

        {/* CHART 3: GYROSCOPE TELEMETRY */}
        <section className="rounded-md bg-[#161a20] border border-[#2a323e] overflow-hidden">
          <div className="px-2.5 py-2 border-b border-[#242c38] space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-semibold text-[#eef2f6]">Gyroscope Telemetry</div>
              <div className="flex items-center p-0.5 rounded bg-[#14181d] border border-[#2a323e]">
                <button
                  type="button"
                  onClick={() => setGyroMode('attitude')}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-medium cursor-pointer ${
                    gyroMode === 'attitude' ? 'bg-[#2c3543] text-[#eef2f6]' : 'text-[#8594a6]'
                  }`}
                >
                  Attitude (°)
                </button>
                <button
                  type="button"
                  onClick={() => setGyroMode('rates')}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-medium cursor-pointer ${
                    gyroMode === 'rates' ? 'bg-[#2c3543] text-[#eef2f6]' : 'text-[#8594a6]'
                  }`}
                >
                  Rates (°/s)
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="text-[9px] font-mono tabular-nums text-[#6c7a8c]">
                {gyroMode === 'attitude'
                  ? `P ${telemetry.pitchDeg.toFixed(1)}° · R ${telemetry.rollDeg.toFixed(1)}° · Y ${wrapAngle180(telemetry.yawDeg).toFixed(0)}°`
                  : `Gx ${(latest?.pitchRate ?? 0).toFixed(1)} · Gy ${(latest?.rollRate ?? 0).toFixed(1)} · Gz ${(latest?.yawRate ?? 0).toFixed(1)} °/s`}
              </div>
              <div className="flex items-center gap-1">
                {gyroSeries.map((s) => {
                  const off = hiddenSeries.has(s.key);
                  return (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => toggleSeries(s.key)}
                      className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono border cursor-pointer transition-opacity ${
                        off ? 'opacity-35 border-[#2a323e]' : 'border-[#334052] bg-[#1c222a]'
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: s.color }} />
                      <span className="text-[#cbd5e1]">{s.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="px-1 pt-2 pb-1">
            <D3MultiSeriesChart
              id={`gyro-${gyroMode}`}
              data={samples}
              series={gyroSeries}
              hiddenKeys={hiddenSeries}
              yDomain={gyroDomain}
              yUnit={gyroMode === 'attitude' ? 'deg' : '°/s'}
              showZeroLine
              height={152}
              emptyHint={mode === 'play' ? 'Collecting IMU frames…' : 'Press Play to inspect gyro'}
            />
          </div>
        </section>

        {/* Compact Hint */}
        <div className="px-1 text-[10px] text-[#566376] flex items-center justify-between">
          <span>Hover charts for crosshair readouts</span>
          <span className="font-mono tabular-nums">{recordedSampleCount} pts</span>
        </div>
      </div>

      {/* Footer: Compact Web Audio Synthesizer Control Strip */}
      <div className="px-3 py-2 border-t border-[#2a323e] bg-[#14181d] flex items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleSound}
          title={soundEnabled ? 'Mute simulator sound effects' : 'Enable simulator sound effects'}
          className={`flex items-center gap-1.5 px-2 py-1 rounded border text-[10px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
            soundEnabled
              ? 'bg-[#2c3543] border-[#3d4a5c] text-[#eef2f6]'
              : 'bg-[#1a1f26] border-[#2a323e] text-[#6c7a8c]'
          }`}
        >
          {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-[#e87d2a]" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span>{soundEnabled ? 'SFX On' : 'Muted'}</span>
        </button>
        <input
          type="range"
          aria-label="Simulator audio volume"
          min={0}
          max={100}
          value={Math.round(soundVolume * 100)}
          onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
          className="flex-1 accent-[#e87d2a] cursor-pointer"
        />
        <span className="text-[10px] font-mono tabular-nums text-[#8594a6] w-8 text-right">
          {Math.round(soundVolume * 100)}%
        </span>
      </div>
    </div>
  );
}
