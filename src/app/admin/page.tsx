"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Shell } from "@/components/shell";
import { Tick } from "@/components/marks";
import { useSession } from "@/components/session";
import { ActivityChart, Delta, HBar, Sparkline, StackedBar } from "@/components/admin-charts";
import type { AdminOverview } from "@/lib/admin";

/* ------------------------------------------------------------------- config */

const RANGES = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "all", label: "All time" },
] as const;

type Tab = "overview" | "people" | "listings" | "swaps" | "reports";

const TABS: { key: Tab; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "people", label: "People" },
  { key: "listings", label: "Listings" },
  { key: "swaps", label: "Swaps" },
  { key: "reports", label: "Reports" },
];

const SERIES_COLORS = {
  signups: "#0B6E4F",
  listings: "#A6321F",
  proposals: "#8A6408",
  messages: "#1C1A17",
} as const;

const STATUS_STYLE: Record<string, string> = {
  completed: "bg-green text-paper",
  settled: "bg-green text-paper",
  agreed: "bg-green-light text-paper",
  proposed: "bg-gold text-ink",
  declined: "bg-panel-deep text-ink",
  active: "bg-green text-paper",
  traded: "bg-warm text-paper",
};

const ACTIVITY_KIND: Record<string, { label: string; color: string }> = {
  signup: { label: "Joined", color: "#0B6E4F" },
  listing: { label: "Listed", color: "#A6321F" },
  proposal: { label: "Proposed", color: "#8A6408" },
  settlement: { label: "Settled", color: "#0B6E4F" },
  message: { label: "Message", color: "#1C1A17" },
};

/* ------------------------------------------------------------------ helpers */

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

const ratingLabel = (r: number) => (r / 100).toFixed(2);

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`num inline-block px-2 py-0.5 text-[0.66rem] font-bold uppercase tracking-[0.12em] ${
        STATUS_STYLE[status] ?? "bg-panel-deep text-ink"
      }`}
    >
      {status}
    </span>
  );
}

function Panel({
  title,
  eyebrow,
  children,
  className = "",
}: {
  title: string;
  eyebrow?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`keyline stamp-shadow-sm bg-receipt p-4 sm:p-5 ${className}`}>
      <header className="mb-4 flex items-baseline justify-between gap-3">
        <div>
          {eyebrow && (
            <p className="num text-[0.62rem] uppercase tracking-[0.18em] text-warm">{eyebrow}</p>
          )}
          <h2 className="display mt-0.5 text-[1.15rem] uppercase">{title}</h2>
        </div>
      </header>
      {children}
    </section>
  );
}

/* --------------------------------------------------------------------- page */

export default function AdminPage() {
  return (
    <Shell>
      <AdminDashboard />
    </Shell>
  );
}

function AdminDashboard() {
  const { user, loading: sessionLoading, isAdmin } = useSession();

  const [range, setRange] = useState<string>("30");
  const [tab, setTab] = useState<Tab>("overview");
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [tick, setTick] = useState(0);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [hiddenSeries, setHiddenSeries] = useState<Set<string>>(new Set());

  /* people filters */
  const [peopleQ, setPeopleQ] = useState("");
  const [peopleVerified, setPeopleVerified] = useState("all");
  const [peopleCampus, setPeopleCampus] = useState("all");

  /* listings filters */
  const [listingsQ, setListingsQ] = useState("");
  const [listingsStatus, setListingsStatus] = useState("all");
  const [listingsCategory, setListingsCategory] = useState("all");

  /* swaps filter */
  const [swapsStatus, setSwapsStatus] = useState("all");

  /* -------------------------------------------------------------- data load */
  useEffect(() => {
    if (!isAdmin) return;
    let alive = true;
    setLoading(true);
    setLoadError(null);
    fetch(`/api/admin/overview?range=${encodeURIComponent(range)}`, { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error ?? "Could not load the dashboard.");
        return j as { overview: AdminOverview };
      })
      .then((j) => {
        if (alive) setOverview(j.overview);
      })
      .catch((e) => {
        if (alive) setLoadError(e instanceof Error ? e.message : "Could not load the dashboard.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [isAdmin, range, tick]);

  /* auto-refresh while monitoring */
  useEffect(() => {
    if (!autoRefresh || !isAdmin) return;
    const t = setInterval(() => setTick((v) => v + 1), 30000);
    return () => clearInterval(t);
  }, [autoRefresh, isAdmin]);

  /* ------------------------------------------------------------ moderation */
  async function moderate(
    body: Record<string, unknown>,
    busyKey: string,
    successMessage: string,
  ) {
    setBusyId(busyKey);
    setFlash(null);
    try {
      const res = await fetch("/api/admin/moderate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error ?? "Action failed.");
      setFlash(successMessage);
      setTick((v) => v + 1);
    } catch (e) {
      setFlash(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function downloadReport(format: "csv" | "json") {
    try {
      const res = await fetch(`/api/admin/report?range=${encodeURIComponent(range)}&format=${format}`);
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error ?? "Could not generate the report.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `barter-hall-admin-report-${format === "csv" ? "30d" : "json"}.csv`;
      if (format === "json") a.download = "barter-hall-admin-report.json";
      else a.download = `barter-hall-admin-report-${range}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setFlash(`Report downloaded (${format.toUpperCase()}, ${range === "all" ? "all time" : `last ${range} days`}).`);
    } catch (e) {
      setFlash(e instanceof Error ? e.message : "Could not generate the report.");
    }
  }

  /* -------------------------------------------------------------- derived */
  const series = useMemo(() => {
    if (!overview) return [];
    const all = [
      { key: "signups", label: "Signups", color: SERIES_COLORS.signups, values: overview.series.signups },
      { key: "listings", label: "Items listed", color: SERIES_COLORS.listings, values: overview.series.listings },
      { key: "proposals", label: "Proposals", color: SERIES_COLORS.proposals, values: overview.series.proposals },
      { key: "messages", label: "Messages", color: SERIES_COLORS.messages, values: overview.series.messages },
    ];
    return all.filter((s) => !hiddenSeries.has(s.key));
  }, [overview, hiddenSeries]);

  const peopleFiltered = useMemo(() => {
    if (!overview) return [];
    const q = peopleQ.trim().toLowerCase();
    return overview.people.filter((p) => {
      if (peopleVerified === "verified" && !p.verified) return false;
      if (peopleVerified === "unverified" && p.verified) return false;
      if (peopleCampus !== "all" && p.university !== peopleCampus) return false;
      if (q && !`${p.name} ${p.email} ${p.university} ${p.level ?? ""}`.toLowerCase().includes(q))
        return false;
      return true;
    });
  }, [overview, peopleQ, peopleVerified, peopleCampus]);

  const listingsFiltered = useMemo(() => {
    if (!overview) return [];
    const q = listingsQ.trim().toLowerCase();
    return overview.listings.filter((i) => {
      if (listingsStatus !== "all" && i.status !== listingsStatus) return false;
      if (listingsCategory !== "all" && i.category !== listingsCategory) return false;
      if (q && !`${i.title} ${i.owner} ${i.campus} ${i.want}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [overview, listingsQ, listingsStatus, listingsCategory]);

  const swapsFiltered = useMemo(() => {
    if (!overview) return [];
    if (swapsStatus === "all") return overview.swaps;
    return overview.swaps.filter((s) => s.status === swapsStatus);
  }, [overview, swapsStatus]);

  const peopleCampuses = useMemo(
    () => [...new Set((overview?.people ?? []).map((p) => p.university))].sort(),
    [overview],
  );
  const listingCategories = useMemo(
    () => [...new Set((overview?.listings ?? []).map((i) => i.category))].sort(),
    [overview],
  );

  /* ------------------------------------------------------------ access gates */
  if (sessionLoading) {
    return (
      <div className="mx-auto max-w-[1500px] px-4 py-16 sm:px-6">
        <p className="num text-[0.72rem] uppercase tracking-[0.18em] text-warm">
          Opening the back office…
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-[1500px] px-4 py-16 sm:px-6">
        <GatePanel
          eyebrow="Administrator · Locked"
          title="Sign in to continue"
          body="The administrator dashboard is behind a sign-in. Use an account whose e-mail is on the ADMIN_EMAILS allowlist."
          action={{ href: "/signin", label: "Go to sign in" }}
        />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-[1500px] px-4 py-16 sm:px-6">
        <GatePanel
          eyebrow="Administrator · Restricted"
          title="Access denied"
          body={`You are signed in as ${user.email}, which is not on the administrator allowlist (ADMIN_EMAILS). Ask an operator to add it, or sign in with an administrator account.`}
          action={{ href: "/board", label: "Back to the board" }}
        />
      </div>
    );
  }

  const k = overview?.kpis;
  const periodShort = range === "all" ? "all time" : "period";

  const kpiCards = k
    ? [
        {
          label: "Students",
          value: k.students,
          sub: `${k.verified} verified · ${k.verificationRate}%`,
          delta: <Delta current={k.newStudents} previous={k.prevNewStudents} periodLabel={periodShort} />,
          spark: overview.series.signups,
          color: SERIES_COLORS.signups,
        },
        {
          label: "Items listed",
          value: k.listings,
          sub: `${k.activeListings} active on the board`,
          delta: <Delta current={k.newListings} previous={k.prevNewListings} periodLabel={periodShort} />,
          spark: overview.series.listings,
          color: SERIES_COLORS.listings,
        },
        {
          label: "Swap proposals",
          value: k.proposals,
          sub: `${k.settled} settled · ${k.pending} pending`,
          delta: <Delta current={k.newProposals} previous={k.prevNewProposals} periodLabel={periodShort} />,
          spark: overview.series.proposals,
          color: SERIES_COLORS.proposals,
        },
        {
          label: "Messages",
          value: k.messages,
          sub: `${k.totalVouches} vouches given`,
          delta: <Delta current={k.newMessages} previous={k.prevNewMessages} periodLabel={periodShort} />,
          spark: overview.series.messages,
          color: SERIES_COLORS.messages,
        },
      ]
    : [];

  /* ---------------------------------------------------------------- render */
  return (
    <div className="mx-auto max-w-[1500px] px-4 py-8 sm:px-6">
      {/* header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="num text-[0.66rem] uppercase tracking-[0.2em] text-green">
            Back office · Administrator
          </p>
          <h1 className="display mt-1.5 text-[clamp(2rem,5vw,3.2rem)] uppercase">
            Command Ledger
          </h1>
          <p className="mt-2 max-w-2xl text-[0.92rem] text-ink/75">
            Track, monitor and evaluate everything happening on Barter Hall — students,
            listings, swaps and messages — then export a report for the record.
          </p>
        </div>
        <div className="text-right">
          <p className="num text-[0.66rem] uppercase tracking-[0.16em] text-warm">Signed in as</p>
          <p className="text-[0.9rem] font-semibold">{user.name}</p>
          <p className="num text-[0.72rem] text-warm">{user.email}</p>
          {overview && (
            <p className="num mt-1 text-[0.66rem] uppercase tracking-[0.14em] text-warm">
              Generated {fmtDateTime(overview.generatedAt)} UTC
            </p>
          )}
        </div>
      </div>

      {/* controls */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="keyline flex bg-receipt" role="tablist" aria-label="Report range">
          {RANGES.map((r) => (
            <button
              key={r.value}
              onClick={() => setRange(r.value)}
              className={`px-3.5 py-2 text-[0.74rem] font-bold uppercase tracking-[0.12em] transition-colors ${
                range === r.value ? "bg-green text-paper" : "text-ink hover:bg-panel-deep"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <button
          onClick={() => setTick((v) => v + 1)}
          className="keyline stamp-shadow-sm bg-receipt px-4 py-2 text-[0.74rem] font-bold uppercase tracking-[0.14em] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
        >
          ↻ Refresh
        </button>

        <label className="flex cursor-pointer items-center gap-2 text-[0.78rem] font-medium">
          <input
            type="checkbox"
            checked={autoRefresh}
            onChange={(e) => setAutoRefresh(e.target.checked)}
            className="h-4 w-4 accent-[#0B6E4F]"
          />
          Auto-refresh every 30s
        </label>

        <span className="num ml-auto text-[0.7rem] uppercase tracking-[0.14em] text-warm">
          {loading ? "Counting…" : overview ? overview.range.label : ""}
        </span>
      </div>

      {flash && (
        <p className="num rule-in mt-4 border-l-4 border-green bg-green/10 px-3 py-2 text-[0.78rem] text-green-dark">
          {flash}
        </p>
      )}
      {loadError && (
        <div className="mt-4 border-l-4 border-sienna bg-sienna/10 px-3 py-2 text-[0.85rem] text-sienna">
          {loadError}{" "}
          <button className="font-bold underline" onClick={() => setTick((v) => v + 1)}>
            Try again
          </button>
        </div>
      )}

      {/* tabs */}
      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Admin sections">
        {TABS.map((t) => {
          const count =
            t.key === "people"
              ? overview?.people.length
              : t.key === "listings"
                ? overview?.listings.length
                : t.key === "swaps"
                  ? overview?.swaps.length
                  : undefined;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`keyline px-4 py-2 text-[0.76rem] font-bold uppercase tracking-[0.14em] transition-colors ${
                tab === t.key
                  ? "stamp-shadow-sm bg-ink text-paper"
                  : "bg-receipt text-ink hover:bg-panel-deep"
              }`}
            >
              {t.label}
              {typeof count === "number" && (
                <span className={`num ml-2 text-[0.68rem] ${tab === t.key ? "text-gold" : "text-warm"}`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {!overview && !loadError && (
        <p className="num mt-10 text-[0.74rem] uppercase tracking-[0.18em] text-warm">
          Counting the ledger…
        </p>
      )}

      {overview && k && (
        <>
          {/* ------------------------------------------------------ OVERVIEW */}
          {tab === "overview" && (
            <div className="mt-6 space-y-6">
              {/* KPI cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {kpiCards.map((card) => (
                  <article key={card.label} className="keyline stamp-shadow-sm bg-receipt p-4">
                    <p className="num text-[0.64rem] uppercase tracking-[0.18em] text-warm">
                      {card.label}
                    </p>
                    <p className="display mt-1 text-[2.2rem] leading-none">{card.value}</p>
                    <p className="mt-1.5 text-[0.8rem] text-ink/70">{card.sub}</p>
                    <div className="mt-2 flex items-end justify-between gap-2">
                      {card.delta}
                    </div>
                    <Sparkline values={card.spark} color={card.color} className="mt-2 h-9 w-full" />
                  </article>
                ))}
              </div>

              {/* health strip */}
              <section className="keyline stamp-shadow-sm bg-receipt">
                <div className="grid grid-cols-2 divide-ink/20 sm:grid-cols-4 xl:grid-cols-8 xl:divide-x">
                  {[
                    { label: "Campuses", value: String(k.campuses) },
                    { label: "Verification", value: `${k.verificationRate}%` },
                    { label: "Avg rating", value: ratingLabel(k.avgRating) },
                    { label: "Completion", value: `${k.completionRate}%` },
                    { label: "Acceptance", value: `${k.acceptanceRate}%` },
                    { label: "Items / student", value: String(k.itemsPerStudent) },
                    { label: "Total swaps", value: String(k.totalSwaps) },
                    { label: "Pending now", value: String(k.pending) },
                  ].map((s) => (
                    <div key={s.label} className="border-ink/20 px-3 py-3 max-xl:border-b max-xl:odd:border-r xl:border-b-0">
                      <p className="num text-[0.58rem] uppercase tracking-[0.16em] text-warm">{s.label}</p>
                      <p className="num mt-0.5 text-[1.05rem] font-bold">{s.value}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* main chart */}
              <Panel
                eyebrow={overview.range.label}
                title="Activity trend"
              >
                <div className="mb-3 flex flex-wrap gap-2">
                  {(
                    [
                      ["signups", "Signups", SERIES_COLORS.signups],
                      ["listings", "Items listed", SERIES_COLORS.listings],
                      ["proposals", "Proposals", SERIES_COLORS.proposals],
                      ["messages", "Messages", SERIES_COLORS.messages],
                    ] as const
                  ).map(([key, label, color]) => {
                    const off = hiddenSeries.has(key);
                    return (
                      <button
                        key={key}
                        onClick={() =>
                          setHiddenSeries((prev) => {
                            const next = new Set(prev);
                            if (next.has(key)) next.delete(key);
                            else next.add(key);
                            return next;
                          })
                        }
                        className={`flex items-center gap-1.5 border border-ink px-2.5 py-1 text-[0.72rem] font-semibold uppercase tracking-wide transition-opacity ${
                          off ? "opacity-40 line-through" : ""
                        }`}
                        title={off ? `Show ${label}` : `Hide ${label}`}
                      >
                        <span className="inline-block h-2.5 w-2.5 border border-ink" style={{ backgroundColor: color }} />
                        {label}
                      </button>
                    );
                  })}
                  <span className="num ml-auto self-center text-[0.66rem] uppercase tracking-[0.14em] text-warm">
                    Click a series to hide it · hover points for values
                  </span>
                </div>
                <ActivityChart labels={overview.series.labels} series={series} />
              </Panel>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* campuses */}
                <Panel eyebrow="Where it happens" title="Campus activity">
                  <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.72rem]">
                    {[
                      ["Students", "#0B6E4F"],
                      ["Items", "#E8B33A"],
                      ["Offers", "#A6321F"],
                    ].map(([label, color]) => (
                      <span key={label} className="flex items-center gap-1.5">
                        <span className="inline-block h-2.5 w-2.5 border border-ink" style={{ backgroundColor: color }} />
                        {label}
                      </span>
                    ))}
                  </div>
                  <div className="space-y-3">
                    {overview.campuses.map((c) => {
                      const total = c.students + c.items + c.offers || 1;
                      return (
                        <div key={c.campus}>
                          <div className="mb-1 flex items-baseline justify-between gap-2">
                            <span className="truncate text-[0.84rem] font-semibold">{c.campus}</span>
                            <span className="num shrink-0 text-[0.72rem] text-warm">
                              {c.students} students · {c.items} items · {c.offers} offers
                            </span>
                          </div>
                          <div className="flex h-3 w-full border border-ink/70 bg-paper">
                            <span className="block h-full bg-[#0B6E4F]" style={{ width: `${(c.students / total) * 100}%` }} />
                            <span className="block h-full bg-[#E8B33A]" style={{ width: `${(c.items / total) * 100}%` }} />
                            <span className="block h-full bg-[#A6321F]" style={{ width: `${(c.offers / total) * 100}%` }} />
                          </div>
                        </div>
                      );
                    })}
                    {overview.campuses.length === 0 && <Empty text="No campuses yet." />}
                  </div>
                </Panel>

                {/* offer pipeline */}
                <Panel eyebrow="Swap funnel" title="Offer pipeline">
                  <StackedBar
                    segments={overview.offerStatus.map((o) => ({
                      label: o.status,
                      value: o.n,
                      color:
                        o.status === "completed"
                          ? "#0B6E4F"
                          : o.status === "agreed"
                            ? "#14A06F"
                            : o.status === "proposed"
                              ? "#E8B33A"
                              : "#7A7266",
                    }))}
                  />
                  <div className="mt-4 space-y-2 border-t border-ink/20 pt-3 text-[0.84rem]">
                    <Row label="Settled (completed)" value={`${k.settled} · ${k.completionRate}% of all proposals`} />
                    <Row label="Agreed, awaiting settlement" value={String(k.agreed)} />
                    <Row label="Declined" value={String(k.declined)} />
                    <Row label="Still proposed — needs a response" value={String(k.pending)} />
                  </div>
                  <p className="mt-3 text-[0.78rem] text-ink/65">
                    A healthy hall settles most of what it proposes. Watch the pending
                    count — proposals nobody answers are where momentum dies.
                  </p>
                </Panel>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* supply vs demand */}
                <Panel eyebrow="Market balance" title="Supply vs demand by category">
                  <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.72rem]">
                    <span className="flex items-center gap-1.5">
                      <span className="inline-block h-2.5 w-2.5 border border-ink bg-[#0B6E4F]" /> Listed
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="inline-block h-2.5 w-2.5 border border-ink bg-[#E8B33A]" /> Wanted by students
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {overview.categories.map((c) => {
                      const max = Math.max(1, ...overview.categories.flatMap((x) => [x.listed, x.wanted]));
                      return (
                        <div key={c.category} className="flex items-center gap-3">
                          <span className="w-32 shrink-0 truncate text-[0.8rem] font-medium" title={c.category}>
                            {c.category}
                          </span>
                          <span className="flex-1 space-y-1">
                            <span className="block h-2.5 border border-ink/50 bg-paper">
                              <span className="block h-full bg-[#0B6E4F]" style={{ width: `${(c.listed / max) * 100}%` }} />
                            </span>
                            <span className="block h-2.5 border border-ink/50 bg-paper">
                              <span className="block h-full bg-[#E8B33A]" style={{ width: `${(c.wanted / max) * 100}%` }} />
                            </span>
                          </span>
                          <span className="num w-20 shrink-0 text-right text-[0.74rem] text-warm">
                            {c.listed} / {c.wanted}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  {overview.demand.length > 0 && (
                    <p className="mt-3 text-[0.78rem] text-ink/65">
                      Strongest unmet want:{" "}
                      <b className="text-ink">{overview.demand[0].category}</b> — students are
                      asking for it more than it is being listed.
                    </p>
                  )}
                </Panel>

                {/* top traders */}
                <Panel eyebrow="Leaderboard" title="Top traders">
                  {overview.topTraders.length === 0 ? (
                    <Empty text="No traders yet." />
                  ) : (
                    <ol className="divide-y divide-ink/15">
                      {overview.topTraders.map((t, i) => (
                        <li key={t.id} className="flex items-center gap-3 py-2">
                          <span className="num w-7 shrink-0 text-[0.8rem] font-bold text-warm">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[0.88rem] font-semibold">{t.name}</span>
                            <span className="num block truncate text-[0.68rem] text-warm">{t.university}</span>
                          </span>
                          <span className="num shrink-0 text-right text-[0.76rem]">
                            {t.swapsCompleted} swaps · ★ {ratingLabel(t.rating)}
                            <span className="block text-warm">
                              {t.vouches} vouches · {t.items} items
                            </span>
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </Panel>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* activity feed */}
                <Panel eyebrow="Latest movement" title="Recent activity">
                  {overview.activity.length === 0 ? (
                    <Empty text="No activity recorded yet." />
                  ) : (
                    <ul className="space-y-1">
                      {overview.activity.map((a) => {
                        const kind = ACTIVITY_KIND[a.kind] ?? { label: a.kind, color: "#7A7266" };
                        return (
                          <li key={a.id} className="rule-b flex items-baseline gap-2.5 py-2 last:border-b-0">
                            <span
                              className="mt-0.5 inline-block h-2.5 w-2.5 shrink-0 translate-y-[-1px] border border-ink"
                              style={{ backgroundColor: kind.color }}
                            />
                            <span className="flex-1 text-[0.86rem] leading-snug">{a.text}</span>
                            <span className="num shrink-0 text-[0.68rem] text-warm">
                              {kind.label} · {fmtDateTime(a.at)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </Panel>

                {/* needs attention */}
                <Panel eyebrow="Queue" title="Needs attention">
                  <h3 className="num text-[0.66rem] uppercase tracking-[0.16em] text-warm">
                    Unverified students ({overview.unverified.length})
                  </h3>
                  {overview.unverified.length === 0 ? (
                    <p className="mt-2 text-[0.85rem] text-ink/70">Everyone registered is verified.</p>
                  ) : (
                    <ul className="mt-2 divide-y divide-ink/15">
                      {overview.unverified.map((u) => (
                        <li key={u.id} className="flex items-center gap-3 py-2">
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[0.86rem] font-semibold">{u.name}</span>
                            <span className="num block truncate text-[0.68rem] text-warm">
                              {u.email} · joined {fmtDate(u.joined)}
                            </span>
                          </span>
                          <button
                            disabled={busyId === u.id}
                            onClick={() =>
                              void moderate(
                                { action: "verify-user", userId: u.id, verified: true },
                                u.id,
                                `${u.name} is now verified.`,
                              )
                            }
                            className="keyline-thin bg-green px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-wide text-paper transition-colors hover:bg-green-dark disabled:opacity-50"
                          >
                            {busyId === u.id ? "…" : "Verify"}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <h3 className="num mt-5 text-[0.66rem] uppercase tracking-[0.16em] text-warm">
                    Proposals waiting on a response ({overview.pendingOffers.length})
                  </h3>
                  {overview.pendingOffers.length === 0 ? (
                    <p className="mt-2 text-[0.85rem] text-ink/70">No proposals are stuck.</p>
                  ) : (
                    <ul className="mt-2 divide-y divide-ink/15">
                      {overview.pendingOffers.slice(0, 5).map((o) => (
                        <li key={o.id} className="py-2 text-[0.84rem]">
                          <span className="font-medium">“{o.give}” ⇄ “{o.get}”</span>
                          <span className="num block text-[0.68rem] text-warm">
                            {o.proposer} → {o.responder} · proposed {fmtDate(o.at)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <button
                    onClick={() => setTab("swaps")}
                    className="num mt-3 text-[0.72rem] font-bold uppercase tracking-[0.14em] text-green underline underline-offset-4"
                  >
                    Review all swaps →
                  </button>
                </Panel>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Panel eyebrow="Listing quality" title="By condition">
                  <div className="space-y-2">
                    {overview.conditions.map((c) => (
                      <HBar
                        key={c.condition}
                        label={c.condition}
                        value={c.n}
                        max={Math.max(1, ...overview.conditions.map((x) => x.n))}
                        color="#A6321F"
                      />
                    ))}
                    {overview.conditions.length === 0 && <Empty text="No listings yet." />}
                  </div>
                </Panel>
                <Panel eyebrow="Trust" title="Rating distribution">
                  <div className="space-y-2">
                    {overview.ratings.map((r) => (
                      <HBar
                        key={r.bucket}
                        label={`${r.bucket} ★`}
                        value={r.n}
                        max={Math.max(1, ...overview.ratings.map((x) => x.n))}
                        color="#E8B33A"
                      />
                    ))}
                  </div>
                  <p className="mt-3 text-[0.78rem] text-ink/65">
                    Average rating <b className="text-ink">{ratingLabel(k.avgRating)} / 5.00</b>{" "}
                    across {k.students} students.
                  </p>
                </Panel>
              </div>
            </div>
          )}

          {/* --------------------------------------------------------- PEOPLE */}
          {tab === "people" && (
            <div className="mt-6">
              <Panel eyebrow={`${peopleFiltered.length} shown`} title="Students">
                <div className="mb-4 flex flex-wrap gap-2">
                  <SearchInput value={peopleQ} onChange={setPeopleQ} placeholder="Search name, e-mail, campus, level…" />
                  <FilterSelect
                    value={peopleVerified}
                    onChange={setPeopleVerified}
                    options={[
                      ["all", "All students"],
                      ["verified", "Verified only"],
                      ["unverified", "Unverified only"],
                    ]}
                  />
                  <FilterSelect
                    value={peopleCampus}
                    onChange={setPeopleCampus}
                    options={[["all", "All campuses"], ...peopleCampuses.map((c) => [c, c] as const)]}
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-[0.86rem]">
                    <thead>
                      <TrHead>
                        {["Student", "Campus · Level", "Joined", "Items", "Swaps", "Vouches", "Rating", "Action"].map(
                          (h) => (
                            <th key={h} className="rule-b px-2 py-2 text-[0.66rem] uppercase tracking-[0.14em] text-warm">
                              {h}
                            </th>
                          ),
                        )}
                      </TrHead>
                    </thead>
                    <tbody>
                      {peopleFiltered.map((p) => (
                        <tr key={p.id} className="rule-b last:border-b-0 hover:bg-panel/60">
                          <td className="px-2 py-2.5">
                            <span className="flex items-center gap-1.5 font-semibold">
                              {p.name}
                              {p.verified && (
                                <span className="text-green" title="Verified">
                                  <Tick />
                                </span>
                              )}
                              {p.anonymous && (
                                <span
                                  className="num bg-gold px-1.5 py-0.5 text-[0.58rem] font-bold uppercase tracking-[0.1em] text-ink"
                                  title="This student posts under a nickname to other students"
                                >
                                  Anon
                                </span>
                              )}
                            </span>
                            <span className="num block text-[0.7rem] text-warm">{p.email}</span>
                          </td>
                          <td className="px-2 py-2.5">
                            {p.university}
                            {p.level && <span className="block text-[0.74rem] text-warm">{p.level}</span>}
                          </td>
                          <td className="num px-2 py-2.5 text-[0.78rem]">{fmtDate(p.joined)}</td>
                          <td className="num px-2 py-2.5">{p.items}</td>
                          <td className="num px-2 py-2.5">{p.swaps}</td>
                          <td className="num px-2 py-2.5">{p.vouches}</td>
                          <td className="num px-2 py-2.5">★ {ratingLabel(p.rating)}</td>
                          <td className="px-2 py-2.5">
                            <button
                              disabled={busyId === p.id}
                              onClick={() =>
                                void moderate(
                                  { action: "verify-user", userId: p.id, verified: !p.verified },
                                  p.id,
                                  p.verified
                                    ? `${p.name} marked unverified.`
                                    : `${p.name} is now verified.`,
                                )
                              }
                              className={`keyline-thin px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-wide transition-colors disabled:opacity-50 ${
                                p.verified
                                  ? "bg-receipt text-ink hover:bg-panel-deep"
                                  : "bg-green text-paper hover:bg-green-dark"
                              }`}
                            >
                              {busyId === p.id ? "…" : p.verified ? "Unverify" : "Verify"}
                            </button>
                          </td>
                        </tr>
                      ))}
                      {peopleFiltered.length === 0 && (
                        <tr>
                          <td colSpan={8} className="px-2 py-8 text-center text-warm">
                            No students match those filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Panel>
            </div>
          )}

          {/* ------------------------------------------------------- LISTINGS */}
          {tab === "listings" && (
            <div className="mt-6">
              <Panel eyebrow={`${listingsFiltered.length} shown`} title="Listings">
                <div className="mb-4 flex flex-wrap gap-2">
                  <SearchInput value={listingsQ} onChange={setListingsQ} placeholder="Search title, owner, campus, want…" />
                  <FilterSelect
                    value={listingsStatus}
                    onChange={setListingsStatus}
                    options={[
                      ["all", "All statuses"],
                      ["active", "Active"],
                      ["traded", "Traded"],
                    ]}
                  />
                  <FilterSelect
                    value={listingsCategory}
                    onChange={setListingsCategory}
                    options={[["all", "All categories"], ...listingCategories.map((c) => [c, c] as const)]}
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[840px] text-left text-[0.86rem]">
                    <thead>
                      <tr>
                        {["Item", "Category", "Condition", "Campus", "Owner", "Status", "Listed", "Action"].map((h) => (
                          <th key={h} className="rule-b px-2 py-2 text-[0.66rem] uppercase tracking-[0.14em] text-warm">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {listingsFiltered.map((i) => (
                        <tr key={i.id} className="rule-b last:border-b-0 hover:bg-panel/60">
                          <td className="max-w-[260px] px-2 py-2.5">
                            <span className="block truncate font-semibold" title={i.title}>
                              {i.title}
                            </span>
                            <span className="block truncate text-[0.74rem] text-warm">wants: {i.want}</span>
                          </td>
                          <td className="px-2 py-2.5">{i.category}</td>
                          <td className="px-2 py-2.5">{i.condition}</td>
                          <td className="px-2 py-2.5">{i.campus}</td>
                          <td className="px-2 py-2.5">
                            <span className="flex items-center gap-1.5">
                              {i.owner}
                              {i.ownerVerified && (
                                <span className="text-green" title="Owner verified">
                                  <Tick />
                                </span>
                              )}
                            </span>
                          </td>
                          <td className="px-2 py-2.5">
                            <StatusBadge status={i.status} />
                          </td>
                          <td className="num px-2 py-2.5 text-[0.78rem]">{fmtDate(i.at)}</td>
                          <td className="px-2 py-2.5">
                            <button
                              disabled={busyId === i.id}
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `Remove “${i.title}” from the board? This also deletes any swaps and messages attached to it. This cannot be undone.`,
                                  )
                                ) {
                                  void moderate(
                                    { action: "remove-item", itemId: i.id },
                                    i.id,
                                    `“${i.title}” removed from the board.`,
                                  );
                                }
                              }}
                              className="keyline-thin px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-wide text-sienna transition-colors hover:bg-sienna hover:text-paper disabled:opacity-50"
                            >
                              {busyId === i.id ? "…" : "Remove"}
                            </button>
                          </td>
                        </tr>
                      ))}
                      {listingsFiltered.length === 0 && (
                        <tr>
                          <td colSpan={8} className="px-2 py-8 text-center text-warm">
                            No listings match those filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Panel>
            </div>
          )}

          {/* ---------------------------------------------------------- SWAPS */}
          {tab === "swaps" && (
            <div className="mt-6">
              <Panel eyebrow={`${swapsFiltered.length} shown`} title="Swaps">
                <div className="mb-4 flex flex-wrap gap-2">
                  {[
                    ["all", "All"],
                    ["proposed", "Proposed"],
                    ["agreed", "Agreed"],
                    ["completed", "Completed"],
                    ["declined", "Declined"],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      onClick={() => setSwapsStatus(value)}
                      className={`keyline-thin px-3 py-1.5 text-[0.72rem] font-bold uppercase tracking-wide transition-colors ${
                        swapsStatus === value ? "bg-ink text-paper" : "bg-receipt hover:bg-panel-deep"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[840px] text-left text-[0.86rem]">
                    <thead>
                      <tr>
                        {["Swap", "Parties", "Match", "Status", "Proposed", "Last update"].map((h) => (
                          <th key={h} className="rule-b px-2 py-2 text-[0.66rem] uppercase tracking-[0.14em] text-warm">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {swapsFiltered.map((s) => (
                        <tr key={s.id} className="rule-b last:border-b-0 hover:bg-panel/60">
                          <td className="max-w-[300px] px-2 py-2.5">
                            <span className="block truncate font-semibold" title={`${s.give} ⇄ ${s.get}`}>
                              “{s.give}” ⇄ “{s.get}”
                            </span>
                            {s.note && (
                              <span className="block truncate text-[0.74rem] italic text-warm">“{s.note}”</span>
                            )}
                          </td>
                          <td className="px-2 py-2.5">
                            {s.proposer} → {s.responder}
                          </td>
                          <td className="num px-2 py-2.5 font-bold">
                            {s.match > 0 ? (
                              <span className={s.match >= 70 ? "text-green" : s.match >= 45 ? "text-ink" : "text-warm"}>
                                {s.match}
                              </span>
                            ) : (
                              <span className="text-warm">—</span>
                            )}
                          </td>
                          <td className="px-2 py-2.5">
                            <StatusBadge status={s.status} />
                          </td>
                          <td className="num px-2 py-2.5 text-[0.78rem]">{fmtDate(s.at)}</td>
                          <td className="num px-2 py-2.5 text-[0.78rem]">{fmtDate(s.updatedAt)}</td>
                        </tr>
                      ))}
                      {swapsFiltered.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-2 py-8 text-center text-warm">
                            No swaps with that status.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <p className="mt-3 text-[0.78rem] text-ink/65">
                  Match score is the board&apos;s 12–99 reciprocity score. It is shown as
                  “—” once either item has been traded, because the score only applies to
                  live listings.
                </p>
              </Panel>
            </div>
          )}

          {/* -------------------------------------------------------- REPORTS */}
          {tab === "reports" && (
            <div className="mt-6">
              <style>{`
                @media print {
                  body * { visibility: hidden !important; }
                  #report-print-area, #report-print-area * { visibility: visible !important; }
                  #report-print-area { position: absolute; left: 0; top: 0; width: 100%; box-shadow: none !important; }
                }
              `}</style>

              <div className="no-print mb-4 flex flex-wrap items-center gap-2">
                <button
                  onClick={() => void downloadReport("csv")}
                  className="keyline stamp-shadow-sm bg-green px-4 py-2.5 text-[0.78rem] font-bold uppercase tracking-[0.14em] text-paper transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
                >
                  Download CSV
                </button>
                <button
                  onClick={() => void downloadReport("json")}
                  className="keyline stamp-shadow-sm bg-receipt px-4 py-2.5 text-[0.78rem] font-bold uppercase tracking-[0.14em] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
                >
                  Download JSON
                </button>
                <button
                  onClick={() => window.print()}
                  className="keyline stamp-shadow-sm bg-receipt px-4 py-2.5 text-[0.78rem] font-bold uppercase tracking-[0.14em] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
                >
                  Print / Save as PDF
                </button>
                <span className="num text-[0.7rem] uppercase tracking-[0.12em] text-warm">
                  Period: {overview.range.label} · {fmtDate(overview.range.from)} →{" "}
                  {fmtDate(overview.range.to)}
                </span>
              </div>

              <article id="report-print-area" className="keyline stamp-shadow bg-receipt p-5 sm:p-8">
                <header className="border-b-2 border-ink pb-4">
                  <p className="num text-[0.66rem] uppercase tracking-[0.2em] text-green">
                    Barter Hall · Administrator Report
                  </p>
                  <h2 className="display mt-1 text-[1.8rem] uppercase">Activity Report</h2>
                  <p className="num mt-1 text-[0.72rem] text-warm">
                    Period {overview.range.label} · {fmtDate(overview.range.from)} to{" "}
                    {fmtDate(overview.range.to)} · Generated {fmtDateTime(overview.generatedAt)} by{" "}
                    {user.email}
                  </p>
                </header>

                <div className="mt-5 grid grid-cols-1 gap-8 md:grid-cols-2">
                  <ReportTable
                    title="Summary"
                    head={["Metric", "Value"]}
                    rows={[
                      ["Students on the ledger", String(k.students)],
                      ["New students in period", String(k.newStudents)],
                      ["Items listed (total)", String(k.listings)],
                      ["Active listings", String(k.activeListings)],
                      ["Items listed in period", String(k.newListings)],
                      ["Swap proposals (total)", String(k.proposals)],
                      ["Proposals in period", String(k.newProposals)],
                      ["Swaps settled", String(k.settled)],
                      ["Completion rate", `${k.completionRate}%`],
                      ["Acceptance rate", `${k.acceptanceRate}%`],
                      ["Messages exchanged", String(k.messages)],
                      ["Campuses active", String(k.campuses)],
                      ["Verified students", `${k.verified} (${k.verificationRate}%)`],
                      ["Average rating", `${ratingLabel(k.avgRating)} / 5.00`],
                      ["Vouches given", String(k.totalVouches)],
                      ["Items per student", String(k.itemsPerStudent)],
                    ]}
                  />

                  <ReportTable
                    title="Campus breakdown"
                    head={["Campus", "Students", "Items", "Offers"]}
                    rows={overview.campuses.map((c) => [
                      c.campus,
                      String(c.students),
                      String(c.items),
                      String(c.offers),
                    ])}
                  />
                </div>

                <div className="mt-8">
                  <ReportTable
                    title="Activity over time"
                    head={["Period", "Signups", "Items listed", "Proposals", "Messages"]}
                    rows={overview.series.labels.map((label, i) => [
                      label,
                      String(overview.series.signups[i]),
                      String(overview.series.listings[i]),
                      String(overview.series.proposals[i]),
                      String(overview.series.messages[i]),
                    ])}
                  />
                </div>

                <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
                  <ReportTable
                    title="Category supply vs demand"
                    head={["Category", "Listed", "Wanted"]}
                    rows={overview.categories.map((c) => [
                      c.category,
                      String(c.listed),
                      String(c.wanted),
                    ])}
                  />
                  <ReportTable
                    title="Top traders"
                    head={["Name", "Swaps", "Rating"]}
                    rows={overview.topTraders.map((t) => [
                      `${t.name} (${t.university})`,
                      String(t.swapsCompleted),
                      ratingLabel(t.rating),
                    ])}
                  />
                </div>

                <footer className="num mt-8 border-t border-dashed border-ink/40 pt-3 text-[0.66rem] uppercase tracking-[0.14em] text-warm">
                  Barter Hall · Campus Exchange Ledger · Generated from live data ·{" "}
                  {overview.generatedAt.slice(0, 10)}
                </footer>
              </article>

              <p className="num mt-4 text-[0.7rem] uppercase tracking-[0.12em] text-warm">
                Same report via API: GET /api/admin/report?range={range}&amp;format=csv (or json)
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------- bits */

function GatePanel({
  eyebrow,
  title,
  body,
  action,
}: {
  eyebrow: string;
  title: string;
  body: string;
  action: { href: string; label: string };
}) {
  return (
    <section className="keyline stamp-shadow mx-auto max-w-xl bg-receipt p-6 sm:p-8">
      <p className="num text-[0.66rem] uppercase tracking-[0.2em] text-sienna">{eyebrow}</p>
      <h1 className="display mt-2 text-[2rem] uppercase">{title}</h1>
      <p className="mt-3 text-[0.92rem] leading-relaxed text-ink/75">{body}</p>
      <Link
        href={action.href}
        className="keyline stamp-shadow-sm mt-6 inline-block bg-green px-5 py-3 text-[0.8rem] font-bold uppercase tracking-[0.14em] text-paper transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
      >
        {action.label}
      </Link>
      <p className="num mt-6 border-t border-ink/25 pt-3 text-[0.66rem] uppercase tracking-[0.14em] text-warm">
        Admins are listed in the ADMIN_EMAILS environment variable
      </p>
    </section>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="num text-[0.72rem] uppercase tracking-[0.14em] text-warm">{text}</p>;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-ink/75">{label}</span>
      <span className="num font-bold">{value}</span>
    </div>
  );
}

function SearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="keyline-thin min-w-[220px] flex-1 bg-paper px-3 py-2 text-[0.86rem] outline-none focus:border-green sm:max-w-sm"
    />
  );
}

function FilterSelect({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: readonly (readonly [string, string])[];
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="keyline-thin bg-paper px-3 py-2 text-[0.82rem] font-medium outline-none focus:border-green"
    >
      {options.map(([v, label]) => (
        <option key={v} value={v}>
          {label}
        </option>
      ))}
    </select>
  );
}

function TrHead({ children }: { children: React.ReactNode }) {
  return <tr>{children}</tr>;
}

function ReportTable({
  title,
  head,
  rows,
}: {
  title: string;
  head: string[];
  rows: string[][];
}) {
  return (
    <section>
      <h3 className="num text-[0.7rem] font-bold uppercase tracking-[0.18em] text-green-dark">
        {title}
      </h3>
      <table className="mt-2 w-full text-left text-[0.84rem]">
        <thead>
          <tr>
            {head.map((h, i) => (
              <th
                key={h}
                className={`border-b-2 border-ink py-1.5 text-[0.64rem] uppercase tracking-[0.14em] text-warm ${
                  i === 0 ? "" : "text-right"
                }`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="rule-b last:border-b-0">
              {r.map((cell, j) => (
                <td key={j} className={`py-1.5 ${j === 0 ? "font-medium" : "num text-right"}`}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={head.length} className="py-3 text-warm">
                No data.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}
