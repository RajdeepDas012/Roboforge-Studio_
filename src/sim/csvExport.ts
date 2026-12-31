import type { SerialEntry, TelemetrySnapshot } from '../types/robotics';

function escapeCsvCell(value: unknown): string {
  const s = String(value ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function triggerCsvDownload(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatTimestampSlug(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

export function getZoneName(x: number, z: number): string {
  if (x < -12) return 'City Grid';
  if (x > 12) return 'Warehouse';
  if (z < -17) return 'North Overpass';
  if (z > 17) return 'South Deck';
  return 'Central Plaza';
}

export function exportTelemetryCsv(samples: TelemetrySnapshot[], projectName: string) {
  const headers = [
    'sim_time_s',
    'zone',
    'robot_kind',
    'x_m',
    'z_m',
    'altitude_m',
    'speed_ms',
    'ultrasonic_cm',
    'pitch_deg',
    'roll_deg',
    'yaw_deg',
    'motor_left_pct',
    'motor_right_pct',
    'servo_deg',
    'throttle_fl',
    'throttle_fr',
    'throttle_rl',
    'throttle_rr',
    'colliding',
    'active_pins',
  ];

  const rows = samples.map((s) => {
    const pinsStr = Object.entries(s.activePins)
      .map(([k, v]) => `${k}=${Math.round(v)}`)
      .join(';');
    return [
      s.simTime.toFixed(3),
      getZoneName(s.x, s.z),
      s.robotKind,
      s.x.toFixed(3),
      s.z.toFixed(3),
      s.altitudeM.toFixed(3),
      s.speedMs.toFixed(3),
      s.ultrasonicCm.toFixed(2),
      s.pitchDeg.toFixed(2),
      s.rollDeg.toFixed(2),
      s.yawDeg.toFixed(2),
      s.motorLeft.toFixed(1),
      s.motorRight.toFixed(1),
      s.servoAngle.toFixed(1),
      s.throttles[0].toFixed(1),
      s.throttles[1].toFixed(1),
      s.throttles[2].toFixed(1),
      s.throttles[3].toFixed(1),
      s.colliding ? 'true' : 'false',
      pinsStr,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const slug = projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'robot';
  const csv = [headers.join(','), ...rows].join('\r\n');
  triggerCsvDownload(`${slug}-telemetry-${formatTimestampSlug()}.csv`, csv);
}

export function exportSerialLogsCsv(logs: SerialEntry[], projectName: string) {
  const headers = ['id', 'sim_time_s', 'level', 'message'];
  const rows = logs.map((entry) =>
    [entry.id, entry.time.toFixed(3), entry.level, entry.message]
      .map(escapeCsvCell)
      .join(',')
  );
  const slug = projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'robot';
  const csv = [headers.join(','), ...rows].join('\r\n');
  triggerCsvDownload(`${slug}-serial-${formatTimestampSlug()}.csv`, csv);
}

export function exportCombinedRunCsv(
  samples: TelemetrySnapshot[],
  logs: SerialEntry[],
  projectName: string
) {
  const headers = [
    'record_type',
    'sim_time_s',
    'zone',
    'ultrasonic_cm',
    'altitude_m',
    'speed_ms',
    'pitch_deg',
    'roll_deg',
    'yaw_deg',
    'motor_left_pct',
    'motor_right_pct',
    'servo_deg',
    'throttle_fl',
    'throttle_fr',
    'throttle_rl',
    'throttle_rr',
    'colliding',
    'active_pins',
    'serial_level',
    'serial_message',
  ];

  type RowEntry = { t: number; line: string };
  const combined: RowEntry[] = [];

  for (const s of samples) {
    const pinsStr = Object.entries(s.activePins)
      .map(([k, v]) => `${k}=${Math.round(v)}`)
      .join(';');
    combined.push({
      t: s.simTime,
      line: [
        'telemetry',
        s.simTime.toFixed(3),
        getZoneName(s.x, s.z),
        s.ultrasonicCm.toFixed(2),
        s.altitudeM.toFixed(3),
        s.speedMs.toFixed(3),
        s.pitchDeg.toFixed(2),
        s.rollDeg.toFixed(2),
        s.yawDeg.toFixed(2),
        s.motorLeft.toFixed(1),
        s.motorRight.toFixed(1),
        s.servoAngle.toFixed(1),
        s.throttles[0].toFixed(1),
        s.throttles[1].toFixed(1),
        s.throttles[2].toFixed(1),
        s.throttles[3].toFixed(1),
        s.colliding ? 'true' : 'false',
        pinsStr,
        '',
        '',
      ]
        .map(escapeCsvCell)
        .join(','),
    });
  }

  for (const l of logs) {
    combined.push({
      t: l.time,
      line: [
        'serial',
        l.time.toFixed(3),
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        l.level,
        l.message,
      ]
        .map(escapeCsvCell)
        .join(','),
    });
  }

  combined.sort((a, b) => a.t - b.t);
  const slug = projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'robot';
  const csv = [headers.join(','), ...combined.map((r) => r.line)].join('\r\n');
  triggerCsvDownload(`${slug}-run-data-${formatTimestampSlug()}.csv`, csv);
}
