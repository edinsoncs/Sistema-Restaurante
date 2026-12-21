"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { ArrowRightLeft, Link2, Users } from "lucide-react";
import { fill } from "@/lib/panel/i18n";
import { mergeSessions, seatTable, sessionForTable, tableState, transferSession } from "@/lib/panel/service";
import { Button, Modal, Select, Stepper, usePanel } from "@/components/panel/shared";
import { legendDot } from "@/components/panel/floor/shapes";

export function useWaiters() {
  const { data } = usePanel();
  return data.staff.filter((member) => member.active && ["waiter", "manager", "owner", "cashier"].includes(member.role)).sort((a, b) => Number(b.role === "waiter") - Number(a.role === "waiter"));
}

export function SeatDialog({ tableId, onClose, onSeated }: { tableId: string | null; onClose: () => void; onSeated: (sessionId: string) => void }) {
  const { data, update, t } = usePanel();
  const waiters = useWaiters();
  const table = data.floor.items.find((item) => item.id === tableId);
  const [guests, setGuests] = useState(2);
  const [waiter, setWaiter] = useState("");

  useEffect(() => {
    if (!table) return;
    setGuests(Math.max(1, Math.min(table.seats, 2)));
    setWaiter(waiters[0]?.id ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tableId]);

  if (!table) return null;

  function confirm() {
    const [next, sessionId] = seatTable(data, table!.id, guests, waiter || undefined);
    update(() => next);
    onSeated(sessionId);
  }

  const quick = Array.from({ length: Math.max(table.seats, 4) > 8 ? 8 : Math.max(table.seats, 4) }, (_, index) => index + 1);

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      icon={<Users />}
      title={fill(t.floor.seatTitle, { label: table.label })}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t.close}
          </Button>
          <Button onClick={confirm} data-testid="seat-confirm">
            {t.floor.open}
          </Button>
        </>
      }
    >
      <p className="text-sm font-semibold text-ink/80">{t.floor.howMany}</p>
      <div className="mt-3 flex items-center justify-center">
        <Stepper size="lg" value={guests} min={1} max={40} onChange={setGuests} label={t.floor.howMany} />
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2">
        {quick.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setGuests(value)}
            className={clsx(
              "h-12 rounded-xl text-base font-semibold transition",
              guests === value ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-stone-200 hover:ring-stone-300"
            )}
          >
            {value}
          </button>
        ))}
      </div>
      {waiters.length ? (
        <label className="mt-5 block">
          <span className="mb-1.5 block text-[13px] font-semibold text-ink/80">{t.floor.waiter}</span>
          <Select value={waiter} onChange={(event) => setWaiter(event.target.value)}>
            <option value="">{t.floor.noWaiter}</option>
            {waiters.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name} · {t.roles[member.role]}
              </option>
            ))}
          </Select>
        </label>
      ) : null}
    </Modal>
  );
}

/** Shown after dragging an occupied table onto another one. */
export function DropDialog({ drop, onClose, onDone }: { drop: { sessionId: string; from: string; to: string } | null; onClose: () => void; onDone: (sessionId: string) => void }) {
  const { data, update, t } = usePanel();
  if (!drop) return null;
  const from = data.floor.items.find((item) => item.id === drop.from);
  const to = data.floor.items.find((item) => item.id === drop.to);
  const targetBusy = Boolean(sessionForTable(data, drop.to));
  if (!from || !to) return null;

  function run(kind: "transfer" | "merge") {
    const next = kind === "transfer" ? transferSession(data, drop!.sessionId, drop!.to) : mergeSessions(data, drop!.sessionId, drop!.to);
    update(() => next);
    const session = sessionForTable(next, drop!.to);
    onDone(session?.id ?? drop!.sessionId);
  }

  return (
    <Modal open onClose={onClose} size="md" icon={<ArrowRightLeft />} title={fill(t.floor.dropTitle, { from: from.label, to: to.label })}>
      <p className="text-sm text-stone-500">{t.floor.dropHint}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <OptionCard icon={<ArrowRightLeft />} title={t.floor.transfer} desc={t.floor.transferDesc} disabled={targetBusy} onClick={() => run("transfer")} />
        <OptionCard icon={<Link2 />} title={t.floor.merge} desc={t.floor.mergeDesc} onClick={() => run("merge")} />
      </div>
    </Modal>
  );
}

function OptionCard({ icon, title, desc, onClick, disabled }: { icon: React.ReactNode; title: string; desc: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="group flex flex-col items-start gap-3 rounded-2xl border border-stone-200 bg-white p-5 text-left transition hover:border-ink hover:shadow-card disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-stone-200 disabled:hover:shadow-none"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-stone-100 text-ink transition group-hover:bg-saffron [&_svg]:h-5 [&_svg]:w-5">{icon}</span>
      <span>
        <span className="block text-base font-semibold">{title}</span>
        <span className="mt-1 block text-[13px] leading-snug text-stone-500">{desc}</span>
      </span>
    </button>
  );
}

/** Pick a destination table (grouped by area) for transfer / merge from the check panel. */
export function TablePicker({
  mode,
  sessionId,
  onClose,
  onPick
}: {
  mode: "transfer" | "merge" | null;
  sessionId: string;
  onClose: () => void;
  onPick: (tableId: string) => void;
}) {
  const { data, t, now } = usePanel();
  if (!mode) return null;
  const own = data.sessions.find((session) => session.id === sessionId)?.tableIds ?? [];
  return (
    <Modal open onClose={onClose} size="lg" icon={mode === "transfer" ? <ArrowRightLeft /> : <Link2 />} title={mode === "transfer" ? t.floor.transfer : t.floor.merge}>
      <p className="text-sm text-stone-500">
        {t.floor.pickTable}
        {mode === "transfer" ? ` · ${t.floor.onlyFree}` : ""}
      </p>
      <div className="mt-4 space-y-5">
        {data.floor.areas.map((area) => {
          const tables = data.floor.items.filter((item) => item.areaId === area.id && item.kind === "table");
          if (!tables.length) return null;
          return (
            <div key={area.id}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-400">{area.name}</p>
              <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-6">
                {tables.map((table) => {
                  const state = tableState(data, table.id, now).state;
                  const disabled = own.includes(table.id) || (mode === "transfer" && state !== "free");
                  return (
                    <button
                      key={table.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => onPick(table.id)}
                      className="flex h-14 flex-col items-center justify-center rounded-xl bg-white ring-1 ring-stone-200 transition hover:ring-ink disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:ring-stone-200"
                    >
                      <span className="font-display text-lg font-medium leading-none">{table.label}</span>
                      <span className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-stone-500">
                        <span className={clsx("h-2 w-2 rounded-full", legendDot[state])} />
                        {table.seats}p
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
