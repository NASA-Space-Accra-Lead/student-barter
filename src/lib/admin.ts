import { and, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import type { Column, SQLWrapper } from "drizzle-orm";
import { db } from "@/db";
import { items, messages, offers, users } from "@/db/schema";
import { CATEGORIES, matchScore } from "@/lib/match";
import { ensureSeed } from "@/lib/store";

/* ------------------------------------------------------------------ ranges */

export type Bucket = "day" | "week" | "month";

export type RangeSpec = {
  from: Date;
  to: Date;
  days: number;
  label: string;
  bucket: Bucket;
};

export function resolveRange(range?: string | null): RangeSpec {
  const to = new Date();
  to.setHours(23, 59, 59, 999);

  let days = 30;
  if (range === "7" || range === "30" || range === "90") days = Number(range);
  else if (range === "all") days = 0;
  else if (range && /^\d{1,3}$/.test(range)) days = Math.min(Math.max(Number(range), 1), 365);

  if (days === 0) {
    return {
      from: new Date(Date.UTC(2020, 0, 1)),
      to,
      days: 0,
      label: "All time",
      bucket: "month",
    };
  }

  const from = new Date(to);
  from.setDate(from.getDate() - (days - 1));
  from.setHours(0, 0, 0, 0);
  const bucket: Bucket = days <= 31 ? "day" : days <= 120 ? "week" : "month";
  return { from, to, days, label: `Last ${days} days`, bucket };
}

function previousWindow(spec: RangeSpec): { from: Date; to: Date } {
  const length = spec.to.getTime() - spec.from.getTime();
  return {
    from: new Date(spec.from.getTime() - length),
    to: new Date(spec.from.getTime() - 1),
  };
}

/* ------------------------------------------------------------- sql helpers */

function bucketExpr(col: Column | SQLWrapper, bucket: Bucket) {
  // unit/fmt come from a fixed whitelist above, so inlining them as raw SQL
  // is safe — and necessary: as bound parameters the SELECT and GROUP BY
  // copies would be distinct $n placeholders, which Postgres cannot prove
  // equal for its GROUP BY check.
  const unit = bucket === "day" ? "day" : bucket === "week" ? "week" : "month";
  const fmt = bucket === "month" ? "YYYY-MM" : "YYYY-MM-DD";
  return sql<string>`to_char(date_trunc(${sql.raw(`'${unit}'`)}, ${col}), ${sql.raw(`'${fmt}'`)})`;
}

async function countCreated(
  // Drizzle's from() is generic over the concrete table type; the four
  // ledger tables share created_at, so the table argument is loosed here.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  table: any,
  column: Column | SQLWrapper,
  from: Date,
  to: Date,
): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(table)
    .where(and(gte(column, from), lte(column, to)));
  return Number(row?.n ?? 0);
}

async function seriesFor(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  table: any,
  column: Column | SQLWrapper,
  spec: RangeSpec,
): Promise<Map<string, number>> {
  const expr = bucketExpr(column, spec.bucket);
  const rows = await db
    .select({ k: expr, n: sql<number>`count(*)::int` })
    .from(table)
    .where(and(gte(column, spec.from), lte(column, spec.to)))
    .groupBy(expr);
  return new Map(rows.map((r) => [String(r.k), Number(r.n)]));
}

function dayKey(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(
    d.getUTCDate(),
  ).padStart(2, "0")}`;
}

function buildBucketKeys(spec: RangeSpec): string[] {
  const keys: string[] = [];
  if (spec.bucket === "month") {
    const d = new Date(Date.UTC(spec.from.getUTCFullYear(), spec.from.getUTCMonth(), 1));
    while (d.getTime() <= spec.to.getTime()) {
      keys.push(dayKey(d).slice(0, 7));
      d.setUTCMonth(d.getUTCMonth() + 1);
    }
    return keys;
  }
  const d = new Date(spec.from);
  d.setUTCHours(0, 0, 0, 0);
  if (spec.bucket === "week") {
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  }
  const step = spec.bucket === "week" ? 7 : 1;
  while (d.getTime() <= spec.to.getTime()) {
    keys.push(dayKey(d));
    d.setUTCDate(d.getUTCDate() + step);
  }
  return keys;
}

export function formatBucketLabel(key: string, bucket: Bucket): string {
  if (bucket === "month") {
    const [y, m] = key.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", {
      month: "short",
      year: "2-digit",
      timeZone: "UTC",
    });
  }
  const d = new Date(`${key}T00:00:00Z`);
  if (bucket === "week") {
    return `w/c ${d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" })}`;
  }
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" });
}

/* --------------------------------------------------------- shape of payload */

export type AdminOverview = {
  generatedAt: string;
  range: { from: string; to: string; label: string; bucket: Bucket; days: number };
  kpis: {
    students: number;
    newStudents: number;
    prevNewStudents: number;
    listings: number;
    activeListings: number;
    newListings: number;
    prevNewListings: number;
    proposals: number;
    newProposals: number;
    prevNewProposals: number;
    settled: number;
    agreed: number;
    declined: number;
    pending: number;
    messages: number;
    newMessages: number;
    prevNewMessages: number;
    campuses: number;
    verified: number;
    verificationRate: number;
    avgRating: number;
    totalVouches: number;
    totalSwaps: number;
    completionRate: number;
    acceptanceRate: number;
    itemsPerStudent: number;
  };
  series: {
    labels: string[];
    signups: number[];
    listings: number[];
    proposals: number[];
    messages: number[];
  };
  campuses: { campus: string; students: number; items: number; offers: number }[];
  categories: { category: string; listed: number; wanted: number }[];
  conditions: { condition: string; n: number }[];
  offerStatus: { status: string; n: number }[];
  ratings: { bucket: string; n: number }[];
  demand: { category: string; n: number }[];
  topTraders: {
    id: string;
    name: string;
    university: string;
    swapsCompleted: number;
    vouches: number;
    rating: number;
    items: number;
  }[];
  activity: { id: string; kind: string; text: string; at: string }[];
  pendingOffers: {
    id: string;
    give: string;
    get: string;
    proposer: string;
    responder: string;
    at: string;
  }[];
  unverified: { id: string; name: string; email: string; university: string; joined: string }[];
  people: {
    id: string;
    name: string;
    email: string;
    university: string;
    level: string | null;
    verified: boolean;
    anonymous: boolean;
    joined: string;
    items: number;
    swaps: number;
    vouches: number;
    rating: number;
  }[];
  listings: {
    id: string;
    title: string;
    category: string;
    condition: string;
    campus: string;
    status: string;
    want: string;
    owner: string;
    ownerVerified: boolean;
    at: string;
  }[];
  swaps: {
    id: string;
    status: string;
    give: string;
    get: string;
    proposer: string;
    responder: string;
    note: string | null;
    at: string;
    updatedAt: string;
    match: number;
  }[];
};

/* -------------------------------------------------------------- lookups */

async function itemsByIds(ids: string[]) {
  if (ids.length === 0) return new Map<string, (typeof items.$inferSelect)>();
  const rows = await db.select().from(items).where(inArray(items.id, ids));
  return new Map(rows.map((r) => [r.id, r]));
}

async function usersByIds(ids: string[]) {
  if (ids.length === 0) return new Map<string, (typeof users.$inferSelect)>();
  const rows = await db.select().from(users).where(inArray(users.id, ids));
  return new Map(rows.map((r) => [r.id, r]));
}

const iso = (d: Date) => d.toISOString();

/* ---------------------------------------------------------------- overview */

export async function getAdminOverview(range?: string | null): Promise<AdminOverview> {
  await ensureSeed();
  const spec = resolveRange(range);
  const prev = previousWindow(spec);

  const [
    usersTotalRow,
    usersNew,
    usersPrev,
    itemsTotalRow,
    itemsActiveRow,
    itemsTradedRow,
    itemsNew,
    itemsPrev,
    offersTotalRow,
    offersNew,
    offersPrev,
    messagesTotalRow,
    messagesNew,
    messagesPrev,
    campusCountRow,
    verifiedRow,
    avgRatingRow,
    vouchesRow,
    swapsRow,
    statusRows,
    userCampusRows,
    itemCampusRows,
    offerCampusRows,
    categoryListedRows,
    categoryWantedRows,
    conditionRows,
    ratingRows,
    topUsers,
    itemCounts,
    recentUsers,
    recentItems,
    recentOffers,
    recentMessages,
    pendingRows,
    unverifiedRows,
  ] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(users),
    countCreated(users, users.createdAt, spec.from, spec.to),
    countCreated(users, users.createdAt, prev.from, prev.to),
    db.select({ n: sql<number>`count(*)::int` }).from(items),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(items)
      .where(eq(items.status, "active")),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(items)
      .where(eq(items.status, "traded")),
    countCreated(items, items.createdAt, spec.from, spec.to),
    countCreated(items, items.createdAt, prev.from, prev.to),
    db.select({ n: sql<number>`count(*)::int` }).from(offers),
    countCreated(offers, offers.createdAt, spec.from, spec.to),
    countCreated(offers, offers.createdAt, prev.from, prev.to),
    db.select({ n: sql<number>`count(*)::int` }).from(messages),
    countCreated(messages, messages.createdAt, spec.from, spec.to),
    countCreated(messages, messages.createdAt, prev.from, prev.to),
    db
      .select({ n: sql<number>`count(distinct ${users.university})::int` })
      .from(users),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(users)
      .where(eq(users.verified, true)),
    db
      .select({ n: sql<number>`coalesce(avg(${users.rating}), 0)::float` })
      .from(users),
    db
      .select({ n: sql<number>`coalesce(sum(${users.vouches}), 0)::int` })
      .from(users),
    db
      .select({ n: sql<number>`coalesce(sum(${users.swapsCompleted}), 0)::int` })
      .from(users),
    db
      .select({ status: offers.status, n: sql<number>`count(*)::int` })
      .from(offers)
      .groupBy(offers.status),
    db
      .select({ campus: users.university, n: sql<number>`count(*)::int` })
      .from(users)
      .groupBy(users.university),
    db
      .select({ campus: items.campus, n: sql<number>`count(*)::int` })
      .from(items)
      .groupBy(items.campus),
    db
      .select({ campus: items.campus, n: sql<number>`count(*)::int` })
      .from(offers)
      .innerJoin(items, eq(offers.offerItemId, items.id))
      .groupBy(items.campus),
    db
      .select({ c: items.category, n: sql<number>`count(*)::int` })
      .from(items)
      .groupBy(items.category),
    db
      .select({ c: items.wantCategory, n: sql<number>`count(*)::int` })
      .from(items)
      .groupBy(items.wantCategory),
    db
      .select({ c: items.condition, n: sql<number>`count(*)::int` })
      .from(items)
      .groupBy(items.condition),
    db
      .select({ r: users.rating, n: sql<number>`count(*)::int` })
      .from(users)
      .groupBy(users.rating),
    db
      .select()
      .from(users)
      .orderBy(desc(users.swapsCompleted), desc(users.rating))
      .limit(8),
    db
      .select({ ownerId: items.ownerId, n: sql<number>`count(*)::int` })
      .from(items)
      .groupBy(items.ownerId),
    db.select().from(users).orderBy(desc(users.createdAt)).limit(6),
    db.select().from(items).orderBy(desc(items.createdAt)).limit(6),
    db.select().from(offers).orderBy(desc(offers.createdAt)).limit(6),
    db
      .select({ m: messages, u: users })
      .from(messages)
      .innerJoin(users, eq(messages.senderId, users.id))
      .orderBy(desc(messages.createdAt))
      .limit(6),
    db
      .select()
      .from(offers)
      .where(eq(offers.status, "proposed"))
      .orderBy(desc(offers.createdAt))
      .limit(8),
    db
      .select()
      .from(users)
      .where(eq(users.verified, false))
      .orderBy(desc(users.createdAt))
      .limit(8),
  ]);

  const num = (r: { n: number } | undefined) => Number(r?.n ?? 0);
  const usersTotal = num(usersTotalRow[0]);
  const itemsTotal = num(itemsTotalRow[0]);
  const offersTotal = num(offersTotalRow[0]);
  const messagesTotal = num(messagesTotalRow[0]);
  const verified = num(verifiedRow[0]);
  const statusMap = new Map(statusRows.map((r) => [r.status, Number(r.n)]));
  const settled = statusMap.get("completed") ?? 0;
  const agreed = statusMap.get("agreed") ?? 0;
  const declined = statusMap.get("declined") ?? 0;
  const pending = statusMap.get("proposed") ?? 0;
  const decided = settled + agreed + declined;
  const avgRating = Math.round(Number(avgRatingRow[0]?.n ?? 0));

  /* series */
  const [signupsMap, listingsMap, proposalsMap, messagesMap] = await Promise.all([
    seriesFor(users, users.createdAt, spec),
    seriesFor(items, items.createdAt, spec),
    seriesFor(offers, offers.createdAt, spec),
    seriesFor(messages, messages.createdAt, spec),
  ]);
  const keys = buildBucketKeys(spec);
  const series = {
    labels: keys.map((k) => formatBucketLabel(k, spec.bucket)),
    signups: keys.map((k) => signupsMap.get(k) ?? 0),
    listings: keys.map((k) => listingsMap.get(k) ?? 0),
    proposals: keys.map((k) => proposalsMap.get(k) ?? 0),
    messages: keys.map((k) => messagesMap.get(k) ?? 0),
  };

  /* campuses */
  const campusMap = new Map<string, { campus: string; students: number; items: number; offers: number }>();
  const addToCampus = (campus: string, patch: Partial<{ students: number; items: number; offers: number }>) => {
    const row = campusMap.get(campus) ?? { campus, students: 0, items: 0, offers: 0 };
    Object.assign(row, patch);
    campusMap.set(campus, row);
  };
  for (const r of userCampusRows) addToCampus(r.campus, { students: Number(r.n) });
  for (const r of itemCampusRows) addToCampus(r.campus, { items: Number(r.n) });
  for (const r of offerCampusRows) addToCampus(r.campus, { offers: Number(r.n) });
  const campuses = [...campusMap.values()].sort(
    (a, b) => b.students + b.items + b.offers - (a.students + a.items + a.offers),
  );

  /* categories: supply vs demand */
  const listedMap = new Map(categoryListedRows.map((r) => [r.c, Number(r.n)]));
  const wantedMap = new Map(categoryWantedRows.map((r) => [r.c, Number(r.n)]));
  const categories = [...CATEGORIES, ...new Set([...listedMap.keys(), ...wantedMap.keys()])]
    .filter((c, i, arr) => arr.indexOf(c) === i)
    .map((c) => ({ category: c, listed: listedMap.get(c) ?? 0, wanted: wantedMap.get(c) ?? 0 }))
    .sort((a, b) => b.listed + b.wanted - (a.listed + a.wanted));
  const demand = categories
    .map((c) => ({ category: c.category, n: c.wanted }))
    .filter((d) => d.n > 0)
    .sort((a, b) => b.n - a.n);

  const conditions = conditionRows
    .map((r) => ({ condition: r.c, n: Number(r.n) }))
    .sort((a, b) => b.n - a.n);
  const offerStatus = statusRows
    .map((r) => ({ status: r.status, n: Number(r.n) }))
    .sort((a, b) => b.n - a.n);

  const ratingBuckets = new Map<number, number>();
  for (const r of ratingRows) {
    const b = Math.min(5, Math.floor(Number(r.r) / 100));
    ratingBuckets.set(b, (ratingBuckets.get(b) ?? 0) + Number(r.n));
  }
  const ratings = [0, 1, 2, 3, 4, 5].map((b) => ({
    bucket: b === 5 ? "5.0" : `${b}.0–${b}.9`,
    n: ratingBuckets.get(b) ?? 0,
  }));

  const itemCountMap = new Map(itemCounts.map((r) => [r.ownerId, Number(r.n)]));

  /* top traders */
  const topTraders = topUsers.map((u) => ({
    id: u.id,
    name: u.name,
    university: u.university,
    swapsCompleted: u.swapsCompleted,
    vouches: u.vouches,
    rating: u.rating,
    items: itemCountMap.get(u.id) ?? 0,
  }));

  /* activity feed */
  const recentOfferItems = await itemsByIds(
    recentOffers.flatMap((o) => [o.offerItemId, o.wantItemId]),
  );
  const recentUserMap = await usersByIds([
    ...recentUsers.map((u) => u.id),
    ...recentItems.map((i) => i.ownerId),
    ...recentOffers.flatMap((o) => [o.proposerId, o.responderId]),
  ]);

  const activity: AdminOverview["activity"] = [];
  for (const u of recentUsers) {
    activity.push({
      id: `u-${u.id}`,
      kind: "signup",
      text: `${u.name} joined from ${u.university}`,
      at: iso(u.createdAt),
    });
  }
  for (const i of recentItems) {
    const owner = recentUserMap.get(i.ownerId);
    activity.push({
      id: `i-${i.id}`,
      kind: "listing",
      text: `${owner?.name ?? "A student"} listed “${i.title}”`,
      at: iso(i.createdAt),
    });
  }
  for (const o of recentOffers) {
    const give = recentOfferItems.get(o.offerItemId);
    const get = recentOfferItems.get(o.wantItemId);
    const proposer = recentUserMap.get(o.proposerId);
    activity.push({
      id: `o-${o.id}`,
      kind: o.status === "completed" ? "settlement" : "proposal",
      text: `${proposer?.name ?? "A student"} proposed “${give?.title ?? "an item"}” ⇄ “${get?.title ?? "an item"}”`,
      at: iso(o.createdAt),
    });
  }
  for (const { m, u } of recentMessages) {
    activity.push({
      id: `m-${m.id}`,
      kind: "message",
      text: `${u.name} sent a message`,
      at: iso(m.createdAt),
    });
  }
  activity.sort((a, b) => b.at.localeCompare(a.at));

  /* pending offers */
  const pendingItems = await itemsByIds(pendingRows.flatMap((o) => [o.offerItemId, o.wantItemId]));
  const pendingUsers = await usersByIds(pendingRows.flatMap((o) => [o.proposerId, o.responderId]));
  const pendingOffers: AdminOverview["pendingOffers"] = pendingRows.map((o) => ({
    id: o.id,
    give: pendingItems.get(o.offerItemId)?.title ?? "—",
    get: pendingItems.get(o.wantItemId)?.title ?? "—",
    proposer: pendingUsers.get(o.proposerId)?.name ?? "—",
    responder: pendingUsers.get(o.responderId)?.name ?? "—",
    at: iso(o.createdAt),
  }));

  const unverified: AdminOverview["unverified"] = unverifiedRows.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    university: u.university,
    joined: iso(u.createdAt),
  }));

  /* people table */
  const peopleRows = await db.select().from(users).orderBy(desc(users.createdAt)).limit(100);
  const people: AdminOverview["people"] = peopleRows.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    university: u.university,
    level: u.level,
    verified: u.verified,
    anonymous: u.anonymous,
    joined: iso(u.createdAt),
    items: itemCountMap.get(u.id) ?? 0,
    swaps: u.swapsCompleted,
    vouches: u.vouches,
    rating: u.rating,
  }));

  /* listings table */
  const listingRows = await db.select().from(items).orderBy(desc(items.createdAt)).limit(100);
  const listingOwners = await usersByIds(listingRows.map((i) => i.ownerId));
  const listings: AdminOverview["listings"] = listingRows.map((i) => {
    const owner = listingOwners.get(i.ownerId);
    return {
      id: i.id,
      title: i.title,
      category: i.category,
      condition: i.condition,
      campus: i.campus,
      status: i.status,
      want: i.want,
      owner: owner?.name ?? "—",
      ownerVerified: owner?.verified ?? false,
      at: iso(i.createdAt),
    };
  });

  /* swaps table */
  const swapRows = await db.select().from(offers).orderBy(desc(offers.createdAt)).limit(100);
  const swapItems = await itemsByIds(swapRows.flatMap((o) => [o.offerItemId, o.wantItemId]));
  const swapUsers = await usersByIds(swapRows.flatMap((o) => [o.proposerId, o.responderId]));
  const swaps: AdminOverview["swaps"] = swapRows.map((o) => {
    const give = swapItems.get(o.offerItemId);
    const get = swapItems.get(o.wantItemId);
    return {
      id: o.id,
      status: o.status,
      give: give?.title ?? "—",
      get: get?.title ?? "—",
      proposer: swapUsers.get(o.proposerId)?.name ?? "—",
      responder: swapUsers.get(o.responderId)?.name ?? "—",
      note: o.note,
      at: iso(o.createdAt),
      updatedAt: iso(o.updatedAt),
      match: give && get ? matchScore(give, get) : 0,
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    range: {
      from: iso(spec.from),
      to: iso(spec.to),
      label: spec.label,
      bucket: spec.bucket,
      days: spec.days,
    },
    kpis: {
      students: usersTotal,
      newStudents: usersNew,
      prevNewStudents: usersPrev,
      listings: itemsTotal,
      activeListings: num(itemsActiveRow[0]),
      newListings: itemsNew,
      prevNewListings: itemsPrev,
      proposals: offersTotal,
      newProposals: offersNew,
      prevNewProposals: offersPrev,
      settled,
      agreed,
      declined,
      pending,
      messages: messagesTotal,
      newMessages: messagesNew,
      prevNewMessages: messagesPrev,
      campuses: num(campusCountRow[0]),
      verified,
      verificationRate: usersTotal ? Math.round((verified / usersTotal) * 100) : 0,
      avgRating,
      totalVouches: num(vouchesRow[0]),
      totalSwaps: num(swapsRow[0]),
      completionRate: offersTotal ? Math.round((settled / offersTotal) * 100) : 0,
      acceptanceRate: decided ? Math.round(((settled + agreed) / decided) * 100) : 0,
      itemsPerStudent: usersTotal ? Math.round((itemsTotal / usersTotal) * 10) / 10 : 0,
    },
    series,
    campuses,
    categories,
    conditions,
    offerStatus,
    ratings,
    demand,
    topTraders,
    activity: activity.slice(0, 14),
    pendingOffers,
    unverified,
    people,
    listings,
    swaps,
  };
}

/* -------------------------------------------------------------- admin writes */

export async function setVerified(userId: string, verified: boolean) {
  const [row] = await db
    .update(users)
    .set({ verified })
    .where(eq(users.id, userId))
    .returning();
  return row ?? null;
}

export async function removeItem(id: string) {
  await db.delete(items).where(eq(items.id, id));
}

/* ------------------------------------------------------------------ report */

export type AdminReport = {
  title: string;
  generatedAt: string;
  period: { label: string; from: string; to: string };
  summary: { label: string; value: string }[];
  daily: {
    label: string;
    signups: number;
    listings: number;
    proposals: number;
    messages: number;
  }[];
  campuses: { campus: string; students: number; items: number; offers: number }[];
  categories: { category: string; listed: number; wanted: number }[];
  topTraders: {
    name: string;
    university: string;
    swapsCompleted: number;
    vouches: number;
    rating: number;
    items: number;
  }[];
};

export async function buildAdminReport(range?: string | null): Promise<AdminReport> {
  const o = await getAdminOverview(range);
  const k = o.kpis;
  return {
    title: "Barter Hall — Administrator Report",
    generatedAt: o.generatedAt,
    period: { label: o.range.label, from: o.range.from, to: o.range.to },
    summary: [
      { label: "Students on the ledger", value: String(k.students) },
      { label: "New students in period", value: String(k.newStudents) },
      { label: "Items listed", value: String(k.listings) },
      { label: "Active listings", value: String(k.activeListings) },
      { label: "Items listed in period", value: String(k.newListings) },
      { label: "Swap proposals", value: String(k.proposals) },
      { label: "Proposals in period", value: String(k.newProposals) },
      { label: "Swaps settled", value: String(k.settled) },
      { label: "Completion rate", value: `${k.completionRate}%` },
      { label: "Acceptance rate", value: `${k.acceptanceRate}%` },
      { label: "Messages exchanged", value: String(k.messages) },
      { label: "Campuses active", value: String(k.campuses) },
      { label: "Verified students", value: `${k.verified} (${k.verificationRate}%)` },
      { label: "Average rating", value: `${(k.avgRating / 100).toFixed(2)} / 5.00` },
      { label: "Vouches given", value: String(k.totalVouches) },
      { label: "Items per student", value: String(k.itemsPerStudent) },
    ],
    daily: o.series.labels.map((label, i) => ({
      label,
      signups: o.series.signups[i],
      listings: o.series.listings[i],
      proposals: o.series.proposals[i],
      messages: o.series.messages[i],
    })),
    campuses: o.campuses,
    categories: o.categories,
    topTraders: o.topTraders.map((t) => ({
      name: t.name,
      university: t.university,
      swapsCompleted: t.swapsCompleted,
      vouches: t.vouches,
      rating: t.rating,
      items: t.items,
    })),
  };
}

function csvCell(value: string | number): string {
  const s = String(value ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function reportToCsv(report: AdminReport): string {
  const lines: string[] = [];
  const push = (...cols: (string | number)[]) => lines.push(cols.map(csvCell).join(","));

  push(report.title);
  push("Generated", new Date(report.generatedAt).toLocaleString("en-GB", { timeZone: "UTC" }));
  push("Period", `${report.period.label} · ${report.period.from.slice(0, 10)} to ${report.period.to.slice(0, 10)}`);
  push("");

  push("SUMMARY");
  push("Metric", "Value");
  for (const s of report.summary) push(s.label, s.value);
  push("");

  push("DAILY ACTIVITY");
  push("Period", "Signups", "Items listed", "Offers proposed", "Messages");
  for (const d of report.daily) push(d.label, d.signups, d.listings, d.proposals, d.messages);
  push("");

  push("CAMPUS BREAKDOWN");
  push("Campus", "Students", "Items", "Offers");
  for (const c of report.campuses) push(c.campus, c.students, c.items, c.offers);
  push("");

  push("CATEGORY SUPPLY vs DEMAND");
  push("Category", "Items listed", "Wanted by students");
  for (const c of report.categories) push(c.category, c.listed, c.wanted);
  push("");

  push("TOP TRADERS");
  push("Name", "University", "Swaps settled", "Vouches", "Rating", "Items listed");
  for (const t of report.topTraders)
    push(t.name, t.university, t.swapsCompleted, t.vouches, t.rating, t.items);

  return lines.join("\n");
}
