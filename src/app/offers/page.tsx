"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Glyph, Tick } from "@/components/marks";
import { Shell } from "@/components/shell";
import { useSession } from "@/components/session";
import { matchScore } from "@/lib/match";
import { CONTACT_BLOCK_MESSAGE, findContactSharing } from "@/lib/contact-guard";

type Item = {
  id: string;
  title: string;
  quantity: string;
  category: string;
  condition: string;
  campus: string;
  glyph: string;
  want: string;
  wantCategory: string;
  status: string;
  owner: {
    id: string;
    name: string;
    university: string;
    verified: boolean;
    swapsCompleted: number;
    isAnonymous?: boolean;
  };
};

type OfferRow = {
  id: string;
  status: string;
  note: string | null;
  createdAt: string;
  direction: "outgoing" | "incoming";
  mine: Item;
  theirs: Item;
  partner: Item["owner"];
  typing: boolean;
};

type Msg = {
  id: string;
  body: string;
  createdAt: string;
  mine: boolean;
  sender: string;
  /** Local-only: optimistic bubble not yet confirmed by the server. */
  pending?: boolean;
};

const TABS = ["All", "Needs your reply", "Agreed", "Settled"] as const;

export default function OffersPage() {
  return (
    <Shell>
      <Offers />
    </Shell>
  );
}

function Offers() {
  const { user, loading } = useSession();
  const router = useRouter();
  const [rows, setRows] = useState<OfferRow[]>([]);
  const [tab, setTab] = useState<(typeof TABS)[number]>("All");
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetch("/api/offers", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { offers: [] }))
      .then((j) => {
        setRows((j.offers ?? []) as OfferRow[]);
        setError(null);
      })
      .catch(() => setError("Could not load your swaps."));
  }, []);

  useEffect(() => {
    if (!loading && !user) router.replace("/signin");
  }, [loading, user, router]);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  // Keep the inbox fresh — new slips, status changes and typing alike.
  useEffect(() => {
    if (!user) return;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [user, load]);

  async function act(id: string, action: "accept" | "decline" | "complete") {
    setBusy(id + action);
    setError(null);
    try {
      const res = await fetch("/api/offers", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Action failed");
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(null);
    }
  }

  const visible = rows.filter((r) => {
    if (tab === "All") return true;
    if (tab === "Needs your reply")
      return r.status === "proposed" && r.direction === "incoming";
    if (tab === "Agreed") return r.status === "agreed";
    return r.status === "completed";
  });

  if (loading || !user) {
    return (
      <div className="mx-auto max-w-[1500px] px-6 py-24">
        <p className="num text-[0.7rem] uppercase tracking-[0.18em] text-warm">
          Fetching your swaps…
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1500px] px-4 pt-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink pb-4">
        <div>
          <p className="num text-[0.66rem] uppercase tracking-[0.18em] text-green">
            Deal slips · {user.name}
          </p>
          <h1 className="display mt-1.5 text-[clamp(2rem,5vw,3.4rem)] uppercase">
            Your swaps
          </h1>
        </div>
        <dl className="flex gap-8">
          {[
            ["Open", rows.filter((r) => r.status !== "declined").length],
            ["Settled", rows.filter((r) => r.status === "completed").length],
          ].map(([k, v]) => (
            <div key={String(k)}>
              <dt className="num text-[0.6rem] uppercase tracking-[0.14em] text-warm">{k}</dt>
              <dd className="num text-[1.35rem] font-bold leading-none">
                {String(v).padStart(2, "0")}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-ink/25 py-3">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-[0.72rem] font-semibold uppercase tracking-[0.13em] transition-colors ${
              tab === t ? "bg-ink text-paper" : "border border-ink/35 hover:bg-panel"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {error && (
        <p className="num mt-3 border-l-4 border-sienna bg-sienna/10 px-3 py-2 text-[0.78rem] text-sienna">
          {error}
        </p>
      )}

      {visible.length === 0 ? (
        <div className="mt-8 border-2 border-dashed border-ink/40 px-6 py-14 text-center">
          <Glyph name="box" className="mx-auto h-10 w-10 text-warm" />
          <h2 className="display mt-4 text-[1.5rem] uppercase">Nothing filed yet</h2>
          <p className="mx-auto mt-2 max-w-md text-[0.92rem] text-warm">
            A swap slip appears here the moment you propose one — or when another
            student proposes to you.
          </p>
          <Link
            href="/board"
            className="keyline stamp-shadow-sm mt-6 inline-block bg-green px-6 py-3 text-[0.76rem] font-bold uppercase tracking-[0.14em] text-paper transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
          >
            Go to the board
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-6">
          {visible.map((r, i) => (
            <motion.li
              key={r.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, delay: Math.min(i * 0.05, 0.3) }}
              className="border-2 border-ink bg-receipt stamp-shadow-sm"
            >
              {/* slip header */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b-2 border-ink bg-panel px-4 py-2.5">
                <span className="num text-[0.64rem] uppercase tracking-[0.16em] text-warm">
                  SLIP {r.id.slice(0, 8).toUpperCase()}
                </span>
                <span
                  className={`num px-2 py-0.5 text-[0.62rem] font-bold uppercase tracking-[0.12em] ${
                    r.status === "completed"
                      ? "bg-green text-paper"
                      : r.status === "agreed"
                        ? "bg-gold text-ink"
                        : r.status === "declined"
                          ? "bg-sienna text-paper"
                          : "bg-ink text-paper"
                  }`}
                >
                  {r.status === "completed"
                    ? "Settled"
                    : r.status === "agreed"
                      ? "Agreed"
                      : r.status === "declined"
                        ? "Declined"
                        : "Proposed"}
                </span>
                <span className="num text-[0.64rem] uppercase tracking-[0.12em] text-warm">
                  {r.direction === "outgoing" ? "You proposed" : `${r.partner.name} proposed`}
                </span>
                <span className="num ml-auto text-[0.64rem] text-warm">
                  {new Date(r.createdAt).toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                  })}
                </span>
              </div>

              {/* the two rails */}
              <div className="grid grid-cols-1 md:grid-cols-[1fr_86px_1fr]">
                <Side item={r.mine} label="Gives" accent="green" />
                <div className="flex flex-row items-center justify-center gap-3 border-y-2 border-ink bg-panel px-3 py-3 md:flex-col md:border-x-2 md:border-y-0">
                  <span className="num text-[1.5rem] leading-none font-bold">⇄</span>
                  <span
                    className={`num text-[0.85rem] font-bold ${matchScore(r.mine, r.theirs) >= 70 ? "text-green" : "text-warm"}`}
                  >
                    {String(matchScore(r.mine, r.theirs)).padStart(2, "0")}
                  </span>
                </div>
                <Side item={r.theirs} label="Gets" accent="gold" />
              </div>

              {/* note + partner + actions */}
              <div className="flex flex-wrap items-start gap-x-6 gap-y-4 border-t-2 border-ink px-4 py-4">
                <div className="min-w-[200px] flex-1">
                  <p className="num text-[0.62rem] uppercase tracking-[0.14em] text-warm">
                    With {r.partner.name} · {r.partner.university}
                    {r.typing && (
                      <span className="ml-2 inline-flex items-center gap-1.5 font-bold normal-case text-green">
                        typing
                        <span className="flex gap-[3px]" aria-hidden="true">
                          {[0, 1, 2].map((i) => (
                            <span
                              key={i}
                              className="h-1 w-1 animate-bounce bg-green"
                              style={{ animationDelay: `${i * 150}ms` }}
                            />
                          ))}
                        </span>
                      </span>
                    )}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-[0.9rem]">
                    {r.partner.verified && <Tick className="h-3.5 w-3.5 text-green" />}
                    <span className="font-medium">
                      {r.partner.verified ? "Student ID verified" : "Not yet verified"}
                    </span>
                    <span className="num text-[0.72rem] text-warm">
                      · {r.partner.swapsCompleted} settled
                    </span>
                  </p>
                  {r.partner.isAnonymous && r.status !== "agreed" && r.status !== "completed" && (
                    <p className="num mt-1 text-[0.68rem] uppercase tracking-[0.12em] text-warm">
                      Posting under a nickname, real name IS revealed once a swap is agreed
                    </p>
                  )}
                  {r.note && (
                    <p className="mt-2 border-l-2 border-green pl-3 text-[0.86rem] italic text-ink/80">
                      “{r.note}”
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {r.status === "proposed" && r.direction === "incoming" && (
                    <>
                      <button
                        onClick={() => void act(r.id, "accept")}
                        disabled={busy === r.id + "accept"}
                        className="keyline-thin bg-green px-4 py-2.5 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-paper transition-colors hover:bg-green-light disabled:opacity-60"
                      >
                        {busy === r.id + "accept" ? "…" : "Accept"}
                      </button>
                      <button
                        onClick={() => void act(r.id, "decline")}
                        disabled={busy === r.id + "decline"}
                        className="num border border-sienna px-4 py-2.5 text-[0.7rem] uppercase tracking-[0.12em] text-sienna transition-colors hover:bg-sienna hover:text-paper disabled:opacity-60"
                      >
                        Decline
                      </button>
                    </>
                  )}
                  {r.status === "proposed" && r.direction === "outgoing" && (
                    <button
                      onClick={() => void act(r.id, "decline")}
                      disabled={busy === r.id + "decline"}
                      className="num border border-ink/40 px-4 py-2.5 text-[0.7rem] uppercase tracking-[0.12em] text-warm transition-colors hover:border-ink hover:text-ink disabled:opacity-60"
                    >
                      Withdraw
                    </button>
                  )}
                  {r.status === "agreed" && (
                    <button
                      onClick={() => void act(r.id, "complete")}
                      disabled={busy === r.id + "complete"}
                      className="keyline-thin bg-gold px-4 py-2.5 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-ink transition-colors hover:bg-green hover:text-paper disabled:opacity-60"
                    >
                      {busy === r.id + "complete" ? "…" : "Mark settled"}
                    </button>
                  )}
                  {r.status === "completed" && (
                    <span className="stamp num border-2 border-green px-3 py-2 text-[0.68rem] font-bold uppercase tracking-[0.12em] text-green">
                      Settled ✓
                    </span>
                  )}
                  <button
                    onClick={() => setOpen(open === r.id ? null : r.id)}
                    className="num border border-ink/40 px-4 py-2.5 text-[0.7rem] uppercase tracking-[0.12em] transition-colors hover:bg-panel"
                  >
                    {open === r.id ? "Close" : "Message"}
                  </button>
                </div>
              </div>

              <AnimatePresence>
                {open === r.id && <Thread offerId={r.id} key="thread" />}
              </AnimatePresence>
            </motion.li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Side({ item, label, accent }: { item: Item; label: string; accent: "green" | "gold" }) {
  return (
    <div className="flex items-start gap-3 px-4 py-4">
      <span
        className={`mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center border-2 border-ink ${accent === "green" ? "bg-green text-paper" : "bg-gold text-ink"}`}
      >
        <Glyph name={item.glyph} className="h-6 w-6" />
      </span>
      <div className="min-w-0">
        <p className="num text-[0.6rem] uppercase tracking-[0.16em] text-warm">
          {label} · {item.quantity.toUpperCase()}
        </p>
        <h3 className="mt-0.5 text-[1rem] font-semibold leading-tight break-words">
          {item.title}
        </h3>
        <p className="mt-1 text-[0.83rem] text-ink/70 break-words">
          {label === "Gives" ? `Wants back: ${item.want}` : item.category}
        </p>
        <p className="num mt-1 text-[0.62rem] uppercase tracking-[0.1em] text-warm">
          {item.condition} · {item.campus}
        </p>
      </div>
    </div>
  );
}

function Thread({ offerId }: { offerId: string }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [typingWho, setTypingWho] = useState<string[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const beatAt = useRef(0);
  const beatOn = useRef(false);

  // Typing heartbeat (throttled): tells the other side "still typing"
  // without spamming the server. The server-side entry expires after a
  // few seconds, so closing the tab clears the indicator by itself.
  const beat = useCallback(
    (on: boolean, force = false) => {
      const now = Date.now();
      if (on && !force && beatOn.current && now - beatAt.current < 2500) return;
      beatOn.current = on;
      beatAt.current = now;
      fetch("/api/messages/typing", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ offerId, typing: on }),
        keepalive: true,
      }).catch(() => undefined);
    },
    [offerId],
  );

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/messages?offerId=${offerId}`, { cache: "no-store" });
      if (!r.ok) throw new Error("load");
      const j = await r.json();
      const server = (j.messages ?? []) as Msg[];
      // Server list + any of my optimistic bubbles not yet confirmed.
      setMsgs((prev) => [
        ...server,
        ...prev.filter((m) => m.pending && !server.some((s) => s.id === m.id)),
      ]);
      setTypingWho(Array.isArray(j.typing) ? j.typing : []);
      setState("ready");
    } catch {
      setState((s) => (s === "ready" ? s : "error"));
    }
  }, [offerId]);

  // Initial load, then poll so new messages and typing appear live.
  useEffect(() => {
    void load();
    const t = setInterval(() => {
      if (!document.hidden) void load();
    }, 3000);
    return () => {
      clearInterval(t);
      beat(false, true);
    };
  }, [load, beat]);

  // Keep the newest message / typing bubble in view.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs, typingWho]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    if (findContactSharing(body)) {
      setSendError(CONTACT_BLOCK_MESSAGE);
      return;
    }
    setSendError(null);
    beat(false, true);
    setText("");
    const optimisticId = crypto.randomUUID();
    setMsgs((m) => [
      ...m,
      {
        id: optimisticId,
        body,
        createdAt: new Date().toISOString(),
        mine: true,
        sender: "You",
        pending: true,
      },
    ]);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ offerId, body }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error ?? CONTACT_BLOCK_MESSAGE);
      const realId = (j.message as { id?: string } | undefined)?.id;
      if (realId) {
        setMsgs((m) =>
          m.map((x) => (x.id === optimisticId ? { ...x, id: realId, pending: false } : x)),
        );
      }
    } catch (err) {
      // Server refused it (or the network failed): unshow the optimistic
      // bubble, restore the draft and tell the sender why.
      setMsgs((m) => m.filter((x) => x.id !== optimisticId));
      setText(body);
      beat(true, true);
      setSendError(err instanceof Error ? err.message : CONTACT_BLOCK_MESSAGE);
    }
  }

  const blocked = findContactSharing(text) !== null;

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.22 }}
      className="overflow-hidden border-t-2 border-ink bg-panel"
    >
      <div className="px-4 py-4">
        <p className="num text-[0.62rem] uppercase tracking-[0.16em] text-warm">
          Thread · meet and settle on campus
        </p>

        <div ref={scrollRef} className="mt-3 max-h-64 space-y-3 overflow-y-auto pr-1">
          {state === "loading" && (
            <p className="num text-[0.7rem] text-warm">Loading thread…</p>
          )}
          {state === "error" && (
            <p className="num text-[0.7rem] text-sienna">Thread unavailable.</p>
          )}
          {state === "ready" && msgs.length === 0 && (
            <p className="text-[0.85rem] text-warm italic">
              No messages yet, open with where and when you can meet.
            </p>
          )}
          {msgs.map((m) => (
            <div
              key={m.id}
              className={`max-w-[80%] border-2 border-ink px-3 py-2 ${
                m.mine ? "ml-auto bg-green text-paper" : "bg-receipt"
              }`}
            >
              <p className="num text-[0.6rem] uppercase tracking-[0.12em] opacity-70">
                {m.sender}
              </p>
              <p className="mt-0.5 text-[0.9rem] break-words">{m.body}</p>
            </div>
          ))}
          {typingWho.map((name) => (
            <div
              key={name}
              className="max-w-[80%] border-2 border-ink bg-receipt px-3 py-2"
              aria-label={`${name} is typing`}
            >
              <p className="num text-[0.6rem] uppercase tracking-[0.12em] text-warm">
                {name} is typing
              </p>
              <p className="mt-1.5 flex gap-1" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="h-1.5 w-1.5 animate-bounce bg-ink/60"
                    style={{ animationDelay: `${i * 160}ms` }}
                  />
                ))}
              </p>
            </div>
          ))}
        </div>

        <form onSubmit={send} className="mt-4 flex gap-2">
          <input
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setSendError(null);
              beat(e.target.value.trim().length > 0);
            }}
            onBlur={() => beat(false, true)}
            placeholder="Suggest a meeting point…"
            className="keyline-thin min-w-0 flex-1 bg-receipt px-3 py-2.5 text-[0.9rem] outline-none focus:border-green"
          />
          <button
            type="submit"
            disabled={blocked}
            className="keyline-thin bg-ink px-5 py-2.5 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-paper transition-colors hover:bg-green disabled:cursor-not-allowed disabled:opacity-40"
          >
            Send
          </button>
        </form>
        {blocked && (
          <p className="num mt-2 border-l-4 border-sienna bg-sienna/10 px-3 py-2 text-[0.75rem] text-sienna">
            {CONTACT_BLOCK_MESSAGE}
          </p>
        )}
        {sendError && !blocked && (
          <p className="num mt-2 border-l-4 border-sienna bg-sienna/10 px-3 py-2 text-[0.75rem] text-sienna">
            {sendError}
          </p>
        )}
      </div>
    </motion.div>
  );
}
