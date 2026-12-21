"use client";

import { useState } from "react";
import clsx from "clsx";
import { Check, Eye, EyeOff } from "lucide-react";

export function Field({
  label,
  hint,
  htmlFor,
  children
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 block text-[13px] font-semibold text-ink/80">
        {label}
      </label>
      {children}
      {hint ? <p className="mt-2 text-xs text-stone-500">{hint}</p> : null}
    </div>
  );
}

export function TextInput({
  id,
  value,
  type = "text",
  placeholder,
  autoComplete,
  onChange
}: {
  id?: string;
  value: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  onChange: (value: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="relative">
      <input
        id={id}
        type={isPassword && visible ? "text" : type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        onChange={(event) => onChange(event.target.value)}
        className={clsx(
          "h-12 w-full rounded-xl border border-stone-200 bg-white px-4 text-[15px] font-medium text-ink outline-none transition",
          "placeholder:font-normal placeholder:text-stone-400",
          "hover:border-stone-300 focus:border-ink focus:ring-4 focus:ring-saffron/20",
          isPassword && "pr-12"
        )}
      />
      {isPassword ? (
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-stone-400 transition hover:text-ink"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      ) : null}
    </div>
  );
}

export function OptionCard({
  active,
  icon,
  flag,
  label,
  description,
  badge,
  lang,
  onClick
}: {
  active: boolean;
  icon?: React.ReactNode;
  flag?: string;
  label: string;
  description?: string;
  badge?: "ready" | "missing" | null;
  lang?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={clsx(
        "group relative flex w-full items-center gap-4 rounded-2xl border bg-white p-4 text-left transition duration-200",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-saffron/30",
        active
          ? "border-ink shadow-card ring-1 ring-ink"
          : "border-stone-200/80 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-card"
      )}
    >
      {flag ? (
        <span
          aria-hidden
          className={clsx(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[22px] leading-none transition",
            active ? "bg-saffron/15" : "bg-stone-100"
          )}
        >
          {flag}
        </span>
      ) : icon ? (
        <span
          className={clsx(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition",
            active ? "bg-ink text-saffron" : "bg-stone-100 text-stone-600 group-hover:text-ink"
          )}
        >
          {icon}
        </span>
      ) : null}

      <span className="min-w-0 flex-1">
        <span lang={lang} className="block text-[15px] font-semibold text-ink">
          {label}
        </span>
        {description ? (
          <span className="mt-0.5 flex items-start gap-1.5 text-[13px] text-stone-500">
            {badge ? (
              <span
                className={clsx(
                  "mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full",
                  badge === "ready" ? "bg-emerald-500" : "bg-stone-300"
                )}
              />
            ) : null}
            <span className="leading-snug">{description}</span>
          </span>
        ) : null}
      </span>

      <span
        aria-hidden
        className={clsx(
          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition duration-200",
          active ? "scale-100 border-ink bg-ink text-white" : "scale-90 border-stone-300 bg-white text-transparent"
        )}
      >
        <Check className="h-3.5 w-3.5" strokeWidth={3} />
      </span>
    </button>
  );
}

/** Vertical step list for the dark side panel (desktop). */
export function StepRail({
  current,
  labels,
  hints
}: {
  current: number;
  labels: string[];
  hints: string[];
}) {
  return (
    <ol>
      {labels.map((label, index) => {
        const done = index < current;
        const active = index === current;
        const last = index === labels.length - 1;
        return (
          <li key={label} className={clsx("relative flex gap-4", !last && "pb-7")}>
            {!last ? (
              <span
                aria-hidden
                className={clsx(
                  "absolute bottom-0 left-[15px] top-9 w-px transition-colors duration-500",
                  done ? "bg-saffron/70" : "bg-white/12"
                )}
              />
            ) : null}
            <span
              className={clsx(
                "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold transition duration-300",
                active && "bg-saffron text-ink shadow-[0_0_0_6px_rgba(234,179,8,0.14)]",
                done && "bg-white/10 text-saffron",
                !active && !done && "border border-white/15 text-white/40"
              )}
            >
              {done ? <Check className="h-4 w-4" strokeWidth={3} /> : index + 1}
            </span>
            <div className="min-w-0 pt-1">
              <p
                className={clsx(
                  "text-sm font-semibold transition-colors",
                  active ? "text-white" : done ? "text-white/75" : "text-white/40"
                )}
              >
                {label}
              </p>
              <div
                className={clsx(
                  "grid transition-all duration-300",
                  active ? "mt-1 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                )}
              >
                <p className="overflow-hidden text-[13px] leading-snug text-white/50">{hints[index]}</p>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Compact segmented progress bar (mobile). */
export function StepProgress({ steps, current }: { steps: number; current: number }) {
  return (
    <div className="flex gap-1.5" aria-hidden>
      {Array.from({ length: steps }).map((_, index) => (
        <span
          key={index}
          className={clsx(
            "h-1 flex-1 rounded-full transition-colors duration-300",
            index < current ? "bg-saffron" : index === current ? "bg-ink" : "bg-stone-200"
          )}
        />
      ))}
    </div>
  );
}
