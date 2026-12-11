import React, { useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Layers,
  Lock,
  SlidersHorizontal,
  Trash2,
  Unlock,
  X,
} from "lucide-react";
import {
  DesignObject,
  DesignPage,
  FontWeight,
  PagePresetId,
  TextAlign,
} from "../types";
import { DESIGN_COLOR_SWATCHES, PAGE_PRESETS } from "../designWorkspaceUtils";

interface DesignPropertiesPanelProps {
  page: DesignPage;
  presetId: PagePresetId;
  selectedObject: DesignObject | null;
  isOpenDrawer: boolean;
  onCloseDrawer: () => void;
  onSelectObject: (id: string | null) => void;
  onUpdateObject: (id: string, updates: Partial<DesignObject>) => void;
  onDuplicateObject: (id: string) => void;
  onMoveObjectLayer: (
    id: string,
    dir: "front" | "up" | "down" | "back"
  ) => void;
  onDeleteObject: (id: string) => void;
  onUpdatePage: (updates: Partial<DesignPage>) => void;
  onChangePreset: (presetId: PagePresetId) => void;
}

export function DesignPropertiesPanel({
  page,
  presetId,
  selectedObject,
  isOpenDrawer,
  onCloseDrawer,
  onSelectObject,
  onUpdateObject,
  onDuplicateObject,
  onMoveObjectLayer,
  onDeleteObject,
  onUpdatePage,
  onChangePreset,
}: DesignPropertiesPanelProps) {
  const [activeTab, setActiveTab] = useState<"properties" | "layers">(
    "properties"
  );

  const hasText =
    selectedObject &&
    (selectedObject.type === "text" ||
      selectedObject.type === "badge" ||
      selectedObject.type === "card");

  // Layers displayed top-most first (reverse array order)
  const layersTopFirst = [...page.objects].reverse();

  return (
    <aside
      data-expand-popover-modal="true"
      aria-label="Panel Properti dan Lapisan"
      className={`${
        isOpenDrawer
          ? "fixed inset-0 z-40 flex flex-col bg-card"
          : "hidden xl:flex xl:flex-col"
      } xl:static xl:inset-auto xl:z-auto xl:w-[295px] 2xl:w-[320px] xl:shrink-0 xl:border-l xl:border-border xl:bg-card/60 h-full overflow-hidden`}
    >
      {/* Inspector Tab Header */}
      <div className="px-3 py-2 border-b border-border bg-card flex items-center justify-between gap-2 shrink-0">
        <div
          role="tablist"
          aria-label="Tab panel inspektor"
          className="inline-flex items-center rounded-lg border border-border bg-muted/50 p-0.5 text-[11px]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "properties"}
            onClick={() => setActiveTab("properties")}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
              activeTab === "properties"
                ? "bg-background text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <SlidersHorizontal className="size-3" />
            Properti
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "layers"}
            onClick={() => setActiveTab("layers")}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
              activeTab === "layers"
                ? "bg-background text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Layers className="size-3" />
            Lapisan ({page.objects.length})
          </button>
        </div>

        <button
          type="button"
          onClick={onCloseDrawer}
          aria-label="Tutup panel properti"
          className="xl:hidden size-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4 text-xs">
        {activeTab === "layers" ? (
          page.objects.length === 0 ? (
            <div className="py-10 text-center space-y-1.5 text-muted-foreground">
              <Layers className="size-5 mx-auto opacity-60" />
              <p className="text-xs font-medium text-foreground">
                Belum ada objek di halaman ini
              </p>
              <p className="text-[11px]">
                Tambahkan teks, bentuk, atau kartu untuk mengatur urutan lapisannya di sini.
              </p>
            </div>
          ) : (
            <ul className="space-y-1.5">
              {layersTopFirst.map((obj, idx) => {
                const isSelected = selectedObject?.id === obj.id;
                return (
                  <li
                    key={obj.id}
                    className={`rounded-lg border px-2.5 py-2 flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? "border-primary bg-primary/[0.08]"
                        : "border-border bg-background hover:bg-muted/40"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectObject(obj.id);
                        setActiveTab("properties");
                      }}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <div className="font-medium text-foreground truncate">
                        {obj.name}
                      </div>
                      <div className="text-[10px] text-muted-foreground uppercase tracking-wide">
                        {obj.type} · {obj.width}×{obj.height}
                      </div>
                    </button>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onMoveObjectLayer(obj.id, "up")}
                        title="Naikkan lapisan"
                        aria-label="Naikkan lapisan"
                        className="size-6 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowUp className="size-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === layersTopFirst.length - 1}
                        onClick={() => onMoveObjectLayer(obj.id, "down")}
                        title="Turunkan lapisan"
                        aria-label="Turunkan lapisan"
                        className="size-6 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowDown className="size-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateObject(obj.id, { locked: !obj.locked })
                        }
                        title={obj.locked ? "Buka kunci" : "Kunci objek"}
                        aria-label={obj.locked ? "Buka kunci" : "Kunci objek"}
                        className={`size-6 rounded flex items-center justify-center hover:bg-muted cursor-pointer ${
                          obj.locked
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {obj.locked ? (
                          <Lock className="size-3" />
                        ) : (
                          <Unlock className="size-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateObject(obj.id, { hidden: !obj.hidden })
                        }
                        title={obj.hidden ? "Tampilkan" : "Sembunyikan"}
                        aria-label={obj.hidden ? "Tampilkan" : "Sembunyikan"}
                        className="size-6 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                      >
                        {obj.hidden ? (
                          <EyeOff className="size-3" />
                        ) : (
                          <Eye className="size-3" />
                        )}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )
        ) : !selectedObject ? (
          /* PAGE PROPERTIES when no object is selected */
          <div className="space-y-4">
            <div className="space-y-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Properti Halaman Aktif
              </div>
              <p className="text-[11px] text-muted-foreground">
                Klik objek mana pun di panggung untuk menyunting tipografi, ukuran, warna, dan urutan lapisannya.
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                Judul Halaman
              </label>
              <input
                type="text"
                value={page.title}
                onChange={(e) => onUpdatePage({ title: e.target.value })}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                Ukuran Bidang Kerja (Semua Halaman)
              </label>
              <select
                value={presetId}
                onChange={(e) =>
                  onChangePreset(e.target.value as PagePresetId)
                }
                aria-label="Ukuran bidang kerja"
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {(Object.keys(PAGE_PRESETS) as PagePresetId[]).map((pid) => (
                  <option key={pid} value={pid}>
                    {PAGE_PRESETS[pid].label} ({PAGE_PRESETS[pid].desc})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Warna Latar Halaman
                </label>
                <span className="font-mono text-[11px] text-muted-foreground uppercase">
                  {page.background}
                </span>
              </div>
              <div className="grid grid-cols-8 gap-1.5">
                {DESIGN_COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onUpdatePage({ background: hex })}
                    title={hex}
                    aria-label={`Warna latar ${hex}`}
                    className={`size-6 rounded-md border cursor-pointer transition-transform hover:scale-110 ${
                      page.background.toLowerCase() === hex.toLowerCase()
                        ? "ring-2 ring-primary ring-offset-1 ring-offset-card border-primary"
                        : "border-border"
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* OBJECT PROPERTIES */
          <div className="space-y-4">
            {/* Object Header & Quick Actions */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Objek · {selectedObject.type}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateObject(selectedObject.id, {
                        locked: !selectedObject.locked,
                      })
                    }
                    title={selectedObject.locked ? "Buka Kunci" : "Kunci"}
                    aria-label={selectedObject.locked ? "Buka kunci" : "Kunci"}
                    className={`size-6 rounded border border-border flex items-center justify-center cursor-pointer ${
                      selectedObject.locked
                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        : "bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {selectedObject.locked ? (
                      <Lock className="size-3" />
                    ) : (
                      <Unlock className="size-3" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateObject(selectedObject.id)}
                    title="Duplikat"
                    aria-label="Duplikat objek"
                    className="size-6 rounded border border-border bg-background flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <Copy className="size-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteObject(selectedObject.id)}
                    title="Hapus"
                    aria-label="Hapus objek"
                    className="size-6 rounded border border-border bg-background flex items-center justify-center text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={selectedObject.name}
                onChange={(e) =>
                  onUpdateObject(selectedObject.id, { name: e.target.value })
                }
                aria-label="Nama objek"
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            {/* TYPOGRAPHY (Primary T15 highlight: text content, alignment, size, weight, color) */}
            {hasText && (
              <div className="space-y-3 pt-3 border-t border-border">
                <div className="font-semibold text-foreground">
                  Teks &amp; Perataan
                </div>

                <textarea
                  rows={3}
                  value={selectedObject.text ?? ""}
                  onChange={(e) =>
                    onUpdateObject(selectedObject.id, { text: e.target.value })
                  }
                  aria-label="Isi teks objek"
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
                />

                {/* Text Alignment Buttons (T15 explicit user flow!) */}
                <div>
                  <span className="block text-[11px] font-medium text-muted-foreground mb-1">
                    Perataan Teks
                  </span>
                  <div
                    role="group"
                    aria-label="Perataan teks"
                    className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-muted/50 p-0.5"
                  >
                    {(
                      [
                        { id: "left", label: "Kiri", icon: AlignLeft },
                        { id: "center", label: "Tengah", icon: AlignCenter },
                        { id: "right", label: "Kanan", icon: AlignRight },
                      ] as { id: TextAlign; label: string; icon: typeof AlignLeft }[]
                    ).map(({ id, label, icon: Icon }) => {
                      const active = (selectedObject.textAlign || "left") === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() =>
                            onUpdateObject(selectedObject.id, { textAlign: id })
                          }
                          aria-pressed={active}
                          className={`inline-flex items-center justify-center gap-1 rounded-md py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                            active
                              ? "bg-foreground text-background shadow-2xs"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <Icon className="size-3.5" />
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                      Ukuran (px)
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={96}
                      value={selectedObject.fontSize ?? 16}
                      onChange={(e) =>
                        onUpdateObject(selectedObject.id, {
                          fontSize: Math.max(10, Number(e.target.value) || 16),
                        })
                      }
                      className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs tabular-nums text-foreground"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                      Ketebalan
                    </label>
                    <select
                      value={selectedObject.fontWeight || "normal"}
                      onChange={(e) =>
                        onUpdateObject(selectedObject.id, {
                          fontWeight: e.target.value as FontWeight,
                        })
                      }
                      className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-xs text-foreground"
                    >
                      <option value="normal">Normal</option>
                      <option value="semibold">Semi Tebal</option>
                      <option value="bold">Tebal</option>
                    </select>
                  </div>
                </div>

                {/* Text Color Swatches */}
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-medium text-muted-foreground">
                    Warna Teks
                  </span>
                  <div className="grid grid-cols-8 gap-1.5">
                    {DESIGN_COLOR_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() =>
                          onUpdateObject(selectedObject.id, { textColor: hex })
                        }
                        title={hex}
                        aria-label={`Warna teks ${hex}`}
                        className={`size-5 rounded border cursor-pointer ${
                          (selectedObject.textColor || "").toLowerCase() ===
                          hex.toLowerCase()
                            ? "ring-2 ring-primary ring-offset-1 ring-offset-card border-primary"
                            : "border-border"
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* POSITION & SIZE */}
            <div className="space-y-2.5 pt-3 border-t border-border">
              <div className="font-semibold text-foreground">
                Posisi &amp; Ukuran
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="block text-[11px] text-muted-foreground">X</span>
                  <input
                    type="number"
                    value={Math.round(selectedObject.x)}
                    onChange={(e) =>
                      onUpdateObject(selectedObject.id, {
                        x: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full rounded-md border border-border bg-background px-2 py-1 text-xs tabular-nums text-foreground"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[11px] text-muted-foreground">Y</span>
                  <input
                    type="number"
                    value={Math.round(selectedObject.y)}
                    onChange={(e) =>
                      onUpdateObject(selectedObject.id, {
                        y: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full rounded-md border border-border bg-background px-2 py-1 text-xs tabular-nums text-foreground"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[11px] text-muted-foreground">Lebar</span>
                  <input
                    type="number"
                    min={20}
                    value={Math.round(selectedObject.width)}
                    onChange={(e) =>
                      onUpdateObject(selectedObject.id, {
                        width: Math.max(20, Number(e.target.value) || 20),
                      })
                    }
                    className="w-full rounded-md border border-border bg-background px-2 py-1 text-xs tabular-nums text-foreground"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[11px] text-muted-foreground">Tinggi</span>
                  <input
                    type="number"
                    min={20}
                    value={Math.round(selectedObject.height)}
                    onChange={(e) =>
                      onUpdateObject(selectedObject.id, {
                        height: Math.max(20, Number(e.target.value) || 20),
                      })
                    }
                    className="w-full rounded-md border border-border bg-background px-2 py-1 text-xs tabular-nums text-foreground"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[11px] text-muted-foreground">Rotasi (°)</span>
                  <input
                    type="number"
                    min={-180}
                    max={180}
                    value={selectedObject.rotation}
                    onChange={(e) =>
                      onUpdateObject(selectedObject.id, {
                        rotation: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full rounded-md border border-border bg-background px-2 py-1 text-xs tabular-nums text-foreground"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[11px] text-muted-foreground">Opasitas (%)</span>
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={selectedObject.opacity}
                    onChange={(e) =>
                      onUpdateObject(selectedObject.id, {
                        opacity: Math.min(
                          100,
                          Math.max(10, Number(e.target.value) || 100)
                        ),
                      })
                    }
                    className="w-full rounded-md border border-border bg-background px-2 py-1 text-xs tabular-nums text-foreground"
                  />
                </label>
              </div>
            </div>

            {/* FILL & BORDER */}
            <div className="space-y-2.5 pt-3 border-t border-border">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-foreground">Isian &amp; Garis</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateObject(selectedObject.id, { fill: "transparent" })
                  }
                  className="text-[11px] text-muted-foreground hover:text-foreground underline cursor-pointer"
                >
                  Transparan
                </button>
              </div>
              <div className="grid grid-cols-8 gap-1.5">
                {DESIGN_COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() =>
                      onUpdateObject(selectedObject.id, { fill: hex })
                    }
                    title={hex}
                    aria-label={`Warna isian ${hex}`}
                    className={`size-5 rounded border cursor-pointer ${
                      selectedObject.fill.toLowerCase() === hex.toLowerCase()
                        ? "ring-2 ring-primary ring-offset-1 ring-offset-card border-primary"
                        : "border-border"
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <label className="space-y-1">
                  <span className="block text-[11px] text-muted-foreground">
                    Radius Sudut
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={selectedObject.borderRadius}
                    onChange={(e) =>
                      onUpdateObject(selectedObject.id, {
                        borderRadius: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full rounded-md border border-border bg-background px-2 py-1 text-xs tabular-nums text-foreground"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[11px] text-muted-foreground">
                    Tebal Garis
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={12}
                    value={selectedObject.strokeWidth}
                    onChange={(e) =>
                      onUpdateObject(selectedObject.id, {
                        strokeWidth: Math.max(0, Number(e.target.value) || 0),
                        stroke:
                          selectedObject.stroke === "transparent"
                            ? "#94a3b8"
                            : selectedObject.stroke,
                      })
                    }
                    className="w-full rounded-md border border-border bg-background px-2 py-1 text-xs tabular-nums text-foreground"
                  />
                </label>
              </div>
            </div>

            {/* LAYER ORDER */}
            <div className="space-y-2 pt-3 border-t border-border">
              <div className="font-semibold text-foreground">Urutan Lapisan</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onMoveObjectLayer(selectedObject.id, "front")}
                  className="rounded-md border border-border bg-background px-2 py-1.5 text-[11px] font-medium text-foreground hover:bg-muted cursor-pointer"
                >
                  Ke Paling Depan
                </button>
                <button
                  type="button"
                  onClick={() => onMoveObjectLayer(selectedObject.id, "back")}
                  className="rounded-md border border-border bg-background px-2 py-1.5 text-[11px] font-medium text-foreground hover:bg-muted cursor-pointer"
                >
                  Ke Paling Belakang
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
