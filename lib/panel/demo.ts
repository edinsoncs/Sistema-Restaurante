import { profiles } from "@/lib/panel/config";
import { enrichItems, productCourse } from "@/lib/panel/kitchen";
import { fireItems } from "@/lib/panel/service";
import { orderTotal, uid } from "@/lib/panel/store";
import type { Channel, Course, Fulfillment, Order, OrderItem, OrderStatus, PanelData, PaymentMethod, Product, StaffMember, TableSession } from "@/lib/panel/types";

const names = ["Camila R.", "Diego M.", "Valentina S.", "Matías P.", "Sofía L.", "Benjamín T.", "Isidora G.", "Tomás V.", "Antonia F.", "Joaquín H.", "Martina C.", "Lucas A."];
const streets = ["Av. Italia 1240", "Los Leones 455", "Manuel Montt 980", "Irarrázaval 2210", "Condell 812", "Holanda 77", "Seminario 330", "Suecia 1505"];

/** Deterministic pseudo-random so the sample looks the same on every load. */
function random(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function pick<T>(list: T[], rand: () => number) {
  return list[Math.floor(rand() * list.length)];
}

/** Sample orders and drivers so the panel can be explored before real orders arrive. Marked as demo. */
export function withDemoData(data: PanelData, now = Date.now()): PanelData {
  const profile = profiles[data.businessType];
  const rand = random(42);
  const available = data.products.filter((product) => product.available);
  if (!available.length) return data;

  const drivers: StaffMember[] = profile.hasDelivery
    ? ["Pedro", "Javiera", "Nicolás"].map((name) => ({ id: uid(), name, role: "driver", phone: "", active: true, demo: true }))
    : [];

  const peakHours = data.businessType === "cafe" || data.businessType === "bakery" ? [8, 9, 10, 11, 13, 16, 17] : [12, 13, 14, 19, 20, 21, 22];
  const orders: Order[] = [];
  let number = data.nextOrderNumber;

  function makeOrder(createdAt: number, status: OrderStatus): Order {
    let fulfillment: Fulfillment = status === "onTheWay" ? "delivery" : pick(
      profile.fulfillments.flatMap((item, index) => Array(profile.fulfillments.length - index + 1).fill(item)),
      rand
    );
    // Live dine-in orders are represented by seated table sessions (see seatDemoTables).
    const live = status !== "delivered" && status !== "cancelled";
    if (live && fulfillment === "dineIn" && profile.hasTables) fulfillment = profile.fulfillments.find((item) => item !== "dineIn") ?? "pickup";
    const channels: Channel[] = profile.channels.filter((channel) =>
      fulfillment === "dineIn" ? channel === "waiter" || channel === "counter" : channel !== "waiter"
    );
    const channel = pick(channels.length ? channels : profile.channels, rand);
    const items = Array.from({ length: 1 + Math.floor(rand() * 3) }, () => {
      const product = pick(available, rand);
      return { productId: product.id, name: product.name, price: product.price, qty: 1 + Math.floor(rand() * 2) };
    });
    const routed = enrichItems(items, data).map((item) => ({ ...item, sentAt: createdAt }));
    const deliveryFee = fulfillment === "delivery" ? data.settings.deliveryFee : 0;
    const payment: PaymentMethod = channel === "web" || channel === "apps" ? "online" : pick(["cash", "card", "card", "transfer"], rand);
    const steps = profile.flow.filter((step) => step !== "onTheWay" || fulfillment === "delivery");
    const reached = status === "delivered" ? steps : steps.slice(0, Math.max(steps.indexOf(status), 0) + 1);
    const statusTimes: Order["statusTimes"] = {};
    reached.forEach((step, index) => {
      statusTimes[step] = createdAt + index * (6 + rand() * 6) * 60_000;
    });
    const driver = fulfillment === "delivery" && (status === "onTheWay" || status === "delivered") ? pick(drivers, rand) : null;
    return {
      id: uid(),
      number: number++,
      createdAt,
      updatedAt: createdAt,
      channel,
      fulfillment,
      status,
      customerName: pick(names, rand),
      customerPhone: `+56 9 ${Math.floor(1000 + rand() * 8999)} ${Math.floor(1000 + rand() * 8999)}`,
      address: fulfillment === "delivery" ? pick(streets, rand) : "",
      table: fulfillment === "dineIn" && profile.hasTables ? String(1 + Math.floor(rand() * data.settings.tables)) : "",
      note: "",
      items: routed,
      deliveryFee,
      total: orderTotal({ items: routed, deliveryFee }),
      payment,
      paid: payment === "online" || status === "delivered",
      driverId: driver?.id ?? null,
      statusTimes,
      demo: true
    };
  }

  // Past 60 days of completed orders (enough to compare 30 days against the previous 30).
  for (let day = 60; day >= 0; day--) {
    const weekend = [5, 6].includes(new Date(now - day * 86_400_000).getDay());
    const count = day === 0 ? 9 : (weekend ? 18 : 11) + Math.floor(rand() * 7);
    for (let index = 0; index < count; index++) {
      const date = new Date(now - day * 86_400_000);
      date.setHours(pick(peakHours, rand), Math.floor(rand() * 60), 0, 0);
      if (date.getTime() > now - 50 * 60_000) continue;
      orders.push(makeOrder(date.getTime(), rand() < 0.04 ? "cancelled" : "delivered"));
    }
  }

  // Live orders in progress right now.
  const live: [number, OrderStatus][] = [
    [2, "new"],
    [5, "new"],
    [9, "preparing"],
    [14, "preparing"],
    [18, profile.flow.includes("oven") ? "oven" : "preparing"],
    [22, "ready"],
    [27, "ready"],
    [31, profile.hasDelivery ? "onTheWay" : "ready"],
    [46, profile.hasDelivery ? "onTheWay" : "preparing"]
  ];
  // Oldest first so order numbers grow with time.
  [...live].reverse().forEach(([minutesAgo, status]) => orders.push(makeOrder(now - minutesAgo * 60_000, status)));

  orders.sort((a, b) => b.createdAt - a.createdAt);
  const waiters: StaffMember[] = profile.hasTables && profile.roles.includes("waiter")
    ? ["Carla", "Andrés"].map((name) => ({ id: uid(), name, role: "waiter", phone: "", active: true, demo: true }))
    : [];
  const next: PanelData = {
    ...data,
    orders: [...orders, ...data.orders],
    staff: [...data.staff, ...drivers, ...waiters],
    nextOrderNumber: number
  };
  return profile.hasTables ? seatDemoTables(next, waiters, now) : next;
}

/** Seats a few tables with checks in different stages so the floor plan can be explored. */
function seatDemoTables(data: PanelData, waiters: StaffMember[], now: number): PanelData {
  // Use the area with the most regular tables (a bar may start with a stools-only counter).
  const regular = data.floor.items.filter((item) => item.kind === "table" && item.seats > 1);
  const mainArea = data.floor.areas.map((area) => area.id).sort((a, b) => regular.filter((item) => item.areaId === b).length - regular.filter((item) => item.areaId === a).length)[0];
  const tables = regular.filter((item) => item.areaId === mainArea).sort((a, b) => Number(a.label) - Number(b.label));
  const stools = data.floor.items.filter((item) => item.kind === "table" && item.seats <= 1);
  const available = data.products.filter((product) => product.available);
  if (tables.length < 4 || !available.length) return data;

  const byCourse = (course: Course, index: number): Product => {
    const list = available.filter((product) => productCourse(product) === course);
    const pool = list.length ? list : available;
    return pool[index % pool.length];
  };
  const line = (course: Course, index: number, seat: number, extra: Partial<OrderItem> = {}): OrderItem => {
    const product = byCourse(course, index);
    return { productId: product.id, name: product.name, price: product.price, qty: 1, seat, course: productCourse(product), ...extra };
  };

  const es = data.language === "es";
  let next = data;
  const waiter = (index: number) => waiters[index % Math.max(waiters.length, 1)]?.id;

  function open(tableIds: string[], guests: number, minutesAgo: number, index: number, pending: OrderItem[], extra: Partial<TableSession> = {}) {
    const session: TableSession = { id: uid(), tableIds, guests, openedAt: now - minutesAgo * 60_000, waiterId: waiter(index), pending: enrichItems(pending, data), demo: true, ...extra };
    next = { ...next, sessions: [...next.sessions, session] };
    return session;
  }

  /** Fires the matching pending items as a round and moves it to a status. */
  function round(session: TableSession, match: (item: OrderItem) => boolean, minutesAgo: number, status: OrderStatus, doneItems = 0) {
    const at = now - minutesAgo * 60_000;
    const [fired, orderId] = fireItems(next, session.id, match, at);
    next = {
      ...fired,
      orders: fired.orders.map((order) => {
        if (order.id !== orderId) return order;
        const statusTimes: Order["statusTimes"] = { new: at };
        if (status !== "new") statusTimes.preparing = at + 2 * 60_000;
        if (status === "ready" || status === "delivered") statusTimes.ready = at + 9 * 60_000;
        if (status === "delivered") statusTimes.delivered = at + 11 * 60_000;
        return { ...order, status, statusTimes, items: order.items.map((item, index) => (index < doneItems ? { ...item, doneAt: at + 6 * 60_000 } : item)) };
      })
    };
  }

  // 1 · just seated, nothing ordered yet.
  open([tables[0].id], 2, 4, 0, []);

  // 2 · drinks served, starters + mains in the kitchen, desserts not fired yet.
  const busy = open([tables[2].id], 4, 26, 1, [
    line("drinks", 0, 1), line("drinks", 1, 2), line("drinks", 0, 3), line("drinks", 1, 4),
    line("starter", 0, 0, { qty: 2, modifiers: [es ? "Para compartir" : "To share"] }),
    line("main", 0, 1), line("main", 1, 2, { modifiers: [es ? "Sin cebolla" : "No onion"] }), line("main", 2, 3, { note: es ? "Alergia a frutos secos" : "Nut allergy" }), line("main", 3, 4),
    line("dessert", 0, 1), line("dessert", 0, 3)
  ]);
  round(busy, (item) => item.course === "drinks", 22, "delivered");
  round(busy, (item) => item.course === "starter" || item.course === "main", 12, "preparing", 2);

  // 3 · food ready to be served.
  const ready = open([tables[3].id], 3, 34, 0, [line("drinks", 2, 1), line("main", 1, 1), line("main", 2, 2), line("main", 0, 3, { modifiers: [es ? "A punto" : "Medium"] })]);
  round(ready, (item) => item.course === "drinks", 30, "delivered");
  round(ready, () => true, 19, "ready");

  // 4 · large party on merged tables, long stay, pre-bill printed.
  const big = open(
    [tables[5].id, tables[6].id].filter(Boolean),
    6,
    data.settings.longSeatedMinutes + 8,
    1,
    Array.from({ length: 6 }, (_, seat) => [line("drinks", seat, seat + 1), line("main", seat, seat + 1)]).flat().concat([line("dessert", 0, 0, { qty: 2 })]),
    {}
  );
  round(big, (item) => item.course === "drinks", data.settings.longSeatedMinutes + 4, "delivered");
  round(big, (item) => item.course !== "drinks", data.settings.longSeatedMinutes - 20, "delivered");
  next = { ...next, sessions: next.sessions.map((session) => (session.id === big.id ? { ...session, billAt: now - 3 * 60_000 } : session)) };

  // 5 · bar stool with a drink in progress.
  if (stools.length) {
    const stool = open([stools[1]?.id ?? stools[0].id], 1, 9, 0, [line("drinks", 3, 1)]);
    round(stool, () => true, 6, "preparing");
  }
  return next;
}

export function withoutDemoData(data: PanelData): PanelData {
  return {
    ...data,
    orders: data.orders.filter((order) => !order.demo),
    staff: data.staff.filter((member) => !member.demo),
    sessions: data.sessions.filter((session) => !session.demo)
  };
}
