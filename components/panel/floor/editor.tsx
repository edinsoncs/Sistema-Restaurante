"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { Copy, Magnet, Maximize, Minus, Plus, Redo2, RotateCw, Trash2, Undo2 } from "lucide-react";
import { GRID, bounds, decorPresets, makeDecor, makeTable, nextTableLabel, tableColors, tablePresets, type TablePreset } from "@/lib/panel/floor";
import { fill, type Dict } from "@/lib/panel/i18n";
import { uid } from "@/lib/panel/ids";
import type { DecorKind, Floor, FloorItem, TableShape } from "@/lib/panel/types";
import { Card, Input, Portal, Segmented, Stepper, usePanel } from "@/components/panel/shared";
import { FloorCanvas, type CanvasHandle } from "@/components/panel/floor/canvas";
import { FloorItemView, PresetIcon } from "@/components/panel/floor/shapes";

type Point = { x: number; y: number };
type Gesture =
  | { kind: "move"; start: Point; origin: Record<string, FloorItem>; moved: boolean; grabbed: string; collapseTo: string | null }
  | { kind: "resize"; start: Point; origin: FloorItem }
  | { kind: "rotate"; origin: FloorItem }
  | { kind: "marquee"; start: Point; additive: boolean; base: string[] };

const tablePalette: TablePreset[] = ["sq2", "sq4", "rect6", "rect8", "round2", "round4", "round6", "stool"];
const decorPalette: DecorKind[] = ["bar", "wall", "kitchen", "door", "window", "plant", "oven"];
const ALIGN = 6;

export function FloorEditor({ areaId, history }: { areaId: string; history: { past: Floor[]; future: Floor[] } }) {
  const { data, update, t, notify } = usePanel();
  const canvas = useRef<CanvasHandle>(null);
  const gesture = useRef<Gesture | null>(null);
  const [selection, setSelection] = useState<string[]>([]);
  const [preview, setPreview] = useState<Record<string, Partial<FloorItem>>>({});
  const [marquee, setMarquee] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const [guides, setGuides] = useState<{ v: number[]; h: number[] }>({ v: [], h: [] });
  const [zoom, setZoom] = useState(1);
  const [snap, setSnap] = useState(true);
  const [, setVersion] = useState(0);
  const [ghost, setGhost] = useState<{ preset: TablePreset | DecorKind; table: boolean; x: number; y: number; start: Point } | null>(null);

  const area = data.floor.areas.find((entry) => entry.id === areaId) ?? data.floor.areas[0];
  const items = useMemo(() => data.floor.items.filter((item) => item.areaId === area?.id), [data.floor.items, area?.id]);
  const view = items.map((item) => (preview[item.id] ? { ...item, ...preview[item.id] } : item));
  const selected = view.filter((item) => selection.includes(item.id));
  const busyTables = useMemo(() => new Set(data.sessions.flatMap((session) => session.tableIds)), [data.sessions]);

  useEffect(() => setSelection([]), [areaId]);

  /* ---------- history ---------- */

  const commit = useCallback(
    (recipe: (floor: Floor) => Floor) => {
      const before = data.floor;
      const next = recipe(before);
      if (next === before) return;
      history.past.push(before);
      if (history.past.length > 100) history.past.shift();
      history.future.length = 0;
      update((draft) => ({ ...draft, floor: next }));
      setVersion((value) => value + 1);
    },
    [data.floor, history, update]
  );

  const patchItems = useCallback(
    (changes: Record<string, Partial<FloorItem>>) => {
      if (!Object.keys(changes).length) return;
      commit((floor) => ({ ...floor, items: floor.items.map((item) => (changes[item.id] ? { ...item, ...changes[item.id] } : item)) }));
    },
    [commit]
  );

  const undo = useCallback(() => {
    const previous = history.past.pop();
    if (!previous) return;
    history.future.push(data.floor);
    update((draft) => ({ ...draft, floor: previous }));
    setVersion((value) => value + 1);
  }, [data.floor, history, update]);

  const redo = useCallback(() => {
    const next = history.future.pop();
    if (!next) return;
    history.past.push(data.floor);
    update((draft) => ({ ...draft, floor: next }));
    setVersion((value) => value + 1);
  }, [data.floor, history, update]);

  /* ---------- actions ---------- */

  const removeSelected = useCallback(() => {
    if (!selection.length) return;
    const blocked = selection.filter((id) => busyTables.has(id));
    if (blocked.length) notify(t.floor.cannotDeleteBusy);
    const remove = new Set(selection.filter((id) => !busyTables.has(id)));
    commit((floor) => ({ ...floor, items: floor.items.filter((item) => !remove.has(item.id)) }));
    setSelection([]);
  }, [selection, busyTables, commit, notify, t.floor.cannotDeleteBusy]);

  const duplicateSelected = useCallback(() => {
    if (!selection.length) return;
    const copies: FloorItem[] = [];
    const all = [...data.floor.items];
    selection.forEach((id) => {
      const item = all.find((entry) => entry.id === id);
      if (!item) return;
      const label = item.kind === "table" ? nextTableLabel([...all, ...copies], /^[A-Za-z]+/.exec(item.label)?.[0] ?? "") : item.label;
      copies.push({ ...item, id: uid(), label, x: Math.min(item.x + 30, area.width - item.w), y: Math.min(item.y + 30, area.height - item.h) });
    });
    commit((floor) => ({ ...floor, items: [...floor.items, ...copies] }));
    setSelection(copies.map((item) => item.id));
  }, [selection, data.floor.items, area, commit]);

  const rotateSelected = useCallback(
    (delta: number) => {
      const changes: Record<string, Partial<FloorItem>> = {};
      selected.forEach((item) => (changes[item.id] = { rotation: (((item.rotation + delta) % 360) + 360) % 360 }));
      patchItems(changes);
    },
    [selected, patchItems]
  );

  const nudge = useCallback(
    (dx: number, dy: number) => {
      const changes: Record<string, Partial<FloorItem>> = {};
      selected.forEach((item) => {
        changes[item.id] = { x: Math.max(0, Math.min(area.width - item.w, item.x + dx)), y: Math.max(0, Math.min(area.height - item.h, item.y + dy)) };
      });
      patchItems(changes);
    },
    [selected, patchItems, area]
  );

  /** Finds a free spot (chairs included) to drop a new item. */
  function freeSpot(w: number, h: number): Point {
    const margin = 36;
    for (let y = 100; y + h < area.height - 20; y += 20) {
      for (let x = 60; x + w < area.width - 40; x += 20) {
        const clash = items.some((item) => {
          const box = bounds(item);
          return x < box.right + margin && x + w > box.left - margin && y < box.bottom + margin && y + h > box.top - margin;
        });
        if (!clash) return { x, y };
      }
    }
    return { x: area.width / 2 - w / 2, y: area.height / 2 - h / 2 };
  }

  function add(preset: TablePreset | DecorKind, table: boolean, at?: Point) {
    const size = table ? tablePresets[preset as TablePreset] : decorPresets[preset as DecorKind];
    const spot = at ? { x: at.x - size.w / 2, y: at.y - size.h / 2 } : freeSpot(size.w, size.h);
    const x = Math.max(0, Math.min(area.width - size.w, snap ? Math.round(spot.x / GRID) * GRID : spot.x));
    const y = Math.max(0, Math.min(area.height - size.h, snap ? Math.round(spot.y / GRID) * GRID : spot.y));
    const item = table
      ? makeTable(area.id, preset as TablePreset, nextTableLabel(data.floor.items, preset === "stool" ? "B" : ""), x, y)
      : makeDecor(area.id, preset as DecorKind, preset === "plant" || preset === "wall" || preset === "window" ? "" : t.decor[preset as DecorKind], x, y);
    commit((floor) => ({ ...floor, items: [...floor.items, item] }));
    setSelection([item.id]);
  }

  /* ---------- keyboard ---------- */

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) return;
      if (document.querySelector("[role=dialog]")) return;
      const meta = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();
      if (meta && key === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      } else if (meta && key === "y") {
        event.preventDefault();
        redo();
      } else if (meta && key === "d") {
        event.preventDefault();
        duplicateSelected();
      } else if (meta && key === "a") {
        event.preventDefault();
        setSelection(items.map((item) => item.id));
      } else if (key === "delete" || key === "backspace") {
        if (selection.length) {
          event.preventDefault();
          removeSelected();
        }
      } else if (key === "escape") {
        setSelection([]);
      } else if (key.startsWith("arrow") && selection.length) {
        event.preventDefault();
        const step = event.shiftKey ? 10 : 1;
        nudge(key === "arrowleft" ? -step : key === "arrowright" ? step : 0, key === "arrowup" ? -step : key === "arrowdown" ? step : 0);
      } else if (key === "r" && selection.length && !meta) {
        rotateSelected(event.shiftKey ? -45 : 45);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, duplicateSelected, removeSelected, nudge, rotateSelected, items, selection]);

  /* ---------- pointer gestures ---------- */

  function pointer(event: React.PointerEvent) {
    return canvas.current?.toFloor(event.clientX, event.clientY) ?? { x: 0, y: 0 };
  }

  function onItemDown(event: React.PointerEvent<HTMLDivElement>, item: FloorItem) {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    let next = selection;
    let collapseTo: string | null = null;
    if (event.shiftKey || event.metaKey || event.ctrlKey) {
      next = selection.includes(item.id) ? selection.filter((id) => id !== item.id) : [...selection, item.id];
    } else if (!selection.includes(item.id)) {
      next = [item.id];
    } else if (selection.length > 1) {
      collapseTo = item.id;
    }
    setSelection(next);
    const origin: Record<string, FloorItem> = {};
    items.forEach((entry) => next.includes(entry.id) && (origin[entry.id] = entry));
    gesture.current = { kind: "move", start: pointer(event), origin, moved: false, grabbed: item.id, collapseTo };
  }

  function onHandleDown(event: React.PointerEvent<HTMLElement>, item: FloorItem, kind: "resize" | "rotate") {
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = kind === "resize" ? { kind, start: pointer(event), origin: item } : { kind, origin: item };
  }

  function onCanvasDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || event.target !== event.currentTarget) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const start = pointer(event);
    const additive = event.shiftKey || event.metaKey || event.ctrlKey;
    gesture.current = { kind: "marquee", start, additive, base: additive ? selection : [] };
    if (!additive) setSelection([]);
  }

  function onMove(event: React.PointerEvent<HTMLDivElement>) {
    const current = gesture.current;
    if (!current) return;
    const p = pointer(event);
    if (current.kind === "move") {
      let dx = p.x - current.start.x;
      let dy = p.y - current.start.y;
      if (!current.moved && Math.hypot(dx, dy) < 3) return;
      current.moved = true;
      const grabbed = current.origin[current.grabbed];
      if (snap && grabbed) {
        dx = Math.round((grabbed.x + dx) / GRID) * GRID - grabbed.x;
        dy = Math.round((grabbed.y + dy) / GRID) * GRID - grabbed.y;
      }
      const moving = Object.values(current.origin).map(bounds);
      const group = {
        left: Math.min(...moving.map((box) => box.left)),
        right: Math.max(...moving.map((box) => box.right)),
        top: Math.min(...moving.map((box) => box.top)),
        bottom: Math.max(...moving.map((box) => box.bottom))
      };
      // Alignment guides against the other items (edges and centers).
      const v: number[] = [];
      const h: number[] = [];
      if (!event.altKey) {
        const others = items.filter((item) => !current.origin[item.id]).map(bounds);
        const xs = [group.left + dx, (group.left + group.right) / 2 + dx, group.right + dx];
        const ys = [group.top + dy, (group.top + group.bottom) / 2 + dy, group.bottom + dy];
        let bestX: { diff: number; at: number } | null = null;
        let bestY: { diff: number; at: number } | null = null;
        others.forEach((box) => {
          [box.left, box.cx, box.right].forEach((ox) =>
            xs.forEach((gx) => {
              const diff = ox - gx;
              if (Math.abs(diff) <= ALIGN && (!bestX || Math.abs(diff) < Math.abs(bestX.diff))) bestX = { diff, at: ox };
            })
          );
          [box.top, box.cy, box.bottom].forEach((oy) =>
            ys.forEach((gy) => {
              const diff = oy - gy;
              if (Math.abs(diff) <= ALIGN && (!bestY || Math.abs(diff) < Math.abs(bestY.diff))) bestY = { diff, at: oy };
            })
          );
        });
        const foundX = bestX as { diff: number; at: number } | null;
        const foundY = bestY as { diff: number; at: number } | null;
        if (foundX) {
          dx += foundX.diff;
          v.push(foundX.at);
        }
        if (foundY) {
          dy += foundY.diff;
          h.push(foundY.at);
        }
      }
      dx = Math.max(-group.left, Math.min(area.width - group.right, dx));
      dy = Math.max(-group.top, Math.min(area.height - group.bottom, dy));
      const next: Record<string, Partial<FloorItem>> = {};
      Object.values(current.origin).forEach((item) => (next[item.id] = { x: Math.round(item.x + dx), y: Math.round(item.y + dy) }));
      setPreview(next);
      setGuides({ v, h });
    } else if (current.kind === "resize") {
      const { origin } = current;
      const rad = (-origin.rotation * Math.PI) / 180;
      const rx = p.x - current.start.x;
      const ry = p.y - current.start.y;
      const lx = rx * Math.cos(rad) - ry * Math.sin(rad);
      const ly = rx * Math.sin(rad) + ry * Math.cos(rad);
      const min = origin.kind === "table" ? 30 : 8;
      let w = Math.max(min, origin.w + lx);
      let h = Math.max(min, origin.h + ly);
      if (snap) {
        w = Math.max(min, Math.round(w / GRID) * GRID);
        h = Math.max(min, Math.round(h / GRID) * GRID);
      }
      w = Math.min(w, area.width - origin.x);
      h = Math.min(h, area.height - origin.y);
      // Circles stay circles.
      if ((origin.kind === "table" && origin.shape === "round") || origin.decor === "plant") w = h = Math.min(Math.max(w, h), area.width - origin.x, area.height - origin.y);
      setPreview({ [origin.id]: { w: Math.round(w), h: Math.round(h) } });
    } else if (current.kind === "rotate") {
      const { origin } = current;
      const cx = origin.x + origin.w / 2;
      const cy = origin.y + origin.h / 2;
      let angle = (Math.atan2(p.y - cy, p.x - cx) * 180) / Math.PI + 90;
      if (!event.shiftKey) angle = Math.round(angle / 15) * 15;
      setPreview({ [origin.id]: { rotation: ((Math.round(angle) % 360) + 360) % 360 } });
    } else if (current.kind === "marquee") {
      const box = { x1: Math.min(current.start.x, p.x), y1: Math.min(current.start.y, p.y), x2: Math.max(current.start.x, p.x), y2: Math.max(current.start.y, p.y) };
      setMarquee(box);
      const hits = items
        .filter((item) => {
          const b = bounds(item);
          return b.left < box.x2 && b.right > box.x1 && b.top < box.y2 && b.bottom > box.y1;
        })
        .map((item) => item.id);
      setSelection(Array.from(new Set([...current.base, ...hits])));
    }
  }

  function onUp() {
    const current = gesture.current;
    gesture.current = null;
    if (!current) return;
    if (current.kind === "move") {
      if (current.moved) patchItems(preview);
      else if (current.collapseTo) setSelection([current.collapseTo]);
    } else if (current.kind === "resize" || current.kind === "rotate") {
      patchItems(preview);
    }
    setPreview({});
    setGuides({ v: [], h: [] });
    setMarquee(null);
  }

  /* ---------- palette drag & drop ---------- */

  const ghostRef = useRef(ghost);
  ghostRef.current = ghost;
  const addRef = useRef(add);
  addRef.current = add;
  const dragging = ghost !== null;

  useEffect(() => {
    if (!dragging) return;
    function move(event: PointerEvent) {
      setGhost((current) => (current ? { ...current, x: event.clientX, y: event.clientY } : current));
    }
    function up(event: PointerEvent) {
      const current = ghostRef.current;
      setGhost(null);
      if (!current) return;
      const rect = canvas.current?.inner?.getBoundingClientRect();
      const moved = Math.hypot(event.clientX - current.start.x, event.clientY - current.start.y) > 6;
      if (moved && rect && event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom) {
        addRef.current(current.preset, current.table, canvas.current!.toFloor(event.clientX, event.clientY));
      } else if (!moved) {
        addRef.current(current.preset, current.table);
      }
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [dragging]);

  function startPalette(event: React.PointerEvent, preset: TablePreset | DecorKind, table: boolean) {
    if (event.button !== 0) return;
    event.preventDefault();
    setGhost({ preset, table, x: event.clientX, y: event.clientY, start: { x: event.clientX, y: event.clientY } });
  }

  if (!area) return null;
  const single = selected.length === 1 ? selected[0] : null;
  const scale = canvas.current?.scale ?? 1;

  return (
    <div className="grid gap-5 lg:grid-cols-[272px_minmax(0,1fr)]">
      {/* Palette + inspector */}
      <div className="space-y-5">
        <Card className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-400">{t.floor.tables}</p>
          <div className="mt-2.5 grid grid-cols-4 gap-1.5 lg:grid-cols-2">
            {tablePalette.map((preset) => {
              const spec = tablePresets[preset];
              const name = presetName(preset, t);
              return (
                <button
                  key={preset}
                  type="button"
                  data-preset={preset}
                  onPointerDown={(event) => startPalette(event, preset, true)}
                  className="flex touch-none flex-col items-center gap-1 rounded-xl border border-stone-200 bg-white px-1.5 py-2 text-center transition hover:border-ink/40 hover:shadow-sm active:scale-[0.97]"
                >
                  <PresetIcon shape={spec.shape} seats={spec.seats} w={spec.w} h={spec.h} />
                  <span className="text-[11px] font-semibold leading-tight text-stone-600">{name}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-400">{t.floor.decorTitle}</p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {decorPalette.map((decor) => (
              <button
                key={decor}
                type="button"
                data-decor={decor}
                onPointerDown={(event) => startPalette(event, decor, false)}
                className="touch-none rounded-full border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-stone-600 transition hover:border-ink/40 hover:text-ink"
              >
                {t.decor[decor]}
              </button>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-400">{t.floor.inspector}</p>
          {single ? (
            <Inspector key={single.id} item={single} onChange={(patch) => patchItems({ [single.id]: patch })} />
          ) : selected.length > 1 ? (
            <p className="mt-2 text-sm font-semibold">{fill(t.floor.selectedN, { n: selected.length })}</p>
          ) : (
            <p className="mt-2 text-[13px] leading-relaxed text-stone-500">{t.floor.nothingSelected}</p>
          )}
          {selected.length ? (
            <div className="mt-4 grid grid-cols-3 gap-1.5">
              <ToolButton onClick={duplicateSelected} title={t.floor.duplicate}>
                <Copy />
              </ToolButton>
              <ToolButton onClick={() => rotateSelected(45)} title={t.floor.rotate}>
                <RotateCw />
              </ToolButton>
              <ToolButton onClick={removeSelected} title={t.floor.delete} danger>
                <Trash2 />
              </ToolButton>
            </div>
          ) : null}
        </Card>
      </div>

      {/* Canvas */}
      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-white p-1 ring-1 ring-stone-200">
            <IconButton title={`${t.floor.undo} (Ctrl+Z)`} onClick={undo} disabled={!history.past.length}>
              <Undo2 />
            </IconButton>
            <IconButton title={`${t.floor.redo} (Ctrl+Shift+Z)`} onClick={redo} disabled={!history.future.length}>
              <Redo2 />
            </IconButton>
          </div>
          <button
            type="button"
            onClick={() => setSnap((value) => !value)}
            aria-pressed={snap}
            className={clsx(
              "inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold ring-1 transition",
              snap ? "bg-ink text-white ring-ink" : "bg-white text-stone-600 ring-stone-200 hover:text-ink"
            )}
          >
            <Magnet className="h-3.5 w-3.5" />
            {t.floor.snap}
          </button>
          <div className="inline-flex items-center rounded-xl bg-white p-1 ring-1 ring-stone-200">
            <IconButton title={t.floor.zoomOut} onClick={() => setZoom((value) => Math.max(0.5, +(value - 0.1).toFixed(2)))}>
              <Minus />
            </IconButton>
            <span className="w-12 text-center text-xs font-semibold tabular-nums">{Math.round(zoom * 100)}%</span>
            <IconButton title={t.floor.zoomIn} onClick={() => setZoom((value) => Math.min(2, +(value + 0.1).toFixed(2)))}>
              <Plus />
            </IconButton>
            <IconButton title={t.floor.fit} onClick={() => setZoom(1)}>
              <Maximize />
            </IconButton>
          </div>
          <p className="ml-auto hidden text-xs text-stone-500 xl:block">{t.floor.editHint}</p>
        </div>

        <FloorCanvas
          ref={canvas}
          area={area}
          zoom={zoom}
          onPointerDown={onCanvasDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          className="max-h-[calc(100vh-250px)] min-h-[320px]"
          overlay={
            <>
              {guides.v.map((x) => (
                <span key={`v${x}`} className="pointer-events-none absolute top-0 z-30 h-full w-px bg-saffron-deep/80" style={{ left: x }} />
              ))}
              {guides.h.map((y) => (
                <span key={`h${y}`} className="pointer-events-none absolute left-0 z-30 h-px w-full bg-saffron-deep/80" style={{ top: y }} />
              ))}
              {marquee ? (
                <span
                  className="pointer-events-none absolute z-30 rounded-md border-2 border-dashed border-saffron-deep bg-saffron/10"
                  style={{ left: marquee.x1, top: marquee.y1, width: marquee.x2 - marquee.x1, height: marquee.y2 - marquee.y1 }}
                />
              ) : null}
              {!items.length ? (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <p className="font-display text-3xl text-stone-400">{t.floor.emptyArea}</p>
                  <p className="mt-2 text-base text-stone-400">{t.floor.emptyAreaHint}</p>
                </div>
              ) : null}
            </>
          }
        >
          {view.map((item) => {
            const isSelected = selection.includes(item.id);
            const handle = Math.max(14, 14 / Math.max(scale, 0.5));
            return (
              <FloorItemView key={item.id} item={item} mode="edit" selected={isSelected} onPointerDown={(event) => onItemDown(event, item)}>
                {isSelected && single?.id === item.id ? (
                  <>
                    <span className="pointer-events-none absolute -inset-1 rounded-md border border-dashed border-saffron-deep/70" />
                    <span className="pointer-events-none absolute left-1/2 w-px -translate-x-1/2 bg-saffron-deep/70" style={{ top: -30, height: 26 }} />
                    <span
                      data-handle="rotate"
                      onPointerDown={(event) => onHandleDown(event, item, "rotate")}
                      className="absolute left-1/2 -translate-x-1/2 cursor-grab rounded-full border-2 border-saffron-deep bg-white shadow"
                      style={{ top: -30 - handle / 2, width: handle, height: handle }}
                    />
                    <span
                      data-handle="resize"
                      onPointerDown={(event) => onHandleDown(event, item, "resize")}
                      className="absolute cursor-nwse-resize rounded-[4px] border-2 border-saffron-deep bg-white shadow"
                      style={{ right: -handle / 2, bottom: -handle / 2, width: handle, height: handle }}
                    />
                  </>
                ) : null}
              </FloorItemView>
            );
          })}
        </FloorCanvas>
        <p className="text-xs text-stone-500 xl:hidden">{t.floor.editHint}</p>
      </div>

      {ghost ? (
        <Portal>
          <div className="pointer-events-none fixed z-[80] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-ink px-3 py-2 text-xs font-semibold text-white shadow-2xl" style={{ left: ghost.x, top: ghost.y }}>
            {ghost.table ? presetName(ghost.preset as TablePreset, t) : t.decor[ghost.preset as DecorKind]}
          </div>
        </Portal>
      ) : null}
    </div>
  );
}

function presetName(preset: TablePreset, t: Dict) {
  const spec = tablePresets[preset];
  if (preset === "stool") return t.floor.stool;
  return fill(spec.shape === "round" ? t.floor.roundN : spec.shape === "rect" ? t.floor.rectN : t.floor.squareN, { n: spec.seats });
}

function Inspector({ item, onChange }: { item: FloorItem; onChange: (patch: Partial<FloorItem>) => void }) {
  const { t } = usePanel();
  const numeric = (key: "w" | "h" | "rotation") => (event: React.FocusEvent<HTMLInputElement> | React.KeyboardEvent<HTMLInputElement>) => {
    const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isFinite(value)) return;
    if (key === "rotation") onChange({ rotation: ((Math.round(value) % 360) + 360) % 360 });
    else onChange(item.shape === "round" && item.kind === "table" ? { w: Math.max(20, value), h: Math.max(20, value) } : { [key]: Math.max(8, Math.round(value)) });
  };
  const enter = (handler: ReturnType<typeof numeric>) => (event: React.KeyboardEvent<HTMLInputElement>) => event.key === "Enter" && handler(event);

  function setShape(shape: TableShape) {
    if (shape === item.shape) return;
    if (shape === "round") {
      const size = Math.max(item.w, item.h);
      onChange({ shape, w: size, h: size });
    } else if (shape === "square") {
      const size = Math.max(item.w, item.h);
      onChange({ shape, w: size, h: size });
    } else onChange({ shape, w: Math.max(item.w, item.h) * 1.8 > 260 ? 260 : Math.round(Math.max(item.w, item.h) * 1.8), h: Math.min(item.w, item.h) });
  }

  return (
    <div className="mt-3 space-y-3">
      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-stone-500">{t.floor.label}</span>
        <Input defaultValue={item.label} onBlur={(event) => event.target.value !== item.label && onChange({ label: event.target.value.trim() })} onKeyDown={(event) => event.key === "Enter" && (event.target as HTMLInputElement).blur()} />
      </label>
      {item.kind === "table" ? (
        <>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-stone-500">{t.floor.seats}</span>
            <Stepper size="sm" value={item.seats} min={1} max={20} onChange={(seats) => onChange({ seats })} label={t.floor.seats} />
          </div>
          <div>
            <span className="mb-1 block text-xs font-semibold text-stone-500">{t.floor.shape}</span>
            <Segmented
              size="sm"
              value={item.shape}
              onChange={setShape}
              options={[
                { value: "square" as const, label: t.floor.square },
                { value: "rect" as const, label: t.floor.rect },
                { value: "round" as const, label: t.floor.round }
              ]}
            />
          </div>
        </>
      ) : null}
      <div className="grid grid-cols-3 gap-2">
        {(["w", "h", "rotation"] as const).map((key) => (
          <label key={key} className="block">
            <span className="mb-1 block text-[11px] font-semibold text-stone-500">{key === "w" ? t.floor.width : key === "h" ? t.floor.height : t.floor.rotation}</span>
            <input
              type="number"
              defaultValue={Math.round(item[key])}
              key={`${key}-${item[key]}`}
              onBlur={numeric(key)}
              onKeyDown={enter(numeric(key))}
              className="h-9 w-full rounded-lg border border-stone-200 bg-white px-2 text-sm tabular-nums outline-none focus:border-ink"
            />
          </label>
        ))}
      </div>
      {item.kind === "table" || item.decor === "bar" || item.decor === "wall" ? (
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-stone-500">{t.floor.color}</span>
          <div className="flex flex-wrap gap-1.5">
            {(item.kind === "table" ? tableColors : ["#4a3220", "#1f2937", "#57534e", "#7c2d12", "#14532d", "#1e3a8a"]).map((color) => (
              <button
                key={color}
                type="button"
                title={color}
                onClick={() => onChange({ color: color === "#ffffff" ? undefined : color })}
                className={clsx("h-7 w-7 rounded-full border-2 transition", (item.color ?? "#ffffff") === color ? "border-ink scale-110" : "border-stone-200 hover:border-stone-400")}
                style={{ background: color }}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function IconButton({ children, title, onClick, disabled }: { children: React.ReactNode; title: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-600 transition hover:bg-stone-100 hover:text-ink disabled:opacity-30 [&_svg]:h-4 [&_svg]:w-4"
    >
      {children}
    </button>
  );
}

function ToolButton({ children, title, onClick, danger }: { children: React.ReactNode; title: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        "flex flex-col items-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-semibold transition [&_svg]:h-4 [&_svg]:w-4",
        danger ? "border-rose-200 text-rose-600 hover:bg-rose-50" : "border-stone-200 text-stone-600 hover:border-stone-300 hover:text-ink"
      )}
    >
      {children}
      {title}
    </button>
  );
}
