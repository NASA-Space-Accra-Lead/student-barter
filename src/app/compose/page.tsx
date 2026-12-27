"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Glyph, GLYPH_KEYS, Mark } from "@/components/marks";
import { Shell } from "@/components/shell";
import { useSession } from "@/components/session";
import { CAMPUSES, CATEGORIES, CONDITIONS } from "@/lib/match";

const MARK_LABELS: Record<string, string> = {
  soap: "Soap / toiletries",
  food: "Food",
  mug: "Drinks",
  bolt: "Electronics",
  book: "Books and notes",
  shirt: "Clothing",
  key: "Keys and locks",
  signal: "Airtime and data",
  pen: "Stationery",
  box: "Other items",
  drop: "Liquids and tissue",
};

export default function ComposePage() {
  return (
    <Shell>
      <Compose />
    </Shell>
  );
}

function Compose() {
  const { user, loading } = useSession();
  const router = useRouter();
  const [f, setF] = useState({
    title: "",
    detail: "",
    quantity: "1",
    category: CATEGORIES[0],
    condition: CONDITIONS[2],
    campus: "",
    glyph: "box",
    want: "",
    wantCategory: CATEGORIES[1],
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace("/signin");
    if (user && !f.campus) setF((s) => ({ ...s, campus: user.university }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, loading, router]);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((s) => ({ ...s, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(f),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not post the item");
      setDone(true);
      setTimeout(() => {
        router.push("/board");
        router.refresh();
      }, 1100);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not post the item");
      setBusy(false);
    }
  }

  if (loading || !user) {
    return (
      <div className="mx-auto max-w-[1500px] px-6 py-24">
        <p className="num text-[0.7rem] uppercase tracking-[0.18em] text-warm">Loading…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1500px] px-4 pt-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink pb-4">
        <div>
          <p className="num text-[0.66rem] uppercase tracking-[0.18em] text-green">
            Entry for {user.university}
          </p>
          <h1 className="display mt-1.5 text-[clamp(2rem,5vw,3.4rem)] uppercase">
            Post an item
          </h1>
        </div>
        <Link
          href="/board"
          className="num text-[0.7rem] uppercase tracking-[0.14em] text-warm underline underline-offset-4 hover:text-ink"
        >
          ← Back To The Board
        </Link>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-14">
        {/* ------------------------------------------------------- the form */}
        <form onSubmit={submit} className="space-y-7">
          <Block n="01" title="What are you giving?">
            <input
              required
              value={f.title}
              onChange={set("title")}
              maxLength={80}
              placeholder="Omo detergent 500g"
              className="keyline w-full bg-receipt px-4 py-3.5 text-[1rem] outline-none focus:border-green"
            />
            <textarea
              value={f.detail}
              onChange={set("detail")}
              maxLength={200}
              rows={2}
              placeholder="Where it came from, why you're letting it go…"
              className="keyline mt-4 w-full resize-none bg-receipt px-4 py-3 text-[0.92rem] outline-none focus:border-green"
            />
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Labeled label="Quantity">
                <input
                  value={f.quantity}
                  onChange={set("quantity")}
                  maxLength={30}
                  className="keyline w-full bg-receipt px-3 py-2.5 text-[0.9rem] outline-none focus:border-green"
                />
              </Labeled>
              <Labeled label="Category">
                <select
                  value={f.category}
                  onChange={set("category")}
                  className="keyline w-full appearance-none bg-receipt px-3 py-2.5 text-[0.9rem] outline-none focus:border-green"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Labeled>
              <Labeled label="Condition">
                <select
                  value={f.condition}
                  onChange={set("condition")}
                  className="keyline w-full appearance-none bg-receipt px-3 py-2.5 text-[0.9rem] outline-none focus:border-green"
                >
                  {CONDITIONS.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Labeled>
            </div>
          </Block>

          <Block n="02" title="Pick its mark">
            <div className="flex flex-wrap gap-2">
              {GLYPH_KEYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setF((s) => ({ ...s, glyph: k }))}
                 title={MARK_LABELS[k]}
                 aria-label={MARK_LABELS[k]}
                  className={`flex h-14 w-14 items-center justify-center border-2 transition-colors ${
                    f.glyph === k
                      ? "border-ink bg-gold"
                      : "border-ink/35 bg-receipt hover:border-ink hover:bg-panel"
                  }`}
                >
                  <Glyph name={k} className="h-7 w-7" />
                </button>
              ))}
            </div>
            <p className="num mt-2 text-[0.72rem] uppercase tracking-[0.12em] text-warm">
             Selected: {MARK_LABELS[f.glyph]}
               </p>
          </Block>

          <Block n="03" title="What do you want back?">
            <input
              required
              value={f.want}
              onChange={set("want")}
              maxLength={80}
              placeholder="Gari or rice, any measure"
              className="keyline w-full bg-receipt px-4 py-3.5 text-[1rem] outline-none focus:border-green"
            />
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Labeled label="Seeking category">
                <select
                  value={f.wantCategory}
                  onChange={set("wantCategory")}
                  className="keyline w-full appearance-none bg-receipt px-3 py-2.5 text-[0.9rem] outline-none focus:border-green"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Labeled>
              <Labeled label="Campus">
                <select
                  value={f.campus}
                  onChange={set("campus")}
                  className="keyline w-full appearance-none bg-receipt px-3 py-2.5 text-[0.9rem] outline-none focus:border-green"
                >
                  {CAMPUSES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Labeled>
            </div>
          </Block>

          {error && (
            <p className="num border-l-4 border-sienna bg-sienna/10 px-3 py-2 text-[0.78rem] text-sienna">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy || done}
            className="keyline stamp-shadow w-full bg-green px-6 py-4 text-[0.82rem] font-bold uppercase tracking-[0.16em] text-paper transition-all hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-none hover:bg-green-light disabled:opacity-70 sm:w-auto sm:px-12"
          >
            {done ? "Entered ✓" : busy ? "Posting…" : "Enter it on the ledger"}
          </button>
        </form>

        {/* ------------------------------------------------ live preview */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <p className="num border-b-2 border-ink pb-2 text-[0.64rem] uppercase tracking-[0.16em] text-warm">
            Preview · as it appears on the board
          </p>

          <div className="mt-4 border-2 border-ink bg-receipt p-5 stamp-shadow">
            <div className="flex items-start gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center border-2 border-ink bg-panel">
                <Glyph name={f.glyph} className="h-8 w-8" />
              </span>
              <div className="min-w-0">
                <h3 className="text-[1.1rem] font-semibold leading-tight break-words">
                  {f.title || "Untitled item"}
                </h3>
                <p className="num mt-1 text-[0.66rem] uppercase tracking-[0.12em] text-warm">
                  {(f.quantity || "1").toUpperCase()} · {f.category} · {f.condition}
                </p>
              </div>
            </div>

            <p className="mt-4 text-[0.9rem] text-ink/80 break-words">
              {f.detail || <span className="text-warm italic">No description yet.</span>}
            </p>

            <div className="mt-4 border-t border-ink/25 pt-3">
              <p className="num text-[0.62rem] uppercase tracking-[0.14em] text-green">
                In return
              </p>
              <p className="mt-1 text-[0.95rem] font-medium break-words">
                {f.want || <span className="text-warm italic">Say what you need.</span>}
              </p>
            </div>

            <p className="num mt-4 flex items-center gap-2 text-[0.63rem] uppercase tracking-[0.1em] text-warm">
              <Mark className="h-4 w-4" />
              {user.name} · {f.campus || user.university}
            </p>
          </div>

          <div className="mt-6 border-2 border-dashed border-ink/40 p-4">
            <p className="num text-[0.62rem] uppercase tracking-[0.14em] text-warm">
              House rules
            </p>
            <ul className="mt-2 space-y-1.5 text-[0.83rem] text-ink/75">
              <li>— Meet in a Public Campus Spot, Daylight Hours.</li>
              <li>— Agree on the Swap Before you Meet.</li>
              <li>— Mark it Settled ONLY After Both Sides Handed Over.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Block({
  n,
  title,
  children,
}: {
  n: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-4 flex items-baseline gap-3 border-b border-ink/30 pb-2">
        <span className="num text-[0.66rem] text-green">{n}</span>
        <h2 className="display text-[1.2rem] uppercase">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="num mb-1.5 block text-[0.62rem] uppercase tracking-[0.14em] text-warm">
        {label}
      </span>
      {children}
    </label>
  );
}
