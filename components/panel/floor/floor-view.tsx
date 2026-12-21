"use client";

import { useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { Check, Hand, Maximize, Minus, Pencil, PencilRuler, Plus, Trash2, UtensilsCrossed } from "lucide-react";
import { AREA_HEIGHT, AREA_WIDTH } from "@/lib/panel/floor";
import { fill } from "@/lib/panel/i18n";
import { uid } from "@/lib/panel/ids";
import { sessionForTable, tableState, type TableState } from "@/lib/panel/service";
import type { Floor } from "@/lib/panel/types";
import { Button, Card, Modal, Segmented, usePanel } from "@/components/panel/shared";
import { FloorEditor } from "@/components/panel/floor/editor";
import { FloorService } from "@/components/panel/floor/service";
import { CheckDrawer } from "@/components/panel/floor/check";
import { DropDialog, SeatDialog } from "@/components/panel/floor/dialogs";
import { legendDot } from "@/components/panel/floor/shapes";

/** Tables module: live service floor + floor plan editor. */
export function FloorView() {
  const { data, update, t, now, notify } = usePanel();
  const [mode, setMode] = useState<"service" | "edit">("service");
  const [areaId, setAreaId] = useState(data.floor.areas[0]?.id ?? "");
  const [zoom, setZoom] = useState(1);
  const [seatId, setSeatId] = useState<string | null>(null);
  const [checkId, setCheckId] = useState<string | null>(null);
  const [drop, setDrop] = useState<{ sessionId: string; from: string; to: string } | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const history = useRef<{ past: Floor[]; future: Floor[] }>({ past: [], future: [] });

  const area = data.floor.areas.find((entry) => entry.id === areaId) ?? data.floor.areas[0];
  const tables = data.floor.items.filter((item) => item.kind === "table");

  const stats = useMemo(() => {
    const counts: Record<TableState, number> = { free: 0, seated: 0, ordered: 0, ready: 0, check: 0 };
    let long = 0;
    tables.forEach((table) => {
      const status = tableState(data, table.id, now);
      counts[status.state]++;
      if (status.long) long++;
    });
    const guests = data.sessions.reduce((sum, session) => sum + session.guests, 0);
    const toCharge = data.sessions.filter((session) => session.billAt).length;
    const seats = tables.reduce((sum, table) => sum + table.seats, 0);
    return { counts, long, guests, seats, toCharge, occupied: tables.length - counts.free };
  }, [tables, data, now]);

  function addArea() {
    const id = uid();
    const name = fill(t.floor.newArea, { n: data.floor.areas.length + 1 });
    update((draft) => ({ ...draft, floor: { ...draft.floor, areas: [...draft.floor.areas, { id, name, width: AREA_WIDTH, height: AREA_HEIGHT }] } }));
    setAreaId(id);
    setRenaming(id);
  }

  function renameArea(id: string, name: string) {
    setRenaming(null);
    if (!name.trim()) return;
    update((draft) => ({ ...draft, floor: { ...draft.floor, areas: draft.floor.areas.map((entry) => (entry.id === id ? { ...entry, name: name.trim() } : entry)) } }));
  }

  function deleteArea() {
    setConfirmDelete(false);
    if (!area) return;
    const busy = data.floor.items.some((item) => item.areaId === area.id && sessionForTable(data, item.id));
    if (busy) return notify(t.floor.cannotDeleteBusy);
    update((draft) => ({
      ...draft,
      floor: { areas: draft.floor.areas.filter((entry) => entry.id !== area.id), items: draft.floor.items.filter((item) => item.areaId !== area.id) }
    }));
    setAreaId(data.floor.areas.find((entry) => entry.id !== area.id)?.id ?? "");
  }

  function onTableClick(tableId: string) {
    const session = sessionForTable(data, tableId);
    if (session) setCheckId(session.id);
    else setSeatId(tableId);
  }

  const legend: { state: TableState; label: string }[] = [
    { state: "free", label: t.floor.legendFree },
    { state: "seated", label: t.floor.legendSeated },
    { state: "ordered", label: t.floor.legendOrdered },
    { state: "ready", label: t.floor.legendReady },
    { state: "check", label: t.floor.legendCheck }
  ];
  const occupancy = tables.length ? Math.round((stats.occupied / tables.length) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Mode + areas */}
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: "service" as const, label: <><UtensilsCrossed className="h-3.5 w-3.5" />{t.floor.service}</> },
            { value: "edit" as const, label: <><PencilRuler className="h-3.5 w-3.5" />{t.floor.edit}</> }
          ]}
        />
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-0.5" role="tablist">
          {data.floor.areas.map((entry) => {
            const own = tables.filter((table) => table.areaId === entry.id);
            const busy = own.filter((table) => sessionForTable(data, table.id)).length;
            const active = entry.id === area?.id;
            if (renaming === entry.id) {
              return (
                <form
                  key={entry.id}
                  onSubmit={(event) => {
                    event.preventDefault();
                    renameArea(entry.id, (event.currentTarget.elements.namedItem("name") as HTMLInputElement).value);
                  }}
                  className="flex shrink-0 items-center gap-1"
                >
                  <input
                    name="name"
                    autoFocus
                    defaultValue={entry.name}
                    aria-label={t.floor.areaName}
                    onBlur={(event) => renameArea(entry.id, event.target.value)}
                    className="h-9 w-36 rounded-full border border-ink bg-white px-3 text-[13px] font-semibold outline-none"
                  />
                  <button type="submit" className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-white">
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </form>
              );
            }
            return (
              <button
                key={entry.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setAreaId(entry.id)}
                onDoubleClick={() => mode === "edit" && setRenaming(entry.id)}
                className={clsx(
                  "inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold transition",
                  active ? "bg-ink text-white" : "bg-white text-stone-600 ring-1 ring-stone-200 hover:text-ink"
                )}
              >
                {entry.name}
                <span className={clsx("rounded-full px-1.5 text-[11px] tabular-nums", active ? "bg-white/15 text-white/80" : "bg-stone-100 text-stone-500")}>
                  {mode === "service" ? `${busy}/${own.length}` : own.length}
                </span>
              </button>
            );
          })}
          {mode === "edit" ? (
            <>
              {area ? (
                <>
                  <button type="button" title={t.floor.rename} onClick={() => setRenaming(area.id)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-stone-500 transition hover:bg-white hover:text-ink">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title={t.floor.deleteArea}
                    onClick={() => setConfirmDelete(true)}
                    disabled={data.floor.areas.length <= 1}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-stone-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </>
              ) : null}
              <button
                type="button"
                onClick={addArea}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-dashed border-stone-300 px-3 text-[13px] font-semibold text-stone-500 transition hover:border-ink hover:text-ink"
              >
                <Plus className="h-3.5 w-3.5" />
                {t.floor.addArea}
              </button>
            </>
          ) : null}
        </div>
      </div>

      {!area ? (
        <Card className="p-10 text-center">
          <p className="font-display text-2xl">{t.floor.noTables}</p>
          <Button className="mt-4" onClick={addArea}>
            <Plus className="h-4 w-4" />
            {t.floor.addArea}
          </Button>
        </Card>
      ) : mode === "edit" ? (
        <FloorEditor areaId={area.id} history={history.current} />
      ) : (
        <>
          {/* Live stats + legend */}
          <div className="grid gap-3 lg:grid-cols-[auto_1fr]">
            <div className="grid grid-cols-3 gap-2 sm:flex">
              <Stat label={t.floor.free} value={stats.counts.free} tone="text-ink" />
              <Stat label={t.floor.occupied} value={stats.occupied} tone="text-amber-700" sub={`${stats.guests} ${t.check.guests.toLowerCase()}`} />
              <Stat label={t.floor.toCharge} value={stats.toCharge} tone="text-violet-700" />
            </div>
            <Card className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <div className="flex min-w-[180px] flex-1 items-center gap-3">
                <span className="text-xs font-semibold text-stone-500">{t.floor.occupancy}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100">
                  <div className="h-full rounded-full bg-saffron transition-all duration-500" style={{ width: `${occupancy}%` }} />
                </div>
                <span className="text-sm font-bold tabular-nums">{occupancy}%</span>
              </div>
              <ul className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-medium text-stone-600">
                {legend.map((entry) => (
                  <li key={entry.state} className="inline-flex items-center gap-1.5">
                    <span className={clsx("h-3 w-3 rounded-[4px]", legendDot[entry.state])} />
                    {entry.label}
                    <span className="tabular-nums text-stone-400">{stats.counts[entry.state]}</span>
                  </li>
                ))}
                <li className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-[4px] outline outline-2 outline-rose-500" />
                  {t.floor.legendLong}
                  <span className="tabular-nums text-stone-400">{stats.long}</span>
                </li>
              </ul>
            </Card>
          </div>

          <div className="relative">
            <FloorService areaId={area.id} zoom={zoom} onTableClick={onTableClick} onDrop={(sessionId, from, to) => setDrop({ sessionId, from, to })} />
            <div className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-2">
              <div className="pointer-events-auto inline-flex items-center rounded-xl bg-white/95 p-1 shadow-card ring-1 ring-stone-200">
                <button type="button" title={t.floor.zoomOut} onClick={() => setZoom((value) => Math.max(0.6, +(value - 0.1).toFixed(2)))} className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100">
                  <Minus className="h-4 w-4" />
                </button>
                <button type="button" title={t.floor.fit} onClick={() => setZoom(1)} className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100">
                  <Maximize className="h-4 w-4" />
                </button>
                <button type="button" title={t.floor.zoomIn} onClick={() => setZoom((value) => Math.min(2, +(value + 0.1).toFixed(2)))} className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100">
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
          <p className="flex items-center gap-2 text-xs text-stone-500">
            <Hand className="h-3.5 w-3.5 shrink-0" />
            {t.floor.tapToSeat}
          </p>
        </>
      )}

      <SeatDialog
        tableId={seatId}
        onClose={() => setSeatId(null)}
        onSeated={(sessionId) => {
          setSeatId(null);
          setCheckId(sessionId);
        }}
      />
      <DropDialog
        drop={drop}
        onClose={() => setDrop(null)}
        onDone={(sessionId) => {
          setDrop(null);
          setCheckId(sessionId);
        }}
      />
      <CheckDrawer sessionId={checkId} onClose={() => setCheckId(null)} onSwitch={setCheckId} />
      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        size="sm"
        icon={<Trash2 />}
        title={t.floor.deleteArea}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              {t.close}
            </Button>
            <Button className="bg-rose-600 hover:bg-rose-700" onClick={deleteArea}>
              {t.floor.delete}
            </Button>
          </>
        }
      >
        <p className="text-sm text-stone-600">
          <b>{area?.name}</b> · {t.floor.deleteAreaConfirm}
        </p>
      </Modal>
    </div>
  );
}

function Stat({ label, value, tone, sub }: { label: string; value: number; tone: string; sub?: string }) {
  return (
    <Card className="min-w-[104px] px-4 py-3">
      <p className="text-xs font-medium text-stone-500">{label}</p>
      <p className={clsx("mt-1 font-display text-2xl font-medium leading-none tabular-nums", tone)}>{value}</p>
      {sub ? <p className="mt-1 text-[11px] text-stone-400">{sub}</p> : null}
    </Card>
  );
}
