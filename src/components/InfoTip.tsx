import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";

type Props = {
  label: string; // what the tip explains, for screen readers ("About the AI use index")
  children: ReactNode;
};

const BUBBLE_WIDTH = 300; // the bubble's widest; it's narrower for short text
const GAP = 6; // between the "i" and the bubble
const MARGIN = 8; // the closest the bubble gets to the window's edge

/* Where the bubble goes: under the button, or above it when the button is in the bottom part of the
window, and shifted sideways so it never leaves the window. Fixed to the window, so scrolling
columns and clipped cards can't cut it off. */
function bubblePosition(button: DOMRect): CSSProperties {
  const width = Math.min(BUBBLE_WIDTH, window.innerWidth - 2 * MARGIN);
  const left = Math.min(Math.max(button.left - MARGIN, MARGIN), window.innerWidth - width - MARGIN);
  const above = button.bottom > window.innerHeight * 0.6;
  return above
    ? { left, maxWidth: width, bottom: window.innerHeight - button.top + GAP }
    : { left, maxWidth: width, top: button.bottom + GAP };
}

/* A small "i" button that shows an explanation on hover or keyboard focus. */
export default function InfoTip({ label, children }: Props) {
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState<CSSProperties | null>(null);

  function show() {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) setPosition(bubblePosition(rect));
  }
  function hide() {
    setPosition(null);
  }

  // A fixed bubble would stay put while its button scrolls away, so scrolling anywhere closes it.
  useEffect(() => {
    if (!position) return;
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, [position]);

  return (
    <span className="info-tip" onMouseEnter={show} onMouseLeave={hide}>
      {/* A non-breaking space glues the "i" to the word before it, so it never wraps onto a line alone. */}
      {"\u00a0"}
      <button
        ref={buttonRef}
        type="button"
        className="info-tip__button"
        aria-label={`About ${label}`}
        aria-describedby={id}
        onFocus={show}
        onBlur={hide}
        onKeyDown={(e) => { if (e.key === "Escape") hide(); }}
      >
        i
      </button>
      <span role="tooltip" id={id} className={position ? "info-tip__bubble is-open" : "info-tip__bubble"} style={position ?? undefined}>
        {children}
      </span>
    </span>
  );
}
