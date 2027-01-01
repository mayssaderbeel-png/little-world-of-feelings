import type { SVGProps } from "react";
import type { Ornament } from "@/lib/notebook-types";

type P = SVGProps<SVGSVGElement>;

export function Bow(props: P) {
  return (
    <svg viewBox="0 0 120 90" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M56 34C40 10 10 6 6 24s20 30 50 16z" opacity=".9" />
      <path d="M64 34C80 10 110 6 114 24s-20 30-50 16z" opacity=".9" />
      <path d="M54 42c-8 14-16 28-20 44 8-6 14-8 20-6 2-12 4-24 6-36z" opacity=".75" />
      <path d="M66 42c8 14 16 28 20 44-8-6-14-8-20-6-2-12-4-24-6-36z" opacity=".75" />
      <ellipse cx="60" cy="37" rx="9" ry="10" />
      <path d="M22 24c8-6 20-2 28 8M98 24c-8-6-20-2-28 8" fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth="1.5" style={{ mixBlendMode: "multiply" }} />
    </svg>
  );
}

export function Flower(props: P) {
  return (
    <svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true" {...props}>
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse key={r} cx="50" cy="26" rx="15" ry="22" opacity=".8" transform={`rotate(${r} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="10" opacity=".55" />
      <circle cx="50" cy="50" r="5" />
    </svg>
  );
}

export function Heart(props: P) {
  return (
    <svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M50 86C16 62 8 44 12 30c5-16 26-18 38-2 12-16 33-14 38 2 4 14-4 32-38 56z" />
    </svg>
  );
}

export function Moon(props: P) {
  return (
    <svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M62 10a42 42 0 1 0 28 62A36 36 0 0 1 62 10z" />
      <circle cx="78" cy="24" r="3" />
      <circle cx="88" cy="44" r="2" />
    </svg>
  );
}

export function Star(props: P) {
  return (
    <svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M50 6c4 26 18 40 44 44-26 4-40 18-44 44-4-26-18-40-44-44 26-4 40-18 44-44z" />
    </svg>
  );
}

export function PearlCluster(props: P) {
  return (
    <svg viewBox="0 0 120 40" fill="currentColor" aria-hidden="true" {...props}>
      {[10, 26, 43, 60, 77, 94, 110].map((x, i) => (
        <circle key={x} cx={x} cy={20 + Math.abs(3 - i) * -2 + 6} r={i === 3 ? 9 : 7} opacity={i === 3 ? 1 : 0.75} />
      ))}
    </svg>
  );
}

export function OrnamentIcon({ kind, ...props }: P & { kind: Ornament }) {
  switch (kind) {
    case "bow":
      return <Bow {...props} />;
    case "flower":
      return <Flower {...props} />;
    case "heart":
      return <Heart {...props} />;
    case "moon":
      return <Moon {...props} />;
    case "star":
      return <Star {...props} />;
    case "pearl":
      return <PearlCluster {...props} />;
  }
}

/** A strand of pearls used as a divider. */
export function PearlDivider({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-2 ${className}`} aria-hidden="true">
      <span className="h-px w-16 bg-gold/60 sm:w-28" />
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className={`rounded-full border border-gold/50 bg-pearl shadow-sm ${i === 2 ? "size-3" : "size-2"}`}
        />
      ))}
      <span className="h-px w-16 bg-gold/60 sm:w-28" />
    </div>
  );
}
