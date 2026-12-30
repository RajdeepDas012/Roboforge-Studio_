import { useState } from 'react';
import { ChevronDown, ChevronRight, Copy, RotateCw, Trash2, Unplug } from 'lucide-react';
import { CATEGORY_LABELS, getPartDef, PART_CATALOG } from '../sim/catalog';
import type { AppMode, PartCategory, PartType, PlacedPart, WireConnection } from '../types/robotics';
import { PartThumbnail } from './PartThumbnail';

interface LeftSidebarProps {
  mode: AppMode;
  parts: PlacedPart[];
  wires: WireConnection[];
  selectedPartId: string | null;
  onAddPart: (type: PartType) => void;
  onSelectPart: (id: string | null) => void;
  onRotatePart: (id: string) => void;
  onMovePart: (id: string, pos: [number, number, number]) => void;
  onDuplicatePart: (id: string) => void;
  onDeletePart: (id: string) => void;
  onDeleteWire: (id: string) => void;
}

const CATEGORIES: PartCategory[] = ['microcontrollers', 'drivers', 'actuators', 'sensors', 'chassis'];

export function LeftSidebar({
  mode,
  parts,
  wires,
  selectedPartId,
  onAddPart,
  onSelectPart,
  onRotatePart,
  onMovePart,
  onDuplicatePart,
  onDeletePart,
  onDeleteWire,
}: LeftSidebarProps) {
  const [openCategories, setOpenCategories] = useState<Record<PartCategory, boolean>>({
    microcontrollers: true,
    drivers: true,
    actuators: true,
    sensors: true,
    chassis: true,
  });

  const selectedPart = parts.find((p) => p.id === selectedPartId) ?? null;

  const toggleCategory = (cat: PartCategory) => {
    setOpenCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const partLabelById = (id: string) => parts.find((p) => p.id === id)?.label ?? id;

  return (
    <aside className="w-[258px] shrink-0 h-full bg-[#161a20] border-r border-[#2a323e] flex flex-col overflow-hidden">
      <div className="px-4 py-3 border-b border-[#2a323e] flex items-center justify-between">
        <h2 className="font-display text-sm font-semibold tracking-tight text-[#eef2f6]">
          Components
        </h2>
        <span className="text-xs text-[#6c7a8c] tabular-nums">
          {parts.length} placed · {wires.length} wires
        </span>
      </div>

      {/* Categorized parts list */}
      <div className="flex-1 overflow-y-auto px-2.5 py-2 space-y-1.5">
        {CATEGORIES.map((cat) => {
          const items = PART_CATALOG.filter((p) => p.category === cat);
          const isOpen = openCategories[cat];
          return (
            <div key={cat}>
              <button
                type="button"
                onClick={() => toggleCategory(cat)}
                className="w-full flex items-center justify-between px-2 py-1.5 text-xs font-medium text-[#98a6b8] hover:text-[#eef2f6] rounded transition-colors cursor-pointer"
              >
                <span>{CATEGORY_LABELS[cat]}</span>
                {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
              {isOpen && (
                <div className="mt-0.5 space-y-1 pb-1">
                  {items.map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      draggable={mode === 'build'}
                      onDragStart={(e) => {
                        e.dataTransfer.setData('application/roboforge-part', item.type);
                        e.dataTransfer.effectAllowed = 'copy';
                      }}
                      onClick={() => {
                        if (mode === 'build') onAddPart(item.type);
                      }}
                      disabled={mode !== 'build'}
                      title={mode === 'build' ? `Click or drag to place ${item.name}` : 'Switch to Build Mode to add parts'}
                      className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md bg-[#1c222a] hover:bg-[#232a34] disabled:opacity-55 disabled:cursor-not-allowed border border-[#2a323e]/80 text-left transition-colors cursor-grab active:cursor-grabbing"
                    >
                      <PartThumbnail type={item.type} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-[#eef2f6] truncate">{item.name}</div>
                        <div className="text-[11px] text-[#6c7a8c] truncate">{item.shortSpec}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Inspector & Wires */}
      <div className="border-t border-[#2a323e] bg-[#14181d] px-3 py-2.5 max-h-[250px] overflow-y-auto space-y-2.5">
        {selectedPart ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#eef2f6] truncate">{selectedPart.label}</div>
                <div className="text-[11px] text-[#6c7a8c] truncate">
                  {getPartDef(selectedPart.type).name}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onRotatePart(selectedPart.id)}
                  disabled={mode !== 'build'}
                  title="Rotate 90°"
                  className="p-1.5 rounded bg-[#1c222a] hover:bg-[#28313d] text-[#98a6b8] hover:text-[#eef2f6] disabled:opacity-40 cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicatePart(selectedPart.id)}
                  disabled={mode !== 'build'}
                  title="Duplicate part"
                  className="p-1.5 rounded bg-[#1c222a] hover:bg-[#28313d] text-[#98a6b8] hover:text-[#eef2f6] disabled:opacity-40 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeletePart(selectedPart.id)}
                  disabled={mode !== 'build'}
                  title="Delete part"
                  className="p-1.5 rounded bg-[#1c222a] hover:bg-[#3f1d21] text-[#98a6b8] hover:text-[#f87171] disabled:opacity-40 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
                <label key={axis} className="block">
                  <span className="text-[10px] text-[#6c7a8c] block mb-0.5">{axis} (m)</span>
                  <input
                    type="number"
                    step={0.05}
                    disabled={mode !== 'build'}
                    value={selectedPart.position[idx]}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      if (!Number.isFinite(val)) return;
                      const next: [number, number, number] = [...selectedPart.position];
                      next[idx] = Math.round(val * 100) / 100;
                      onMovePart(selectedPart.id, next);
                    }}
                    className="w-full px-1.5 py-1 rounded bg-[#1c222a] border border-[#2a323e] text-[11px] font-mono tabular-nums text-[#eef2f6] disabled:opacity-50"
                  />
                </label>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between text-xs text-[#6c7a8c]">
            <span>{mode === 'build' ? 'Select a part in 3D to edit.' : 'Switch to Build Mode to edit.'}</span>
          </div>
        )}

        {/* Active wires summary */}
        <div className="pt-2 border-t border-[#2a323e]/80">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-medium text-[#98a6b8]">Jumper Wires</span>
            <span className="text-[11px] text-[#6c7a8c] tabular-nums">{wires.length}</span>
          </div>
          {wires.length === 0 ? (
            <p className="text-[11px] text-[#6c7a8c]">Use Wire Pins in Build Mode to connect terminals.</p>
          ) : (
            <div className="space-y-1 max-h-24 overflow-y-auto pr-1">
              {wires.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between gap-1.5 text-[11px] py-0.5 px-1.5 rounded bg-[#1c222a]"
                >
                  <button
                    type="button"
                    onClick={() => onSelectPart(w.fromPartId)}
                    className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: w.color }}
                      aria-hidden="true"
                    />
                    <span className="font-mono text-[#c6d1de] truncate">
                      {partLabelById(w.fromPartId)}.{w.fromPinId} → {partLabelById(w.toPartId)}.{w.toPinId}
                    </span>
                  </button>
                  {mode === 'build' && (
                    <button
                      type="button"
                      onClick={() => onDeleteWire(w.id)}
                      title="Remove wire"
                      className="text-[#6c7a8c] hover:text-[#f87171] shrink-0 cursor-pointer"
                    >
                      <Unplug className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
