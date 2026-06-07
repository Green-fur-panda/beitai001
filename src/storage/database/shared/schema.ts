import { pgTable, serial, text, varchar, timestamp, boolean, integer, jsonb, date, index, uuid, pgSchema } from "drizzle-orm/pg-core";

// Auth users reference (for FK to Supabase auth.users)
const auth = pgSchema("auth");
const authUsers = auth.table("users", {
  id: uuid("id").primaryKey(),
});

// System table - DO NOT DELETE
export const healthCheck = pgTable("health_check", {
  id: serial().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

// Characters - the people being tracked (up to 50)
export const characters = pgTable(
  "characters",
  {
    id: serial().primaryKey(),
    user_id: uuid("user_id").references(() => authUsers.id, { onDelete: "cascade" }),
    nickname: varchar("nickname", { length: 50 }).notNull(),
    avatar_emoji: varchar("avatar_emoji", { length: 10 }).default("👤"),
    basic_info: jsonb("basic_info").default({}),
    topics: jsonb("topics").default({}),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [
    index("characters_user_id_idx").on(table.user_id),
    index("characters_created_at_idx").on(table.created_at),
  ]
);

// Custom notes - user-defined notes for each character
export const customNotes = pgTable(
  "custom_notes",
  {
    id: serial().primaryKey(),
    character_id: integer("character_id").notNull().references(() => characters.id, { onDelete: "cascade" }),
    user_id: uuid("user_id").references(() => authUsers.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [
    index("custom_notes_character_id_idx").on(table.character_id),
    index("custom_notes_user_id_idx").on(table.user_id),
    index("custom_notes_created_at_idx").on(table.created_at),
  ]
);

// Daily records - daily chat progress tracking
export const dailyRecords = pgTable(
  "daily_records",
  {
    id: serial().primaryKey(),
    character_id: integer("character_id").notNull().references(() => characters.id, { onDelete: "cascade" }),
    user_id: uuid("user_id").references(() => authUsers.id, { onDelete: "cascade" }),
    record_date: date("record_date").notNull(),
    chat_progress: text("chat_progress"),
    did_ask_back: boolean("did_ask_back"),
    did_find_topic: boolean("did_find_topic"),
    used_emoji: boolean("used_emoji"),
    shared_photo: boolean("shared_photo"),
    sent_voice: boolean("sent_voice"),
    emotional_state: varchar("emotional_state", { length: 20 }),
    notes: text("notes"),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [
    index("daily_records_character_id_idx").on(table.character_id),
    index("daily_records_user_id_idx").on(table.user_id),
    index("daily_records_record_date_idx").on(table.record_date),
  ]
);
