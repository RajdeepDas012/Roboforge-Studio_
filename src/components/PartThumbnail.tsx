import type { PartType } from '../types/robotics';

export function PartThumbnail({ type }: { type: PartType }) {
  switch (type) {
    case 'esp32':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="10" y="5" width="20" height="30" rx="2" fill="#173b2f" stroke="#2d7a60" strokeWidth="1.2" />
          <rect x="13" y="10" width="14" height="12" rx="1" fill="#b8c1cc" />
          <rect x="14" y="6" width="12" height="3" fill="#0f172a" />
          <rect x="16" y="31" width="8" height="4" fill="#94a3b8" />
          <line x1="8" y1="10" x2="10" y2="10" stroke="#d4af37" strokeWidth="1.5" />
          <line x1="8" y1="18" x2="10" y2="18" stroke="#d4af37" strokeWidth="1.5" />
          <line x1="8" y1="26" x2="10" y2="26" stroke="#d4af37" strokeWidth="1.5" />
          <line x1="30" y1="10" x2="32" y2="10" stroke="#d4af37" strokeWidth="1.5" />
          <line x1="30" y1="18" x2="32" y2="18" stroke="#d4af37" strokeWidth="1.5" />
          <line x1="30" y1="26" x2="32" y2="26" stroke="#d4af37" strokeWidth="1.5" />
        </svg>
      );
    case 'esp32-s3':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="9" y="4" width="22" height="32" rx="2" fill="#181c22" stroke="#475569" strokeWidth="1.2" />
          <rect x="12" y="9" width="16" height="12" rx="1" fill="#cbd5e1" />
          <rect x="13" y="5" width="14" height="3" fill="#0f172a" />
          <rect x="18" y="24" width="4" height="4" rx="1" fill="#38bdf8" />
          <rect x="11" y="32" width="6" height="4" rx="1" fill="#94a3b8" />
          <rect x="23" y="32" width="6" height="4" rx="1" fill="#94a3b8" />
        </svg>
      );
    case 'esp32-c3':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="13" y="9" width="14" height="22" rx="2" fill="#1e242c" stroke="#475569" strokeWidth="1.2" />
          <rect x="16" y="13" width="8" height="8" rx="1" fill="#cbd5e1" />
          <rect x="17" y="10" width="6" height="2" fill="#e87d2a" />
          <rect x="16" y="27" width="8" height="4" rx="1" fill="#94a3b8" />
        </svg>
      );
    case 'esp8266':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="8" y="5" width="24" height="30" rx="2" fill="#1f2937" stroke="#64748b" strokeWidth="1.2" />
          <rect x="12" y="10" width="16" height="11" rx="1" fill="#b8c1cc" />
          <polyline points="12,8 15,6 18,8 21,6 24,8 27,6" fill="none" stroke="#d4af37" strokeWidth="1.2" />
          <rect x="15" y="31" width="10" height="4" fill="#94a3b8" />
        </svg>
      );
    case 'arduino-uno':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="7" y="6" width="26" height="28" rx="2" fill="#134e6f" stroke="#2285b5" strokeWidth="1.2" />
          <rect x="9" y="3" width="8" height="8" fill="#cbd5e1" />
          <rect x="23" y="4" width="7" height="7" fill="#1e293b" />
          <rect x="19" y="16" width="7" height="14" rx="1" fill="#111827" />
          <line x1="8" y1="15" x2="8" y2="31" stroke="#0f172a" strokeWidth="2.5" />
          <line x1="32" y1="15" x2="32" y2="31" stroke="#0f172a" strokeWidth="2.5" />
        </svg>
      );
    case 'arduino-nano':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="12" y="5" width="16" height="30" rx="2" fill="#0f5a80" stroke="#38bdf8" strokeWidth="1.1" />
          <rect x="16" y="16" width="8" height="8" fill="#111827" transform="rotate(45 20 20)" />
          <rect x="15" y="30" width="10" height="5" fill="#cbd5e1" />
          <line x1="13" y1="8" x2="13" y2="28" stroke="#d4af37" strokeWidth="1.8" strokeDasharray="2 2" />
          <line x1="27" y1="8" x2="27" y2="28" stroke="#d4af37" strokeWidth="1.8" strokeDasharray="2 2" />
        </svg>
      );
    case 'arduino-mega':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="8" y="3" width="24" height="34" rx="2" fill="#0f4f73" stroke="#2285b5" strokeWidth="1.2" />
          <rect x="10" y="2" width="7" height="6" fill="#cbd5e1" />
          <rect x="23" y="2" width="6" height="6" fill="#1e293b" />
          <rect x="15" y="15" width="10" height="10" rx="1" fill="#111827" />
          <rect x="11" y="32" width="18" height="3" fill="#0f172a" />
        </svg>
      );
    case 'stm32-bluepill':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="12" y="4" width="16" height="32" rx="2" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1.2" />
          <rect x="16" y="15" width="8" height="8" fill="#111827" transform="rotate(45 20 19)" />
          <rect x="15" y="26" width="10" height="3" fill="#eab308" />
          <rect x="16" y="31" width="8" height="4" fill="#cbd5e1" />
          <line x1="15" y1="6" x2="25" y2="6" stroke="#d4af37" strokeWidth="2" />
        </svg>
      );
    case 'rpi-pico':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="12" y="4" width="16" height="32" rx="2" fill="#15803d" stroke="#4ade80" strokeWidth="1.2" />
          <rect x="15" y="15" width="10" height="10" rx="1" fill="#111827" />
          <circle cx="20" cy="11" r="2" fill="#f8fafc" />
          <rect x="16" y="31" width="8" height="4" fill="#cbd5e1" />
          <line x1="12" y1="8" x2="12" y2="29" stroke="#d4af37" strokeWidth="2" strokeDasharray="2 2" />
          <line x1="28" y1="8" x2="28" y2="29" stroke="#d4af37" strokeWidth="2" strokeDasharray="2 2" />
        </svg>
      );
    case 'l298n':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="7" y="7" width="26" height="26" rx="2" fill="#7f1d1d" stroke="#b91c1c" strokeWidth="1.2" />
          <rect x="13" y="10" width="14" height="11" fill="#1e242c" />
          <line x1="16" y1="10" x2="16" y2="21" stroke="#475569" strokeWidth="1" />
          <line x1="20" y1="10" x2="20" y2="21" stroke="#475569" strokeWidth="1" />
          <line x1="24" y1="10" x2="24" y2="21" stroke="#475569" strokeWidth="1" />
          <rect x="10" y="25" width="20" height="5" rx="1" fill="#2563eb" />
        </svg>
      );
    case 'lipo-battery':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="9" y="11" width="22" height="22" rx="2" fill="#1e293b" stroke="#475569" strokeWidth="1.2" />
          <rect x="9" y="11" width="22" height="5" rx="1" fill="#e87d2a" />
          <rect x="15" y="5" width="10" height="6" rx="1" fill="#f59e0b" />
          <line x1="14" y1="24" x2="26" y2="24" stroke="#94a3b8" strokeWidth="1.6" />
          <line x1="14" y1="28" x2="22" y2="28" stroke="#64748b" strokeWidth="1.4" />
        </svg>
      );
    case 'bo-motor-wheel':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <circle cx="17" cy="20" r="12" fill="#1a1e24" stroke="#334155" strokeWidth="1.5" />
          <circle cx="17" cy="20" r="7" fill="#eab308" />
          <circle cx="17" cy="20" r="2.2" fill="#1e293b" />
          <rect x="26" y="13" width="8" height="14" rx="1.5" fill="#eab308" stroke="#a16207" strokeWidth="1" />
        </svg>
      );
    case 'sg90-servo':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="11" y="16" width="18" height="15" rx="2" fill="#2563eb" />
          <rect x="7" y="19" width="26" height="3.5" rx="1" fill="#3b82f6" />
          <circle cx="18" cy="14" r="4" fill="#1d4ed8" />
          <rect x="12" y="11" width="20" height="3.5" rx="1.5" fill="#f1f5f9" />
          <circle cx="18" cy="12.8" r="1.2" fill="#c89d46" />
        </svg>
      );
    case 'brushless-rotor':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <ellipse cx="20" cy="20" rx="16" ry="4" fill="#334155" transform="rotate(-18 20 20)" />
          <ellipse cx="20" cy="20" rx="16" ry="4" fill="#1f2937" transform="rotate(72 20 20)" />
          <circle cx="20" cy="20" r="6" fill="#1e242c" stroke="#e87d2a" strokeWidth="1.6" />
          <circle cx="20" cy="20" r="2.2" fill="#cbd5e1" />
        </svg>
      );
    case 'hc-sr04':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="4" y="11" width="32" height="18" rx="2" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1" />
          <circle cx="12" cy="20" r="6" fill="#cbd5e1" />
          <circle cx="12" cy="20" r="4" fill="#111827" />
          <circle cx="28" cy="20" r="6" fill="#cbd5e1" />
          <circle cx="28" cy="20" r="4" fill="#111827" />
          <rect x="17" y="13" width="6" height="3" fill="#e2e8f0" />
        </svg>
      );
    case 'camera-module':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="9" y="9" width="22" height="22" rx="2" fill="#1f2937" stroke="#475569" strokeWidth="1.2" />
          <circle cx="20" cy="20" r="7" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
          <circle cx="20" cy="20" r="3.6" fill="#2563eb" />
          <circle cx="18.6" cy="18.6" r="1" fill="#bfdbfe" />
        </svg>
      );
    case '4wd-chassis':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="9" y="7" width="22" height="26" rx="4" fill="#252d38" stroke="#e87d2a" strokeWidth="1.4" />
          <polygon points="20,10 24,16 16,16" fill="#e87d2a" />
          <rect x="5" y="10" width="4" height="7" rx="1" fill="#111827" />
          <rect x="31" y="10" width="4" height="7" rx="1" fill="#111827" />
          <rect x="5" y="23" width="4" height="7" rx="1" fill="#111827" />
          <rect x="31" y="23" width="4" height="7" rx="1" fill="#111827" />
        </svg>
      );
    case 'quad-chassis':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <line x1="8" y1="8" x2="32" y2="32" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="32" y1="8" x2="8" y2="32" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="14" y="14" width="12" height="12" rx="3" fill="#1f2937" stroke="#e87d2a" strokeWidth="1.3" />
          <circle cx="8" cy="8" r="3" fill="#e87d2a" />
          <circle cx="32" cy="8" r="3" fill="#e87d2a" />
          <circle cx="8" cy="32" r="3" fill="#475569" />
          <circle cx="32" cy="32" r="3" fill="#475569" />
        </svg>
      );
    case 'pir-sensor':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="7" y="10" width="26" height="20" rx="2" fill="#166534" stroke="#22c55e" strokeWidth="1" />
          <circle cx="20" cy="20" r="9" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1.2" />
          <circle cx="20" cy="20" r="5" fill="#e2e8f0" />
          <circle cx="20" cy="20" r="2" fill="#cbd5e1" />
        </svg>
      );
    case 'ir-obstacle':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="12" y="11" width="16" height="23" rx="2" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1" />
          <circle cx="16" cy="9" r="3.2" fill="#e2e8f0" />
          <circle cx="24" cy="9" r="3.2" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
          <rect x="16" y="18" width="8" height="8" rx="1" fill="#2563eb" />
          <circle cx="20" cy="22" r="2.2" fill="#cbd5e1" />
        </svg>
      );
    case 'mpu6050':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="8" y="10" width="24" height="20" rx="2" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1.1" />
          <rect x="15" y="15" width="10" height="10" rx="1" fill="#111827" />
          <line x1="12" y1="27" x2="28" y2="27" stroke="#d4af37" strokeWidth="2" strokeDasharray="2 2" />
          <path d="M12 16 L16 16 M14 14 L14 18" stroke="#e2e8f0" strokeWidth="1.2" />
        </svg>
      );
    case 'dht22':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="11" y="6" width="18" height="24" rx="2" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1.2" />
          <line x1="14" y1="12" x2="26" y2="12" stroke="#94a3b8" strokeWidth="1.5" />
          <line x1="14" y1="16" x2="26" y2="16" stroke="#94a3b8" strokeWidth="1.5" />
          <line x1="14" y1="20" x2="26" y2="20" stroke="#94a3b8" strokeWidth="1.5" />
          <line x1="15" y1="30" x2="15" y2="35" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="20" y1="30" x2="20" y2="35" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="25" y1="30" x2="25" y2="35" stroke="#cbd5e1" strokeWidth="1.5" />
        </svg>
      );
    case 'ldr-sensor':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="13" y="13" width="14" height="21" rx="2" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1" />
          <circle cx="20" cy="11" r="6" fill="#d97706" stroke="#f59e0b" strokeWidth="1.2" />
          <path d="M16 11 Q18 8 20 11 T24 11" fill="none" stroke="#fef3c7" strokeWidth="1.1" />
        </svg>
      );
    case 'bmp280':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="9" y="9" width="22" height="22" rx="2" fill="#581c87" stroke="#a855f7" strokeWidth="1.2" />
          <rect x="16" y="15" width="8" height="8" rx="1" fill="#cbd5e1" />
          <circle cx="20" cy="19" r="1.4" fill="#111827" />
          <line x1="12" y1="27" x2="28" y2="27" stroke="#d4af37" strokeWidth="2" strokeDasharray="2 2" />
        </svg>
      );
    case 'mq2-gas':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="9" y="14" width="22" height="20" rx="2" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1" />
          <circle cx="20" cy="17" r="9" fill="#94a3b8" stroke="#e2e8f0" strokeWidth="1.2" />
          <circle cx="20" cy="17" r="6" fill="#475569" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="2 1.5" />
        </svg>
      );
    case 'tcs3200':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="7" y="7" width="26" height="26" rx="2" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.2" />
          <rect x="15" y="15" width="10" height="10" rx="1" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
          <circle cx="11" cy="11" r="2" fill="#fef08a" />
          <circle cx="29" cy="11" r="2" fill="#fef08a" />
          <circle cx="11" cy="29" r="2" fill="#fef08a" />
          <circle cx="29" cy="29" r="2" fill="#fef08a" />
        </svg>
      );
    case 'stepper-28byj':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="6" y="17" width="28" height="6" rx="2" fill="#94a3b8" />
          <circle cx="20" cy="20" r="10.5" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="20" cy="15" r="3.2" fill="#d9b54c" />
          <rect x="14" y="27" width="12" height="7" rx="1" fill="#2563eb" />
        </svg>
      );
    case 'vibration-motor':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <circle cx="20" cy="19" r="10" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.3" />
          <circle cx="20" cy="19" r="4" fill="#94a3b8" />
          <line x1="17" y1="29" x2="15" y2="36" stroke="#ef4444" strokeWidth="1.8" />
          <line x1="23" y1="29" x2="25" y2="36" stroke="#3b82f6" strokeWidth="1.8" />
        </svg>
      );
    case 'piezo-buzzer':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <circle cx="20" cy="20" r="12" fill="#1e242c" stroke="#475569" strokeWidth="1.5" />
          <circle cx="20" cy="20" r="5" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
          <circle cx="20" cy="20" r="2.2" fill="#d9b54c" />
          <path d="M13 13 L16 13 M14.5 11.5 L14.5 14.5" stroke="#cbd5e1" strokeWidth="1.2" />
        </svg>
      );
    case 'water-pump':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="22" y="10" width="13" height="6" rx="1.5" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
          <circle cx="17" cy="22" r="11" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1.2" />
          <circle cx="17" cy="22" r="5" fill="#94a3b8" />
        </svg>
      );
    case 'lcd-16x2':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="3" y="10" width="34" height="20" rx="2" fill="#14532d" stroke="#22c55e" strokeWidth="1" />
          <rect x="6" y="13" width="28" height="14" rx="1" fill="#84cc16" stroke="#1e293b" strokeWidth="1.5" />
          <line x1="9" y1="18" x2="29" y2="18" stroke="#1a2e05" strokeWidth="1.8" strokeDasharray="3 1.5" />
          <line x1="9" y1="22" x2="24" y2="22" stroke="#1a2e05" strokeWidth="1.8" strokeDasharray="3 1.5" />
        </svg>
      );
    case 'oled-ssd1306':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="6" y="6" width="28" height="28" rx="2" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1" />
          <rect x="8" y="11" width="24" height="18" rx="1" fill="#090d14" />
          <line x1="11" y1="14" x2="29" y2="14" stroke="#facc15" strokeWidth="2" />
          <line x1="11" y1="19" x2="25" y2="19" stroke="#38bdf8" strokeWidth="1.8" />
          <line x1="11" y1="24" x2="28" y2="24" stroke="#38bdf8" strokeWidth="1.8" />
        </svg>
      );
    case 'seven-seg':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="10" y="5" width="20" height="30" rx="2" fill="#181c22" stroke="#475569" strokeWidth="1.2" />
          <line x1="15" y1="10" x2="25" y2="10" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="15" y1="20" x2="25" y2="20" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="15" y1="30" x2="25" y2="30" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="25" y1="11" x2="25" y2="19" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="25" y1="21" x2="25" y2="29" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="15" y1="11" x2="15" y2="19" stroke="#3f1d21" strokeWidth="2.2" />
          <line x1="15" y1="21" x2="15" y2="29" stroke="#3f1d21" strokeWidth="2.2" />
        </svg>
      );
    case 'led-red':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <line x1="16" y1="26" x2="16" y2="36" stroke="#cbd5e1" strokeWidth="2" />
          <line x1="24" y1="26" x2="24" y2="34" stroke="#cbd5e1" strokeWidth="2" />
          <path d="M12 26 L12 16 A8 8 0 0 1 28 16 L28 26 Z" fill="#ef4444" stroke="#fca5a5" strokeWidth="1" />
          <circle cx="17" cy="14" r="2" fill="#fee2e2" opacity="0.8" />
        </svg>
      );
    case 'led-rgb':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <defs>
            <linearGradient id="rgbLed" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="50%" stopColor="#22c55e" />
              <stop offset="100%" stopColor="#3b82f6" />
            </linearGradient>
          </defs>
          <path d="M12 26 L12 16 A8 8 0 0 1 28 16 L28 26 Z" fill="url(#rgbLed)" stroke="#e2e8f0" strokeWidth="1" />
          <line x1="14" y1="26" x2="14" y2="35" stroke="#cbd5e1" strokeWidth="1.4" />
          <line x1="18" y1="26" x2="18" y2="36" stroke="#cbd5e1" strokeWidth="1.4" />
          <line x1="22" y1="26" x2="22" y2="35" stroke="#cbd5e1" strokeWidth="1.4" />
          <line x1="26" y1="26" x2="26" y2="34" stroke="#cbd5e1" strokeWidth="1.4" />
        </svg>
      );
    case 'neopixel-ring':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <circle cx="20" cy="20" r="14" fill="none" stroke="#1e242c" strokeWidth="6" />
          <circle cx="20" cy="6" r="2" fill="#ef4444" />
          <circle cx="30" cy="10" r="2" fill="#f59e0b" />
          <circle cx="34" cy="20" r="2" fill="#22c55e" />
          <circle cx="30" cy="30" r="2" fill="#06b6d4" />
          <circle cx="20" cy="34" r="2" fill="#3b82f6" />
          <circle cx="10" cy="30" r="2" fill="#a855f7" />
          <circle cx="6" cy="20" r="2" fill="#ec4899" />
          <circle cx="10" cy="10" r="2" fill="#f43f5e" />
        </svg>
      );
    case 'pushbutton':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="9" y="9" width="22" height="22" rx="2" fill="#334155" stroke="#cbd5e1" strokeWidth="1.2" />
          <circle cx="20" cy="20" r="7" fill="#e87d2a" stroke="#fdba74" strokeWidth="1" />
        </svg>
      );
    case 'potentiometer':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <circle cx="20" cy="19" r="11" fill="#2563eb" stroke="#60a5fa" strokeWidth="1.2" />
          <circle cx="20" cy="19" r="7" fill="#1e293b" />
          <line x1="20" y1="19" x2="25" y2="14" stroke="#f8fafc" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="14" y1="31" x2="14" y2="36" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="20" y1="31" x2="20" y2="36" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="26" y1="31" x2="26" y2="36" stroke="#cbd5e1" strokeWidth="1.6" />
        </svg>
      );
    case 'slide-switch':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="6" y="13" width="28" height="14" rx="2" fill="#334155" stroke="#94a3b8" strokeWidth="1.2" />
          <rect x="10" y="16" width="9" height="8" rx="1" fill="#e2e8f0" />
          <line x1="12" y1="27" x2="12" y2="33" stroke="#d4af37" strokeWidth="2" />
          <line x1="20" y1="27" x2="20" y2="33" stroke="#d4af37" strokeWidth="2" />
          <line x1="28" y1="27" x2="28" y2="33" stroke="#d4af37" strokeWidth="2" />
        </svg>
      );
    case 'resistor-220':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <line x1="3" y1="20" x2="37" y2="20" stroke="#cbd5e1" strokeWidth="2" />
          <rect x="10" y="14" width="20" height="12" rx="5" fill="#d6b98c" stroke="#9a7b4f" strokeWidth="1" />
          <rect x="14" y="14" width="2.4" height="12" fill="#dc2626" />
          <rect x="18" y="14" width="2.4" height="12" fill="#dc2626" />
          <rect x="22" y="14" width="2.4" height="12" fill="#78350f" />
          <rect x="26" y="14" width="2" height="12" fill="#eab308" />
        </svg>
      );
    case 'relay-5v':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="7" y="6" width="26" height="28" rx="2" fill="#14532d" stroke="#22c55e" strokeWidth="1" />
          <rect x="10" y="9" width="20" height="15" rx="1" fill="#0ea5e9" stroke="#7dd3fc" strokeWidth="1" />
          <rect x="11" y="27" width="18" height="5" rx="1" fill="#16a34a" />
        </svg>
      );
    case 'breadboard-half':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="8" y="4" width="24" height="32" rx="2" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1.2" />
          <line x1="11" y1="6" x2="11" y2="34" stroke="#ef4444" strokeWidth="1.2" />
          <line x1="29" y1="6" x2="29" y2="34" stroke="#3b82f6" strokeWidth="1.2" />
          <line x1="20" y1="6" x2="20" y2="34" stroke="#cbd5e1" strokeWidth="2" />
          <line x1="14" y1="10" x2="17" y2="10" stroke="#475569" strokeWidth="1.4" strokeDasharray="1 1.5" />
          <line x1="23" y1="10" x2="26" y2="10" stroke="#475569" strokeWidth="1.4" strokeDasharray="1 1.5" />
          <line x1="14" y1="16" x2="17" y2="16" stroke="#475569" strokeWidth="1.4" strokeDasharray="1 1.5" />
          <line x1="23" y1="16" x2="26" y2="16" stroke="#475569" strokeWidth="1.4" strokeDasharray="1 1.5" />
          <line x1="14" y1="22" x2="17" y2="22" stroke="#475569" strokeWidth="1.4" strokeDasharray="1 1.5" />
          <line x1="23" y1="22" x2="26" y2="22" stroke="#475569" strokeWidth="1.4" strokeDasharray="1 1.5" />
          <line x1="14" y1="28" x2="17" y2="28" stroke="#475569" strokeWidth="1.4" strokeDasharray="1 1.5" />
          <line x1="23" y1="28" x2="26" y2="28" stroke="#475569" strokeWidth="1.4" strokeDasharray="1 1.5" />
        </svg>
      );
    case 'uln2003':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="8" y="8" width="24" height="24" rx="2" fill="#15803d" stroke="#4ade80" strokeWidth="1" />
          <rect x="13" y="13" width="14" height="10" rx="1" fill="#111827" />
          <circle cx="13" cy="28" r="1.5" fill="#ef4444" />
          <circle cx="18" cy="28" r="1.5" fill="#ef4444" />
          <circle cx="23" cy="28" r="1.5" fill="#ef4444" />
          <circle cx="28" cy="28" r="1.5" fill="#ef4444" />
        </svg>
      );
    case 'pca9685':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="4" y="11" width="32" height="18" rx="2" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1" />
          <line x1="9" y1="15" x2="31" y2="15" stroke="#eab308" strokeWidth="2.5" strokeDasharray="2 1.5" />
          <line x1="9" y1="20" x2="31" y2="20" stroke="#ef4444" strokeWidth="2" strokeDasharray="2 1.5" />
          <line x1="9" y1="25" x2="31" y2="25" stroke="#0f172a" strokeWidth="2" strokeDasharray="2 1.5" />
        </svg>
      );
    case 'pcf8574':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="7" y="12" width="26" height="16" rx="2" fill="#991b1b" stroke="#f87171" strokeWidth="1" />
          <rect x="14" y="16" width="12" height="8" rx="1" fill="#111827" />
          <line x1="9" y1="15" x2="9" y2="25" stroke="#d4af37" strokeWidth="2" strokeDasharray="2 1.5" />
          <line x1="31" y1="15" x2="31" y2="25" stroke="#d4af37" strokeWidth="2" strokeDasharray="2 1.5" />
        </svg>
      );
    case 'battery-9v':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="11" y="9" width="18" height="26" rx="2" fill="#111827" stroke="#475569" strokeWidth="1" />
          <rect x="11" y="9" width="18" height="9" rx="1" fill="#d97706" />
          <rect x="14" y="5" width="4" height="4" fill="#cbd5e1" />
          <circle cx="24" cy="7" r="2.2" fill="#cbd5e1" />
          <text x="20" y="29" textAnchor="middle" fill="#f8fafc" fontSize="8" fontWeight="bold" fontFamily="monospace">9V</text>
        </svg>
      );
    case 'battery-aa4':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="6" y="10" width="28" height="20" rx="2" fill="#1e242c" stroke="#475569" strokeWidth="1.2" />
          <rect x="9" y="12" width="4.5" height="16" rx="1" fill="#f59e0b" />
          <rect x="15" y="12" width="4.5" height="16" rx="1" fill="#f59e0b" />
          <rect x="21" y="12" width="4.5" height="16" rx="1" fill="#f59e0b" />
          <rect x="27" y="12" width="4.5" height="16" rx="1" fill="#f59e0b" />
        </svg>
      );
    case 'holder-18650':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="8" y="8" width="24" height="24" rx="2" fill="#111827" stroke="#475569" strokeWidth="1.2" />
          <rect x="11" y="10" width="8" height="20" rx="3" fill="#2563eb" stroke="#60a5fa" strokeWidth="0.9" />
          <rect x="21" y="10" width="8" height="20" rx="3" fill="#2563eb" stroke="#60a5fa" strokeWidth="0.9" />
        </svg>
      );
    case 'solar-panel':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="4" y="9" width="32" height="22" rx="1.5" fill="#1e3a8a" stroke="#cbd5e1" strokeWidth="2" />
          <line x1="15" y1="10" x2="15" y2="30" stroke="#93c5fd" strokeWidth="1" />
          <line x1="25" y1="10" x2="25" y2="30" stroke="#93c5fd" strokeWidth="1" />
          <line x1="5" y1="20" x2="35" y2="20" stroke="#93c5fd" strokeWidth="1" />
        </svg>
      );
    case 'lm2596-buck':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="9" y="6" width="22" height="28" rx="2" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1" />
          <circle cx="15" cy="14" r="4" fill="#cbd5e1" />
          <circle cx="25" cy="14" r="4" fill="#cbd5e1" />
          <rect x="12" y="22" width="8" height="8" rx="1" fill="#0ea5e9" />
          <rect x="22" y="23" width="6" height="6" rx="1" fill="#1e293b" />
        </svg>
      );
    case 'usb-powerbank':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="9" y="5" width="22" height="30" rx="4" fill="#334155" stroke="#94a3b8" strokeWidth="1.2" />
          <circle cx="16" cy="12" r="1.4" fill="#38bdf8" />
          <circle cx="20" cy="12" r="1.4" fill="#38bdf8" />
          <circle cx="24" cy="12" r="1.4" fill="#38bdf8" />
          <rect x="16" y="30" width="8" height="3" fill="#0f172a" />
        </svg>
      );
    case 'alu-beam':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="5" y="13" width="30" height="14" rx="1" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.2" />
          <line x1="6" y1="20" x2="34" y2="20" stroke="#475569" strokeWidth="2.4" />
        </svg>
      );
    case 'l-bracket':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <path d="M10 8 L16 8 L16 24 L32 24 L32 30 L10 30 Z" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="13" cy="14" r="1.5" fill="#1e293b" />
          <circle cx="26" cy="27" r="1.5" fill="#1e293b" />
        </svg>
      );
    case 'ball-caster':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="9" y="10" width="22" height="8" rx="2" fill="#334155" stroke="#64748b" strokeWidth="1" />
          <circle cx="20" cy="24" r="8" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="17.5" cy="21" r="2" fill="#f8fafc" />
        </svg>
      );
    case 'standoff-kit':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="11" y="10" width="6" height="20" rx="1" fill="#d9b54c" stroke="#92400e" strokeWidth="0.9" />
          <rect x="23" y="10" width="6" height="20" rx="1" fill="#d9b54c" stroke="#92400e" strokeWidth="0.9" />
          <line x1="11" y1="15" x2="17" y2="15" stroke="#fef3c7" strokeWidth="1" />
          <line x1="23" y1="15" x2="29" y2="15" stroke="#fef3c7" strokeWidth="1" />
        </svg>
      );
    case 'mecanum-wheel':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <circle cx="20" cy="20" r="13" fill="#1e242c" stroke="#e87d2a" strokeWidth="2.5" strokeDasharray="4 2.5" />
          <circle cx="20" cy="20" r="7" fill="#cbd5e1" stroke="#64748b" strokeWidth="1" />
          <circle cx="20" cy="20" r="2.5" fill="#1e293b" />
        </svg>
      );
    case 'custom-pcb':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="5" y="8" width="30" height="24" rx="2" fill="#145238" stroke="#e87d2a" strokeWidth="1.2" />
          <circle cx="9" cy="12" r="1.5" fill="#d9b54c" />
          <circle cx="31" cy="12" r="1.5" fill="#d9b54c" />
          <circle cx="9" cy="28" r="1.5" fill="#d9b54c" />
          <circle cx="31" cy="28" r="1.5" fill="#d9b54c" />
          <rect x="14" y="15" width="10" height="10" rx="1" fill="#181c22" stroke="#94a3b8" strokeWidth="0.9" />
          <path d="M12 20 L14 20 M24 18 L29 18 M24 22 L29 22" stroke="#4ade80" strokeWidth="1.2" />
        </svg>
      );
    case 'rplidar-a1':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="8" y="18" width="24" height="14" rx="2" fill="#1e242c" stroke="#64748b" strokeWidth="1.1" />
          <circle cx="20" cy="17" r="9" fill="#0f172a" stroke="#e87d2a" strokeWidth="1.8" />
          <circle cx="17" cy="16" r="2.2" fill="#38bdf8" />
          <circle cx="23" cy="16" r="2.2" fill="#38bdf8" />
        </svg>
      );
    case 'tof-vl53l0x':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="8" y="11" width="24" height="18" rx="2" fill="#581c87" stroke="#c084fc" strokeWidth="1.1" />
          <rect x="14" y="16" width="12" height="7" rx="1" fill="#0f172a" />
          <circle cx="18" cy="19.5" r="1.5" fill="#ef4444" />
          <circle cx="22" cy="19.5" r="1.5" fill="#ef4444" />
        </svg>
      );
    case 'gps-neo6m':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="7" y="7" width="26" height="26" rx="2" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1.1" />
          <rect x="11" y="11" width="18" height="18" rx="1.5" fill="#d6c7a9" stroke="#a89878" strokeWidth="1" />
          <circle cx="20" cy="20" r="2.4" fill="#cbd5e1" />
        </svg>
      );
    case 'joystick-module':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="8" y="10" width="24" height="22" rx="2" fill="#161b22" stroke="#475569" strokeWidth="1.1" />
          <circle cx="20" cy="19" r="8" fill="#252d38" stroke="#94a3b8" strokeWidth="1.4" />
          <circle cx="20" cy="19" r="4" fill="#0f172a" />
        </svg>
      );
    case 'mg996r-servo':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="6" y="13" width="28" height="16" rx="2" fill="#11161d" stroke="#64748b" strokeWidth="1.1" />
          <circle cx="15" cy="21" r="6" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
          <circle cx="15" cy="21" r="2.5" fill="#e87d2a" />
        </svg>
      );
    case 'robot-arm-4dof':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="8" y="30" width="24" height="5" rx="1.5" fill="#334155" />
          <line x1="18" y1="30" x2="14" y2="17" stroke="#f0b429" strokeWidth="4" strokeLinecap="round" />
          <line x1="14" y1="17" x2="28" y2="11" stroke="#e2e8f0" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="14" cy="17" r="3" fill="#e87d2a" />
          <path d="M28 9 L34 7 M28 13 L34 15" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'robot-leg-3dof':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <circle cx="14" cy="10" r="4" fill="#e87d2a" />
          <line x1="14" y1="10" x2="26" y2="21" stroke="#f0b429" strokeWidth="4" strokeLinecap="round" />
          <circle cx="26" cy="21" r="3.5" fill="#cbd5e1" />
          <line x1="26" y1="21" x2="17" y2="33" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="17" cy="34" r="3" fill="#1e242c" />
        </svg>
      );
    case 'breadboard-full':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="3" y="10" width="34" height="20" rx="2" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
          <line x1="5" y1="13" x2="35" y2="13" stroke="#dc2626" strokeWidth="1.2" />
          <line x1="5" y1="27" x2="35" y2="27" stroke="#2563eb" strokeWidth="1.2" />
          <line x1="5" y1="20" x2="35" y2="20" stroke="#94a3b8" strokeWidth="2" />
        </svg>
      );
    case 'breadboard-mini':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="7" y="11" width="26" height="18" rx="2" fill="#0284c7" stroke="#7dd3fc" strokeWidth="1.1" />
          <line x1="9" y1="20" x2="31" y2="20" stroke="#0369a1" strokeWidth="2" />
          <line x1="11" y1="16" x2="29" y2="16" stroke="#0c4a6e" strokeWidth="2" strokeDasharray="2 2" />
          <line x1="11" y1="24" x2="29" y2="24" stroke="#0c4a6e" strokeWidth="2" strokeDasharray="2 2" />
        </svg>
      );
    case 'capacitor-electrolytic':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="13" y="8" width="14" height="18" rx="3" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1" />
          <rect x="21" y="9" width="3" height="16" fill="#cbd5e1" opacity="0.65" />
          <line x1="17" y1="26" x2="17" y2="34" stroke="#cbd5e1" strokeWidth="1.8" />
          <line x1="23" y1="26" x2="23" y2="32" stroke="#cbd5e1" strokeWidth="1.8" />
        </svg>
      );
    case 'mosfet-irfz44n':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="12" y="6" width="16" height="10" rx="1" fill="#cbd5e1" />
          <circle cx="20" cy="10" r="2.2" fill="#1e293b" />
          <rect x="12" y="15" width="16" height="11" rx="1" fill="#181c22" stroke="#475569" strokeWidth="0.9" />
          <line x1="15" y1="26" x2="15" y2="35" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="20" y1="26" x2="20" y2="35" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="25" y1="26" x2="25" y2="35" stroke="#cbd5e1" strokeWidth="1.5" />
        </svg>
      );
    case 'buzzer-active':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="8" y="9" width="24" height="22" rx="2" fill="#145238" stroke="#4ade80" strokeWidth="1" />
          <circle cx="20" cy="20" r="8" fill="#11161d" stroke="#475569" strokeWidth="1.2" />
          <circle cx="20" cy="20" r="2.5" fill="#d9b54c" />
        </svg>
      );
    case 'robodog-chassis':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="9" y="13" width="22" height="13" rx="3" fill="#f0b429" stroke="#181c22" strokeWidth="1.4" />
          <rect x="6" y="15" width="5" height="9" rx="1.5" fill="#1e242c" />
          <line x1="6" y1="19.5" x2="10" y2="19.5" stroke="#38bdf8" strokeWidth="2" />
          <line x1="13" y1="26" x2="11" y2="34" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="27" y1="26" x2="29" y2="34" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'hexapod-chassis':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <polygon points="20,9 30,14 30,26 20,31 10,26 10,14" fill="#1e242c" stroke="#e87d2a" strokeWidth="1.4" />
          <circle cx="20" cy="20" r="4" fill="none" stroke="#38bdf8" strokeWidth="1.5" />
          <line x1="10" y1="14" x2="4" y2="10" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
          <line x1="30" y1="14" x2="36" y2="10" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
          <line x1="10" y1="26" x2="4" y2="30" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
          <line x1="30" y1="26" x2="36" y2="30" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'dso-scope':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="4" y="10" width="32" height="22" rx="2" fill="#dbe2ea" stroke="#475569" strokeWidth="1.2" />
          <rect x="7" y="13" width="18" height="14" rx="1" fill="#071018" />
          <polyline points="8,21 11,21 11,16 15,16 15,21 19,21 19,16 23,16 23,21" fill="none" stroke="#f59e0b" strokeWidth="1.4" />
          <circle cx="30" cy="17" r="2.2" fill="#e87d2a" />
          <circle cx="30" cy="24" r="2.2" fill="#334155" />
          <circle cx="28" cy="29" r="1.4" fill="#94a3b8" />
          <circle cx="33" cy="29" r="1.4" fill="#94a3b8" />
        </svg>
      );
    case 'cro-scope':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="4" y="9" width="32" height="23" rx="2" fill="#cbd2d9" stroke="#334155" strokeWidth="1.2" />
          <rect x="7" y="12" width="17" height="15" rx="2" fill="#061a12" />
          <path d="M8 20 Q11.5 13 15.5 20 T23 20" fill="none" stroke="#4ade80" strokeWidth="1.6" />
          <circle cx="30" cy="16" r="2.5" fill="#1e293b" />
          <circle cx="30" cy="24" r="2.5" fill="#64748b" />
        </svg>
      );
    case 'multimeter-dmm':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="11" y="4" width="18" height="32" rx="3" fill="#f0b429" stroke="#181c22" strokeWidth="1.2" />
          <rect x="14" y="7" width="12" height="8" rx="1" fill="#9aa889" />
          <circle cx="20" cy="23" r="5" fill="#334155" />
          <line x1="20" y1="19" x2="23" y2="26" stroke="#f59e0b" strokeWidth="1.8" />
          <circle cx="15" cy="32" r="1.6" fill="#ef4444" />
          <circle cx="20" cy="32" r="1.6" fill="#111827" />
          <circle cx="25" cy="32" r="1.6" fill="#f59e0b" />
        </svg>
      );
    case 'function-generator':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="4" y="12" width="32" height="17" rx="2" fill="#d0d7de" stroke="#475569" strokeWidth="1.2" />
          <rect x="7" y="15" width="17" height="8" rx="1" fill="#07141f" />
          <text x="8.5" y="21" fontSize="5" fill="#38bdf8" fontFamily="monospace">1.0kHz</text>
          <circle cx="30" cy="19" r="3.2" fill="#64748b" />
          <circle cx="12" cy="26" r="1.5" fill="#d9b54c" />
          <circle cx="19" cy="26" r="1.5" fill="#d9b54c" />
        </svg>
      );
    case 'signal-generator':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="5" y="13" width="30" height="15" rx="2" fill="#1e242c" stroke="#475569" strokeWidth="1.2" />
          <rect x="8" y="16" width="16" height="6" rx="1" fill="#0f0a1f" />
          <line x1="9" y1="19" x2="22" y2="19" stroke="#c084fc" strokeWidth="1.5" />
          <circle cx="29" cy="20" r="3" fill="#94a3b8" />
        </svg>
      );
    case 'bench-psu':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="7" y="8" width="26" height="25" rx="2" fill="#e2e8f0" stroke="#475569" strokeWidth="1.2" />
          <rect x="11" y="11" width="18" height="9" rx="1" fill="#0c0d10" />
          <line x1="13" y1="14" x2="24" y2="14" stroke="#ef4444" strokeWidth="1.8" />
          <line x1="13" y1="18" x2="21" y2="18" stroke="#4ade80" strokeWidth="1.8" />
          <circle cx="14" cy="24" r="2.2" fill="#1e293b" />
          <circle cx="26" cy="24" r="2.2" fill="#1e293b" />
          <circle cx="14" cy="30" r="1.5" fill="#ef4444" />
          <circle cx="20" cy="30" r="1.5" fill="#16a34a" />
          <circle cx="26" cy="30" r="1.5" fill="#111827" />
        </svg>
      );
    case 'transformer-ac':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="7" y="10" width="26" height="20" rx="1" fill="#475569" stroke="#1e293b" strokeWidth="1.2" />
          <rect x="14" y="8" width="12" height="24" rx="1" fill="#b87333" stroke="#f0b429" strokeWidth="1.2" />
          <rect x="6" y="29" width="28" height="4" rx="1" fill="#94a3b8" />
        </svg>
      );
    case 'power-line-panel':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="4" y="11" width="32" height="19" rx="2" fill="#334155" stroke="#1e293b" strokeWidth="1.2" />
          <rect x="5" y="12" width="30" height="4" fill="#f0b429" />
          <rect x="8" y="18" width="6" height="8" rx="1" fill="#0f172a" />
          <rect x="10" y="20" width="2" height="3" fill="#ef4444" />
          <rect x="20" y="19" width="12" height="2.4" rx="1" fill="#eef2f6" />
          <rect x="20" y="24" width="12" height="2.4" rx="1" fill="#eef2f6" />
        </svg>
      );
    case 'variac-autotransformer':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <circle cx="20" cy="21" r="12" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.4" />
          <circle cx="20" cy="21" r="8" fill="none" stroke="#b87333" strokeWidth="3" />
          <circle cx="20" cy="21" r="4" fill="#0f172a" />
          <line x1="20" y1="21" x2="25" y2="16" stroke="#e87d2a" strokeWidth="1.8" />
        </svg>
      );
    case 'logic-analyzer':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="8" y="13" width="24" height="14" rx="2" fill="#94a3b8" stroke="#334155" strokeWidth="1.2" />
          <line x1="12" y1="18" x2="28" y2="18" stroke="#22c55e" strokeWidth="2" />
          <line x1="13" y1="27" x2="13" y2="33" stroke="#f59e0b" strokeWidth="2" />
          <line x1="18" y1="27" x2="18" y2="33" stroke="#06b6d4" strokeWidth="2" />
          <line x1="23" y1="27" x2="23" y2="33" stroke="#a855f7" strokeWidth="2" />
          <line x1="28" y1="27" x2="28" y2="33" stroke="#1e293b" strokeWidth="2" />
        </svg>
      );
    case 'lcr-meter':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="11" y="5" width="18" height="30" rx="3" fill="#1e3a5f" stroke="#60a5fa" strokeWidth="1.2" />
          <rect x="14" y="8" width="12" height="8" rx="1" fill="#93c5fd" />
          <circle cx="15" cy="30" r="1.8" fill="#ef4444" />
          <circle cx="20" cy="30" r="1.8" fill="#3b82f6" />
          <circle cx="25" cy="30" r="1.8" fill="#111827" />
        </svg>
      );
    case 'gyro-compass-bench':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="10" y="31" width="20" height="4" rx="1" fill="#334155" />
          <circle cx="20" cy="18" r="11" fill="none" stroke="#c89d46" strokeWidth="1.8" />
          <ellipse cx="20" cy="18" rx="5.5" ry="11" fill="none" stroke="#cbd5e1" strokeWidth="1.4" />
          <circle cx="20" cy="18" r="3.5" fill="#e87d2a" />
        </svg>
      );
  }
}
