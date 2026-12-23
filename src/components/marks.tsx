/* Hand-drawn marks for Barter Hall. Every glyph is path data written here —
   no icon font, no emoji, no third-party set. */

export function Mark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" fill="#E8B33A" stroke="#1C1A17" strokeWidth="3" />
      {/* two arrows crossing — the swap */}
      <path
        d="M11 19h20.5l-6-6.4"
        fill="none"
        stroke="#1C1A17"
        strokeWidth="3.4"
        strokeLinecap="square"
      />
      <path
        d="M37 29H16.5l6 6.4"
        fill="none"
        stroke="#0B6E4F"
        strokeWidth="3.4"
        strokeLinecap="square"
      />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <Mark className="h-8 w-8 shrink-0" />
      <span className="display text-[1.35rem] leading-none uppercase">
        Barter<span className="text-green">&nbsp;Hall</span>
      </span>
    </span>
  );
}

type GlyphKey =
  | "soap"
  | "food"
  | "mug"
  | "bolt"
  | "book"
  | "shirt"
  | "key"
  | "signal"
  | "pen"
  | "box"
  | "drop";

const PATHS: Record<GlyphKey, React.ReactNode> = {
  soap: (
    <>
      <rect x="7" y="14" width="30" height="18" rx="3" />
      <path d="M14 14c0-4 4-6 7-6s7 2 7 6" />
      <path d="M31 8.5c2.4 0 3.6 1.6 3.6 3.4M35 5.6c3.6 0 5.4 2.6 5.4 5.4" />
    </>
  ),
  food: (
    <>
      <path d="M10 16h24l-2.6 18H12.6z" />
      <path d="M10 16l3-5h18l3 5" />
      <path d="M18 24h8" />
    </>
  ),
  mug: (
    <>
      <path d="M11 13h20v16a6 6 0 0 1-6 6h-8a6 6 0 0 1-6-6z" />
      <path d="M31 17h4.5a3.5 3.5 0 0 1 0 7H31" />
      <path d="M17 9V6M23 9V6M29 9V6" />
    </>
  ),
  bolt: (
    <>
      <path d="M25 5L12 25h9l-2 16 14-21h-9z" />
    </>
  ),
  book: (
    <>
      <path d="M8 10h13a3 3 0 0 1 3 3v23a3 3 0 0 0-3-3H8z" />
      <path d="M40 10H27a3 3 0 0 0-3 3v23a3 3 0 0 1 3-3h13z" />
    </>
  ),
  shirt: (
    <>
      <path d="M16 8l-9 5 4 7 4-2v17h18V18l4 2 4-7-9-5-4 4h-4z" />
    </>
  ),
  key: (
    <>
      <circle cx="16" cy="17" r="7" />
      <path d="M21 22l14 14M31 32l4 4M27 28l4 4" />
    </>
  ),
  signal: (
    <>
      <path d="M8 32h4v6H8zM16 25h4v13h-4zM24 18h4v20h-4zM32 10h4v28h-4z" />
    </>
  ),
  pen: (
    <>
      <path d="M9 35l3-9L30 8l6 6-18 18z" />
      <path d="M27 11l6 6" />
      <path d="M9 35l9-3" />
    </>
  ),
  box: (
    <>
      <path d="M7 16l15-8 15 8v17l-15 8-15-8z" />
      <path d="M7 16l15 8 15-8M22 24v17" />
    </>
  ),
  drop: (
    <>
      <path d="M22 7s12 13 12 21a12 12 0 0 1-24 0C10 20 22 7 22 7z" />
      <path d="M17 29a5 5 0 0 0 5 5" />
    </>
  ),
};

export function Glyph({
  name,
  className = "h-6 w-6",
}: {
  name: string;
  className?: string;
}) {
  const key = (PATHS[name as GlyphKey] ? name : "box") as GlyphKey;
  return (
    <svg
      viewBox="0 0 44 44"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[key]}
    </svg>
  );
}

export const GLYPH_KEYS = Object.keys(PATHS) as GlyphKey[];

/** Small tick used for verified / vouched badges. */
export function Tick({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
      <path
        d="M2.5 8.5l3.6 3.6L13.5 4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="square"
      />
    </svg>
  );
}
