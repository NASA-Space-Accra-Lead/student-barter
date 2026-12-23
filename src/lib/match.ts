export type Matchable = {
  category: string;
  wantCategory: string;
  campus: string;
  condition: string;
  status: string;
};

/**
 * Deterministic match score (0–99) for swapping `have` away in exchange for `get`.
 * Reciprocity — they want what I have, I want what they have — outweighs everything.
 */
export function matchScore(have: Matchable, get: Matchable): number {
  if (have.status !== "active" || get.status !== "active") return 0;
  let score = 34;

  const iWant = get.category.toLowerCase() === have.wantCategory.toLowerCase();
  const theyWant = have.category.toLowerCase() === get.wantCategory.toLowerCase();
  if (iWant) score += 24;
  if (theyWant) score += 22;
  if (iWant && theyWant) score += 9;

  if (have.campus === get.campus) score += 11;
  if (have.category === get.category) score += 6;

  const condRank: Record<string, number> = {
    New: 6,
    "Like new": 5,
    "Gently used": 4,
    "Fairly used": 3,
    Worn: 1,
  };
  score += Math.min(condRank[get.condition] ?? 3, 6);

  return Math.max(12, Math.min(99, score));
}

export const CATEGORIES = [
  "Foodstuff",
  "Toiletries",
  "Stationery",
  "Electronics",
  "Household",
  "Clothing",
  "Airtime & Data",
  "Books & Notes",
] as const;

export const CAMPUSES = [
  "KNUST · Kumasi",
  "UG · Legon",
  "UCC · Cape Coast",
  "UPSC · Tamale",
  "Ashesi · Berekuso",
  "GIMPA · Accra",
  "UEW · Winneba",
  "Wisconsin · Accra",
] as const;

export const CONDITIONS = [
  "New",
  "Like new",
  "Gently used",
  "Fairly used",
  "Worn",
] as const;
