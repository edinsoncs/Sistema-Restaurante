import type { BusinessType } from "@/lib/installer";
import { uid } from "@/lib/panel/ids";
import type { DecorKind, Floor, FloorArea, FloorItem, TableShape } from "@/lib/panel/types";

export const AREA_WIDTH = 1000;
export const AREA_HEIGHT = 640;
export const GRID = 10;

export type TablePreset = "sq2" | "sq4" | "rect6" | "rect8" | "round2" | "round4" | "round6" | "stool";

export const tablePresets: Record<TablePreset, { shape: TableShape; seats: number; w: number; h: number }> = {
  sq2: { shape: "square", seats: 2, w: 70, h: 70 },
  sq4: { shape: "square", seats: 4, w: 84, h: 84 },
  rect6: { shape: "rect", seats: 6, w: 150, h: 80 },
  rect8: { shape: "rect", seats: 8, w: 200, h: 84 },
  round2: { shape: "round", seats: 2, w: 64, h: 64 },
  round4: { shape: "round", seats: 4, w: 90, h: 90 },
  round6: { shape: "round", seats: 6, w: 116, h: 116 },
  stool: { shape: "round", seats: 1, w: 36, h: 36 }
};

export const decorPresets: Record<DecorKind, { w: number; h: number }> = {
  wall: { w: 200, h: 12 },
  bar: { w: 240, h: 56 },
  plant: { w: 40, h: 40 },
  door: { w: 100, h: 20 },
  window: { w: 160, h: 10 },
  kitchen: { w: 200, h: 56 },
  oven: { w: 90, h: 90 }
};

export const tableColors = ["#ffffff", "#f5efe6", "#fde68a", "#bbf7d0", "#bae6fd", "#fecdd3", "#ddd6fe", "#e7e5e4"];

export function isStool(item: Pick<FloorItem, "kind" | "seats" | "w" | "h">) {
  return item.kind === "table" && item.seats <= 1 && Math.max(item.w, item.h) <= 48;
}

export function makeTable(areaId: string, preset: TablePreset, label: string, x: number, y: number): FloorItem {
  const spec = tablePresets[preset];
  return { id: uid(), areaId, kind: "table", label, seats: spec.seats, shape: spec.shape, x, y, w: spec.w, h: spec.h, rotation: 0 };
}

export function makeDecor(areaId: string, decor: DecorKind, label: string, x: number, y: number, size?: { w: number; h: number }): FloorItem {
  const spec = size ?? decorPresets[decor];
  return { id: uid(), areaId, kind: "decor", decor, label, seats: 0, shape: decor === "plant" ? "round" : "rect", x, y, w: spec.w, h: spec.h, rotation: 0 };
}

/** Next free numeric label ("1", "2", …) among tables. */
export function nextTableLabel(items: FloorItem[], prefix = "") {
  const used = items
    .filter((item) => item.kind === "table" && item.label.startsWith(prefix))
    .map((item) => Number(item.label.slice(prefix.length)))
    .filter((value) => Number.isFinite(value));
  return `${prefix}${(used.length ? Math.max(...used) : 0) + 1}`;
}

/** Places table presets left to right, wrapping rows, and returns the bottom edge used. */
function flow(area: FloorArea, presets: TablePreset[], labels: string[], startY: number, items: FloorItem[], startX = 80, gap = 100) {
  let x = startX;
  let y = startY;
  let rowHeight = 0;
  presets.forEach((preset, index) => {
    const spec = tablePresets[preset];
    if (x + spec.w > area.width - 70 && x > startX) {
      x = startX;
      y += rowHeight + 110;
      rowHeight = 0;
    }
    items.push(makeTable(area.id, preset, labels[index], x, y));
    x += spec.w + gap;
    rowHeight = Math.max(rowHeight, spec.h);
  });
  return y + rowHeight;
}

function area(name: string): FloorArea {
  return { id: uid(), name, width: AREA_WIDTH, height: AREA_HEIGHT };
}

const numbered = (from: number, count: number) => Array.from({ length: count }, (_, index) => String(from + index));

/** Default floor plan for a business type. */
export function defaultFloor(type: BusinessType, english: boolean): Floor {
  const name = (es: string, en: string) => (english ? en : es);
  const items: FloorItem[] = [];
  const areas: FloorArea[] = [];
  const entrance = name("Entrada", "Entrance");

  const salonWithTerrace = (salon: TablePreset[], terrace: TablePreset[], kitchen: "kitchen" | "oven") => {
    const main = area(name("Salón", "Dining room"));
    const patio = area(name("Terraza", "Patio"));
    areas.push(main, patio);
    if (kitchen === "oven") items.push(makeDecor(main.id, "oven", name("Horno", "Oven"), 30, 20, { w: 100, h: 90 }));
    items.push(makeDecor(main.id, "kitchen", name("Pase de cocina", "Kitchen pass"), kitchen === "oven" ? 150 : 30, 20, { w: 220, h: 56 }));
    items.push(makeDecor(main.id, "bar", name("Barra", "Bar"), 700, 20, { w: 270, h: 56 }));
    items.push(makeDecor(main.id, "door", entrance, 450, 610));
    items.push(makeDecor(main.id, "plant", "", 20, 580), makeDecor(main.id, "plant", "", 940, 580));
    flow(main, salon, numbered(1, salon.length), 160, items);
    items.push(makeDecor(patio.id, "window", name("Ventanal", "Window"), 220, 10, { w: 560, h: 10 }));
    items.push(makeDecor(patio.id, "plant", "", 20, 20), makeDecor(patio.id, "plant", "", 940, 20), makeDecor(patio.id, "plant", "", 20, 580), makeDecor(patio.id, "plant", "", 940, 580));
    flow(patio, terrace, numbered(salon.length + 1, terrace.length), 110, items, 110, 120);
  };

  const counterArea = (title: string, stools: number, prefix: string) => {
    const counter = { ...area(title), height: 380 };
    areas.push(counter);
    const width = Math.min(820, stools * 70 + 120);
    const left = (AREA_WIDTH - width) / 2;
    items.push(makeDecor(counter.id, "bar", name("Barra", "Bar counter"), left, 90, { w: width, h: 64 }));
    items.push(makeDecor(counter.id, "wall", "", left - 20, 40, { w: width + 40, h: 12 }));
    Array.from({ length: stools }).forEach((_, index) => items.push(makeTable(counter.id, "stool", `${prefix}${index + 1}`, left + 60 + index * 70, 190)));
    items.push(makeDecor(counter.id, "door", entrance, 450, counter.height - 30));
    items.push(makeDecor(counter.id, "plant", "", 20, counter.height - 60), makeDecor(counter.id, "plant", "", 940, counter.height - 60));
    return counter;
  };

  switch (type) {
    case "restaurant":
      salonWithTerrace(["sq2", "sq2", "sq4", "sq4", "round4", "rect6", "rect6", "rect8"], ["round2", "round2", "round2", "round4", "round4", "sq4"], "kitchen");
      break;
    case "pizzeria":
      salonWithTerrace(["sq2", "sq4", "sq4", "sq4", "rect6", "rect6", "round4"], ["round2", "round2", "round2", "round4", "round4"], "oven");
      break;
    case "bar": {
      counterArea(name("Barra", "Bar"), 8, "B");
      const lounge = area(name("Salón", "Lounge"));
      areas.push(lounge);
      items.push(makeDecor(lounge.id, "plant", "", 20, 20), makeDecor(lounge.id, "plant", "", 940, 20));
      flow(lounge, ["round2", "round2", "round2", "round2", "round4", "round4", "rect6", "rect8"], numbered(1, 8), 100, items);
      break;
    }
    case "cafe": {
      const room = area(name("Salón", "Seating"));
      areas.push(room);
      items.push(makeDecor(room.id, "bar", name("Barra de café", "Coffee bar"), 640, 20, { w: 330, h: 60 }));
      items.push(makeDecor(room.id, "window", name("Vitrina", "Display"), 30, 20, { w: 300, h: 10 }));
      items.push(makeDecor(room.id, "door", entrance, 450, 610), makeDecor(room.id, "plant", "", 20, 580), makeDecor(room.id, "plant", "", 940, 580));
      flow(room, ["round2", "round2", "round2", "round2", "round2", "sq2", "sq2", "sq4", "sq4"], numbered(1, 9), 160, items);
      counterArea(name("Barra", "Counter"), 6, "B");
      break;
    }
    case "fastFood": {
      const room = area(name("Comedor", "Dining area"));
      areas.push(room);
      items.push(makeDecor(room.id, "kitchen", name("Mostrador", "Counter"), 300, 20, { w: 400, h: 60 }));
      items.push(makeDecor(room.id, "door", entrance, 450, 610));
      flow(room, ["sq2", "sq2", "sq2", "sq2", "sq4", "sq4", "sq4", "rect6"], numbered(1, 8), 170, items);
      break;
    }
    default:
      areas.push(area(name("Salón", "Dining room")));
  }
  return { areas, items };
}

/** Floor generated from a plain table count (used when upgrading old data). */
export function gridFloor(count: number, english: boolean): Floor {
  const main = area(english ? "Dining room" : "Salón");
  const items: FloorItem[] = [makeDecor(main.id, "bar", english ? "Bar" : "Barra", 700, 20, { w: 270, h: 56 }), makeDecor(main.id, "door", english ? "Entrance" : "Entrada", 450, 0)];
  const cycle: TablePreset[] = ["sq2", "sq4", "sq4", "rect6", "sq2", "round4"];
  const presets = Array.from({ length: Math.max(1, Math.min(count, 80)) }, (_, index) => cycle[index % cycle.length]);
  const bottom = flow(main, presets, numbered(1, presets.length), 150, items);
  main.height = Math.max(AREA_HEIGHT, bottom + 110);
  const door = items[1];
  door.y = main.height - 30;
  return { areas: [main], items };
}

/* ---------- geometry ---------- */

export type Chair = { x: number; y: number; w: number; h: number; rotation: number };

const CHAIR_W = 22;
const CHAIR_H = 14;
const CHAIR_GAP = 5;

/** Chairs around a table in local (unrotated) coordinates relative to the table's top-left corner. */
export function chairLayout(item: Pick<FloorItem, "kind" | "shape" | "seats" | "w" | "h">): Chair[] {
  if (item.kind !== "table" || item.seats <= 0 || isStool(item)) return [];
  const { w, h, seats } = item;
  if (item.shape === "round") {
    const rx = w / 2 + CHAIR_GAP + CHAIR_H / 2;
    const ry = h / 2 + CHAIR_GAP + CHAIR_H / 2;
    return Array.from({ length: seats }, (_, index) => {
      const angle = (index / seats) * Math.PI * 2 - Math.PI / 2;
      const cx = w / 2 + Math.cos(angle) * rx;
      const cy = h / 2 + Math.sin(angle) * ry;
      return { x: cx - CHAIR_W / 2, y: cy - CHAIR_H / 2, w: CHAIR_W, h: CHAIR_H, rotation: (angle * 180) / Math.PI + 90 };
    });
  }
  const counts = { top: 0, bottom: 0, left: 0, right: 0 };
  const horizontal = w >= h;
  if (item.shape === "square" || Math.abs(w - h) < 8) {
    const order: (keyof typeof counts)[] = horizontal ? ["top", "bottom", "left", "right"] : ["left", "right", "top", "bottom"];
    for (let index = 0; index < seats; index++) counts[order[index % 4]]++;
  } else {
    const [long1, long2, short1, short2]: (keyof typeof counts)[] = horizontal ? ["top", "bottom", "left", "right"] : ["left", "right", "top", "bottom"];
    let rest = seats;
    if (seats >= 5) {
      counts[short1] = 1;
      counts[short2] = 1;
      rest -= 2;
    }
    counts[long1] = Math.ceil(rest / 2);
    counts[long2] = Math.floor(rest / 2);
  }
  const chairs: Chair[] = [];
  const along = (n: number, length: number) => Array.from({ length: n }, (_, index) => (length * (index + 0.5)) / n);
  along(counts.top, w).forEach((cx) => chairs.push({ x: cx - CHAIR_W / 2, y: -CHAIR_GAP - CHAIR_H, w: CHAIR_W, h: CHAIR_H, rotation: 0 }));
  along(counts.right, h).forEach((cy) => chairs.push({ x: w + CHAIR_GAP + CHAIR_H / 2 - CHAIR_W / 2, y: cy - CHAIR_H / 2, w: CHAIR_W, h: CHAIR_H, rotation: 90 }));
  along(counts.bottom, w).reverse().forEach((cx) => chairs.push({ x: cx - CHAIR_W / 2, y: h + CHAIR_GAP, w: CHAIR_W, h: CHAIR_H, rotation: 180 }));
  along(counts.left, h).reverse().forEach((cy) => chairs.push({ x: -CHAIR_GAP - CHAIR_H / 2 - CHAIR_W / 2, y: cy - CHAIR_H / 2, w: CHAIR_W, h: CHAIR_H, rotation: 270 }));
  return chairs;
}

/** Axis-aligned bounding box of a (possibly rotated) item. */
export function bounds(item: Pick<FloorItem, "x" | "y" | "w" | "h" | "rotation">) {
  const angle = ((item.rotation % 180) + 180) % 180;
  const rad = (angle * Math.PI) / 180;
  const bw = Math.abs(item.w * Math.cos(rad)) + Math.abs(item.h * Math.sin(rad));
  const bh = Math.abs(item.w * Math.sin(rad)) + Math.abs(item.h * Math.cos(rad));
  const cx = item.x + item.w / 2;
  const cy = item.y + item.h / 2;
  return { left: cx - bw / 2, top: cy - bh / 2, right: cx + bw / 2, bottom: cy + bh / 2, cx, cy };
}
