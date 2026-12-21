"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowRightLeft, Link2 } from "lucide-react";
import { bounds } from "@/lib/panel/floor";
import { fill } from "@/lib/panel/i18n";
import { sessionForTable, sessionLabel, tableState } from "@/lib/panel/service";
import { minutesSince, usePanel } from "@/components/panel/shared";
import { FloorCanvas, type CanvasHandle } from "@/components/panel/floor/canvas";
import { FloorItemView, type TableLive } from "@/components/panel/floor/shapes";

type Drag = { tableId: string; sessionId: string; start: { x: number; y: number }; moved: boolean };

/** Live floor: tables colored by status, tap to seat / open the check, drag onto another table to transfer or merge. */
export function FloorService({
  areaId,
  zoom,
  onTableClick,
  onDrop
}: {
  areaId: string;
  zoom: number;
  onTableClick: (tableId: string) => void;
  onDrop: (sessionId: string, fromTableId: string, targetTableId: string) => void;
}) {
  const { data, t, money, now } = usePanel();
  const canvas = useRef<CanvasHandle>(null);
  const drag = useRef<Drag | null>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const [target, setTarget] = useState<string | null>(null);

  const area = data.floor.areas.find((entry) => entry.id === areaId) ?? data.floor.areas[0];
  const items = data.floor.items.filter((item) => item.areaId === area?.id);

  const live = useMemo(() => {
    const map: Record<string, TableLive> = {};
    items.forEach((item) => {
      if (item.kind !== "table") return;
      const status = tableState(data, item.id, now);
      const waiter = status.session?.waiterId ? data.staff.find((member) => member.id === status.session!.waiterId) : undefined;
      map[item.id] = {
        state: status.state,
        guests: status.session?.guests ?? 0,
        long: status.long,
        minutes: status.session ? minutesSince(status.session.openedAt, now) : 0,
        total: status.total ? money(status.total) : "",
        waiter: waiter?.name.slice(0, 1).toUpperCase(),
        merged: (status.session?.tableIds.length ?? 0) > 1
      };
    });
    return map;
  }, [items, data, now, money]);

  // Merged tables: a dashed link when they are next to each other, and a "1+5" chip under each one.
  const { links, chips } = useMemo(() => {
    const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];
    const tags: { x: number; y: number; label: string }[] = [];
    data.sessions.forEach((session) => {
      if (session.tableIds.length < 2) return;
      const tables = session.tableIds.map((id) => items.find((item) => item.id === id)).filter((item): item is NonNullable<typeof item> => Boolean(item));
      const label = sessionLabel(data, session);
      tables.forEach((table, index) => {
        const box = bounds(table);
        tags.push({ x: box.cx, y: box.bottom + 26, label });
        const previous = tables[index - 1];
        if (!previous) return;
        const a = bounds(previous);
        if (Math.hypot(a.cx - box.cx, a.cy - box.cy) < 300) lines.push({ x1: a.cx, y1: a.cy, x2: box.cx, y2: box.cy });
      });
    });
    return { links: lines, chips: tags };
  }, [data, items]);

  if (!area) return null;

  function hit(point: { x: number; y: number }, exclude: string[]) {
    const found = items.find((item) => {
      if (item.kind !== "table" || exclude.includes(item.id)) return false;
      const box = bounds(item);
      return point.x >= box.left - 10 && point.x <= box.right + 10 && point.y >= box.top - 10 && point.y <= box.bottom + 10;
    });
    return found?.id ?? null;
  }

  function onDown(event: React.PointerEvent<HTMLDivElement>, tableId: string) {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    const session = sessionForTable(data, tableId);
    drag.current = { tableId, sessionId: session?.id ?? "", start: canvas.current!.toFloor(event.clientX, event.clientY), moved: false };
  }

  function onMove(event: React.PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current || !current.sessionId) return;
    const point = canvas.current!.toFloor(event.clientX, event.clientY);
    if (!current.moved && Math.hypot(point.x - current.start.x, point.y - current.start.y) < 8) return;
    current.moved = true;
    setPointer(point);
    const session = data.sessions.find((entry) => entry.id === current.sessionId);
    setTarget(hit(point, session?.tableIds ?? [current.tableId]));
  }

  function onUp() {
    const current = drag.current;
    drag.current = null;
    if (current && !current.moved) onTableClick(current.tableId);
    else if (current && target) onDrop(current.sessionId, current.tableId, target);
    setPointer(null);
    setTarget(null);
  }

  const dragging = drag.current?.moved ? items.find((item) => item.id === drag.current?.tableId) : null;

  return (
    <FloorCanvas
      ref={canvas}
      area={area}
      zoom={zoom}
      grid={false}
      onPointerMove={onMove}
      onPointerUp={onUp}
      className="max-h-[calc(100vh-280px)] min-h-[300px]"
      overlay={
        <>
          <svg className="pointer-events-none absolute inset-0 z-[5]" width={area.width} height={area.height}>
            {links.map((line, index) => (
              <line key={index} {...line} stroke="#15120f" strokeOpacity={0.35} strokeWidth={4} strokeDasharray="2 10" strokeLinecap="round" />
            ))}
          </svg>
          {chips.map((chip, index) => (
            <span
              key={index}
              className="pointer-events-none absolute z-30 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold text-white shadow"
              style={{ left: chip.x, top: chip.y }}
            >
              <Link2 className="h-3 w-3 text-saffron" />
              {chip.label}
            </span>
          ))}
          {pointer && dragging ? (
            <div
              className="pointer-events-none absolute z-40 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-2xl bg-ink px-4 py-2.5 text-base font-semibold text-white shadow-2xl"
              style={{ left: pointer.x, top: pointer.y }}
            >
              <ArrowRightLeft className="h-4 w-4 text-saffron" />
              {fill(t.floor.tableN, { label: dragging.label })}
              {target ? ` → ${items.find((item) => item.id === target)?.label}` : ""}
            </div>
          ) : null}
          {!items.some((item) => item.kind === "table") ? (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <p className="font-display text-3xl text-stone-400">{t.floor.noTables}</p>
            </div>
          ) : null}
        </>
      }
    >
      {items.map((item) => (
        <FloorItemView
          key={item.id}
          item={item}
          mode="service"
          live={item.kind === "table" ? live[item.id] : null}
          highlight={target === item.id}
          dimmed={Boolean(dragging) && item.kind === "table" && item.id !== dragging?.id && item.id !== target}
          onPointerDown={item.kind === "table" ? (event) => onDown(event, item.id) : undefined}
        />
      ))}
    </FloorCanvas>
  );
}
