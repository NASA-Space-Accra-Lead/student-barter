import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  index,
} from "drizzle-orm/pg-core";

/** A registered student on Barter Hall. Mirrors a Supabase `profiles` row. */
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Supabase auth uid — set when the account was created through Supabase Auth. */
    supabaseId: text("supabase_id").unique(),
    email: text("email").notNull().unique(),
    name: text("name").notNull(),
    university: text("university").notNull(),
    level: text("level"),
    bio: text("bio"),
    /** Category the student is mostly hunting for. */
    wantCategory: text("want_category"),
    /** scrypt digest; null for Supabase-managed credentials. */
    passwordHash: text("password_hash"),
    verified: boolean("verified").notNull().default(false),
    vouches: integer("vouches").notNull().default(0),
    swapsCompleted: integer("swaps_completed").notNull().default(0),
    /** Rating out of 500, e.g. 470 === 4.7 */
    rating: integer("rating").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("users_university_idx").on(t.university)],
);

/** Something a student has on the board and is willing to give away. */
export const items = pgTable(
  "items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    detail: text("detail"),
    quantity: text("quantity").notNull().default("1"),
    category: text("category").notNull(),
    condition: text("condition").notNull().default("Gently used"),
    campus: text("campus").notNull(),
    glyph: text("glyph").notNull().default("box"),
    /** Free-text line: what the owner wants back. */
    want: text("want").notNull(),
    /** Category the owner is seeking — drives match scoring. */
    wantCategory: text("want_category").notNull(),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("items_owner_idx").on(t.ownerId), index("items_campus_idx").on(t.campus)],
);

/** A proposed swap: my item ⇄ your item. */
export const offers = pgTable(
  "offers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    proposerId: uuid("proposer_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    responderId: uuid("responder_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    offerItemId: uuid("offer_item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    wantItemId: uuid("want_item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("proposed"),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("offers_proposer_idx").on(t.proposerId), index("offers_responder_idx").on(t.responderId)],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    offerId: uuid("offer_id")
      .notNull()
      .references(() => offers.id, { onDelete: "cascade" }),
    senderId: uuid("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("messages_offer_idx").on(t.offerId)],
);

export type User = typeof users.$inferSelect;
export type Item = typeof items.$inferSelect;
export type Offer = typeof offers.$inferSelect;
export type Message = typeof messages.$inferSelect;
