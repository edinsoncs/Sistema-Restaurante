"use client";

import { useCallback, useEffect, useState } from "react";
import { loadSavedState, type InstallState } from "@/lib/installer";
import { allModules, defaultPermissions, profiles } from "@/lib/panel/config";
import { defaultFloor, gridFloor } from "@/lib/panel/floor";
import { uid } from "@/lib/panel/ids";
import { defaultCourseFor, defaultStationFor, defaultStations, enrichItems } from "@/lib/panel/kitchen";
import type { Order, PanelData, Product, Settings, StaffRole, TableSession } from "@/lib/panel/types";

export { uid };

export const PANEL_KEY = "sistema-restaurante-panel";
export const PANEL_VERSION = 2;

function menuFromTemplate(install: InstallState, stations: PanelData["stations"]): Product[] {
  const english = install.language !== "es";
  return profiles[install.businessType].menu.flatMap((group) =>
    group.items.map(([es, en, price]) => {
      // Route by both category names (and the dish name, e.g. salads → cold line) so detection works in every language.
      const categoryKey = `${group.category[0]} ${group.category[1]}`;
      return {
        id: uid(),
        name: english ? en : es,
        category: english ? group.category[1] : group.category[0],
        price,
        available: true,
        station: defaultStationFor(`${categoryKey} ${es} ${en}`, stations),
        course: defaultCourseFor(categoryKey)
      };
    })
  );
}

export function defaultSettings(businessType: InstallState["businessType"]): Settings {
  return {
    acceptingOnline: true,
    pickupMinutes: 20,
    deliveryMinutes: 40,
    deliveryFee: businessType === "pizzeria" ? 2.5 : 3,
    minOrder: 10,
    currency: "USD",
    tables: 12,
    expoTicket: true,
    ticketWidth: "80mm",
    printOnSend: false,
    receiptFooter: "",
    taxRate: 19,
    serviceCharge: 10,
    longSeatedMinutes: 90
  };
}

export function createPanelData(install: InstallState): PanelData {
  const english = install.language !== "es";
  const stations = defaultStations(install.businessType, english);
  const floor = profiles[install.businessType].hasTables ? defaultFloor(install.businessType, english) : { areas: [], items: [] };
  const settings = defaultSettings(install.businessType);
  const tableCount = floor.items.filter((item) => item.kind === "table").length;
  return {
    version: 2,
    businessType: install.businessType,
    language: install.language,
    businessName: install.restaurantName.trim() || "Sistema Restaurante",
    orders: [],
    products: menuFromTemplate(install, stations),
    staff: [{ id: uid(), name: install.username || "admin", role: "owner", phone: "", active: true }],
    permissions: defaultPermissions,
    settings: { ...settings, tables: tableCount || settings.tables },
    nextOrderNumber: 1001,
    floor,
    sessions: [],
    stations
  };
}

/**
 * Upgrades data saved by older versions without losing orders.
 * v1 → v2: stations, floor plan (generated from the table count), table sessions and print settings.
 */
export function migrate(raw: unknown): PanelData | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Partial<PanelData> & { version?: number };
  if (!data.businessType || !Array.isArray(data.orders)) return null;
  if (data.version === PANEL_VERSION && data.floor && data.sessions && data.stations) return data as PanelData;

  const english = data.language !== "es";
  const businessType = data.businessType;
  const profile = profiles[businessType] ?? profiles.restaurant;
  const stations = data.stations?.length ? data.stations : defaultStations(businessType, english);
  const settings: Settings = { ...defaultSettings(businessType), ...(data.settings ?? {}) };
  const products: Product[] = (data.products ?? []).map((product) => ({
    ...product,
    station: product.station && stations.some((station) => station.id === product.station) ? product.station : defaultStationFor(product.category, stations),
    course: product.course ?? defaultCourseFor(product.category)
  }));
  const floor = data.floor?.areas ? data.floor : profile.hasTables ? gridFloor(settings.tables, english) : { areas: [], items: [] };

  // Old permissions do not know the new modules: grant them to the roles that had "online".
  const permissions = { ...defaultPermissions, ...(data.permissions ?? {}) } as Record<StaffRole, PanelData["permissions"][StaffRole]>;
  (Object.keys(permissions) as StaffRole[]).forEach((role) => {
    permissions[role] = permissions[role].filter((module) => allModules.includes(module));
    if (role === "manager" && !permissions[role].includes("settings")) permissions[role] = [...permissions[role], "settings"];
  });

  // Open dine-in orders become seated table sessions so the floor shows them as occupied.
  const sessions: TableSession[] = data.sessions ?? [];
  const orders: Order[] = data.orders.map((order) => ({ ...order }));
  if (!data.sessions) {
    const open = orders.filter(
      (order) => order.fulfillment === "dineIn" && order.table && order.status !== "cancelled" && (order.status !== "delivered" || !order.paid)
    );
    const byTable = new Map<string, Order[]>();
    open.forEach((order) => byTable.set(order.table, [...(byTable.get(order.table) ?? []), order]));
    byTable.forEach((list, label) => {
      const table = floor.items.find((item) => item.kind === "table" && item.label === label);
      if (!table) return;
      const session: TableSession = {
        id: uid(),
        tableIds: [table.id],
        guests: Math.min(2, table.seats) || 2,
        openedAt: Math.min(...list.map((order) => order.createdAt)),
        pending: [],
        demo: list.every((order) => order.demo) || undefined
      };
      sessions.push(session);
      list.forEach((order) => {
        order.sessionId = session.id;
        order.items = order.items.map((item) => ({ ...item, sentAt: item.sentAt ?? order.createdAt }));
      });
    });
  }

  return {
    ...(data as PanelData),
    version: 2,
    orders,
    products,
    permissions,
    settings,
    floor,
    sessions,
    stations
  };
}

export function readPanelData(): PanelData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PANEL_KEY);
    return raw ? migrate(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function writePanelData(data: PanelData) {
  window.localStorage.setItem(PANEL_KEY, JSON.stringify(data));
}

export function clearPanelData() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(PANEL_KEY);
}

/**
 * Loads the panel data from localStorage, creating it from the installation the first time.
 * Keeps in sync with other tabs (e.g. the public order page) through the storage event.
 */
export function usePanelData() {
  const [data, setData] = useState<PanelData | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "notInstalled">("loading");

  useEffect(() => {
    const { installed, state } = loadSavedState();
    if (!installed) {
      setStatus("notInstalled");
      return;
    }
    const stored = window.localStorage.getItem(PANEL_KEY);
    let current = readPanelData();
    if (!current || current.businessType !== state.businessType) {
      current = createPanelData(state);
      writePanelData(current);
    } else if (stored && !stored.includes('"version":2')) {
      // Persist the upgraded shape once.
      writePanelData(current);
    }
    setData(current);
    setStatus("ready");

    function onStorage(event: StorageEvent) {
      if (event.key !== PANEL_KEY || !event.newValue) return;
      try {
        const next = migrate(JSON.parse(event.newValue));
        if (next) setData(next);
      } catch {
        /* ignore malformed data */
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const update = useCallback((recipe: (draft: PanelData) => PanelData) => {
    setData((previous) => {
      if (!previous) return previous;
      const next = recipe(previous);
      writePanelData(next);
      return next;
    });
  }, []);

  return { data, status, update };
}

export function orderTotal(order: Pick<Order, "items" | "deliveryFee">) {
  return order.items.reduce((sum, item) => sum + item.price * item.qty, 0) + order.deliveryFee;
}

/** Creates the next order and appends it to the data. Items are routed to prep stations. */
export function addOrder(
  data: PanelData,
  input: Omit<Order, "id" | "number" | "createdAt" | "updatedAt" | "status" | "statusTimes" | "total" | "driverId">,
  now = Date.now()
): PanelData {
  const items = enrichItems(input.items, data).map((item) => ({ ...item, sentAt: item.sentAt ?? now }));
  const order: Order = {
    ...input,
    items,
    id: uid(),
    number: data.nextOrderNumber,
    createdAt: now,
    updatedAt: now,
    status: "new",
    statusTimes: { new: now },
    driverId: null,
    total: orderTotal({ items, deliveryFee: input.deliveryFee })
  };
  return { ...data, orders: [order, ...data.orders], nextOrderNumber: data.nextOrderNumber + 1 };
}

export function updateOrder(data: PanelData, id: string, patch: Partial<Order>): PanelData {
  const now = Date.now();
  return {
    ...data,
    orders: data.orders.map((order) => {
      if (order.id !== id) return order;
      const statusTimes = patch.status ? { ...order.statusTimes, [patch.status]: now } : order.statusTimes;
      return { ...order, ...patch, statusTimes, updatedAt: now };
    })
  };
}
