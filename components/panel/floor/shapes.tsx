"use client";

import clsx from "clsx";
import { ChefHat, DoorOpen, Flame, Sprout } from "lucide-react";
import { chairLayout, isStool } from "@/lib/panel/floor";
import type { TableState } from "@/lib/panel/service";
import type { FloorItem } from "@/lib/panel/types";

export type TableLive = {
  state: TableState;
  guests: number;
  long: boolean;
  minutes: number;
  total: string;
  waiter?: string;
  merged?: boolean;
};

const stateStyle: Record<TableState, { body: string; text: string; chair: string }> = {
  free: { body: "bg-white border-stone-300", text: "text-stone-700", chair: "bg-ink" },
  seated: { body: "bg-sky-100 border-sky-400", text: "text-sky-950", chair: "bg-sky-700" },
  ordered: { body: "bg-amber-100 border-amber-400", text: "text-amber-950", chair: "bg-amber-700" },
  ready: { body: "bg-emerald-100 border-emerald-500", text: "text-emerald-950", chair: "bg-emerald-700" },
  check: { body: "bg-violet-100 border-violet-500", text: "text-violet-950", chair: "bg-violet-700" }
};

export const legendDot: Record<TableState, string> = {
  free: "bg-white ring-1 ring-stone-300",
  seated: "bg-sky-300",
  ordered: "bg-amber-300",
  ready: "bg-emerald-400",
  check: "bg-violet-400"
};

/** A table (with its chairs) or a decor element, positioned in floor units. */
export function FloorItemView({
  item,
  mode,
  selected,
  live,
  highlight,
  dimmed,
  onPointerDown,
  onDoubleClick,
  children
}: {
  item: FloorItem;
  mode: "edit" | "service";
  selected?: boolean;
  live?: TableLive | null;
  highlight?: boolean;
  dimmed?: boolean;
  onPointerDown?: (event: React.PointerEvent<HTMLDivElement>) => void;
  onDoubleClick?: () => void;
  children?: React.ReactNode;
}) {
  const style: React.CSSProperties = {
    left: item.x,
    top: item.y,
    width: item.w,
    height: item.h,
    transform: item.rotation ? `rotate(${item.rotation}deg)` : undefined
  };
  const interactive = mode === "edit" || item.kind === "table";

  return (
    <div
      data-floor-item={item.id}
      data-label={item.label}
      data-kind={item.kind}
      data-state={live?.state ?? (item.kind === "table" ? "free" : undefined)}
      onPointerDown={onPointerDown}
      onDoubleClick={onDoubleClick}
      style={style}
      className={clsx(
        "absolute select-none touch-none",
        interactive ? (mode === "edit" ? "cursor-move" : "cursor-pointer") : "pointer-events-none",
        dimmed && "opacity-40",
        item.kind === "decor" ? "z-0" : "z-10",
        selected && "z-20"
      )}
    >
      {item.kind === "table" ? <TableBody item={item} mode={mode} live={live} selected={selected} highlight={highlight} /> : <DecorBody item={item} selected={selected} />}
      {children}
    </div>
  );
}

function TableBody({ item, mode, live, selected, highlight }: { item: FloorItem; mode: "edit" | "service"; live?: TableLive | null; selected?: boolean; highlight?: boolean }) {
  const chairs = chairLayout(item);
  const state = live?.state ?? "free";
  const tone = stateStyle[state];
  const stool = isStool(item);
  const min = Math.min(item.w, item.h);
  const labelSize = stool ? 12 : Math.max(14, Math.min(26, min * 0.3));
  const occupied = live && state !== "free";
  const radius = item.shape === "round" ? "50%" : stool ? "50%" : Math.min(14, min * 0.16);
  const custom = mode === "edit" || state === "free" ? item.color : undefined;

  return (
    <>
      {chairs.map((chair, index) => {
        const filled = occupied && index < (live?.guests ?? 0);
        return (
          <span
            key={index}
            className={clsx(
              "absolute rounded-[6px] border transition-colors",
              mode === "edit" ? "border-stone-300 bg-stone-200" : filled ? clsx(tone.chair, "border-transparent") : "border-stone-300 bg-white"
            )}
            style={{ left: chair.x, top: chair.y, width: chair.w, height: chair.h, transform: `rotate(${chair.rotation}deg)` }}
          />
        );
      })}
      {state === "ready" && mode === "service" ? (
        <span className="pointer-events-none absolute -inset-2 animate-pulse border-4 border-emerald-400/70" style={{ borderRadius: item.shape === "round" ? "50%" : 18 }} />
      ) : null}
      <div
        className={clsx(
          "absolute inset-0 flex items-center justify-center border-2 shadow-[0_2px_0_rgba(33,24,13,0.06),0_6px_14px_-8px_rgba(33,24,13,0.35)] transition-[background-color,border-color,box-shadow]",
          mode === "edit" ? "border-stone-300 bg-white" : tone.body,
          live?.long && "outline outline-[3px] outline-offset-[5px] outline-rose-500",
          highlight && "ring-4 ring-saffron ring-offset-2",
          selected && "!border-saffron ring-4 ring-saffron/30"
        )}
        style={{ borderRadius: radius, backgroundColor: custom }}
      >
        <div className={clsx("pointer-events-none flex flex-col items-center leading-none", mode === "service" ? tone.text : "text-stone-700")} style={{ transform: item.rotation ? `rotate(${-item.rotation}deg)` : undefined }}>
          <span className="font-display font-medium tabular-nums" style={{ fontSize: labelSize }}>
            {item.label}
          </span>
          {mode === "edit" && !stool ? <span className="mt-1 text-[10px] font-semibold text-stone-400">{item.seats}p</span> : null}
          {mode === "service" && occupied && !stool ? (
            <>
              <span className="mt-1 text-[11px] font-bold tabular-nums opacity-75">{live!.minutes}′</span>
              {min >= 64 && live!.total ? <span className="mt-0.5 text-[11px] font-bold tabular-nums">{live!.total}</span> : null}
            </>
          ) : null}
        </div>
      </div>
      {mode === "service" && occupied && live?.waiter ? (
        <span
          className="pointer-events-none absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[10px] font-bold text-white ring-2 ring-white"
          style={{ transform: item.rotation ? `rotate(${-item.rotation}deg)` : undefined }}
        >
          {live.waiter}
        </span>
      ) : null}
      {mode === "service" && occupied && stool ? (
        <span className={clsx("pointer-events-none absolute -bottom-1 left-1/2 h-1.5 w-4 -translate-x-1/2 rounded-full", tone.chair)} />
      ) : null}
    </>
  );
}

function DecorBody({ item, selected }: { item: FloorItem; selected?: boolean }) {
  const ring = selected ? "ring-4 ring-saffron/40 outline outline-2 outline-saffron" : "";
  const label = item.label ? (
    <span
      className={clsx("pointer-events-none truncate px-2 font-bold uppercase", item.decor === "door" ? "text-[9px] tracking-[0.08em]" : "text-[11px] tracking-[0.14em]")}
      style={{ transform: item.rotation ? `rotate(${-item.rotation}deg)` : undefined }}
    >
      {item.label}
    </span>
  ) : null;
  switch (item.decor) {
    case "wall":
      return <div className={clsx("absolute inset-0 rounded-[3px] bg-stone-700", ring)} style={{ backgroundColor: item.color }} />;
    case "window":
      return <div className={clsx("absolute inset-0 rounded-[3px] border border-sky-300 bg-sky-100", ring)} />;
    case "plant":
      return (
        <div className={clsx("absolute inset-0 flex items-center justify-center rounded-full bg-emerald-100 text-emerald-700 ring-1 ring-emerald-300", ring)}>
          <Sprout style={{ width: item.w * 0.55, height: item.h * 0.55 }} />
        </div>
      );
    case "door":
      return (
        <div className={clsx("absolute inset-0 flex items-center justify-center gap-1.5 rounded-md border-2 border-dashed border-stone-400 bg-cream text-stone-500", ring)}>
          {item.h >= 14 ? <DoorOpen className="h-3.5 w-3.5 shrink-0" /> : null}
          {item.h >= 14 ? label : null}
        </div>
      );
    case "kitchen":
      return (
        <div
          className={clsx("absolute inset-0 flex items-center justify-center gap-2 rounded-xl border border-stone-300 text-stone-600", ring)}
          style={{ background: "repeating-linear-gradient(135deg, #ece6dc 0 8px, #e4ddd1 8px 16px)" }}
        >
          <ChefHat className="h-4 w-4 shrink-0" />
          {label}
        </div>
      );
    case "oven":
      return (
        <div className={clsx("absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-[40%_40%_14px_14px] border-2 border-orange-300 bg-orange-100 text-orange-700", ring)}>
          <Flame className="h-5 w-5" />
          {label}
        </div>
      );
    case "bar":
    default:
      return (
        <div
          className={clsx("absolute inset-0 flex items-center justify-center rounded-2xl text-amber-50 shadow-[inset_0_-4px_0_rgba(0,0,0,0.2)]", ring)}
          style={{ background: item.color ?? "linear-gradient(180deg, #6b4a2f, #4a3220)" }}
        >
          {label}
        </div>
      );
  }
}

/** Tiny SVG preview used by the palette buttons. */
export function PresetIcon({ shape, seats, w, h }: { shape: "square" | "rect" | "round"; seats: number; w: number; h: number }) {
  const item = { kind: "table" as const, shape, seats, w, h };
  const chairs = chairLayout(item);
  const pad = 24;
  const vbW = w + pad * 2;
  const vbH = h + pad * 2;
  const stool = isStool(item);
  return (
    <svg viewBox={`0 0 ${Math.max(vbW, vbH)} ${Math.max(vbW, vbH)}`} className="h-10 w-10">
      <g transform={`translate(${(Math.max(vbW, vbH) - vbW) / 2 + pad}, ${(Math.max(vbW, vbH) - vbH) / 2 + pad})`}>
        {chairs.map((chair, index) => (
          <rect
            key={index}
            x={chair.x}
            y={chair.y}
            width={chair.w}
            height={chair.h}
            rx={5}
            className="fill-stone-300"
            transform={`rotate(${chair.rotation} ${chair.x + chair.w / 2} ${chair.y + chair.h / 2})`}
          />
        ))}
        {shape === "round" || stool ? (
          <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} className="fill-white stroke-ink" strokeWidth={4} />
        ) : (
          <rect width={w} height={h} rx={10} className="fill-white stroke-ink" strokeWidth={4} />
        )}
      </g>
    </svg>
  );
}
