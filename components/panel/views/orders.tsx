"use client";

import { useState } from "react";
import clsx from "clsx";
import { ArrowRight, Bike, CheckCircle2, ChefHat, Clock, LayoutGrid, MapPin, Phone, Printer, Search, ShoppingBag, Store, Undo2, UtensilsCrossed, X } from "lucide-react";
import { nextStatus } from "@/lib/panel/config";
import { fill } from "@/lib/panel/i18n";
import { courses, itemCourse, itemStation } from "@/lib/panel/kitchen";
import { useTickets } from "@/components/panel/print/use-tickets";
import { updateOrder } from "@/lib/panel/store";
import type { Fulfillment, Order, OrderStatus } from "@/lib/panel/types";
import { Button, Card, EmptyState, Segmented, minutesSince, startOfDay, statusDot, urgency, usePanel } from "@/components/panel/shared";

export const fulfillmentIcon: Record<Fulfillment, React.ReactNode> = {
  delivery: <Bike className="h-3.5 w-3.5" />,
  pickup: <ShoppingBag className="h-3.5 w-3.5" />,
  dineIn: <UtensilsCrossed className="h-3.5 w-3.5" />
};

export function OrdersView() {
  const { data, t, profile } = usePanel();
  const [mode, setMode] = useState<"board" | "kitchen">("board");
  const [filter, setFilter] = useState<Fulfillment | "all">("all");
  const [query, setQuery] = useState("");

  const columns = profile.flow.filter((step) => step !== "delivered");
  const todayStart = startOfDay(Date.now());
  const matches = (order: Order) =>
    (filter === "all" || order.fulfillment === filter) &&
    (!query.trim() ||
      String(order.number).includes(query.trim()) ||
      order.customerName.toLowerCase().includes(query.trim().toLowerCase()));
  const visible = data.orders.filter(matches);
  const deliveredToday = visible.filter((order) => order.status === "delivered" && order.createdAt >= todayStart).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: "board", label: <><LayoutGrid className="h-3.5 w-3.5" />{t.board}</> },
            { value: "kitchen", label: <><ChefHat className="h-3.5 w-3.5" />{t.kitchen}</> }
          ]}
        />
        {profile.fulfillments.length > 1 ? (
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[{ value: "all" as const, label: t.all }, ...profile.fulfillments.map((item) => ({ value: item, label: t.fulfillment[item] }))]}
          />
        ) : null}
        <div className="relative ml-auto w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.search}
            className="h-10 w-full rounded-xl border border-stone-200 bg-white pl-9 pr-3 text-sm outline-none transition placeholder:text-stone-400 focus:border-ink focus:ring-4 focus:ring-saffron/20"
          />
        </div>
      </div>

      {mode === "kitchen" ? (
        <KitchenScreen orders={visible} />
      ) : (
        <>
          <div className="-mx-5 overflow-x-auto px-5 pb-2 sm:-mx-8 sm:px-8">
            <div className="grid auto-cols-[minmax(208px,1fr)] grid-flow-col gap-3">
              {columns.map((step) => {
                const items = visible.filter((order) => order.status === step).sort((a, b) => a.createdAt - b.createdAt);
                return (
                  <section key={step} className="flex max-h-[calc(100vh-260px)] flex-col rounded-2xl bg-stone-100/70 p-2">
                    <header className="flex items-center gap-2 px-2 py-2">
                      <span className={clsx("h-2 w-2 rounded-full", statusDot[step])} />
                      <h3 className="text-[13px] font-semibold">{t.status[step]}</h3>
                      <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-[11px] font-bold tabular-nums text-stone-600">{items.length}</span>
                    </header>
                    <div className="flex-1 space-y-2 overflow-y-auto p-0.5">
                      {items.length ? items.map((order) => <OrderCard key={order.id} order={order} />) : <p className="px-2 py-6 text-center text-xs text-stone-400">{t.emptyColumn}</p>}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
          <p className="text-[13px] text-stone-500">
            {t.deliveredToday}: <span className="font-semibold text-ink">{deliveredToday}</span>
          </p>
        </>
      )}
    </div>
  );
}

export function OrderCard({ order, compact = false }: { order: Order; compact?: boolean }) {
  const { data, update, t, profile, money, now } = usePanel();
  const tickets = useTickets();
  const [driver, setDriver] = useState("");
  const next = nextStatus(profile.flow, order.fulfillment, order.status);
  const tone = urgency(order, data, now);
  const drivers = data.staff.filter((member) => member.role === "driver" && member.active);
  const needsDriver = next === "onTheWay";

  function advance(status: OrderStatus) {
    update((draft) =>
      updateOrder(draft, order.id, {
        status,
        ...(status === "onTheWay" ? { driverId: driver || drivers[0]?.id || null } : {}),
        ...(status === "delivered" && order.fulfillment !== "delivery" ? { paid: true } : {})
      })
    );
  }

  return (
    <article className="group rounded-xl border border-stone-200/80 bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:shadow-card">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-sm font-semibold">
            #{order.number}
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-stone-100 px-1.5 py-0.5 text-[11px] font-semibold text-stone-600">
              {fulfillmentIcon[order.fulfillment]}
              {order.fulfillment === "dineIn" && order.table ? `${t.table} ${order.table}` : t.fulfillment[order.fulfillment]}
            </span>
          </p>
          <p className="mt-0.5 truncate text-[13px] text-stone-600">
            {order.customerName ? `${order.customerName} · ` : ""}
            <span className="text-stone-400">{t.channel[order.channel]}</span>
          </p>
        </div>
        <span
          className={clsx(
            "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums",
            tone === "late" ? "bg-rose-50 text-rose-600" : tone === "warn" ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"
          )}
        >
          <Clock className="h-3 w-3" />
          {minutesSince(order.createdAt, now)}′
        </span>
      </div>

      {!compact ? (
        <ul className="mt-2.5 space-y-0.5 text-[13px] text-ink/80">
          {order.items.slice(0, 3).map((item, index) => (
            <li key={index} className="flex gap-2">
              <span className="w-5 shrink-0 font-semibold tabular-nums">{item.qty}×</span>
              <span className="truncate">{item.name}</span>
            </li>
          ))}
          {order.items.length > 3 ? <li className="pl-7 text-xs text-stone-400">+{order.items.length - 3}</li> : null}
        </ul>
      ) : null}

      {order.address ? (
        <p className="mt-2 flex items-center gap-1.5 truncate text-xs text-stone-500">
          <MapPin className="h-3 w-3 shrink-0" />
          {order.address}
        </p>
      ) : null}

      <div className="mt-3 flex items-center gap-1.5 border-t border-stone-100 pt-2.5 text-xs">
        <span className={clsx("whitespace-nowrap rounded-md px-1.5 py-0.5 font-semibold", order.paid ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700")}>
          {order.paid ? t.paid : t.unpaid}
        </span>
        <span className="ml-auto text-sm font-semibold tabular-nums text-ink">{money(order.total)}</span>
        <button
          type="button"
          title={t.check.printTicket}
          data-testid="card-print"
          onClick={() => (order.fulfillment === "delivery" && (order.status === "ready" || order.status === "onTheWay") ? tickets.delivery(order) : tickets.kitchen(order))}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-stone-400 transition hover:bg-stone-100 hover:text-ink"
        >
          <Printer className="h-3.5 w-3.5" />
        </button>
      </div>

      {next && order.status !== "cancelled" ? (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {needsDriver && drivers.length ? (
            <select
              value={driver}
              onChange={(event) => setDriver(event.target.value)}
              className="h-8 min-w-[120px] flex-1 rounded-lg border border-stone-200 bg-white px-2 text-xs outline-none focus:border-ink"
            >
              <option value="">{t.chooseDriver}</option>
              {drivers.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          ) : null}
          <Button size="sm" className={needsDriver && drivers.length ? "" : "flex-1"} onClick={() => advance(next)}>
            {t.advance[next]}
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
          {order.status === "new" ? (
            <button
              type="button"
              title={t.cancelOrder}
              onClick={() => update((draft) => updateOrder(draft, order.id, { status: "cancelled" }))}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-400 transition hover:bg-rose-50 hover:text-rose-600"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      ) : null}
      {order.customerPhone && !compact ? (
        <a href={`tel:${order.customerPhone.replace(/\s/g, "")}`} className="mt-2 hidden items-center gap-1.5 text-xs text-stone-500 hover:text-ink group-hover:flex">
          <Phone className="h-3 w-3" />
          {order.customerPhone}
        </a>
      ) : null}
    </article>
  );
}

type Bump = { orderId: string; index: number | null; previous: OrderStatus; doneAt?: number };

/** Kitchen display: big tickets, oldest first, filtered by prep station, with item-level bump and recall. */
function KitchenScreen({ orders }: { orders: Order[] }) {
  const { data, update, t, profile, now } = usePanel();
  const tickets = useTickets();
  const [station, setStation] = useState("all");
  const [bumps, setBumps] = useState<Bump[]>([]);
  const kitchenSteps: OrderStatus[] = profile.flow.filter((step) => step === "new" || step === "preparing" || step === "oven");
  const active = orders.filter((order) => kitchenSteps.includes(order.status)).sort((a, b) => a.createdAt - b.createdAt);
  const routed = active.map((order) => ({
    order,
    lines: order.items.map((item, index) => ({ item, index, station: itemStation(item, data), course: itemCourse(item, data) }))
  }));
  const visible = routed
    .map((ticket) => ({ ...ticket, lines: ticket.lines.filter((line) => station === "all" || line.station === station) }))
    .filter((ticket) => ticket.lines.length);
  const openCount = (id: string) =>
    routed.reduce((sum, ticket) => sum + ticket.lines.filter((line) => (id === "all" || line.station === id) && !line.item.doneAt).reduce((acc, line) => acc + line.item.qty, 0), 0);

  function setItems(order: Order, indexes: number[], done: boolean) {
    const stamp = Date.now();
    const items = order.items.map((item, index) => (indexes.includes(index) ? { ...item, doneAt: done ? stamp : undefined } : item));
    const allDone = items.every((item) => item.doneAt);
    const readyStep = profile.flow.includes("ready") ? "ready" : null;
    update((draft) => updateOrder(draft, order.id, { items, ...(allDone && done && readyStep ? { status: readyStep } : {}) }));
    setBumps((stack) => [...stack.slice(-30), ...indexes.map((index) => ({ orderId: order.id, index, previous: order.status }))]);
  }

  function advance(order: Order, next: OrderStatus) {
    update((draft) => updateOrder(draft, order.id, { status: next }));
    setBumps((stack) => [...stack.slice(-30), { orderId: order.id, index: null, previous: order.status }]);
  }

  function recall() {
    const last = bumps[bumps.length - 1];
    if (!last) return;
    setBumps((stack) => stack.slice(0, -1));
    update((draft) => {
      const order = draft.orders.find((entry) => entry.id === last.orderId);
      if (!order) return draft;
      const items = last.index === null ? order.items : order.items.map((item, index) => (index === last.index ? { ...item, doneAt: undefined } : item));
      return updateOrder(draft, order.id, { items, status: last.previous });
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2" data-testid="kds-stations">
        {[{ id: "all", name: t.kds.allStations }, ...data.stations].map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => setStation(entry.id)}
            className={clsx(
              "inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition",
              station === entry.id ? "bg-ink text-white" : "bg-white text-stone-600 ring-1 ring-stone-200 hover:text-ink"
            )}
          >
            {entry.name}
            <span className={clsx("rounded-full px-1.5 text-[11px] font-bold tabular-nums", station === entry.id ? "bg-saffron text-ink" : "bg-stone-100 text-stone-500")}>{openCount(entry.id)}</span>
          </button>
        ))}
        <span className="ml-auto hidden text-xs text-stone-500 md:inline">{t.kds.tapItem}</span>
        <Button variant="secondary" onClick={recall} disabled={!bumps.length} title={t.kds.recallHint}>
          <Undo2 className="h-4 w-4" />
          {t.kds.recall}
        </Button>
      </div>

      {!visible.length ? (
        <Card>
          <EmptyState icon={<Store />} title={t.kitchenEmpty} />
        </Card>
      ) : (
        <div className="rounded-3xl bg-ink p-4 sm:p-5">
          <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {visible.map(({ order, lines }) => {
              const tone = urgency(order, data, now);
              const next = nextStatus(profile.flow, order.fulfillment, order.status);
              const session = order.sessionId ? data.sessions.find((entry) => entry.id === order.sessionId) : undefined;
              const pendingIndexes = lines.filter((line) => !line.item.doneAt).map((line) => line.index);
              return (
                <article key={order.id} className="flex flex-col overflow-hidden rounded-2xl bg-white" data-testid="kds-ticket">
                  <header
                    className={clsx(
                      "flex items-center justify-between px-4 py-3 text-white",
                      tone === "late" ? "bg-rose-600" : tone === "warn" ? "bg-amber-500" : "bg-emerald-600"
                    )}
                  >
                    <span className="text-lg font-bold">#{order.number}</span>
                    <span className="flex items-center gap-1.5 text-lg font-bold tabular-nums">
                      <Clock className="h-4 w-4" />
                      {minutesSince(order.createdAt, now)}′
                    </span>
                  </header>
                  <div className="flex items-center justify-between gap-2 border-b border-stone-100 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-stone-500">
                    <span className="flex items-center gap-1.5 truncate">
                      {fulfillmentIcon[order.fulfillment]}
                      {order.fulfillment === "dineIn" && order.table ? `${t.table} ${order.table}` : t.fulfillment[order.fulfillment]}
                      {session ? <span className="text-stone-400">· {fill(t.floor.guests, { n: session.guests })}</span> : null}
                    </span>
                    <span className="shrink-0">{t.status[order.status]}</span>
                  </div>
                  <div className="flex-1 px-3 py-2">
                    {courses.map((course) => {
                      const group = lines.filter((line) => line.course === course).sort((a, b) => (a.item.seat || 99) - (b.item.seat || 99));
                      if (!group.length) return null;
                      return (
                        <div key={course} className="mb-1">
                          <p className="px-1 pb-0.5 pt-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">{t.courses[course]}</p>
                          {group.map(({ item, index, station: lineStation }) => (
                            <button
                              key={index}
                              type="button"
                              data-testid="kds-item"
                              onClick={() => setItems(order, [index], !item.doneAt)}
                              className={clsx(
                                "flex w-full items-start gap-2.5 rounded-xl px-1.5 py-1.5 text-left transition",
                                item.doneAt ? "bg-emerald-50/70 text-stone-400" : "hover:bg-stone-50"
                              )}
                            >
                              <span className={clsx("w-7 shrink-0 text-[15px] font-bold tabular-nums", item.doneAt ? "text-emerald-600" : "text-saffron-deep")}>
                                {item.doneAt ? <CheckCircle2 className="mt-0.5 h-4 w-4" /> : `${item.qty}×`}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className={clsx("block text-[15px] font-semibold leading-snug", item.doneAt && "line-through")}>
                                  {item.doneAt ? `${item.qty}× ` : ""}
                                  {item.name}
                                </span>
                                {item.modifiers?.length ? <span className="block text-xs font-medium text-stone-500">{item.modifiers.join(" · ")}</span> : null}
                                {item.note ? <span className="mt-0.5 block rounded-md bg-amber-50 px-1.5 py-0.5 text-xs font-semibold text-amber-800">{item.note}</span> : null}
                                {station === "all" && data.stations.length > 1 ? (
                                  <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-wide text-stone-400">{data.stations.find((entry) => entry.id === lineStation)?.name}</span>
                                ) : null}
                              </span>
                              <span className="shrink-0 rounded-md bg-stone-100 px-1.5 py-0.5 text-[10px] font-bold text-stone-600">
                                {item.seat ? fill(t.check.seatN, { n: item.seat }) : t.check.seatShared}
                              </span>
                            </button>
                          ))}
                        </div>
                      );
                    })}
                    {order.note ? <p className="mx-1 mt-1 rounded-lg bg-amber-50 px-2 py-1.5 text-[13px] font-medium text-amber-800">{order.note}</p> : null}
                  </div>
                  <div className="m-3 mt-0 flex gap-2">
                    <button
                      type="button"
                      title={t.check.printTicket}
                      onClick={() => tickets.kitchen(order)}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-stone-200 text-stone-600 transition hover:text-ink"
                    >
                      <Printer className="h-4 w-4" />
                    </button>
                    {pendingIndexes.length && station !== "all" ? (
                      <button
                        type="button"
                        onClick={() => setItems(order, pendingIndexes, true)}
                        className="h-11 flex-1 rounded-xl bg-emerald-600 text-sm font-semibold text-white transition hover:bg-emerald-700"
                      >
                        {t.kds.bumpAll}
                      </button>
                    ) : next ? (
                      <button type="button" onClick={() => advance(order, next)} className="h-11 flex-1 rounded-xl bg-ink text-sm font-semibold text-white transition hover:bg-black">
                        {t.advance[next]}
                      </button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
