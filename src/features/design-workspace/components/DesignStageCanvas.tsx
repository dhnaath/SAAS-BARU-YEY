import React, { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  LayoutTemplate,
  Lock,
  Square,
  Trash2,
  Type,
} from "lucide-react";
import { DesignObject, DesignObjectType, DesignPage } from "../types";
import { DesignDataMode } from "../designWorkspaceUtils";

interface DesignStageCanvasProps {
  page: DesignPage;
  pageWidth: number;
  pageHeight: number;
  zoom: number; // e.g., 0.75, 1, 1.25
  snapToGrid: boolean;
  dataMode: DesignDataMode;
  selectedObjectId: string | null;
  onSelectObject: (id: string | null) => void;
  onUpdateObject: (id: string, updates: Partial<DesignObject>) => void;
  onAddObject: (type: DesignObjectType) => void;
  onDuplicateObject: (id: string) => void;
  onMoveObjectLayer: (id: string, dir: "up" | "down") => void;
  onDeleteObject: (id: string) => void;
  onSwitchToSimulation: () => void;
}

type InteractionState =
  | {
      mode: "move";
      objectId: string;
      startX: number;
      startY: number;
      origX: number;
      origY: number;
    }
  | {
      mode: "resize";
      objectId: string;
      handle: "nw" | "ne" | "sw" | "se";
      startX: number;
      startY: number;
      origX: number;
      origY: number;
      origW: number;
      origH: number;
    };

export function DesignStageCanvas({
  page,
  pageWidth,
  pageHeight,
  zoom,
  snapToGrid,
  dataMode,
  selectedObjectId,
  onSelectObject,
  onUpdateObject,
  onAddObject,
  onDuplicateObject,
  onMoveObjectLayer,
  onDeleteObject,
  onSwitchToSimulation,
}: DesignStageCanvasProps) {
  const [interaction, setInteraction] = useState<InteractionState | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setEditingTextId(null);
  }, [page.id]);

  // Global pointer drag & resize handler
  useEffect(() => {
    if (!interaction) return;

    const snap = (val: number) =>
      snapToGrid ? Math.round(val / 8) * 8 : Math.round(val);

    const handlePointerMove = (e: PointerEvent) => {
      const dx = (e.clientX - interaction.startX) / zoom;
      const dy = (e.clientY - interaction.startY) / zoom;

      if (interaction.mode === "move") {
        const nextX = snap(interaction.origX + dx);
        const nextY = snap(interaction.origY + dy);
        onUpdateObject(interaction.objectId, { x: nextX, y: nextY });
      } else {
        const minSize = 28;
        let x = interaction.origX;
        let y = interaction.origY;
        let w = interaction.origW;
        let h = interaction.origH;

        if (interaction.handle === "se") {
          w = Math.max(minSize, snap(interaction.origW + dx));
          h = Math.max(minSize, snap(interaction.origH + dy));
        } else if (interaction.handle === "sw") {
          const proposedW = Math.max(minSize, snap(interaction.origW - dx));
          x = interaction.origX + (interaction.origW - proposedW);
          w = proposedW;
          h = Math.max(minSize, snap(interaction.origH + dy));
        } else if (interaction.handle === "ne") {
          const proposedH = Math.max(minSize, snap(interaction.origH - dy));
          y = interaction.origY + (interaction.origH - proposedH);
          w = Math.max(minSize, snap(interaction.origW + dx));
          h = proposedH;
        } else if (interaction.handle === "nw") {
          const proposedW = Math.max(minSize, snap(interaction.origW - dx));
          const proposedH = Math.max(minSize, snap(interaction.origH - dy));
          x = interaction.origX + (interaction.origW - proposedW);
          y = interaction.origY + (interaction.origH - proposedH);
          w = proposedW;
          h = proposedH;
        }

        onUpdateObject(interaction.objectId, { x, y, width: w, height: h });
      }
    };

    const handlePointerUp = () => {
      setInteraction(null);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [interaction, zoom, snapToGrid, onUpdateObject]);

  const startMove = (e: React.PointerEvent, obj: DesignObject) => {
    e.stopPropagation();
    onSelectObject(obj.id);
    if (obj.locked || editingTextId === obj.id) return;
    setInteraction({
      mode: "move",
      objectId: obj.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: obj.x,
      origY: obj.y,
    });
  };

  const startResize = (
    e: React.PointerEvent,
    obj: DesignObject,
    handle: "nw" | "ne" | "sw" | "se"
  ) => {
    e.stopPropagation();
    if (obj.locked) return;
    setInteraction({
      mode: "resize",
      objectId: obj.id,
      handle,
      startX: e.clientX,
      startY: e.clientY,
      origX: obj.x,
      origY: obj.y,
      origW: obj.width,
      origH: obj.height,
    });
  };

  const scaledW = Math.round(pageWidth * zoom);
  const scaledH = Math.round(pageHeight * zoom);
  const visibleObjects = page.objects.filter((o) => !o.hidden);

  return (
    <section
      aria-label={`Panggung Editor — ${page.title}`}
      onClick={() => {
        onSelectObject(null);
        setEditingTextId(null);
      }}
      className="flex-1 min-w-0 h-full overflow-auto bg-muted/40 relative flex items-center justify-center p-6 sm:p-10"
      style={{
        backgroundImage:
          "radial-gradient(circle, color-mix(in oklab, var(--color-foreground) 12%, transparent) 1px, transparent 1px)",
        backgroundSize: "20px 20px",
      }}
    >
      {/* Scaled Artboard Wrapper */}
      <div
        className="relative shrink-0"
        style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
      >
        {/* Fixed-Size Artboard Page */}
        <div
          ref={stageRef}
          onClick={(e) => {
            e.stopPropagation();
            onSelectObject(null);
            setEditingTextId(null);
          }}
          className="origin-top-left relative rounded-sm shadow-lg ring-1 ring-border overflow-hidden select-none"
          style={{
            width: `${pageWidth}px`,
            height: `${pageHeight}px`,
            transform: `scale(${zoom})`,
            backgroundColor: page.background,
          }}
        >
          {/* Blank Page Onboarding (T15: "Mulai dari satu halaman kosong dan aksi tambah objek") */}
          {visibleObjects.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center p-8 text-center">
              <div
                className="max-w-md rounded-xl border border-dashed border-slate-300 bg-white/85 backdrop-blur-xs p-6 space-y-3.5 text-slate-800 shadow-xs"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="space-y-1">
                  <h2 className="text-sm font-semibold text-slate-900">
                    {page.title} masih kosong
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Tambahkan teks, bentuk, atau kartu visual ke bidang kerja berukuran tetap ({pageWidth} × {pageHeight} px), lalu atur posisi, lapisan, dan propertinya.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onAddObject("text")}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Type className="size-3.5" />
                    Tambah Teks
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddObject("rect")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <Square className="size-3.5" />
                    Tambah Bentuk
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddObject("card")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <LayoutTemplate className="size-3.5" />
                    Tambah Kartu
                  </button>
                </div>

                {dataMode === "local" && (
                  <div className="pt-1 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={onSwitchToSimulation}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:underline cursor-pointer"
                    >
                      <Eye className="size-3.5" />
                      Atau buka Pratinjau Simulasi (3 halaman contoh)
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Render Page Objects in Layer Order */}
          {visibleObjects.map((obj) => {
            const isSelected = obj.id === selectedObjectId;
            const isEditing = obj.id === editingTextId;
            const hasText =
              obj.type === "text" ||
              obj.type === "badge" ||
              obj.type === "card";

            return (
              <div
                key={obj.id}
                role="button"
                tabIndex={0}
                aria-label={`${obj.name} (${obj.type})`}
                aria-pressed={isSelected}
                onPointerDown={(e) => startMove(e, obj)}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectObject(obj.id);
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  if (hasText && !obj.locked) {
                    setEditingTextId(obj.id);
                  }
                }}
                style={{
                  position: "absolute",
                  left: `${obj.x}px`,
                  top: `${obj.y}px`,
                  width: `${obj.width}px`,
                  height: `${obj.height}px`,
                  transform: obj.rotation
                    ? `rotate(${obj.rotation}deg)`
                    : undefined,
                  opacity: (obj.opacity ?? 100) / 100,
                  cursor: obj.locked
                    ? "default"
                    : isEditing
                    ? "text"
                    : "move",
                }}
                className="group focus:outline-none"
              >
                {/* Visual Object Surface */}
                <div
                  className="w-full h-full overflow-hidden"
                  style={{
                    backgroundColor:
                      obj.fill === "transparent" ? undefined : obj.fill,
                    border:
                      obj.strokeWidth > 0 && obj.stroke !== "transparent"
                        ? `${obj.strokeWidth}px solid ${obj.stroke}`
                        : undefined,
                    borderRadius:
                      obj.type === "circle"
                        ? "9999px"
                        : `${obj.borderRadius}px`,
                    color: obj.textColor || "#0f172a",
                    fontSize: `${obj.fontSize ?? 16}px`,
                    fontWeight:
                      obj.fontWeight === "bold"
                        ? 700
                        : obj.fontWeight === "semibold"
                        ? 600
                        : 400,
                    textAlign: obj.textAlign || "left",
                    padding:
                      obj.type === "text"
                        ? "4px"
                        : obj.type === "badge"
                        ? "0 12px"
                        : "16px",
                    display: obj.type === "badge" ? "flex" : "block",
                    alignItems: obj.type === "badge" ? "center" : undefined,
                    justifyContent:
                      obj.type === "badge"
                        ? obj.textAlign === "right"
                          ? "flex-end"
                          : obj.textAlign === "left"
                          ? "flex-start"
                          : "center"
                        : undefined,
                    whiteSpace: "pre-wrap",
                    lineHeight: 1.3,
                  }}
                >
                  {isEditing ? (
                    <textarea
                      autoFocus
                      value={obj.text ?? ""}
                      onChange={(e) =>
                        onUpdateObject(obj.id, { text: e.target.value })
                      }
                      onBlur={() => setEditingTextId(null)}
                      onPointerDown={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === "Escape") setEditingTextId(null);
                      }}
                      className="w-full h-full bg-transparent outline-none resize-none"
                      style={{
                        color: "inherit",
                        fontSize: "inherit",
                        fontWeight: "inherit",
                        textAlign: obj.textAlign || "left",
                        lineHeight: "inherit",
                      }}
                    />
                  ) : (
                    obj.text
                  )}
                </div>

                {/* Selection Bounding Box & Handles (T15: "tampilkan batas seleksi") */}
                {isSelected && (
                  <>
                    <div
                      className={`pointer-events-none absolute -inset-px border-2 ${
                        obj.locked ? "border-amber-500 border-dashed" : "border-blue-600"
                      }`}
                    />

                    {/* Floating Quick Object Controls */}
                    <div
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute -top-9 left-0 z-30 flex items-center gap-0.5 rounded-lg border border-border bg-card px-1 py-0.5 shadow-md text-foreground"
                    >
                      {obj.locked && (
                        <span className="px-1 text-[10px] font-medium text-amber-600 inline-flex items-center gap-0.5">
                          <Lock className="size-2.5" />
                          Terkunci
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onMoveObjectLayer(obj.id, "up")}
                        title="Naikkan Lapisan"
                        aria-label="Naikkan lapisan"
                        className="size-6 rounded flex items-center justify-center hover:bg-muted cursor-pointer"
                      >
                        <ArrowUp className="size-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveObjectLayer(obj.id, "down")}
                        title="Turunkan Lapisan"
                        aria-label="Turunkan lapisan"
                        className="size-6 rounded flex items-center justify-center hover:bg-muted cursor-pointer"
                      >
                        <ArrowDown className="size-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateObject(obj.id)}
                        title="Duplikat Objek"
                        aria-label="Duplikat objek"
                        className="size-6 rounded flex items-center justify-center hover:bg-muted cursor-pointer"
                      >
                        <Copy className="size-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteObject(obj.id)}
                        title="Hapus Objek"
                        aria-label="Hapus objek"
                        className="size-6 rounded flex items-center justify-center text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>

                    {/* 4 Corner Resize Handles */}
                    {!obj.locked && (
                      <>
                        <div
                          onPointerDown={(e) => startResize(e, obj, "nw")}
                          className="absolute -top-1.5 -left-1.5 size-3 rounded-xs bg-white border-2 border-blue-600 cursor-nwse-resize"
                        />
                        <div
                          onPointerDown={(e) => startResize(e, obj, "ne")}
                          className="absolute -top-1.5 -right-1.5 size-3 rounded-xs bg-white border-2 border-blue-600 cursor-nesw-resize"
                        />
                        <div
                          onPointerDown={(e) => startResize(e, obj, "sw")}
                          className="absolute -bottom-1.5 -left-1.5 size-3 rounded-xs bg-white border-2 border-blue-600 cursor-nesw-resize"
                        />
                        <div
                          onPointerDown={(e) => startResize(e, obj, "se")}
                          className="absolute -bottom-1.5 -right-1.5 size-3 rounded-xs bg-white border-2 border-blue-600 cursor-nwse-resize"
                        />
                      </>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
