/**
 * Partial anonymity + coarse location helpers.
 *
 * Pure, client-safe functions shared by the server projections in
 * `src/lib/store.ts` and the board/profile UI. Nothing in here touches the
 * network or the database.
 *
 * Design (per the feature advice):
 *  - An anonymous student is shown under a nickname, with campus and the
 *    verified badge still visible. The real name is only revealed to the
 *    other side of a swap once that swap is *agreed* — never merely for
 *    sending a request — and the masking happens on the server, so the
 *    real name never reaches the client in masked contexts.
 *  - Location is opt-in and coarse. Coordinates are rounded to a ~1 km
 *    grid before they are stored, and other students only ever see a
 *    broad band ("Same hall", "Within 2 km", …) relative to themselves —
 *    never an exact distance, never raw coordinates.
 */

export type PrivacyUser = {
  name: string;
  nickname: string | null;
  anonymous: boolean;
};

export type Locatable = {
  university: string;
  hall: string | null;
  lat: number | null;
  lng: number | null;
};

/* ------------------------------------------------------------- nicknames */

const EPITHETS = [
  "Kente Fox",
  "Cocoa Owl",
  "Palaver Hawk",
  "Lagoon Heron",
  "Market Weaver",
  "Tro-tro Lynx",
  "Harmattan Hare",
  "Stool Parrot",
  "Dawadawa Finch",
  "Kejetia Sparrow",
  "Rainforest Duiker",
  "Gulf Cockerel",
] as const;

/** Generate a friendly pseudonym, e.g. "Cocoa Owl 23". */
export function makeHandle(): string {
  const epithet = EPITHETS[Math.floor(Math.random() * EPITHETS.length)];
  const n = 10 + Math.floor(Math.random() * 90);
  return `${epithet} ${n}`;
}

/**
 * The name other students may see for this user. When the user posts
 * anonymously and the real name has not been "revealed" for this context
 * (an agreed swap between the two parties), the nickname is substituted.
 */
export function displayName(u: PrivacyUser, revealRealName: boolean): string {
  if (u.anonymous && !revealRealName) {
    return u.nickname?.trim() || "Anonymous trader";
  }
  return u.name;
}

/* -------------------------------------------------------------- location */

export type DistanceBand =
  | "same-hall"
  | "within-2km"
  | "same-campus"
  | "within-5km"
  | "across-town";

/** Round a coordinate to a ~1.1 km grid cell (2 decimal places). */
export function roundCoord(v: number): number {
  return Math.round(v * 100) / 100;
}

/** Great-circle distance in kilometres between two lat/lng points. */
export function haversineKm(
  aLat: number,
  aLng: number,
  bLat: number,
  bLng: number,
): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

const norm = (s: string | null | undefined) => (s ?? "").trim().toLowerCase();

/**
 * The broad distance band `viewer` may see for `owner`. Most specific
 * truth first: same hall → within 2 km → same campus → within 5 km →
 * further away. Returns null when nothing can honestly be said (e.g.
 * different campuses and no shared coordinates).
 *
 * `itemCampus` is the campus the listing itself is posted under, when the
 * band is being computed for a specific item.
 */
export function distanceBand(
  viewer: Locatable,
  owner: Locatable,
  itemCampus?: string | null,
): DistanceBand | null {
  const sameUniversity = viewer.university === owner.university;
  const sameCampus =
    sameUniversity || (!!itemCampus && itemCampus === viewer.university);

  const viewerHall = norm(viewer.hall);
  const ownerHall = norm(owner.hall);
  const sameHall =
    sameUniversity && viewerHall !== "" && viewerHall === ownerHall;

  let km: number | null = null;
  if (
    viewer.lat !== null &&
    viewer.lng !== null &&
    owner.lat !== null &&
    owner.lng !== null
  ) {
    km = haversineKm(viewer.lat, viewer.lng, owner.lat, owner.lng);
  }

  if (sameHall) return "same-hall";
  if (km !== null && km <= 2) return "within-2km";
  if (sameCampus) return "same-campus";
  if (km !== null && km <= 5) return "within-5km";
  if (km !== null) return "across-town";
  return null;
}

const BAND_LABELS: Record<DistanceBand, string> = {
  "same-hall": "Same hall",
  "within-2km": "Within 2 km",
  "same-campus": "Same campus",
  "within-5km": "Within 5 km",
  "across-town": "Further away",
};

/** Human label for a band — intentionally never an exact distance. */
export function bandLabel(band: DistanceBand): string {
  return BAND_LABELS[band];
}
