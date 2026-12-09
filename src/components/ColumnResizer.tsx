import { useRef } from "react";

type Props = {
  side: "left" | "right"; // which sidebar this handle resizes
  label: string; // for screen readers
  width: number;
  min: number;
  max: number;
  onResize: (width: number) => void;
  onReset: () => void;
};

/* Plotly only refits its charts on window resize, so a column resize fakes one: during the drag (at
most every 150 ms) and once at the end. */
function refitCharts() {
  window.dispatchEvent(new Event("resize"));
}

/* A drag handle on a column's divider line. Drag to resize, double-click to reset; with focus, the
arrow keys move it 20 px at a time. */
export default function ColumnResizer({ side, label, width, min, max, onResize, onReset }: Props) {
  const lastRefit = useRef(0);
  const clamp = (w: number) => Math.min(max, Math.max(min, Math.round(w)));

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    event.preventDefault();
    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    document.body.classList.add("is-resizing");

    function move(e: PointerEvent) {
      // The left sidebar's width is the pointer's distance from the left edge; the right one's from the right edge.
      onResize(clamp(side === "left" ? e.clientX : window.innerWidth - e.clientX));
      const now = performance.now();
      if (now - lastRefit.current > 150) {
        lastRefit.current = now;
        refitCharts();
      }
    }
    function up() {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      document.body.classList.remove("is-resizing");
      refitCharts();
    }
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
  }

  return (
    <div
      className={`col-resizer col-resizer--${side}`}
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={width}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      title="Drag to resize; double-click to reset"
      onPointerDown={handlePointerDown}
      onDoubleClick={() => { onReset(); setTimeout(refitCharts, 0); }}
      onKeyDown={(e) => {
        // Arrow keys move the divider in the direction pressed.
        const step = e.key === "ArrowLeft" ? -20 : e.key === "ArrowRight" ? 20 : 0;
        if (!step) return;
        e.preventDefault();
        onResize(clamp(width + (side === "left" ? step : -step)));
        setTimeout(refitCharts, 0);
      }}
    />
  );
}
