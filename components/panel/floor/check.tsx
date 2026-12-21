"use client";

import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import {
  ArrowRightLeft,
  BellRing,
  ChefHat,
  Flame,
  Link2,
  MessageSquarePlus,
  Minus,
  Plus,
  Printer,
  ReceiptText,
  Unlink,
  Users,
  Wallet,
  X
} from "lucide-react";
import { courses, productCourse } from "@/lib/panel/kitchen";
import { fill } from "@/lib/panel/i18n";
import {
  addPendingItem,
  closeSession,
  fireItems,
  itemsTotal,
  mergeSessions,
  orderItemState,
  sessionLabel,
  sessionOrders,
  splitSession,
  transferSession,
  updateSession,
  type ItemState
} from "@/lib/panel/service";
import { updateOrder } from "@/lib/panel/store";
import type { Course, Order, OrderItem, PaymentMethod } from "@/lib/panel/types";
import { useTickets } from "@/components/panel/print/use-tickets";
import { receiptDoc, type SplitMode } from "@/components/panel/print/templates";
import { Button, Drawer, Modal, Segmented, Stepper, minutesSince, usePanel } from "@/components/panel/shared";
import { TablePicker, useWaiters } from "@/components/panel/floor/dialogs";

type Line =
  | { kind: "pending"; index: number; item: OrderItem; state: ItemState }
  | { kind: "fired"; order: Order; index: number; item: OrderItem; state: ItemState };

const stateTone: Record<ItemState, string> = {
  pending: "bg-stone-100 text-stone-600",
  kitchen: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
  ready: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
  served: "bg-stone-50 text-stone-400"
};

/** The table check: add items per seat & course, fire to the kitchen, print, pre-bill, transfer / merge and charge. */
export function CheckDrawer({ sessionId, onClose, onSwitch }: { sessionId: string | null; onClose: () => void; onSwitch: (sessionId: string) => void }) {
  const { data, update, t, money, now, notify } = usePanel();
  const tickets = useTickets();
  const waiters = useWaiters();
  const session = data.sessions.find((entry) => entry.id === sessionId) ?? null;

  const categories = useMemo(() => Array.from(new Set(data.products.map((product) => product.category))), [data.products]);
  const [category, setCategory] = useState(categories[0] ?? "");
  const [seat, setSeat] = useState(0);
  const [course, setCourse] = useState<Course | "auto">("auto");
  const [editing, setEditing] = useState<number | null>(null);
  const [picker, setPicker] = useState<"transfer" | "merge" | null>(null);
  const [preBill, setPreBill] = useState(false);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    setSeat(0);
    setCourse("auto");
    setEditing(null);
  }, [sessionId]);

  if (!session) return null;
  const s = session;
  const label = sessionLabel(data, s);
  const orders = sessionOrders(data, s.id).sort((a, b) => a.createdAt - b.createdAt);
  const lines: Line[] = [
    ...orders.flatMap((order) => order.items.map((item, index): Line => ({ kind: "fired", order, index, item, state: orderItemState(order, item) }))),
    ...s.pending.map((item, index): Line => ({ kind: "pending", index, item, state: "pending" }))
  ];
  const total = orders.reduce((sum, order) => sum + order.total, 0) + itemsTotal(s.pending);
  const readyOrders = orders.filter((order) => order.status === "ready");
  const waiter = data.staff.find((member) => member.id === s.waiterId);
  const area = data.floor.areas.find((entry) => entry.id === data.floor.items.find((item) => item.id === s.tableIds[0])?.areaId);

  function addProduct(productId: string) {
    const product = data.products.find((entry) => entry.id === productId);
    if (!product || !product.available) return;
    update((draft) =>
      addPendingItem(draft, s.id, {
        productId: product.id,
        name: product.name,
        price: product.price,
        qty: 1,
        seat: seat || undefined,
        course: course === "auto" ? productCourse(product) : course
      })
    );
  }

  function patchPending(index: number, patch: Partial<OrderItem> | null) {
    update((draft) =>
      updateSession(draft, s.id, (current) => ({
        pending: patch === null ? current.pending.filter((_, position) => position !== index) : current.pending.map((item, position) => (position === index ? { ...item, ...patch } : item))
      }))
    );
  }

  function fire(match: (item: OrderItem) => boolean) {
    const [next, orderId] = fireItems(data, s.id, match);
    if (!orderId) return;
    update(() => next);
    setEditing(null);
    notify(`${t.check.fired} · ${fill(t.floor.tableN, { label })}`);
    const order = next.orders.find((entry) => entry.id === orderId);
    if (order && data.settings.printOnSend) tickets.kitchenDirect(order, { data: next, t, money });
  }

  function pickTable(tableId: string) {
    const mode = picker;
    setPicker(null);
    if (mode === "transfer") update((draft) => transferSession(draft, s.id, tableId));
    else if (mode === "merge") {
      const next = mergeSessions(data, s.id, tableId);
      update(() => next);
      const merged = next.sessions.find((entry) => entry.tableIds.includes(tableId));
      if (merged && merged.id !== s.id) onSwitch(merged.id);
    }
  }

  const pendingCount = s.pending.reduce((sum, item) => sum + item.qty, 0);

  return (
    <>
      <Drawer
        open
        wide
        onClose={onClose}
        title={fill(t.floor.tableN, { label })}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {fill(t.floor.guests, { n: s.guests })}
            </span>
            {area ? <span>{area.name}</span> : null}
            <span>{fill(t.floor.seatedFor, { n: minutesSince(s.openedAt, now) })}</span>
            {waiter ? <span>{waiter.name}</span> : null}
          </span>
        }
        footer={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={() => tickets.sessionKitchen(s)} disabled={!orders.length}>
              <Printer className="h-4 w-4" />
              {t.check.printTicket}
            </Button>
            <Button variant="secondary" onClick={() => setPreBill(true)} disabled={!lines.length}>
              <ReceiptText className="h-4 w-4" />
              {t.check.preBill}
            </Button>
            <div className="ml-auto flex flex-wrap gap-2">
              <Button
                onClick={() => fire(() => true)}
                disabled={!pendingCount}
                className="bg-saffron text-ink hover:bg-amber-400"
                data-testid="fire-all"
              >
                <Flame className="h-4 w-4" />
                {fill(t.check.fireAll, { n: pendingCount })}
              </Button>
              <Button onClick={() => setPaying(true)} disabled={!lines.length} data-testid="charge">
                <Wallet className="h-4 w-4" />
                {t.check.chargeClose}
              </Button>
            </div>
          </div>
        }
      >
        <div className="grid min-h-full lg:grid-cols-[minmax(0,1fr)_440px]">
          {/* Menu side */}
          <div className="space-y-4 p-5 sm:p-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-400">{t.check.seat}</p>
              <div className="mt-2 flex flex-wrap gap-1.5" data-testid="seat-chips">
                {[0, ...Array.from({ length: s.guests }, (_, index) => index + 1)].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setSeat(value)}
                    className={clsx(
                      "h-10 min-w-10 rounded-xl px-3 text-sm font-semibold transition",
                      seat === value ? "bg-ink text-white" : "bg-white text-stone-600 ring-1 ring-stone-200 hover:text-ink hover:ring-stone-300"
                    )}
                  >
                    {value ? fill(t.check.seatN, { n: value }) : t.check.seatShared}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-400">{t.check.course}</p>
              <div className="mt-2 overflow-x-auto">
                <Segmented
                  value={course}
                  onChange={setCourse}
                  options={[{ value: "auto" as const, label: "Auto" }, ...courses.map((value) => ({ value, label: t.courses[value] }))]}
                />
              </div>
            </div>
            <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 pt-1">
              {categories.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  className={clsx(
                    "shrink-0 rounded-full px-3.5 py-2 text-[13px] font-semibold transition",
                    category === item ? "bg-saffron text-ink" : "bg-white text-stone-600 ring-1 ring-stone-200 hover:text-ink"
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" data-testid="check-products">
              {data.products
                .filter((product) => product.category === category)
                .map((product) => {
                  const count = s.pending.filter((item) => item.productId === product.id).reduce((sum, item) => sum + item.qty, 0);
                  return (
                    <button
                      key={product.id}
                      type="button"
                      disabled={!product.available}
                      onClick={() => addProduct(product.id)}
                      className={clsx(
                        "relative flex min-h-[76px] flex-col justify-between rounded-2xl border bg-white p-3 text-left transition active:scale-[0.98]",
                        count ? "border-ink ring-1 ring-ink" : "border-stone-200 hover:border-stone-300 hover:shadow-sm",
                        !product.available && "cursor-not-allowed opacity-45"
                      )}
                    >
                      <span className="line-clamp-2 pr-6 text-sm font-semibold leading-tight">{product.name}</span>
                      <span className="mt-1 flex items-center justify-between text-[12px] text-stone-500">
                        {product.available ? money(product.price) : t.soldOut}
                        <span className="truncate pl-2 text-[10px] font-semibold uppercase tracking-wide text-stone-400">
                          {data.stations.find((station) => station.id === product.station)?.name}
                        </span>
                      </span>
                      {count ? (
                        <span className="absolute right-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-saffron px-1.5 text-xs font-bold text-ink">{count}</span>
                      ) : null}
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Check side */}
          <div className="flex flex-col border-t border-stone-200/70 bg-white lg:border-l lg:border-t-0">
            <div className="flex flex-wrap items-center gap-2 border-b border-stone-100 px-5 py-3">
              <Stepper size="sm" value={s.guests} min={1} max={40} onChange={(guests) => update((draft) => updateSession(draft, s.id, { guests }))} label={t.check.guests} />
              <select
                value={s.waiterId ?? ""}
                aria-label={t.floor.waiter}
                onChange={(event) => update((draft) => updateSession(draft, s.id, { waiterId: event.target.value || undefined }))}
                className="h-10 min-w-0 flex-1 rounded-xl border border-stone-200 bg-white px-2.5 text-[13px] font-medium outline-none focus:border-ink"
              >
                <option value="">{t.floor.noWaiter}</option>
                {waiters.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
              <div className="flex w-full gap-1.5">
                <SmallAction icon={<ArrowRightLeft />} label={t.floor.transfer} onClick={() => setPicker("transfer")} />
                <SmallAction icon={<Link2 />} label={t.floor.merge} onClick={() => setPicker("merge")} />
                {s.tableIds.length > 1 ? <SmallAction icon={<Unlink />} label={t.floor.split} onClick={() => update((draft) => splitSession(draft, s.id))} /> : null}
              </div>
            </div>

            {readyOrders.length ? (
              <div className="space-y-1.5 border-b border-emerald-100 bg-emerald-50/70 px-5 py-3">
                {readyOrders.map((order) => (
                  <div key={order.id} className="flex items-center gap-2 text-[13px] font-semibold text-emerald-800">
                    <BellRing className="h-4 w-4 animate-pulse" />
                    <span className="flex-1">
                      {fill(t.check.round, { n: order.number })} · {t.check.ready}
                    </span>
                    <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => update((draft) => updateOrder(draft, order.id, { status: "delivered" }))}>
                      {t.check.serve}
                    </Button>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="flex-1 overflow-y-auto px-5 py-4" data-testid="check-lines">
              {!lines.length ? (
                <div className="flex flex-col items-center py-10 text-center text-[13px] text-stone-400">
                  <ChefHat className="mb-2 h-7 w-7" />
                  {t.check.emptyCheck}
                </div>
              ) : (
                courses.map((value) => {
                  const group = lines.filter((line) => (line.item.course ?? "main") === value).sort((a, b) => (a.item.seat || 99) - (b.item.seat || 99));
                  if (!group.length) return null;
                  const pendingHere = group.filter((line) => line.kind === "pending").length;
                  return (
                    <section key={value} className="mb-4">
                      <header className="mb-1.5 flex items-center gap-2">
                        <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-stone-500">{t.courses[value]}</h4>
                        <span className="h-px flex-1 bg-stone-100" />
                        {pendingHere ? (
                          <button
                            type="button"
                            onClick={() => fire((item) => (item.course ?? "main") === value)}
                            data-testid={`fire-${value}`}
                            className="inline-flex h-7 items-center gap-1 rounded-lg bg-saffron px-2.5 text-[11px] font-bold uppercase tracking-wide text-ink transition hover:bg-amber-400"
                          >
                            <Flame className="h-3 w-3" />
                            {t.check.fire}
                          </button>
                        ) : null}
                      </header>
                      <ul className="space-y-1">
                        {group.map((line) => (
                          <CheckLine
                            key={line.kind === "pending" ? `p${line.index}` : `${line.order.id}-${line.index}`}
                            line={line}
                            editing={line.kind === "pending" && editing === line.index}
                            onEdit={() => line.kind === "pending" && setEditing(editing === line.index ? null : line.index)}
                            onPatch={(patch) => line.kind === "pending" && patchPending(line.index, patch)}
                          />
                        ))}
                      </ul>
                    </section>
                  );
                })
              )}
            </div>

            <dl className="space-y-1 border-t border-stone-100 px-5 py-4 text-[13px]">
              {data.settings.taxRate ? (
                <div className="flex justify-between text-stone-500">
                  <dt>{fill(t.print.taxIncluded, { n: data.settings.taxRate })}</dt>
                  <dd className="tabular-nums">{money(total - total / (1 + data.settings.taxRate / 100))}</dd>
                </div>
              ) : null}
              <div className="flex items-baseline justify-between">
                <dt className="text-sm font-semibold">{t.total}</dt>
                <dd className="font-display text-3xl font-medium tabular-nums" data-testid="check-total">
                  {money(total)}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </Drawer>

      <TablePicker mode={picker} sessionId={s.id} onClose={() => setPicker(null)} onPick={pickTable} />
      {preBill ? <PreBillDialog sessionId={s.id} onClose={() => setPreBill(false)} /> : null}
      {paying ? (
        <PayDialog
          sessionId={s.id}
          total={total}
          onClose={() => setPaying(false)}
          onPaid={() => {
            setPaying(false);
            onClose();
          }}
        />
      ) : null}
    </>
  );
}

function SmallAction({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-stone-200 px-2 text-xs font-semibold text-stone-600 transition hover:border-stone-300 hover:text-ink [&_svg]:h-3.5 [&_svg]:w-3.5"
    >
      {icon}
      {label}
    </button>
  );
}

function CheckLine({ line, editing, onEdit, onPatch }: { line: Line; editing: boolean; onEdit: () => void; onPatch: (patch: Partial<OrderItem> | null) => void }) {
  const { t, money } = usePanel();
  const { item } = line;
  const [custom, setCustom] = useState("");
  const pending = line.kind === "pending";
  const quick = t.check.quickMods.split("|");
  const mods = item.modifiers ?? [];

  function toggleMod(mod: string) {
    onPatch({ modifiers: mods.includes(mod) ? mods.filter((entry) => entry !== mod) : [...mods, mod] });
  }

  return (
    <li className={clsx("rounded-xl px-2 py-1.5 transition", pending ? "bg-saffron/[0.07]" : "", editing && "bg-saffron/10 ring-1 ring-saffron/50")}>
      <div className="flex items-start gap-2">
        {pending ? (
          <div className="flex items-center rounded-lg bg-white ring-1 ring-stone-200">
            <button type="button" aria-label="-" onClick={() => onPatch(item.qty > 1 ? { qty: item.qty - 1 } : null)} className="flex h-7 w-7 items-center justify-center text-stone-500 hover:text-ink">
              {item.qty > 1 ? <Minus className="h-3 w-3" /> : <X className="h-3 w-3" />}
            </button>
            <span className="w-5 text-center text-xs font-bold tabular-nums">{item.qty}</span>
            <button type="button" aria-label="+" onClick={() => onPatch({ qty: item.qty + 1 })} className="flex h-7 w-7 items-center justify-center text-stone-500 hover:text-ink">
              <Plus className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <span className={clsx("w-7 shrink-0 pt-0.5 text-center text-sm font-bold tabular-nums", line.state === "served" && "text-stone-400")}>{item.qty}</span>
        )}
        <div className="min-w-0 flex-1 pt-0.5">
          <p className={clsx("flex items-center gap-1.5 text-[13px] font-semibold leading-tight", line.state === "served" && "text-stone-400")}>
            <span className="truncate">{item.name}</span>
            <span className="shrink-0 rounded-md bg-stone-100 px-1.5 py-0.5 text-[10px] font-bold text-stone-600">{item.seat ? fill(t.check.seatN, { n: item.seat }) : t.check.seatShared}</span>
          </p>
          {mods.length || item.note ? (
            <p className="mt-0.5 truncate text-[11px] text-stone-500">
              {[...mods, item.note ? `“${item.note}”` : ""].filter(Boolean).join(" · ")}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="text-[13px] font-semibold tabular-nums">{money(item.price * item.qty)}</span>
          <span className={clsx("rounded-md px-1.5 py-0.5 text-[10px] font-bold", stateTone[line.state])}>{t.check[line.state === "pending" ? "pending" : line.state]}</span>
        </div>
        {pending ? (
          <button type="button" title={t.check.addNote} onClick={onEdit} className={clsx("mt-0.5 rounded-lg p-1.5 transition", editing ? "bg-ink text-white" : "text-stone-400 hover:bg-stone-100 hover:text-ink")}>
            <MessageSquarePlus className="h-4 w-4" />
          </button>
        ) : null}
      </div>
      {editing ? (
        <div className="mt-2 space-y-2 pb-1 pl-1">
          <div className="flex flex-wrap gap-1.5">
            {[...quick, ...mods.filter((mod) => !quick.includes(mod))].map((mod) => (
              <button
                key={mod}
                type="button"
                onClick={() => toggleMod(mod)}
                className={clsx("rounded-full px-2.5 py-1 text-[11px] font-semibold transition", mods.includes(mod) ? "bg-ink text-white" : "bg-white text-stone-600 ring-1 ring-stone-200 hover:text-ink")}
              >
                {mod}
              </button>
            ))}
          </div>
          <form
            className="flex gap-1.5"
            onSubmit={(event) => {
              event.preventDefault();
              if (custom.trim()) toggleMod(custom.trim());
              setCustom("");
            }}
          >
            <input
              value={custom}
              onChange={(event) => setCustom(event.target.value)}
              placeholder={t.check.modifierPlaceholder}
              className="h-9 min-w-0 flex-1 rounded-lg border border-stone-200 bg-white px-2.5 text-[13px] outline-none focus:border-ink"
            />
            <Button size="sm" type="submit" variant="secondary" className="h-9">
              {t.check.addModifier}
            </Button>
          </form>
          <input
            defaultValue={item.note ?? ""}
            placeholder={t.check.note}
            onBlur={(event) => event.target.value !== (item.note ?? "") && onPatch({ note: event.target.value.trim() || undefined })}
            className="h-9 w-full rounded-lg border border-stone-200 bg-white px-2.5 text-[13px] outline-none focus:border-ink"
          />
        </div>
      ) : null}
    </li>
  );
}

function PreBillDialog({ sessionId, onClose }: { sessionId: string; onClose: () => void }) {
  const { data, update, t, money } = usePanel();
  const tickets = useTickets();
  const session = data.sessions.find((entry) => entry.id === sessionId);
  const [mode, setMode] = useState<"none" | "seat" | "even">("none");
  const [parts, setParts] = useState(session?.guests ?? 2);
  if (!session) return null;
  const total = itemsTotal([...sessionOrders(data, session.id).flatMap((order) => order.items), ...session.pending]);
  const split: SplitMode = mode === "even" ? { mode, parts } : { mode };

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      icon={<ReceiptText />}
      title={t.check.preBill}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t.close}
          </Button>
          <Button
            data-testid="prebill-print"
            onClick={() => {
              update((draft) => updateSession(draft, session.id, { billAt: Date.now() }));
              tickets.preBill({ ...session, billAt: Date.now() }, split);
              onClose();
            }}
          >
            <Printer className="h-4 w-4" />
            {t.print.print}
          </Button>
        </>
      }
    >
      <p className="text-[13px] font-semibold text-ink/80">{t.check.splitBy}</p>
      <div className="mt-2">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: "none" as const, label: t.check.splitNone },
            { value: "seat" as const, label: t.check.splitSeat },
            { value: "even" as const, label: t.check.splitEven }
          ]}
        />
      </div>
      {mode === "even" ? (
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-white p-3 ring-1 ring-stone-200">
          <span className="text-sm font-semibold">{t.check.parts}</span>
          <Stepper value={parts} min={2} max={30} onChange={setParts} />
        </div>
      ) : null}
      <div className="mt-5 flex items-baseline justify-between">
        <span className="text-sm text-stone-500">{t.total}</span>
        <span className="font-display text-3xl font-medium tabular-nums">{money(total)}</span>
      </div>
      {mode === "even" ? <p className="mt-1 text-right text-sm font-semibold text-saffron-deep">{fill(t.check.perPerson, { amount: money(total / parts) })}</p> : null}
    </Modal>
  );
}

function PayDialog({ sessionId, total, onClose, onPaid }: { sessionId: string; total: number; onClose: () => void; onPaid: () => void }) {
  const { data, update, t, money, notify, openPrint } = usePanel();
  const session = data.sessions.find((entry) => entry.id === sessionId);
  const [payment, setPayment] = useState<PaymentMethod>("card");
  const [tipRate, setTipRate] = useState<number | "custom">(data.settings.serviceCharge || 0);
  const [customTip, setCustomTip] = useState("");
  const [parts, setParts] = useState(1);
  const [receipt, setReceipt] = useState(true);
  if (!session) return null;
  const tip = tipRate === "custom" ? Math.max(0, Number(customTip) || 0) : Math.round(total * tipRate) / 100;
  const pending = session.pending.reduce((sum, item) => sum + item.qty, 0);
  const label = sessionLabel(data, session);
  const rates = Array.from(new Set([0, 10, data.settings.serviceCharge, 15].filter((value) => value >= 0))).sort((a, b) => a - b);

  function pay() {
    const now = Date.now();
    const next = closeSession(data, session!.id, payment, tip, now);
    const paidOrders = next.orders.filter((order) => order.sessionId === session!.id);
    update(() => next);
    notify(fill(t.check.closed, { label }));
    if (receipt) openPrint({ docs: [receiptDoc(paidOrders, { data: next, t, money }, { payment, tip, label: fill(t.floor.tableN, { label }) })], title: t.print.receipt });
    onPaid();
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      icon={<Wallet />}
      title={`${t.check.charge} · ${fill(t.floor.tableN, { label })}`}
      footer={
        <>
          <label className="mr-auto flex cursor-pointer items-center gap-2 text-[13px] font-medium">
            <input type="checkbox" checked={receipt} onChange={(event) => setReceipt(event.target.checked)} className="h-4 w-4 accent-ink" />
            {t.check.printReceipt}
          </label>
          <Button onClick={pay} data-testid="pay-confirm">
            {fill(t.check.confirmPay, { amount: money(total + tip) })}
          </Button>
        </>
      }
    >
      <div className="rounded-2xl bg-ink p-5 text-white">
        <div className="flex items-baseline justify-between text-sm text-white/60">
          <span>{t.total}</span>
          <span className="tabular-nums">{money(total)}</span>
        </div>
        {tip ? (
          <div className="mt-1 flex items-baseline justify-between text-sm text-white/60">
            <span>{t.check.tip}</span>
            <span className="tabular-nums">+ {money(tip)}</span>
          </div>
        ) : null}
        <p className="mt-2 text-right font-display text-4xl font-medium tabular-nums text-saffron">{money(total + tip)}</p>
        {parts > 1 ? <p className="mt-1 text-right text-sm font-semibold text-white/80">{fill(t.check.perPerson, { amount: money((total + tip) / parts) })}</p> : null}
      </div>

      <p className="mt-5 text-[13px] font-semibold text-ink/80">{t.paymentMethod}</p>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(["card", "cash", "transfer", "online"] as const).map((method) => (
          <button
            key={method}
            type="button"
            onClick={() => setPayment(method)}
            className={clsx("h-12 rounded-xl text-sm font-semibold transition", payment === method ? "bg-ink text-white" : "bg-white text-stone-600 ring-1 ring-stone-200 hover:ring-stone-300")}
          >
            {t.payment[method]}
          </button>
        ))}
      </div>

      <p className="mt-5 text-[13px] font-semibold text-ink/80">{t.check.tip}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {rates.map((rate) => (
          <button
            key={rate}
            type="button"
            onClick={() => setTipRate(rate)}
            className={clsx("h-10 rounded-xl px-4 text-sm font-semibold transition", tipRate === rate ? "bg-ink text-white" : "bg-white text-stone-600 ring-1 ring-stone-200")}
          >
            {rate ? `${rate}%` : t.check.noTip}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setTipRate("custom")}
          className={clsx("h-10 rounded-xl px-4 text-sm font-semibold transition", tipRate === "custom" ? "bg-ink text-white" : "bg-white text-stone-600 ring-1 ring-stone-200")}
        >
          {t.check.custom}
        </button>
        {tipRate === "custom" ? (
          <input
            autoFocus
            type="number"
            min={0}
            value={customTip}
            onChange={(event) => setCustomTip(event.target.value)}
            className="h-10 w-28 rounded-xl border border-stone-200 bg-white px-3 text-sm outline-none focus:border-ink"
          />
        ) : null}
      </div>

      <div className="mt-5 flex items-center justify-between rounded-2xl bg-white p-3 ring-1 ring-stone-200">
        <span className="text-sm font-semibold">
          {t.check.splitEven} · {t.check.parts}
        </span>
        <Stepper size="sm" value={parts} min={1} max={30} onChange={setParts} />
      </div>
      {pending ? <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-[13px] font-medium text-amber-800">{fill(t.check.pendingWarning, { n: pending })}</p> : null}
    </Modal>
  );
}
