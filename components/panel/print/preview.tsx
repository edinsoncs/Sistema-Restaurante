"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { Check, Printer, X } from "lucide-react";
import { fill, type Dict } from "@/lib/panel/i18n";
import { buildPrintHtml, printDocuments, type PrintDoc, type PrintWidth } from "@/components/panel/print/print";
import { Portal, useEscape } from "@/components/panel/shared";

export type PrintRequest = { docs: PrintDoc[]; title?: string; /** Ids preselected for printing (default: all). */ selected?: string[] };

/** Print preview: tickets rendered on paper strips at their real width, choose which ones to print. */
export function PrintPreview({ request, onClose, t }: { request: PrintRequest | null; onClose: () => void; t: Dict }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [paper, setPaper] = useState<PrintWidth | null>(null);

  useEffect(() => {
    setSelected(new Set(request?.selected ?? request?.docs.map((doc) => doc.id) ?? []));
    setPaper(null);
  }, [request]);

  const dialog = useEscape(Boolean(request), onClose);

  const docs = useMemo(
    () => (request?.docs ?? []).map((doc) => (paper && doc.width !== "a4" ? { ...doc, width: paper } : doc)),
    [request, paper]
  );
  if (!request) return null;
  const chosen = docs.filter((doc) => selected.has(doc.id));
  const thermal = docs.some((doc) => doc.width !== "a4");

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <Portal>
      <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6" data-testid="print-preview">
        <button type="button" aria-label={t.close} onClick={onClose} className="absolute inset-0 bg-ink/40 backdrop-blur-[2px] motion-safe:animate-[fade-up_0.2s_ease-out_both]" />
        <div ref={dialog} role="dialog" aria-modal className="relative flex max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-3xl bg-cream shadow-2xl motion-safe:animate-fade-up">
          <header className="flex flex-wrap items-center gap-3 border-b border-stone-200/70 px-5 py-4 sm:px-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-saffron">
              <Printer className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-2xl font-medium tracking-tight">{request.title ?? t.print.preview}</h2>
              <p className="text-xs text-stone-500">{t.print.printHint}</p>
            </div>
            {thermal ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-stone-500">
                {t.print.paper}
                <div className="inline-flex rounded-xl bg-stone-100 p-1">
                  {(["80mm", "58mm"] as const).map((width) => (
                    <button
                      key={width}
                      type="button"
                      onClick={() => setPaper(width)}
                      className={clsx(
                        "rounded-lg px-2.5 py-1 text-xs font-semibold transition",
                        (paper ?? docs[0]?.width) === width ? "bg-white text-ink shadow-sm" : "text-stone-500 hover:text-ink"
                      )}
                    >
                      {width}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            <button type="button" onClick={onClose} className="rounded-lg p-2 text-stone-500 transition hover:bg-stone-200/60 hover:text-ink">
              <X className="h-5 w-5" />
            </button>
          </header>

          {docs.length > 1 ? (
            <div className="flex flex-wrap items-center gap-2 border-b border-stone-200/70 bg-white/60 px-5 py-3 sm:px-6">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-400">{t.print.stations}</span>
              {docs.map((doc) => {
                const on = selected.has(doc.id);
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => toggle(doc.id)}
                    className={clsx(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold ring-1 transition",
                      on ? "bg-ink text-white ring-ink" : "bg-white text-stone-500 ring-stone-200 hover:text-ink"
                    )}
                  >
                    <span className={clsx("flex h-4 w-4 items-center justify-center rounded-full", on ? "bg-saffron text-ink" : "bg-stone-100")}>
                      {on ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                    </span>
                    {doc.label}
                    <span className={clsx("text-[11px] font-medium", on ? "text-white/60" : "text-stone-400")}>{doc.width}</span>
                  </button>
                );
              })}
            </div>
          ) : null}

          <div className="min-h-0 flex-1 overflow-auto bg-[radial-gradient(rgba(21,18,15,0.08)_1px,transparent_1px)] [background-size:18px_18px]">
            {docs.length ? (
              <div className="flex min-h-full items-start gap-6 px-6 py-8">
                {docs.map((doc) => (
                  <Paper key={doc.id} doc={doc} dimmed={!selected.has(doc.id)} onToggle={docs.length > 1 ? () => toggle(doc.id) : undefined} />
                ))}
              </div>
            ) : (
              <p className="p-10 text-center text-sm text-stone-500">{t.print.nothingToPrint}</p>
            )}
          </div>

          <footer className="flex items-center justify-end gap-2 border-t border-stone-200/70 bg-white px-5 py-4 sm:px-6">
            <button type="button" onClick={onClose} className="h-10 rounded-xl px-4 text-sm font-semibold text-stone-600 transition hover:bg-stone-100 hover:text-ink">
              {t.close}
            </button>
            <button
              type="button"
              disabled={!chosen.length}
              onClick={() => {
                printDocuments(chosen);
              }}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-5 text-sm font-semibold text-white transition hover:bg-black active:scale-[0.98] disabled:opacity-40"
            >
              <Printer className="h-4 w-4" />
              {chosen.length > 1 ? fill(t.print.printAll, { n: chosen.length }) : t.print.print}
            </button>
          </footer>
        </div>
      </div>
    </Portal>
  );
}

const zigzag: React.CSSProperties = {
  height: 8,
  backgroundImage: "linear-gradient(135deg, #fff 50%, transparent 50%), linear-gradient(225deg, #fff 50%, transparent 50%)",
  backgroundSize: "10px 10px",
  backgroundRepeat: "repeat-x"
};

function Paper({ doc, dimmed, onToggle }: { doc: PrintDoc; dimmed: boolean; onToggle?: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(320);
  const html = useMemo(() => buildPrintHtml([doc], { screen: true }), [doc]);

  function measure() {
    const body = frame.current?.contentDocument?.body;
    if (body) setHeight(Math.max(120, body.scrollHeight + 4));
  }

  return (
    <figure className={clsx("shrink-0 transition", dimmed && "opacity-35 grayscale")}>
      <figcaption className="mb-2 flex items-center justify-between gap-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-500">
        <button type="button" onClick={onToggle} disabled={!onToggle} className="truncate hover:text-ink disabled:hover:text-stone-500">
          {doc.label}
        </button>
        <span className="text-stone-400">{doc.width}</span>
      </figcaption>
      <div className="drop-shadow-[0_14px_24px_rgba(33,24,13,0.18)]">
        <div style={{ ...zigzag, transform: "rotate(180deg)" }} />
        <iframe
          ref={frame}
          title={doc.label}
          srcDoc={html}
          onLoad={measure}
          className="block bg-white"
          style={{ width: doc.width === "a4" ? "150mm" : doc.width, height, border: 0 }}
        />
        <div style={zigzag} />
      </div>
    </figure>
  );
}
