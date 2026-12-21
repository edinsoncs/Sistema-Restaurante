import { profiles } from "@/lib/panel/config";
import { uid } from "@/lib/panel/ids";
import { enrichItems } from "@/lib/panel/kitchen";
import { addOrder } from "@/lib/panel/store";
import type { FloorItem, Order, OrderItem, PanelData, PaymentMethod, TableSession } from "@/lib/panel/types";

export type TableState = "free" | "seated" | "ordered" | "ready" | "check";
export type ItemState = "pending" | "kitchen" | "ready" | "served";

export function sessionForTable(data: PanelData, tableId: string) {
  return data.sessions.find((session) => session.tableIds.includes(tableId)) ?? null;
}

export function sessionOrders(data: PanelData, sessionId: string) {
  return data.orders.filter((order) => order.sessionId === sessionId && order.status !== "cancelled");
}

export function sessionLabel(data: Pick<PanelData, "floor">, session: Pick<TableSession, "tableIds">) {
  return session.tableIds
    .map((id) => data.floor.items.find((item) => item.id === id)?.label ?? "?")
    .join("+");
}

export function itemsTotal(items: OrderItem[]) {
  return items.reduce((sum, item) => sum + item.price * item.qty, 0);
}

export function sessionTotal(data: PanelData, session: TableSession) {
  return sessionOrders(data, session.id).reduce((sum, order) => sum + order.total, 0) + itemsTotal(session.pending);
}

export function orderItemState(order: Order, item: OrderItem): ItemState {
  if (order.status === "delivered") return "served";
  if (order.status === "ready" || item.doneAt) return "ready";
  return "kitchen";
}

/** Live status of a table, used for colors on the floor plan. */
export function tableState(data: PanelData, tableId: string, now: number) {
  const session = sessionForTable(data, tableId);
  if (!session) return { state: "free" as TableState, session: null, long: false, total: 0, orders: [] as Order[] };
  const orders = sessionOrders(data, session.id);
  const long = now - session.openedAt > data.settings.longSeatedMinutes * 60_000;
  let state: TableState = "seated";
  if (session.billAt) state = "check";
  else if (orders.some((order) => order.status === "ready")) state = "ready";
  else if (orders.length || session.pending.length) state = "ordered";
  return { state, session, long, total: sessionTotal(data, session), orders };
}

function patchSession(data: PanelData, id: string, patch: Partial<TableSession> | ((session: TableSession) => Partial<TableSession>)): PanelData {
  return {
    ...data,
    sessions: data.sessions.map((session) => (session.id === id ? { ...session, ...(typeof patch === "function" ? patch(session) : patch) } : session))
  };
}

export { patchSession as updateSession };

/** Seats guests at a free table and returns the new session id. */
export function seatTable(data: PanelData, tableId: string, guests: number, waiterId: string | undefined, now = Date.now()): [PanelData, string] {
  const existing = sessionForTable(data, tableId);
  if (existing) return [patchSession(data, existing.id, { guests }), existing.id];
  const session: TableSession = { id: uid(), tableIds: [tableId], guests, openedAt: now, waiterId, pending: [] };
  return [{ ...data, sessions: [...data.sessions, session] }, session.id];
}

export function addPendingItem(data: PanelData, sessionId: string, item: OrderItem): PanelData {
  const [enriched] = enrichItems([item], data);
  return patchSession(data, sessionId, (session) => {
    // Merge identical lines (same product, seat, course, no notes) into one with a bigger quantity.
    const same = session.pending.findIndex(
      (line) => line.productId === enriched.productId && (line.seat ?? 0) === (enriched.seat ?? 0) && line.course === enriched.course && !line.note && !line.modifiers?.length && !enriched.note
    );
    if (same >= 0) return { pending: session.pending.map((line, index) => (index === same ? { ...line, qty: line.qty + enriched.qty } : line)) };
    return { pending: [...session.pending, enriched] };
  });
}

/** Fires ("marchar") the pending items that match, creating a kitchen round (order). Returns the order id. */
export function fireItems(data: PanelData, sessionId: string, match: (item: OrderItem) => boolean, now = Date.now()): [PanelData, string | null] {
  const session = data.sessions.find((entry) => entry.id === sessionId);
  if (!session) return [data, null];
  const fire = session.pending.filter(match);
  if (!fire.length) return [data, null];
  const keep = session.pending.filter((item) => !match(item));
  const profile = profiles[data.businessType];
  const next = addOrder(
    patchSession(data, sessionId, { pending: keep, billAt: undefined }),
    {
      channel: profile.channels.includes("waiter") ? "waiter" : "counter",
      fulfillment: "dineIn",
      customerName: "",
      customerPhone: "",
      address: "",
      table: sessionLabel(data, session),
      note: session.note ?? "",
      items: fire.map((item) => ({ ...item, sentAt: now })),
      deliveryFee: 0,
      payment: "cash",
      paid: false,
      sessionId,
      waiterId: session.waiterId,
      demo: session.demo
    },
    now
  );
  return [next, next.orders[0].id];
}

function relabel(data: PanelData, sessionId: string): PanelData {
  const session = data.sessions.find((entry) => entry.id === sessionId);
  if (!session) return data;
  const label = sessionLabel(data, session);
  return { ...data, orders: data.orders.map((order) => (order.sessionId === sessionId ? { ...order, table: label } : order)) };
}

/** Moves a party (and its check) to another free table. */
export function transferSession(data: PanelData, sessionId: string, targetTableId: string): PanelData {
  if (sessionForTable(data, targetTableId)) return data;
  return relabel(patchSession(data, sessionId, { tableIds: [targetTableId] }), sessionId);
}

/** Joins a party with another table: links a free table, or combines two checks. */
export function mergeSessions(data: PanelData, sessionId: string, targetTableId: string): PanelData {
  const source = data.sessions.find((entry) => entry.id === sessionId);
  if (!source || source.tableIds.includes(targetTableId)) return data;
  const target = sessionForTable(data, targetTableId);
  if (!target) return relabel(patchSession(data, sessionId, { tableIds: [...source.tableIds, targetTableId] }), sessionId);
  const merged: TableSession = {
    ...target,
    tableIds: [...target.tableIds, ...source.tableIds],
    guests: target.guests + source.guests,
    openedAt: Math.min(target.openedAt, source.openedAt),
    pending: [...target.pending, ...source.pending],
    billAt: undefined
  };
  const next: PanelData = {
    ...data,
    sessions: data.sessions.filter((entry) => entry.id !== source.id).map((entry) => (entry.id === target.id ? merged : entry)),
    orders: data.orders.map((order) => (order.sessionId === source.id ? { ...order, sessionId: target.id } : order))
  };
  return relabel(next, target.id);
}

/** Unlinks merged tables, keeping the party at the first one. */
export function splitSession(data: PanelData, sessionId: string): PanelData {
  return relabel(patchSession(data, sessionId, (session) => ({ tableIds: session.tableIds.slice(0, 1) })), sessionId);
}

/** Charges the check: pending items are billed as served, every round is paid and the tables are freed. */
export function closeSession(data: PanelData, sessionId: string, payment: PaymentMethod, tip: number, now = Date.now()): PanelData {
  let next = data;
  const session = data.sessions.find((entry) => entry.id === sessionId);
  if (!session) return data;
  if (session.pending.length) {
    [next] = fireItems(next, sessionId, () => true, now);
  }
  const ids = new Set(sessionOrders(next, sessionId).map((order) => order.id));
  const last = next.orders.find((order) => ids.has(order.id));
  next = {
    ...next,
    orders: next.orders.map((order) =>
      ids.has(order.id)
        ? {
            ...order,
            paid: true,
            payment,
            status: "delivered",
            tip: order.id === last?.id && tip > 0 ? tip : order.tip,
            updatedAt: now,
            statusTimes: { ...order.statusTimes, delivered: order.statusTimes.delivered ?? now }
          }
        : order
    ),
    sessions: next.sessions.filter((entry) => entry.id !== sessionId)
  };
  return next;
}

export function tablesOf(data: PanelData, areaId?: string): FloorItem[] {
  return data.floor.items.filter((item) => item.kind === "table" && (!areaId || item.areaId === areaId));
}
