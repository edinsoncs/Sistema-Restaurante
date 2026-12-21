"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import clsx from "clsx";
import type { FloorArea } from "@/lib/panel/types";

export type CanvasHandle = {
  /** Converts a pointer position to floor units. */
  toFloor: (clientX: number, clientY: number) => { x: number; y: number };
  scale: number;
  inner: HTMLDivElement | null;
};

/**
 * Responsive floor canvas: fits the area to the available width (ResizeObserver), applies zoom,
 * and draws a dot grid. Children are positioned in floor units.
 */
export const FloorCanvas = forwardRef<
  CanvasHandle,
  {
    area: FloorArea;
    zoom: number;
    grid?: boolean;
    className?: string;
    maxFit?: number;
    children: React.ReactNode;
    onPointerDown?: (event: React.PointerEvent<HTMLDivElement>) => void;
    onPointerMove?: (event: React.PointerEvent<HTMLDivElement>) => void;
    onPointerUp?: (event: React.PointerEvent<HTMLDivElement>) => void;
    overlay?: React.ReactNode;
  }
>(function FloorCanvas({ area, zoom, grid = true, className, maxFit = 1.25, children, onPointerDown, onPointerMove, onPointerUp, overlay }, ref) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const element = outer.current;
    if (!element) return;
    const measure = () => {
      const rect = element.getBoundingClientRect();
      // Height left in the viewport below the canvas top (so the whole floor fits on screen).
      setSize({ width: element.clientWidth, height: window.innerHeight - Math.max(rect.top, 120) - 24 });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener("resize", measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  // Fit to the available width and height, but never so small that tables become unreadable on phones (then it scrolls).
  const byWidth = (size.width - 2) / area.width;
  const byHeight = size.height > 320 && size.width > 640 ? size.height / area.height : Infinity;
  const fit = size.width ? Math.min(maxFit, Math.max(0.5, Math.min(byWidth, Math.max(byHeight, 0.9)))) : 0;
  const scale = fit * zoom;

  useImperativeHandle(
    ref,
    () => ({
      scale,
      inner: inner.current,
      toFloor(clientX, clientY) {
        const rect = inner.current?.getBoundingClientRect();
        if (!rect || !scale) return { x: 0, y: 0 };
        return { x: (clientX - rect.left) / scale, y: (clientY - rect.top) / scale };
      }
    }),
    [scale]
  );

  return (
    <div ref={outer} className={clsx("relative overflow-auto rounded-2xl border border-stone-200/80 bg-[#f4eee4] shadow-[inset_0_1px_3px_rgba(33,24,13,0.06)]", className)}>
      <div className="relative mx-auto" style={{ width: area.width * scale, height: area.height * scale, opacity: scale ? 1 : 0 }}>
        <div
          ref={inner}
          data-floor-canvas
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="absolute left-0 top-0 origin-top-left touch-none bg-[#faf6ef]"
          style={{
            width: area.width,
            height: area.height,
            transform: `scale(${scale || 1})`,
            backgroundImage: grid ? "radial-gradient(rgba(120,106,88,0.28) 1.2px, transparent 1.2px)" : undefined,
            backgroundSize: "20px 20px",
            backgroundPosition: "-10px -10px"
          }}
        >
          {children}
          {overlay}
        </div>
      </div>
    </div>
  );
});
