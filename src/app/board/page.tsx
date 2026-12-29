"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Glyph, Tick } from "@/components/marks";
import { Shell } from "@/components/shell";
import { useSession } from "@/components/session";
import { CAMPUSES, CATEGORIES, matchScore } from "@/lib/match";
import { bandLabel, type DistanceBand } from "@/lib/privacy";
import { CONTACT_BLOCK_MESSAGE, findContactSharing } from "@/lib/contact-guard";

type Owner = {
  id: string;
  name: string;
  university: string;
  level: string | null;
  verified: boolean;
  swapsCompleted: number;
  isAnonymous?: boolean;
};
type Item = {
  id: string;
  ownerId: string;
  title: string;
  detail: string | null;
  quantity: string;
  category: string;
  condition: string;
  campus: string;
  glyph: string;
  want: string;
  wantCategory: string;
  status: string;
  owner: Owner;
  distanceBand?: DistanceBand | null;
};

export default function BoardPage() {
  return (
    <Shell>
      <Board />
    </Shell>
  );
}

function Board() {
  const { user, loading } = useSession();
  const router = useRouter();

  const [mine, setMine] = useState<Item[]>([]);
  const [others, setOthers] = useState<Item[]>([]);
  const [stats, setStats] = useState({ barterers: 0, onBoard: 0, campuses: 0, completed: 0 });
  const [q, setQ] = useState("");
  const [campus, setCampus] = useState("");
  const [category, setCategory] = useState("");
  const [giveId, setGiveId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [proposing, setProposing] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [flash, setFlash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!loading && !user) router.replace("/signin");
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (campus) sp.set("campus", campus);
    if (category) sp.set("category", category);
    let alive = true;
    fetch(`/api/items?${sp.toString()}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("load failed"))))
      .then((j) => {
        if (!alive) return;
        setMine(j.mine ?? []);
        setOthers(j.others ?? []);
        setStats(j.stats ?? stats);
        setGiveId((prev) => (prev && j.mine?.some((i: Item) => i.id === prev) ? prev : j.mine?.[0]?.id ?? null));
      })
      .catch(() => alive && setError("The board could not be loaded. Try again."));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, q, campus, category, tick]);

  const give = useMemo(() => mine.find((i) => i.id === giveId) ?? null, [mine, giveId]);

  const ranked = useMemo(() => {
    const scored = others.map((o) => ({ ...o, score: give ? matchScore(give, o) : 0 }));
    if (!give) return scored;
    return scored.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  }, [others, give]);

  const activeId = hoverId && ranked.some((r) => r.id === hoverId) ? hoverId : ranked[0]?.id ?? null;
  const activeScore = ranked.find((r) => r.id === activeId)?.score ?? 0;

  async function propose(item: Item) {
    if (!give) return;
    setError(null);
    if (note && findContactSharing(note)) {
      setError(CONTACT_BLOCK_MESSAGE);
      return;
    }
    setProposing(item.id);
    try {
      const res = await fetch("/api/offers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ offerItemId: give.id, wantItemId: item.id, note }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not propose");
      setFlash(item.id);
      setNote("");
      setProposing(null);
      setTick((t) => t + 1);
      setTimeout(() => setFlash(null), 4000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not propose");
      setProposing(null);
    }
  }

  if (loading || !user) {
    return (
      <div className="mx-auto max-w-[1500px] px-6 py-24">
        <p className="num text-[0.7rem] uppercase tracking-[0.18em] text-warm">
          Opening the Ledger…
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1500px] px-4 pt-8 sm:px-6">
      {/* ------------------------------------------------------ masthead */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink pb-4">
        <div>
          <p className="num text-[0.66rem] uppercase tracking-[0.18em] text-green">
            {user.university} · {user.level ?? "Student"}
          </p>
          <h1 className="display mt-1.5 text-[clamp(2rem,5vw,3.4rem)] uppercase">
            The Board
          </h1>
        </div>
        <dl className="flex flex-wrap gap-x-8 gap-y-2">
          {[
            ["Barterers", stats.barterers],
            ["On board", stats.onBoard],
            ["Campuses", stats.campuses],
            ["Settled", stats.completed],
          ].map(([k, v]) => (
            <div key={String(k)}>
              <dt className="num text-[0.6rem] uppercase tracking-[0.14em] text-warm">
                {k}
              </dt>
              <dd className="num text-[1.35rem] font-bold leading-none">
                {String(v).padStart(2, "0")}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {/* -------------------------------------------------------- filters */}
      <div className="flex flex-wrap items-center gap-3 border-b border-ink/25 py-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search gari, soap, charger…"
          className="keyline-thin min-w-[190px] flex-1 bg-receipt px-3 py-2 text-[0.85rem] outline-none focus:border-green"
        />
        <select
          value={campus}
          onChange={(e) => setCampus(e.target.value)}
          className="keyline-thin bg-receipt px-3 py-2 text-[0.8rem] outline-none focus:border-green"
        >
          <option value="">All Campuses</option>
          {CAMPUSES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="keyline-thin bg-receipt px-3 py-2 text-[0.8rem] outline-none focus:border-green"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        {(q || campus || category) && (
          <button
            onClick={() => {
              setQ("");
              setCampus("");
              setCategory("");
            }}
            className="num px-2 py-2 text-[0.68rem] uppercase tracking-[0.14em] text-sienna underline underline-offset-4"
          >
            Clear
          </button>
        )}
      </div>

      {error && (
        <p className="num mt-3 border-l-4 border-sienna bg-sienna/10 px-3 py-2 text-[0.78rem] text-sienna">
          {error}
        </p>
      )}

      {/* ============================================== THREE-RAIL SPREAD */}
      <div className="mt-6 grid grid-cols-1 gap-y-8 lg:grid-cols-[minmax(0,1fr)_96px_minmax(0,1.45fr)] lg:gap-x-0">
        {/* ---------------------------------------------- rail A: you give */}
        <section className="lg:pr-6">
          <RailHead n="A" title="You give" hint="Your side of the ledger" />
          {mine.length === 0 ? (
            <div className="mt-4 border-2 border-dashed border-ink/40 p-6 text-center">
              <Glyph name="box" className="mx-auto h-9 w-9 text-warm" />
              <p className="mt-3 text-[0.92rem] font-medium">Your Side is Blank.</p>
              <p className="mt-1 text-[0.84rem] text-warm">
                Post One Thing You Can Spare.
              </p>
              <Link
                href="/compose"
                className="keyline stamp-shadow-sm mt-4 inline-block bg-green px-5 py-2.5 text-[0.74rem] font-bold uppercase tracking-[0.14em] text-paper transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
              >
                Post an Item
              </Link>
            </div>
          ) : (
            <ul className="mt-2">
              {mine.map((it, i) => {
                const active = it.id === giveId;
                return (
                  <li key={it.id}>
                    <button
                      onClick={() => setGiveId(it.id)}
                      className={`group flex w-full items-start gap-3 border-b border-ink/25 px-2 py-4 text-left transition-colors ${
                        active ? "bg-green text-paper" : "hover:bg-panel"
                      }`}
                      style={{ animation: `rule-in 300ms ease both ${i * 45}ms` }}
                    >
                      <span
                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center border-2 ${
                          active ? "border-paper bg-gold text-ink" : "border-ink bg-panel text-ink"
                        }`}
                      >
                        <Glyph name={it.glyph} className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-[0.97rem] font-semibold">
                            {it.title}
                          </span>
                          <span
                            className={`num shrink-0 text-[0.66rem] ${active ? "text-gold" : "text-warm"}`}
                          >
                            {it.quantity.toUpperCase()}
                          </span>
                        </span>
                        <span
                          className={`mt-0.5 block truncate text-[0.82rem] ${active ? "text-paper/85" : "text-ink/70"}`}
                        >
                          Wants: {it.want}
                        </span>
                        <span
                          className={`num mt-1 block text-[0.62rem] uppercase tracking-[0.1em] ${active ? "text-paper/65" : "text-warm"}`}
                        >
                          {it.category} · {it.condition}
                          {it.status !== "active" && " · traded"}
                        </span>
                      </span>
                      <span
                        className={`num shrink-0 self-center text-[0.6rem] uppercase tracking-[0.14em] ${active ? "text-gold" : "text-warm opacity-0 transition-opacity group-hover:opacity-100"}`}
                      >
                        {active ? "◤ Give" : "Select"}
                      </span>
                    </button>
                  </li>
                );
              })}
              <li className="pt-4">
                <Link
                  href="/compose"
                  className="keyline block bg-paper px-4 py-3 text-center text-[0.74rem] font-bold uppercase tracking-[0.14em] transition-colors hover:bg-gold"
                >
                  + Post Another
                </Link>
              </li>
            </ul>
          )}
        </section>

        {/* ------------------------------------------- rail B: the spine */}
        <aside className="relative lg:border-x-2 lg:border-ink">
          <div className="sticky top-28 flex flex-row items-center justify-between gap-4 border-y-2 border-ink bg-panel px-4 py-4 lg:flex-col lg:justify-start lg:border-0 lg:px-0 lg:py-8">
            <span className="vertical-label hidden text-[0.6rem] font-semibold uppercase tracking-[0.34em] text-warm lg:block">
              Match Index
            </span>
            <AnimatePresence mode="wait">
              <motion.div
                key={activeId ?? "none"}
                initial={{ opacity: 0, scale: 1.35, rotate: -7 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: "spring", stiffness: 420, damping: 24 }}
                className="flex items-center gap-3 lg:flex-col lg:gap-1"
              >
                <span
                  className={`num text-[clamp(2.4rem,5vw,3.4rem)] font-bold leading-none ${activeScore >= 75 ? "text-green" : activeScore >= 55 ? "text-ink" : "text-warm"}`}
                >
                  {String(activeScore).padStart(2, "0")}
                </span>
                <span className="num text-[0.6rem] uppercase tracking-[0.18em] text-warm">
                  / 99
                </span>
              </motion.div>
            </AnimatePresence>
            <span className="hidden h-px w-10 bg-ink/40 lg:block" />
            <span className="num max-w-[80px] text-right text-[0.6rem] uppercase leading-tight tracking-[0.1em] text-warm lg:max-w-none lg:text-center">
              {give ? "vs " + give.title.split(" ")[0] : "select an item"}
            </span>
            <span
              className={`ml-auto h-3 w-3 shrink-0 lg:ml-0 ${activeScore >= 75 ? "bg-green" : activeScore >= 55 ? "bg-gold" : "bg-warm/50"}`}
            />
          </div>

          <p className="hidden px-3 pt-5 text-center text-[0.74rem] leading-snug text-warm lg:block">
            Reciprocity first, then Campus, then Condition. Hover a Row to Score it.
          </p>
        </aside>

        {/* ---------------------------------------------- rail C: you get */}
        <section className="lg:pl-6">
          <RailHead n="C" title="You get" hint={`${ranked.length} offers ranked`} />
          {!give ? (
            <div className="mt-4 border-2 border-dashed border-ink/40 p-6 text-center text-[0.9rem] text-warm">
              Pick something on the left first. Every score is measured against it.
            </div>
          ) : (
            <ul className="mt-2">
              <AnimatePresence initial={false}>
                {ranked.map((it, i) => {
                  const score = it.score;
                  const isFlash = flash === it.id;
                  const isProposing = proposing === it.id;
                  return (
                    <motion.li
                      key={it.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.22, delay: Math.min(i * 0.03, 0.3) }}
                      onMouseEnter={() => setHoverId(it.id)}
                      onMouseLeave={() => setHoverId(null)}
                      className={`group relative border-b border-ink/25 transition-colors ${
                        isFlash ? "bg-gold" : activeId === it.id ? "bg-panel" : "hover:bg-panel/70"
                      }`}
                    >
                      <div className="flex items-start gap-3 px-2 py-4">
                        <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center border-2 border-ink bg-receipt">
                          <Glyph name={it.glyph} className="h-6 w-6" />
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-3">
                            <h3 className="text-[1rem] font-semibold">{it.title}</h3>
                            <span className="num text-[0.66rem] text-warm">
                              {it.quantity.toUpperCase()}
                            </span>
                            <span
                              className={`num border px-1.5 py-0.5 text-[0.62rem] font-bold ${
                                score >= 75
                                  ? "border-green bg-green text-paper"
                                  : score >= 55
                                    ? "border-ink bg-gold text-ink"
                                    : "border-ink/40 text-warm"
                              }`}
                            >
                              {String(score).padStart(2, "0")}
                            </span>
                          </div>

                          <p className="mt-1 text-[0.85rem] text-ink/75">
                            <span className="font-medium text-ink">In return:</span> {it.want}
                          </p>

                          <p className="num mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.63rem] uppercase tracking-[0.1em] text-warm">
                            <span className="flex items-center gap-1">
                              {it.owner.verified && <Tick className="h-3 w-3 text-green" />}
                              {it.owner.name}
                            </span>
                            <span>{it.campus}</span>
                            {it.distanceBand && (
                              <span
                                className="border border-green px-1.5 py-0.5 font-bold text-green"
                                title="Broad distance band — never an exact location"
                              >
                                {bandLabel(it.distanceBand)}
                              </span>
                            )}
                            {it.owner.isAnonymous && (
                              <span
                                className="border border-ink/40 px-1.5 py-0.5 text-ink/60"
                                title="Posting under a nickname — their real name is revealed once a swap is agreed"
                              >
                                Nickname
                              </span>
                            )}
                            <span>{it.owner.swapsCompleted} settled</span>
                            <span className="text-ink/50">{it.condition}</span>
                          </p>

                          {/* inline propose composer */}
                          <AnimatePresence>
                            {proposing === it.id && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                className="overflow-hidden"
                              >
                                <div className="mt-3 border-2 border-ink bg-receipt p-3">
                                  <label className="num block text-[0.62rem] uppercase tracking-[0.14em] text-warm">
                                    Opening Line (optional)
                                  </label>
                                  <input
                                    autoFocus
                                    value={note}
                                    onChange={(e) => setNote(e.target.value)}
                                    onKeyDown={(e) => e.key === "Enter" && propose(it)}
                                    placeholder="Meet at the hostel gate after 4?"
                                    className="mt-1.5 w-full border-b border-ink/40 bg-transparent px-1 py-2 text-[0.9rem] outline-none focus:border-green"
                                  />
                                  <div className="mt-3 flex gap-2">
                                    <button
                                      onClick={() => propose(it)}
                                      className="keyline-thin bg-green px-4 py-2 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-paper hover:bg-green-light"
                                    >
                                      Stamp It
                                    </button>
                                    <button
                                      onClick={() => {
                                        setProposing(null);
                                        setNote("");
                                      }}
                                      className="num px-3 py-2 text-[0.7rem] uppercase tracking-[0.12em] text-warm hover:text-ink"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-2">
                          {isFlash ? (
                            <span className="stamp num border-2 border-ink bg-paper px-3 py-2 text-[0.68rem] font-bold uppercase tracking-[0.12em]">
                              Proposed ✓
                            </span>
                          ) : (
                            <button
                              onClick={() => {
                                setProposing(it.id);
                                setNote("");
                              }}
                              disabled={it.ownerId === user.id || it.status !== "active"}
                              className="keyline-thin bg-paper px-3 py-2 text-[0.68rem] font-bold uppercase tracking-[0.12em] transition-colors hover:bg-green hover:text-paper disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-paper disabled:hover:text-ink"
                            >
                              {it.status !== "active" ? "Traded" : "Propose"}
                            </button>
                          )}
                          <Link
                            href="/offers"
                            className="num text-[0.6rem] uppercase tracking-[0.12em] text-warm underline underline-offset-4 hover:text-ink"
                          >
                            Swaps
                          </Link>
                        </div>
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function RailHead({ n, title, hint }: { n: string; title: string; hint: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b-2 border-ink pb-2">
      <h2 className="display flex items-baseline gap-2 text-[1.35rem] uppercase">
        <span className="num text-[0.66rem] text-green">{n}</span>
        {title}
      </h2>
      <span className="num text-right text-[0.62rem] uppercase tracking-[0.12em] text-warm">
        {hint}
      </span>
    </div>
  );
}
