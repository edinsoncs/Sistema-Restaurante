import { courses, itemCourse, itemStation, sortForTicket } from "@/lib/panel/kitchen";
import { fill, type Dict } from "@/lib/panel/i18n";
import { itemsTotal, sessionLabel, sessionOrders } from "@/lib/panel/service";
import type { Order, OrderItem, PanelData, PaymentMethod, TableSession } from "@/lib/panel/types";
import { escapeHtml as esc, type PrintDoc, type PrintWidth } from "@/components/panel/print/print";

export type TicketContext = { data: PanelData; t: Dict; money: (value: number) => string };

function time(timestamp: number, language: string) {
  return new Date(timestamp).toLocaleTimeString(language === "es" ? "es-419" : "en-US", { hour: "2-digit", minute: "2-digit" });
}

function dateTime(timestamp: number, language: string) {
  return new Date(timestamp).toLocaleString(language === "es" ? "es-419" : "en-US", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function seatTag(item: OrderItem, t: Dict) {
  return item.seat ? fill(t.check.seatN, { n: item.seat }) : t.print.shared.slice(0, 4);
}

function itemLines(items: OrderItem[], ctx: TicketContext, options: { fireMarker: boolean; showStation?: boolean }) {
  const { t, data } = ctx;
  const sorted = sortForTicket(items.map((item) => ({ ...item, course: itemCourse(item, data) })));
  return courses
    .map((course) => {
      const group = sorted.filter((item) => item.course === course);
      if (!group.length) return "";
      const head = `<div class="course">${esc(t.courses[course])}${options.fireMarker && course !== "drinks" ? ` <span class="fire">${esc(t.print.fire)}</span>` : ""}</div>`;
      const lines = group
        .map((item) => {
          const station = options.showStation ? data.stations.find((entry) => entry.id === itemStation(item, data))?.name ?? "" : "";
          const mods = [...(item.modifiers ?? []), ...(station ? [`[${station}]`] : [])];
          return `<div class="item"><span class="qty">${item.qty}</span><span class="name">${esc(item.name)}</span><span class="seat">${esc(seatTag(item, t))}</span></div>${
            mods.length ? `<div class="mods">${mods.map((mod) => `<div>${esc(mod)}</div>`).join("")}</div>` : ""
          }${item.note ? `<div class="note">${esc(item.note)}</div>` : ""}`;
        })
        .join("");
      return head + lines;
    })
    .join("");
}

function orderHeading(order: Order, ctx: TicketContext) {
  const { data, t } = ctx;
  const session = order.sessionId ? data.sessions.find((entry) => entry.id === order.sessionId) : undefined;
  const waiter = data.staff.find((member) => member.id === (order.waiterId ?? session?.waiterId));
  const lang = data.language;
  if (order.fulfillment === "dineIn") {
    const label = session ? sessionLabel(data, session) : order.table;
    const meta = [session ? `${t.print.guests} ${session.guests}` : "", waiter ? `${t.print.waiter} ${waiter.name}` : ""].filter(Boolean).join(" · ");
    return `<div class="row"><span class="xl">${esc(t.check.table.toUpperCase())} ${esc(label || "—")}</span><span class="right bold">#${order.number}<br><span class="small">${time(order.createdAt, lang)}</span></span></div>${
      meta ? `<div class="small bold">${esc(meta)}</div>` : ""
    }`;
  }
  const kind = order.fulfillment === "delivery" ? t.print.deliveryTicket : t.print.pickupTicket;
  return `<div class="row"><span class="xl">#${order.number}</span><span class="right bold">${esc(kind)}<br><span class="small">${time(order.createdAt, lang)}</span></span></div>${
    order.customerName ? `<div class="bold">${esc(order.customerName)}</div>` : ""
  }`;
}

/** One kitchen ticket per prep station, plus the optional expo ticket with everything. */
export function stationDocs(order: Order, ctx: TicketContext, options: { reprint?: boolean; includeExpo?: boolean } = {}): PrintDoc[] {
  const { data, t } = ctx;
  const items = order.items.map((item) => ({ ...item, station: itemStation(item, data) }));
  // A follow-up round for a table that already ordered is a "fire" command for its courses.
  const earlier = order.sessionId ? sessionOrders(data, order.sessionId).filter((entry) => entry.createdAt < order.createdAt).length : 0;
  const fireMarker = order.fulfillment === "dineIn" && earlier > 0;
  const footer = (list: OrderItem[]) =>
    `<hr class="rule"><div class="row small"><span>${list.reduce((sum, item) => sum + item.qty, 0)} ${esc(t.print.items.toLowerCase())}</span><span>${dateTime(Date.now(), data.language)}</span></div>`;
  const reprint = options.reprint ? `<div class="box">${esc(t.print.reprint)}</div>` : "";
  const noteBlock = order.note ? `<div class="note" style="margin-left:0">${esc(order.note)}</div>` : "";

  const docs: PrintDoc[] = data.stations
    .map((station): PrintDoc | null => {
      const own = items.filter((item) => item.station === station.id);
      if (!own.length) return null;
      const width: PrintWidth = station.printer === "none" ? data.settings.ticketWidth : station.printer;
      const html = `<div class="center small muted">${esc(data.businessName)}</div><div class="center" style="margin:1.5mm 0 2.5mm"><span class="inv big">${esc(
        station.name.toUpperCase()
      )}</span></div>${orderHeading(order, ctx)}${reprint}${noteBlock}<hr class="rule solid">${itemLines(own, ctx, { fireMarker })}${footer(own)}`;
      return { id: `${order.id}-${station.id}`, label: station.name, width, html };
    })
    .filter((doc): doc is PrintDoc => doc !== null);

  if ((options.includeExpo ?? data.settings.expoTicket) && items.length) {
    const html = `<div class="center small muted">${esc(data.businessName)}</div><div class="center" style="margin:1.5mm 0 2.5mm"><span class="inv big">EXPO</span></div>${orderHeading(order, ctx)}${reprint}${noteBlock}<hr class="rule solid">${itemLines(items, ctx, {
      fireMarker,
      showStation: true
    })}${footer(items)}`;
    docs.push({ id: `${order.id}-expo`, label: t.print.expo, width: data.settings.ticketWidth, html });
  }
  return docs;
}

export type SplitMode = { mode: "none" } | { mode: "seat" } | { mode: "even"; parts: number };

function businessHeader(ctx: TicketContext, title: string) {
  return `<div class="center big">${esc(ctx.data.businessName)}</div><div class="center small muted" style="margin-top:.5mm">${esc(ctx.t.business[ctx.data.businessType])}</div><div class="center" style="margin:2.5mm 0"><span class="inv bold">${esc(title)}</span></div>`;
}

/** Groups equal products so the customer sees "2 × Latte" instead of two lines. */
function grouped(items: OrderItem[]) {
  const map = new Map<string, { name: string; qty: number; total: number }>();
  items.forEach((item) => {
    const key = `${item.productId}-${item.price}`;
    const entry = map.get(key) ?? { name: item.name, qty: 0, total: 0 };
    entry.qty += item.qty;
    entry.total += item.qty * item.price;
    map.set(key, entry);
  });
  return Array.from(map.values());
}

function lineRows(items: OrderItem[], money: TicketContext["money"]) {
  return grouped(items)
    .map((line) => `<div class="line"><span class="bold">${line.qty}</span><span>${esc(line.name)}</span><span class="right">${money(line.total)}</span></div>`)
    .join("");
}

function taxLine(total: number, ctx: TicketContext) {
  const rate = ctx.data.settings.taxRate;
  if (!rate) return "";
  const tax = total - total / (1 + rate / 100);
  return `<div class="row small muted"><span>${esc(fill(ctx.t.print.taxIncluded, { n: rate }))}</span><span>${ctx.money(tax)}</span></div>`;
}

export function sessionItems(data: PanelData, session: TableSession) {
  return [...sessionOrders(data, session.id).flatMap((order) => order.items), ...session.pending];
}

/** Customer pre-bill (precuenta) with optional split by seat or evenly. */
export function preBillDoc(session: TableSession, ctx: TicketContext, split: SplitMode): PrintDoc {
  const { data, t, money } = ctx;
  const items = sessionItems(data, session);
  const total = itemsTotal(items);
  const waiter = data.staff.find((member) => member.id === session.waiterId);
  const rate = data.settings.serviceCharge;
  const tip = rate ? total * (rate / 100) : 0;
  let body = "";
  if (split.mode === "seat") {
    const seats = Array.from(new Set(items.map((item) => item.seat ?? 0))).sort((a, b) => (a || 99) - (b || 99));
    const shared = items.filter((item) => !item.seat);
    const sharedEach = session.guests ? itemsTotal(shared) / session.guests : 0;
    body = seats
      .map((seat) => {
        const own = items.filter((item) => (item.seat ?? 0) === seat);
        const title = seat ? fill(t.print.seat, { n: seat }) : t.check.seatShared;
        return `<div class="seatHead">${esc(title)}</div>${lineRows(own, money)}<div class="row bold"><span></span><span>${money(itemsTotal(own))}</span></div>`;
      })
      .join("");
    if (shared.length && session.guests > 1) body += `<hr class="rule"><div class="row small"><span>${esc(t.check.seatShared)} ÷ ${session.guests}</span><span>${money(sharedEach)}</span></div>`;
  } else {
    body = lineRows(items, money);
  }
  const evenLine = split.mode === "even" && split.parts > 1 ? `<div class="box">${esc(fill(t.print.split, { n: split.parts, amount: money(total / split.parts) }))}</div>` : "";
  const html = `${businessHeader(ctx, t.print.preBill)}<div class="row bold"><span class="big">${esc(t.check.table)} ${esc(sessionLabel(data, session))}</span><span>${t.print.guests} ${session.guests}</span></div><div class="row small"><span>${
    waiter ? `${esc(t.print.waiter)} ${esc(waiter.name)}` : ""
  }</span><span>${dateTime(Date.now(), data.language)}</span></div><hr class="rule solid">${body}<hr class="rule"><div class="row"><span>${esc(t.print.subtotal)}</span><span>${money(total)}</span></div>${taxLine(
    total,
    ctx
  )}${rate ? `<div class="row"><span>${esc(fill(t.print.suggestedTip, { n: rate }))}</span><span>${money(tip)}</span></div>` : ""}<hr class="rule solid"><div class="row total"><span>${esc(t.total.toUpperCase())}</span><span>${money(total)}</span></div>${
    rate ? `<div class="row bold"><span>${esc(t.print.totalWithTip)}</span><span>${money(total + tip)}</span></div>` : ""
  }${evenLine}<hr class="rule"><div class="center small muted">${esc(t.print.preBillNote)}</div>`;
  return { id: `prebill-${session.id}`, label: t.check.preBill, width: data.settings.ticketWidth, html };
}

/** Final receipt for one or more orders (a whole table, or a single takeaway / delivery order). */
export function receiptDoc(orders: Order[], ctx: TicketContext, options: { payment: PaymentMethod; tip: number; label?: string }): PrintDoc {
  const { data, t, money } = ctx;
  const items = orders.flatMap((order) => order.items);
  const fees = orders.reduce((sum, order) => sum + order.deliveryFee, 0);
  const total = itemsTotal(items) + fees;
  const first = orders[0];
  const title = options.label ?? (first?.fulfillment === "dineIn" ? `${t.check.table} ${first.table}` : `#${first?.number ?? ""}`);
  const html = `${businessHeader(ctx, t.print.receipt)}<div class="row bold"><span class="big">${esc(title)}</span><span>#${orders.map((order) => order.number).join(", #")}</span></div><div class="small">${dateTime(
    Date.now(),
    data.language
  )}</div><hr class="rule solid">${lineRows(items, money)}${fees ? `<div class="line"><span></span><span>${esc(t.shipping)}</span><span class="right">${money(fees)}</span></div>` : ""}<hr class="rule"><div class="row"><span>${esc(
    t.print.subtotal
  )}</span><span>${money(total)}</span></div>${taxLine(total, ctx)}${options.tip ? `<div class="row"><span>${esc(t.print.tip)}</span><span>${money(options.tip)}</span></div>` : ""}<hr class="rule solid"><div class="row total"><span>${esc(
    t.total.toUpperCase()
  )}</span><span>${money(total + options.tip)}</span></div><div class="row small"><span>${esc(t.print.payment)}</span><span class="bold">${esc(t.payment[options.payment])}</span></div><div class="center" style="margin:5mm 0 3mm"><span class="stamp">${esc(
    t.print.paidStamp
  )}</span></div><div class="center small">${esc(data.settings.receiptFooter || t.print.thanks)}</div>`;
  return { id: `receipt-${orders.map((order) => order.id).join("-")}`, label: t.print.receipt, width: data.settings.ticketWidth, html };
}

/** Bag ticket for delivery orders: big number, address, phone and how much to collect. */
export function deliveryDoc(order: Order, ctx: TicketContext): PrintDoc {
  const { data, t, money } = ctx;
  const driver = data.staff.find((member) => member.id === order.driverId);
  const html = `<div class="center small muted">${esc(data.businessName)}</div><div class="center" style="margin:1.5mm 0"><span class="inv big">${esc(
    order.fulfillment === "delivery" ? t.print.deliveryTicket : t.print.pickupTicket
  )}</span></div><div class="center xl" style="font-size:3.2em;margin:2mm 0">#${order.number}</div><div class="big">${esc(order.customerName || "—")}</div>${
    order.customerPhone ? `<div class="bold">${esc(order.customerPhone)}</div>` : ""
  }${order.address ? `<div class="box" style="text-align:left;font-size:1.15em">${esc(order.address)}</div>` : ""}${order.note ? `<div class="note" style="margin-left:0">${esc(order.note)}</div>` : ""}${
    driver ? `<div class="small">${esc(t.roles.driver)}: <b>${esc(driver.name)}</b></div>` : ""
  }<hr class="rule solid">${lineRows(order.items, money)}${order.deliveryFee ? `<div class="line"><span></span><span>${esc(t.shipping)}</span><span class="right">${money(order.deliveryFee)}</span></div>` : ""}<hr class="rule"><div class="row total"><span>${esc(
    t.total.toUpperCase()
  )}</span><span>${money(order.total)}</span></div>${
    order.paid
      ? `<div class="center" style="margin:3mm 0"><span class="stamp">${esc(t.print.paidOnline)}</span></div>`
      : `<div class="box" style="font-size:1.2em">${esc(t.print.collect)}<br>${money(order.total)} · ${esc(t.payment[order.payment])}</div>`
  }<div class="center small muted">${dateTime(order.createdAt, data.language)}</div>`;
  return { id: `delivery-${order.id}`, label: order.fulfillment === "delivery" ? t.print.deliveryTicket : t.print.pickupTicket, width: data.settings.ticketWidth, html };
}
