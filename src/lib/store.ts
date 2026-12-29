import { and, desc, eq, inArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { items, messages, offers, users, type Item, type User } from "@/db/schema";
import { matchScore, type Matchable } from "@/lib/match";
import {
  displayName,
  distanceBand,
  makeHandle,
  roundCoord,
  type DistanceBand,
} from "@/lib/privacy";
import { assertNoContactSharing } from "@/lib/contact-guard";
import { hashPassword } from "@/lib/password";

/** Password shared by every seeded demo account. */
export const DEMO_PASSWORD = "gari2026";

/* ------------------------------------------------------------------ seeding */

type SeedUser = Omit<
  User,
  | "id"
  | "createdAt"
  | "supabaseId"
  | "passwordHash"
  | "wantCategory"
  | "nickname"
  | "anonymous"
  | "hall"
  | "lat"
  | "lng"
  | "locationUpdatedAt"
> & {
  nickname?: string | null;
  anonymous?: boolean;
  hall?: string | null;
  lat?: number | null;
  lng?: number | null;
};

const SEED_USERS: SeedUser[] = [
  {
    email: "ama.serwaa@st.knust.edu.gh",
    name: "Ama Serwaa",
    university: "KNUST · Kumasi",
    level: "Level 300 · Chemical Engineering",
    bio: "Block 6, Unity Hall. I cook a lot and always run out of soap before month end.",
    verified: true,
    vouches: 12,
    swapsCompleted: 9,
    rating: 482,
    nickname: null,
    anonymous: false,
    hall: "Unity Hall",
    lat: 6.67,
    lng: -1.61,
  },
  {
    email: "kwesi.boateng@st.ug.edu.gh",
    name: "Kwesi Boateng",
    university: "UG · Legon",
    level: "Level 200 · Political Science",
    bio: "Legon Hall, room 14. Trades notes for food, always.",
    verified: true,
    vouches: 8,
    swapsCompleted: 6,
    rating: 465,
    nickname: null,
    anonymous: false,
    hall: "Legon Hall",
    lat: 5.63,
    lng: -0.18,
  },
  {
    email: "fatima.alhassan@sts.upsc.edu.gh",
    name: "Fatima Alhassan",
    university: "UPSC · Tamale",
    level: "Level 100 · Nursing",
    bio: "New here. Mostly after toiletries and data.",
    verified: true,
    vouches: 5,
    swapsCompleted: 3,
    rating: 470,
    nickname: null,
    anonymous: false,
    hall: null,
    lat: 9.4,
    lng: -0.85,
  },
  {
    email: "kofi.mensah@st.ucc.edu.gh",
    name: "Kofi Mensah",
    university: "UCC · Cape Coast",
    level: "Level 400 · Marine Sciences",
    bio: "Final year. Clearing out my hostel before exams.",
    verified: true,
    vouches: 15,
    swapsCompleted: 14,
    rating: 491,
    nickname: null,
    anonymous: false,
    hall: "Atlantic Hall",
    lat: 5.1,
    lng: -1.29,
  },
  {
    email: "abena.owusu@ashesi.edu.gh",
    name: "Abena Owusu",
    university: "Ashesi · Berekuso",
    level: "Level 200 · Computer Science",
    bio: "I buy in bulk and split with whoever needs it.",
    verified: false,
    vouches: 4,
    swapsCompleted: 2,
    rating: 440,
    nickname: "Cocoa Owl 23",
    anonymous: true,
    hall: "Harmattan Hostel",
    lat: 5.76,
    lng: -0.2,
  },
  {
    email: "yaw.danso@st.gimpa.edu.gh",
    name: "Yaw Danso",
    university: "GIMPA · Accra",
    level: "Level 300 · Public Administration",
    bio: "Evening classes. Trade anything for lecture notes.",
    verified: true,
    vouches: 7,
    swapsCompleted: 5,
    rating: 458,
    nickname: null,
    anonymous: false,
    hall: null,
    lat: 5.6,
    lng: -0.19,
  },
];

type SeedItem = {
  owner: number;
  title: string;
  detail: string;
  quantity: string;
  category: string;
  condition: string;
  campus: string;
  glyph: string;
  want: string;
  wantCategory: string;
};

const SEED_ITEMS: SeedItem[] = [
  { owner: 0, title: "Omo detergent 500g", detail: "Two unopened sachets from the Kasoa run.", quantity: "2 sachets", category: "Toiletries", condition: "New", campus: "KNUST · Kumasi", glyph: "soap", want: "Gari or rice, any measure", wantCategory: "Foodstuff" },
  { owner: 0, title: "Gari — 1 cup measure", detail: "Fresh from Ejisu, plastic cup included.", quantity: "1 cup", category: "Foodstuff", condition: "New", campus: "KNUST · Kumasi", glyph: "food", want: "Soap or toilet roll", wantCategory: "Toiletries" },
  { owner: 1, title: "Milo sachet, pack of 6", detail: "Bought a carton, cannot finish it.", quantity: "6 sachets", category: "Foodstuff", condition: "New", campus: "UG · Legon", glyph: "mug", want: "Data bundle, anything above 2GB", wantCategory: "Airtime & Data" },
  { owner: 1, title: "Calculus lecture notes, typed", detail: "MAT 161, complete with worked examples.", quantity: "1 bundle", category: "Books & Notes", condition: "Gently used", campus: "UG · Legon", glyph: "book", want: "Exercise books or a calculator", wantCategory: "Stationery" },
  { owner: 2, title: "Type-C phone charger", detail: "Works fine, cable has a small bend.", quantity: "1", category: "Electronics", condition: "Gently used", campus: "UPSC · Tamale", glyph: "bolt", want: "Toilet roll or body cream", wantCategory: "Toiletries" },
  { owner: 2, title: "Toilet roll pack of 4", detail: "Sealed, extra from the Tamale market.", quantity: "4 rolls", category: "Toiletries", condition: "New", campus: "UPSC · Tamale", glyph: "drop", want: "Gari, milo or noodles", wantCategory: "Foodstuff" },
  { owner: 3, title: "Scientific calculator FX-991", detail: "Allowed for finals. Case included.", quantity: "1", category: "Stationery", condition: "Like new", campus: "UCC · Cape Coast", glyph: "pen", want: "Power bank or charger", wantCategory: "Electronics" },
  { owner: 3, title: "Rain boots, size 42", detail: "Field work boots, barely worn.", quantity: "1 pair", category: "Clothing", condition: "Like new", campus: "UCC · Cape Coast", glyph: "shirt", want: "Pillow or bucket", wantCategory: "Household" },
  { owner: 4, title: "Shito jar, 300g", detail: "Home-made, pepper is serious.", quantity: "1 jar", category: "Foodstuff", condition: "New", campus: "Ashesi · Berekuso", glyph: "food", want: "Bar soap or shower gel", wantCategory: "Toiletries" },
  { owner: 4, title: "Exercise book 96pg", detail: "Bundle of five, unused.", quantity: "5 books", category: "Stationery", condition: "New", campus: "Ashesi · Berekuso", glyph: "pen", want: "Any foodstuff at all", wantCategory: "Foodstuff" },
  { owner: 5, title: "Data bundle — 5GB, 30 days", detail: "MTN, will transfer on the spot.", quantity: "5GB", category: "Airtime & Data", condition: "New", campus: "GIMPA · Accra", glyph: "signal", want: "Lecture notes or textbooks", wantCategory: "Books & Notes" },
  { owner: 5, title: "Power bank 10,000mAh", detail: "Holds two full charges of an iPhone.", quantity: "1", category: "Electronics", condition: "Gently used", campus: "GIMPA · Accra", glyph: "bolt", want: "Soap, rice or shito", wantCategory: "Foodstuff" },
  { owner: 3, title: "Padlock with two keys", detail: "Brass, 40mm. For the hostel locker.", quantity: "1", category: "Household", condition: "Like new", campus: "UCC · Cape Coast", glyph: "key", want: "Data bundle", wantCategory: "Airtime & Data" },
  { owner: 1, title: "Kente-print wrap cloth", detail: "Bought at Bonwire, never worn.", quantity: "1", category: "Clothing", condition: "New", campus: "UG · Legon", glyph: "shirt", want: "Cooking oil or gari", wantCategory: "Foodstuff" },
  { owner: 0, title: "Bucket, 20 litre", detail: "Green bucket, no cracks.", quantity: "1", category: "Household", condition: "Gently used", campus: "KNUST · Kumasi", glyph: "box", want: "Milo or milk sachets", wantCategory: "Foodstuff" },
  { owner: 2, title: "Waakye spice pack", detail: "Melon seeds and dawadawa, enough for 4.", quantity: "1 pack", category: "Foodstuff", condition: "New", campus: "UPSC · Tamale", glyph: "food", want: "Pen drive or notebook", wantCategory: "Stationery" },
];

let seeded = false;

/** Idempotent: fills the board once per database. */
export async function ensureSeed(): Promise<void> {
  if (process.env.SEED_DEMO_DATA !== "true") return;
  if (seeded) return;
  const [count] = await db.select({ n: sql<number>`count(*)::int` }).from(users);
  if ((count?.n ?? 0) > 0) {
    seeded = true;
    return;
  }
  const seedWants = [
    "Toiletries",
    "Foodstuff",
    "Household",
    "Stationery",
    "Books & Notes",
    "Foodstuff",
  ];
  const inserted: User[] = [];
  for (const [i, u] of SEED_USERS.entries()) {
    const [row] = await db
      .insert(users)
      .values({
        ...u,
        wantCategory: seedWants[i] ?? "Foodstuff",
        passwordHash: hashPassword(DEMO_PASSWORD),
        nickname: u.nickname ?? makeHandle(),
        hall: u.hall ?? null,
        lat: u.lat != null ? roundCoord(u.lat) : null,
        lng: u.lng != null ? roundCoord(u.lng) : null,
        locationUpdatedAt:
          u.lat != null && u.lng != null ? new Date() : null,
      })
      .returning();
    if (row) inserted.push(row);
  }
  for (const s of SEED_ITEMS) {
    const owner = inserted[s.owner];
    if (!owner) continue;
    await db.insert(items).values({ ...s, ownerId: owner.id });
  }
  seeded = true;
}

/* -------------------------------------------------------------------- reads */

export type PublicUser = {
  id: string;
  /** Real name, or the nickname when the student posts anonymously and the name is not revealed in this context. */
  name: string;
  university: string;
  level: string | null;
  verified: boolean;
  vouches: number;
  swapsCompleted: number;
  rating: number;
  /** True when this student posts under a nickname. */
  isAnonymous: boolean;
};

export type BoardItem = Item & {
  owner: PublicUser;
  /** Coarse distance band relative to the viewer; null when nothing can be said or for your own items. */
  distanceBand?: DistanceBand | null;
};

/**
 * Server-side projection of a user for other students. Masking happens
 * here — the real name simply never leaves the server in masked contexts.
 * `revealRealName` is only true for the two parties of an agreed/settled
 * swap (see hydrate/listMessages/getProfile).
 */
export function toPublicUser(
  u: typeof users.$inferSelect,
  revealRealName = false,
): PublicUser {
  return {
    id: u.id,
    name: displayName(u, revealRealName),
    university: u.university,
    level: u.level,
    verified: u.verified,
    vouches: u.vouches,
    swapsCompleted: u.swapsCompleted,
    rating: u.rating,
    isAnonymous: u.anonymous,
  };
}

export type BoardFilters = {
  campus?: string;
  category?: string;
  q?: string;
  mine?: boolean;
};

export async function getBoard(
  userId: string,
  filters: BoardFilters = {},
): Promise<{ mine: BoardItem[]; others: BoardItem[]; stats: Stats }> {
  await ensureSeed();
  const rows = await db
    .select({ item: items, owner: users })
    .from(items)
    .innerJoin(users, eq(items.ownerId, users.id))
    .orderBy(desc(items.createdAt));

  // The landing page calls getBoard("") for guests — only look the viewer
  // up for a well-formed uuid, otherwise bands simply stay null.
  const viewer =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)
      ? ((await db.select().from(users).where(eq(users.id, userId)).limit(1))[0] ?? null)
      : null;

  const all: BoardItem[] = rows.map((r) => ({
    ...r.item,
    owner: toPublicUser(r.owner),
    distanceBand:
      viewer && r.owner.id !== userId
        ? distanceBand(viewer, r.owner, r.item.campus)
        : null,
  }));
  const matches = (i: BoardItem) => {
    if (filters.campus && i.campus !== filters.campus) return false;
    if (filters.category && i.category !== filters.category) return false;
    if (filters.q) {
      const q = filters.q.toLowerCase();
      if (!(`${i.title} ${i.detail ?? ""} ${i.want} ${i.category}`.toLowerCase().includes(q)))
        return false;
    }
    return true;
  };

  const mine = all.filter((i) => i.ownerId === userId && matches(i));
  const others = all.filter((i) => i.ownerId !== userId && matches(i));
  return { mine, others, stats: await getStats() };
}

export async function getItem(
  id: string,
  opts: { revealOwnerName?: boolean } = {},
): Promise<BoardItem | null> {
  const [row] = await db
    .select({ item: items, owner: users })
    .from(items)
    .innerJoin(users, eq(items.ownerId, users.id))
    .where(eq(items.id, id))
    .limit(1);
  if (!row) return null;
  return {
    ...row.item,
    owner: toPublicUser(row.owner, opts.revealOwnerName ?? false),
    distanceBand: null,
  };
}

export async function getStats() {
  await ensureSeed();
  const [u] = await db.select({ n: sql<number>`count(*)::int` }).from(users);
  const [i] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(items)
    .where(eq(items.status, "active"));
  const [o] = await db.select({ n: sql<number>`count(*)::int` }).from(offers);
  const [done] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(offers)
    .where(eq(offers.status, "completed"));
  const [camp] = await db.select({ n: sql<number>`count(DISTINCT campus)::int` }).from(items);
  return {
    barterers: u?.n ?? 0,
    onBoard: i?.n ?? 0,
    proposed: o?.n ?? 0,
    completed: done?.n ?? 0,
    campuses: camp?.n ?? 0,
  };
}

export type Stats = Awaited<ReturnType<typeof getStats>>;

/* ------------------------------------------------------------------- writes */

export async function createItem(
  ownerId: string,
  data: {
    title: string;
    detail?: string;
    quantity: string;
    category: string;
    condition: string;
    campus: string;
    glyph: string;
    want: string;
    wantCategory: string;
  },
) {
  const [row] = await db.insert(items).values({ ...data, ownerId }).returning();
  return row!;
}

export async function deleteItem(id: string, ownerId: string) {
  await db.delete(items).where(and(eq(items.id, id), eq(items.ownerId, ownerId)));
}

export type OfferRow = {
  id: string;
  status: string;
  note: string | null;
  createdAt: Date;
  direction: "outgoing" | "incoming";
  mine: BoardItem;
  theirs: BoardItem;
  partner: PublicUser;
  /** The other side is composing a message in this thread right now. */
  typing: boolean;
};

async function hydrate(row: typeof offers.$inferSelect, me: string): Promise<OfferRow | null> {
  // Real names are revealed to the other side only once a swap is agreed;
  // a merely-proposed swap keeps pseudonyms, so sending a request can
  // never unmask someone.
  const reveal = row.status === "agreed" || row.status === "completed";
  const [mine, theirs] = await Promise.all([
    getItem(row.offerItemId, { revealOwnerName: reveal }),
    getItem(row.wantItemId, { revealOwnerName: reveal }),
  ]);
  if (!mine || !theirs) return null;
  const partnerId = row.proposerId === me ? row.responderId : row.proposerId;
  const partner = row.proposerId === me ? theirs.owner : mine.owner;
  void partnerId;
  return {
    id: row.id,
    status: row.status,
    note: row.note,
    createdAt: row.createdAt,
    direction: row.proposerId === me ? "outgoing" : "incoming",
    mine: row.proposerId === me ? mine : theirs,
    theirs: row.proposerId === me ? theirs : mine,
    partner,
    typing: typingUserIds(row.id, me).length > 0,
  };
}

export async function listOffers(me: string): Promise<OfferRow[]> {
  await ensureSeed();
  const rows = await db
    .select()
    .from(offers)
    .where(or(eq(offers.proposerId, me), eq(offers.responderId, me)))
    .orderBy(desc(offers.createdAt));
  const out: OfferRow[] = [];
  for (const r of rows) {
    const h = await hydrate(r, me);
    if (h) out.push(h);
  }
  return out;
}

export async function createOffer(
  proposerId: string,
  offerItemId: string,
  wantItemId: string,
  note?: string,
) {
  const [mine] = await db.select().from(items).where(eq(items.id, offerItemId)).limit(1);
  const [theirs] = await db.select().from(items).where(eq(items.id, wantItemId)).limit(1);
  if (!mine || !theirs || mine.ownerId !== proposerId) throw new Error("Invalid items");
  if (note) assertNoContactSharing(note);
  const [row] = await db
    .insert(offers)
    .values({
      proposerId,
      responderId: theirs.ownerId,
      offerItemId,
      wantItemId,
      note: note?.trim() || null,
    })
    .returning();
  return row!;
}

export async function updateOffer(id: string, me: string, action: "accept" | "decline" | "complete") {
  const [row] = await db.select().from(offers).where(eq(offers.id, id)).limit(1);
  if (!row) return null;
  if (row.proposerId !== me && row.responderId !== me) return null;
  const next =
    action === "accept" ? "agreed" : action === "decline" ? "declined" : "completed";
  const [updated] = await db
    .update(offers)
    .set({ status: next, updatedAt: new Date() })
    .where(eq(offers.id, id))
    .returning();

  if (action === "complete") {
    for (const uid of [row.proposerId, row.responderId]) {
      await db
        .update(users)
        .set({
          swapsCompleted: sql`${users.swapsCompleted} + 1`,
          vouches: sql`${users.vouches} + 1`,
          rating: sql`least(500, ${users.rating} + 4)`,
        })
        .where(eq(users.id, uid));
    }
    for (const iid of [row.offerItemId, row.wantItemId]) {
      await db.update(items).set({ status: "traded" }).where(eq(items.id, iid));
    }
  }
  return updated!;
}

export async function listMessages(offerId: string, me: string) {
  const allowed = await db.select().from(offers).where(eq(offers.id, offerId)).limit(1);
  if (!allowed[0] || (allowed[0].proposerId !== me && allowed[0].responderId !== me)) return [];
  const rows = await db
    .select({ m: messages, u: users })
    .from(messages)
    .innerJoin(users, eq(messages.senderId, users.id))
    .where(eq(messages.offerId, offerId))
    .orderBy(messages.createdAt);
  const reveal =
    allowed[0].status === "agreed" || allowed[0].status === "completed";
  return rows.map((r) => ({
    id: r.m.id,
    body: r.m.body,
    createdAt: r.m.createdAt,
    mine: r.m.senderId === me,
    sender: r.m.senderId === me ? r.u.name : displayName(r.u, reveal),
  }));
}

export async function sendMessage(offerId: string, me: string, body: string) {
  const [row] = await db.select().from(offers).where(eq(offers.id, offerId)).limit(1);
  if (!row || (row.proposerId !== me && row.responderId !== me)) return null;
  // Keep the conversation on Barter Hall: no phone numbers or external links.
  assertNoContactSharing(body);
  const [created] = await db
    .insert(messages)
    .values({ offerId, senderId: me, body: body.slice(0, 600) })
    .returning();
  // Sending the message ends the typing state for this thread.
  typingUntil.delete(`${offerId}:${me}`);
  return created!;
}

/* ------------------------------------------------------- typing presence */

/**
 * Ephemeral "typing…" presence, held in memory only — never written to
 * the database. Keyed `${offerId}:${userId}` → expiry timestamp; stale
 * entries are pruned lazily on read, so closing a tab also clears the
 * indicator. Because it is per-process memory, on multi-instance
 * serverless hosting the indicator can miss updates when the two
 * students land on different instances; it degrades gracefully (no
 * indicator) rather than failing. Move this registry to the database
 * or a pub/sub store if cross-instance reliability is ever required.
 */
const TYPING_TTL_MS = 6_000;
const typingUntil = new Map<string, number>();

/** Record (or clear) that `me` is typing in this thread. Participants only. */
export async function setTyping(offerId: string, me: string, on: boolean) {
  const key = `${offerId}:${me}`;
  if (!on) {
    typingUntil.delete(key);
    return true;
  }
  const [row] = await db
    .select({ proposerId: offers.proposerId, responderId: offers.responderId })
    .from(offers)
    .where(eq(offers.id, offerId))
    .limit(1);
  if (!row || (row.proposerId !== me && row.responderId !== me)) return false;
  typingUntil.set(key, Date.now() + TYPING_TTL_MS);
  return true;
}

/** User ids currently typing in a thread, excluding `me`. */
export function typingUserIds(offerId: string, me: string): string[] {
  const now = Date.now();
  const out: string[] = [];
  for (const [key, exp] of typingUntil) {
    if (exp <= now) {
      typingUntil.delete(key);
      continue;
    }
    const sep = key.lastIndexOf(":");
    if (key.slice(0, sep) === offerId && key.slice(sep + 1) !== me) {
      out.push(key.slice(sep + 1));
    }
  }
  return out;
}

/**
 * Display names of the other side while they type, under the same
 * anonymity rule as listMessages (real name only once agreed).
 */
export async function typingNames(offerId: string, me: string): Promise<string[]> {
  const ids = typingUserIds(offerId, me);
  if (ids.length === 0) return [];
  const [offer] = await db.select().from(offers).where(eq(offers.id, offerId)).limit(1);
  if (!offer || (offer.proposerId !== me && offer.responderId !== me)) return [];
  const reveal = offer.status === "agreed" || offer.status === "completed";
  const rows = await db.select().from(users).where(inArray(users.id, ids));
  return rows.map((u) => displayName(u, reveal));
}

/* ------------------------------------------------------------- match engine */

export type ScoredItem = BoardItem & { score: number };

/** Rank `others` against the item I have selected to give away. */
export function rankAgainst(have: Matchable, others: BoardItem[]): ScoredItem[] {
  return others
    .map((o) => ({ ...o, score: matchScore(have, o) }))
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
}

export async function getProfile(userId: string) {
  await ensureSeed();
  const [me] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!me) return null;
  const myItems = await db.select().from(items).where(eq(items.ownerId, userId));
  const sent = await db
    .select()
    .from(offers)
    .where(eq(offers.proposerId, userId));
  const received = await db
    .select()
    .from(offers)
    .where(eq(offers.responderId, userId));
  const done = [...sent, ...received].filter((o) => o.status === "completed").length;
  const related = await db
    .select()
    .from(offers)
    .where(or(eq(offers.proposerId, userId), eq(offers.responderId, userId)));
  const partnerIds = [
    ...new Set(
      related.flatMap((o) => [o.proposerId, o.responderId]).filter((id) => id !== userId),
    ),
  ];
  const settledPartnerIds = new Set(
    related
      .filter((o) => o.status === "completed")
      .flatMap((o) => [o.proposerId, o.responderId]),
  );
  const unique = new Map<string, PublicUser>();
  if (partnerIds.length > 0) {
    const rows = await db.select().from(users).where(inArray(users.id, partnerIds));
    for (const p of rows) {
      unique.set(p.id, toPublicUser(p, settledPartnerIds.has(p.id)));
    }
  }
  return {
    user: me,
    items: myItems,
    sent: sent.length,
    received: received.length,
    done,
    partners: [...unique.values()],
  };
}

export type ProfilePatch = {
  name?: string;
  bio?: string;
  university?: string;
  level?: string;
  nickname?: string | null;
  anonymous?: boolean;
  hall?: string | null;
  /** Rounded to a ~1 km grid before storage; null pair clears the location. */
  lat?: number | null;
  lng?: number | null;
};

export async function updateProfile(userId: string, data: ProfilePatch) {
  const patch: Partial<User> = {};

  if (data.name !== undefined) patch.name = data.name;
  if (data.bio !== undefined) patch.bio = data.bio;
  if (data.university !== undefined) patch.university = data.university;
  if (data.level !== undefined) patch.level = data.level;

  if (data.hall !== undefined) {
    const hall = data.hall?.trim();
    patch.hall = hall ? hall.slice(0, 60) : null;
  }

  if (data.anonymous !== undefined) patch.anonymous = data.anonymous;
  if (data.nickname !== undefined) {
    const nick = data.nickname?.trim();
    patch.nickname = nick ? nick.slice(0, 40) : null;
  }
  if (data.anonymous === true && !patch.nickname) {
    const [cur] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    // Keep any existing handle; only mint a new one when there is none.
    patch.nickname = cur?.nickname?.trim() ? cur.nickname : makeHandle();
  }

  if (data.lat !== undefined || data.lng !== undefined) {
    if (data.lat == null || data.lng == null) {
      patch.lat = null;
      patch.lng = null;
      patch.locationUpdatedAt = null;
    } else {
      patch.lat = roundCoord(data.lat);
      patch.lng = roundCoord(data.lng);
      patch.locationUpdatedAt = new Date();
    }
  }

  const [row] = await db.update(users).set(patch).where(eq(users.id, userId)).returning();
  return row ?? null;
}


