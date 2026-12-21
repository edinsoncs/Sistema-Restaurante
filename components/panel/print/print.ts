/**
 * Browser printing for kitchen tickets and receipts.
 * Documents are rendered into a hidden iframe with their own @page rules, so the app itself is never printed.
 * Thermal printers (80 / 58 mm) work as regular system printers; direct ESC/POS is a future addition.
 */

export type PrintWidth = "80mm" | "58mm" | "a4";

export type PrintDoc = {
  id: string;
  /** Short label for the preview (e.g. the station name). */
  label: string;
  width: PrintWidth;
  /** Inner HTML of one ticket (see templates.ts). */
  html: string;
};

const pageCss: Record<PrintWidth, string> = {
  "80mm": "@page { size: 80mm auto; margin: 0; } body { width: 80mm; font-size: 12.5px; } .ticket { padding: 4mm 4mm 8mm; }",
  "58mm": "@page { size: 58mm auto; margin: 0; } body { width: 58mm; font-size: 11px; } .ticket { padding: 3mm 2.5mm 7mm; }",
  a4: "@page { size: A4; margin: 14mm; } body { width: auto; font-size: 13px; } .ticket { max-width: 120mm; margin: 0 auto; }"
};

const baseCss = `
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: #fff; color: #000; }
body { font-family: ui-monospace, "SFMono-Regular", Menlo, Consolas, "Liberation Mono", "Courier New", monospace; line-height: 1.3;
  -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.ticket { width: 100%; }
.ticket + .ticket { break-before: page; page-break-before: always; }
.center { text-align: center; }
.right { text-align: right; }
.muted { opacity: .75; }
.small { font-size: .85em; }
.bold { font-weight: 800; }
.big { font-size: 1.45em; font-weight: 900; letter-spacing: -.01em; }
.xl { font-size: 2.3em; font-weight: 900; line-height: 1.05; letter-spacing: -.02em; }
.inv { background: #000; color: #fff; padding: 1.2mm 2mm; border-radius: 1mm; display: inline-block; }
.block { display: block; text-align: center; }
.rule { border: 0; border-top: 1px dashed #000; margin: 2.2mm 0; }
.rule.solid { border-top: 2px solid #000; }
.row { display: flex; justify-content: space-between; align-items: baseline; gap: 2mm; }
.row > :first-child { min-width: 0; }
.course { display: flex; align-items: center; gap: 2mm; margin: 3mm 0 1.5mm; font-weight: 900; text-transform: uppercase; letter-spacing: .06em; }
.course::before, .course::after { content: ""; flex: 1; border-top: 1.5px solid #000; }
.fire { border: 1.5px solid #000; padding: 0 1.2mm; border-radius: .8mm; font-size: .8em; }
.item { display: grid; grid-template-columns: 9mm 1fr auto; gap: 1.5mm; align-items: baseline; margin: 1.2mm 0; }
.item .qty { font-size: 1.5em; font-weight: 900; }
.item .name { font-size: 1.15em; font-weight: 800; word-break: break-word; }
.item .seat { font-weight: 800; border: 1px solid #000; padding: 0 1mm; border-radius: .8mm; font-size: .85em; }
.mods { margin: -.5mm 0 1mm 10.5mm; font-size: .95em; }
.mods div::before { content: "› "; }
.note { border: 1.5px solid #000; padding: 1.2mm 1.8mm; margin: 1mm 0 1.5mm 10.5mm; font-weight: 700; }
.box { border: 2px solid #000; padding: 1.5mm 2mm; text-align: center; font-weight: 900; margin: 2mm 0; }
.stamp { border: 3px double #000; padding: 1.5mm 3mm; display: inline-block; font-weight: 900; font-size: 1.4em; letter-spacing: .15em; transform: rotate(-4deg); }
.line { display: grid; grid-template-columns: 7mm 1fr auto; gap: 1.5mm; margin: .8mm 0; }
.total { font-size: 1.5em; font-weight: 900; }
.seatHead { font-weight: 900; margin-top: 2mm; text-decoration: underline; }
`;

export function buildPrintHtml(docs: PrintDoc[], options: { screen?: boolean } = {}) {
  const width = docs[0]?.width ?? "80mm";
  const screenCss = options.screen ? "html { background: #fff; } body { margin: 0 auto; }" : "";
  const body = docs.map((doc) => `<section class="ticket">${doc.html}</section>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><style>${baseCss}${pageCss[width]}${screenCss}</style></head><body>${body}</body></html>`;
}

/** Prints documents of the same paper width in one job through a hidden iframe. */
export function printDocuments(docs: PrintDoc[]) {
  if (!docs.length || typeof document === "undefined") return;
  // Group by width: each width needs its own @page size.
  const groups = new Map<PrintWidth, PrintDoc[]>();
  docs.forEach((doc) => groups.set(doc.width, [...(groups.get(doc.width) ?? []), doc]));
  Array.from(groups.values()).forEach((group, index) => window.setTimeout(() => printInFrame(buildPrintHtml(group)), index * 400));
}

function printInFrame(html: string) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none";
  const cleanup = () =>
    window.setTimeout(() => {
      frame.remove();
      // Give keyboard focus back to the app (Escape, shortcuts).
      window.focus();
    }, 500);
  frame.onload = () => {
    const win = frame.contentWindow;
    if (!win) return cleanup();
    const run = () => {
      win.addEventListener("afterprint", cleanup, { once: true });
      win.focus();
      win.print();
      // print() returns when the dialog closes (Chrome/Firefox): hand focus back to the app right away.
      window.setTimeout(() => window.focus(), 0);
      // Safety net for browsers that never fire afterprint.
      window.setTimeout(cleanup, 60_000);
    };
    const fonts = win.document.fonts;
    if (fonts?.ready) fonts.ready.then(run, run);
    else run();
  };
  frame.srcdoc = html;
  document.body.appendChild(frame);
}

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
}
