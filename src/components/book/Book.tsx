import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Props = {
  count: number;
  renderSide: (index: number) => ReactNode;
  rtl: boolean;
  side: number;
  onSideChange: (side: number) => void;
  /** paper colour shown on the back of single pages and on pages not yet loaded */
  paper: string;
  keyboard?: boolean;
  labels?: { next: string; prev: string };\n  mode?: "auto" | "single" | "spread";
};

const RATIO = 0.75; // page width / page height

export function Book({ count, renderSide, rtl, side, onSideChange, paper, keyboard = false, labels, mode = "auto" }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) setBox({ w: rect.width, h: rect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const single = mode === "single" || (mode === "auto" && (box ? box.w < 700 : false));
  const pageW = box ? Math.max(0, Math.floor(Math.min(single ? box.w : box.w / 2, box.h * RATIO))) : 0;
  const pageH = Math.floor(pageW / RATIO);
  const leaves = single ? count : count / 2;
  const maxFlipped = single ? count - 1 : leaves;
  const flipped = Math.min(maxFlipped, single ? side : Math.ceil(side / 2));

  const canNext = flipped < maxFlipped;
  const canPrev = flipped > 0;
  const next = () => {
    if (!canNext) return;
    onSideChange(single ? side + 1 : Math.min(count - 1, 2 * flipped + 1));
  };
  const prev = () => {
    if (!canPrev) return;
    onSideChange(single ? side - 1 : flipped - 1 === 0 ? 0 : 2 * (flipped - 1) - 1);
  };
  const forward = rtl ? prev : next; // the action of the right-hand side of the screen
  const backward = rtl ? next : prev;

  const handlers = useRef({ forward, backward });
  useEffect(() => {
    handlers.current = { forward, backward };
  });
  useEffect(() => {
    if (!keyboard) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") handlers.current.forward();
      else if (e.key === "ArrowLeft") handlers.current.backward();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keyboard]);

  let shift = 0;
  if (!single) {
    if (flipped === 0) shift = -pageW / 2;
    else if (flipped === leaves) shift = pageW / 2;
    if (rtl) shift = -shift;
  }

  const current = single ? `${side + 1} / ${count}` : `${Math.min(count, flipped * 2 + 1)} / ${count}`;

  return (
    <div className="flex h-full w-full flex-col items-center gap-3">
      <div ref={wrapRef} className="flex min-h-0 w-full flex-1 items-center justify-center">
        {box && pageW > 0 && (
          <div
            role="button"
            tabIndex={0}
            aria-label="Turn the book page"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                forward();
              }
            }}
            data-testid="book"
            data-side={side}
            className="relative cursor-pointer select-none"
            style={{
              width: single ? pageW : pageW * 2,
              height: pageH,
              perspective: `${pageW * 5}px`,
              transform: `translateX(${shift}px)`,
              transition: "transform 0.95s cubic-bezier(0.45, 0.05, 0.25, 1)",
              ...(single ? { clipPath: "inset(-12% 0)" } : {}),
            }}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              if (e.clientX - r.left > r.width / 2) forward();
              else backward();
            }}
            onTouchStart={(e) => {
              const t = e.touches[0];
              if (t) touch.current = { x: t.clientX, y: t.clientY };
            }}
            onTouchEnd={(e) => {
              const start = touch.current;
              const t = e.changedTouches[0];
              touch.current = null;
              if (!start || !t) return;
              const dx = t.clientX - start.x;
              if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(t.clientY - start.y)) return;
              e.preventDefault();
              if (dx < 0) forward();
              else backward();
            }}
          >
            {Array.from({ length: leaves }, (_, i) => {
              const isFlipped = i < flipped;
              const near = Math.abs(i - flipped) <= 2;
              const frontIndex = single ? i : 2 * i;
              const angle = isFlipped ? (rtl ? 180 : -180) : 0;
              return (
                <div
                  key={i}
                  className="book-leaf absolute top-0"
                  style={{
                    width: pageW,
                    height: pageH,
                    left: single || rtl ? 0 : pageW,
                    transformOrigin: rtl ? "right center" : "left center",
                    transform: `rotateY(${angle}deg)`,
                    zIndex: isFlipped ? i + 1 : leaves - i + 1,
                    ...(single ? { opacity: isFlipped ? 0 : 1, pointerEvents: isFlipped ? "none" : "auto" } : {}),
                  }}
                >
                  <div className="book-face absolute inset-0 overflow-hidden shadow-book" style={{ background: paper }}>
                    {near && renderSide(frontIndex)}
                    {!single && <div className={`pointer-events-none absolute inset-0 ${rtl ? "spine-right" : "spine-left"}`} />}
                  </div>
                  <div
                    className="book-face absolute inset-0 overflow-hidden shadow-book"
                    style={{ background: paper, transform: "rotateY(180deg)" }}
                  >
                    {!single && near && renderSide(2 * i + 1)}
                    {!single && <div className={`pointer-events-none absolute inset-0 ${rtl ? "spine-left" : "spine-right"}`} />}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-4 text-foreground" dir="ltr">
        <button
          type="button"
          onClick={backward}
          disabled={rtl ? !canNext : !canPrev}
          aria-label={rtl ? (labels?.next ?? "Next page") : (labels?.prev ?? "Previous page")}
          className="inline-flex size-10 items-center justify-center rounded-full border border-border bg-card/80 shadow-soft transition hover:bg-accent disabled:opacity-30"
        >
          <ChevronLeft className="size-5" />
        </button>
        <span className="min-w-20 text-center text-sm tabular-nums text-muted-foreground" data-testid="book-position">
          {current}
        </span>
        <button
          type="button"
          onClick={forward}
          disabled={rtl ? !canPrev : !canNext}
          aria-label={rtl ? (labels?.prev ?? "Previous page") : (labels?.next ?? "Next page")}
          className="inline-flex size-10 items-center justify-center rounded-full border border-border bg-card/80 shadow-soft transition hover:bg-accent disabled:opacity-30"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>
    </div>
  );
}
