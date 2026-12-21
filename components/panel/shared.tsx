"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";
import { Minus, Plus, X } from "lucide-react";
import type { BusinessProfile } from "@/lib/panel/config";
import type { Dict } from "@/lib/panel/i18n";
import type { Fulfillment, Module, Order, OrderStatus, PanelData, StaffRole } from "@/lib/panel/types";
import type { PrintRequest } from "@/components/panel/print/preview";

/* ---------- context ---------- */

export type NewOrderPrefill = { fulfillment?: Fulfillment; table?: string };

export type PanelContextValue = {
  data: PanelData;
  update: (recipe: (draft: PanelData) => PanelData) => void;
  t: Dict;
  profile: BusinessProfile;
  money: (value: number) => string;
  now: number;
  role: StaffRole;
  go: (module: Module) => void;
  openNewOrder: (prefill?: NewOrderPrefill) => void;
  /** Opens the print preview with one or more tickets. */
  openPrint: (request: PrintRequest) => void;
  /** Small confirmation toast. */
  notify: (message: string) => void;
};

export const PanelContext = createContext<PanelContextValue | null>(null);

export function usePanel() {
  const value = useContext(PanelContext);
  if (!value) throw new Error("usePanel must be used inside the panel");
  return value;
}

/* ---------- helpers ---------- */

export function useNow(intervalMs = 15_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

const locales: Record<string, string> = { es: "es-419", en: "en-US", fr: "fr-FR", zh: "zh-CN", ru: "ru-RU", pt: "pt-PT" };

export function createMoney(currency: string, language: string) {
  const formatter = new Intl.NumberFormat(locales[language] ?? language, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: ["CLP", "COP", "PYG", "JPY"].includes(currency) ? 0 : 2
  });
  return (value: number) => formatter.format(value);
}

export function minutesSince(timestamp: number, now: number) {
  return Math.max(0, Math.floor((now - timestamp) / 60_000));
}

export function startOfDay(timestamp: number, daysAgo = 0) {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - daysAgo);
  return date.getTime();
}

export function promisedMinutes(order: Order, data: PanelData) {
  return order.fulfillment === "delivery" ? data.settings.deliveryMinutes : data.settings.pickupMinutes;
}

/** green → amber → red depending on how much of the promised time has been used. */
export function urgency(order: Order, data: PanelData, now: number): "ok" | "warn" | "late" {
  const used = minutesSince(order.createdAt, now) / promisedMinutes(order, data);
  return used >= 1 ? "late" : used >= 0.7 ? "warn" : "ok";
}

export const statusTone: Record<OrderStatus, string> = {
  new: "bg-sky-50 text-sky-700 ring-sky-200",
  preparing: "bg-amber-50 text-amber-800 ring-amber-200",
  oven: "bg-orange-50 text-orange-700 ring-orange-200",
  ready: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  onTheWay: "bg-violet-50 text-violet-700 ring-violet-200",
  delivered: "bg-stone-100 text-stone-600 ring-stone-200",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200"
};

export const statusDot: Record<OrderStatus, string> = {
  new: "bg-sky-500",
  preparing: "bg-amber-500",
  oven: "bg-orange-500",
  ready: "bg-emerald-500",
  onTheWay: "bg-violet-500",
  delivered: "bg-stone-400",
  cancelled: "bg-rose-500"
};

/* ---------- UI primitives ---------- */

/** Closes an overlay with Escape, only when it is the topmost dialog. */
export function useEscape(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const dialogs = document.querySelectorAll("[role=dialog]");
      if (ref.current && dialogs[dialogs.length - 1] !== ref.current) return;
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  return ref;
}

/** Renders overlays at the end of <body> so animated (transformed) parents never trap fixed positioning. */
export function Portal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? createPortal(children, document.body) : null;
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={clsx("rounded-2xl border border-stone-200/80 bg-white shadow-card", className)}>{children}</div>;
}

export function CardHeader({ title, action, hint }: { title: string; action?: React.ReactNode; hint?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 px-5 pt-4">
      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        {hint ? <p className="mt-0.5 text-xs text-stone-500">{hint}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function StatusPill({ status, label }: { status: OrderStatus; label: string }) {
  return (
    <span className={clsx("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset", statusTone[status])}>
      <span className={clsx("h-1.5 w-1.5 rounded-full", statusDot[status])} />
      {label}
    </span>
  );
}

export function Kpi({
  label,
  value,
  delta,
  deltaLabel,
  icon
}: {
  label: string;
  value: string;
  delta?: number | null;
  deltaLabel?: string;
  icon?: React.ReactNode;
}) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[13px] font-medium text-stone-500">{label}</p>
        {icon ? <span className="text-stone-400 [&_svg]:h-4 [&_svg]:w-4">{icon}</span> : null}
      </div>
      <p className="mt-2 truncate font-display text-2xl font-medium leading-none tracking-tight tabular-nums sm:text-[1.9rem]">{value}</p>
      {delta !== undefined && delta !== null && Number.isFinite(delta) ? (
        <p className="mt-2 text-xs text-stone-500">
          <span className={clsx("font-semibold", delta >= 0 ? "text-emerald-600" : "text-rose-600")}>
            {delta >= 0 ? "▲" : "▼"} {Math.abs(Math.round(delta))}%
          </span>{" "}
          {deltaLabel}
        </p>
      ) : (
        <p className="mt-2 text-xs text-transparent">·</p>
      )}
    </Card>
  );
}

export function BarList({ rows, format }: { rows: { label: string; value: number; extra?: string }[]; format: (value: number) => string }) {
  const max = Math.max(...rows.map((row) => row.value), 1);
  const total = rows.reduce((sum, row) => sum + row.value, 0) || 1;
  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="flex items-baseline justify-between gap-3 text-[13px]">
            <span className="truncate font-medium text-ink">{row.label}</span>
            <span className="shrink-0 tabular-nums text-stone-500">
              {format(row.value)}
              <span className="ml-2 text-stone-400">{Math.round((row.value / total) * 100)}%</span>
            </span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-stone-100">
            <div className="h-full rounded-full bg-ink transition-all duration-500" style={{ width: `${(row.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  size = "md"
}: {
  value: T;
  options: { value: T; label: React.ReactNode }[];
  onChange: (value: T) => void;
  size?: "sm" | "md";
}) {
  return (
    <div className="inline-flex rounded-xl bg-stone-100 p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={clsx(
            "inline-flex items-center gap-1.5 rounded-lg font-semibold transition",
            size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-[13px]",
            value === option.value ? "bg-white text-ink shadow-sm" : "text-stone-500 hover:text-ink"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger"; size?: "sm" | "md" }) {
  return (
    <button
      type="button"
      {...props}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "h-8 px-3 text-xs" : "h-10 px-4 text-sm",
        variant === "primary" && "bg-ink text-white hover:bg-black",
        variant === "secondary" && "border border-stone-200 bg-white text-ink hover:border-stone-300 hover:bg-stone-50",
        variant === "ghost" && "text-stone-600 hover:bg-stone-100 hover:text-ink",
        variant === "danger" && "text-rose-600 hover:bg-rose-50",
        className
      )}
    />
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={clsx(
        "h-10 w-full rounded-xl border border-stone-200 bg-white px-3 text-sm text-ink outline-none transition placeholder:text-stone-400 hover:border-stone-300 focus:border-ink focus:ring-4 focus:ring-saffron/20",
        props.className
      )}
    />
  );
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={clsx(
        "h-10 w-full rounded-xl border border-stone-200 bg-white px-3 text-sm text-ink outline-none transition hover:border-stone-300 focus:border-ink focus:ring-4 focus:ring-saffron/20",
        props.className
      )}
    />
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={clsx("relative h-6 w-11 shrink-0 rounded-full transition", checked ? "bg-emerald-500" : "bg-stone-300")}
    >
      <span className={clsx("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
    </button>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
  wide = false,
  subtitle
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
  subtitle?: React.ReactNode;
}) {
  const dialog = useEscape(open, onClose);

  if (!open) return null;
  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex justify-end">
        <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-ink/30 backdrop-blur-[2px] motion-safe:animate-[fade-up_0.2s_ease-out_both]" />
        <div
          ref={dialog}
          role="dialog"
          aria-modal
          className={clsx(
            "relative flex h-full w-full flex-col bg-cream shadow-2xl motion-safe:animate-[slide-in_0.3s_cubic-bezier(0.22,1,0.36,1)_both]",
            wide ? "max-w-[1180px]" : "max-w-3xl"
          )}
        >
          <div className="flex items-center justify-between gap-3 border-b border-stone-200/70 px-6 py-4">
            <div className="min-w-0">
              <h2 className="truncate font-display text-2xl font-medium tracking-tight">{title}</h2>
              {subtitle ? <div className="mt-0.5 text-[13px] text-stone-500">{subtitle}</div> : null}
            </div>
            <button type="button" onClick={onClose} className="rounded-lg p-2 text-stone-500 transition hover:bg-stone-200/60 hover:text-ink">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex flex-1 flex-col overflow-y-auto [&>*]:flex-1">{children}</div>
          {footer ? <div className="border-t border-stone-200/70 bg-white px-6 py-4">{footer}</div> : null}
        </div>
      </div>
    </Portal>
  );
}

export function EmptyState({ icon, title, children }: { icon?: React.ReactNode; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
      {icon ? <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100 text-stone-500 [&_svg]:h-6 [&_svg]:w-6">{icon}</span> : null}
      <p className="mt-3 text-sm font-semibold text-ink">{title}</p>
      {children ? <div className="mt-1 text-[13px] text-stone-500">{children}</div> : null}
    </div>
  );
}

/** Centered dialog for short decisions (seat guests, transfer, pay…). */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = "md",
  icon
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg";
  icon?: React.ReactNode;
}) {
  const dialog = useEscape(open, onClose);
  if (!open) return null;
  return (
    <Portal>
      <div className="fixed inset-0 z-[55] flex items-end justify-center p-0 sm:items-center sm:p-6">
        <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-ink/35 backdrop-blur-[2px] motion-safe:animate-[fade-up_0.2s_ease-out_both]" />
        <div
          ref={dialog}
          role="dialog"
          aria-modal
          className={clsx(
            "relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-cream shadow-2xl motion-safe:animate-fade-up sm:rounded-3xl",
            size === "sm" ? "sm:max-w-md" : size === "md" ? "sm:max-w-lg" : "sm:max-w-2xl"
          )}
        >
          <div className="flex items-center gap-3 px-6 pb-2 pt-5">
            {icon ? <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink text-saffron [&_svg]:h-5 [&_svg]:w-5">{icon}</span> : null}
            <h2 className="min-w-0 flex-1 font-display text-2xl font-medium tracking-tight">{title}</h2>
            <button type="button" onClick={onClose} className="rounded-lg p-2 text-stone-500 transition hover:bg-stone-200/60 hover:text-ink">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-3">{children}</div>
          {footer ? <div className="flex items-center justify-end gap-2 border-t border-stone-200/70 bg-white px-6 py-4">{footer}</div> : null}
        </div>
      </div>
    </Portal>
  );
}

/** Big touch-friendly number stepper. */
export function Stepper({ value, onChange, min = 0, max = 99, size = "md", label }: { value: number; onChange: (value: number) => void; min?: number; max?: number; size?: "sm" | "md" | "lg"; label?: string }) {
  const box = size === "lg" ? "h-14 w-14" : size === "md" ? "h-10 w-10" : "h-8 w-8";
  return (
    <div className="inline-flex items-center gap-1 rounded-2xl bg-white p-1 ring-1 ring-stone-200" aria-label={label}>
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} className={clsx(box, "flex items-center justify-center rounded-xl text-ink transition hover:bg-stone-100 disabled:opacity-30")}>
        <Minus className="h-4 w-4" />
      </button>
      <span className={clsx("min-w-[2.5rem] text-center font-display font-medium tabular-nums", size === "lg" ? "text-3xl" : size === "md" ? "text-xl" : "text-base")}>{value}</span>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} className={clsx(box, "flex items-center justify-center rounded-xl text-ink transition hover:bg-stone-100 disabled:opacity-30")}>
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-semibold text-ink/80">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-stone-500">{hint}</span> : null}
    </label>
  );
}
