import { pgTable, text, serial, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const charactersTable = pgTable("characters", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  personality: text("personality").notNull(),
  scenario: text("scenario"),
  greetingMessage: text("greeting_message").notNull(),
  exampleDialogues: text("example_dialogues"),
  backstory: text("backstory"),
  tags: text("tags").array().notNull().default([]),
  relationshipStatus: text("relationship_status"),
  category: text("category").notNull().default("General"),
  avatarUrl: text("avatar_url"),
  coverImageUrl: text("cover_image_url"),
  isPublic: boolean("is_public").notNull().default(true),
  isFavorite: boolean("is_favorite").notNull().default(false),
  interactionCount: integer("interaction_count").notNull().default(0),
  // Extended character fields for richer AI behavior
  likes: text("likes"),
  dislikes: text("dislikes"),
  fears: text("fears"),
  weaknesses: text("weaknesses"),
  speechStyle: text("speech_style"),
  characterRules: text("character_rules"),
  lorebook: text("lorebook"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertCharacterSchema = createInsertSchema(charactersTable).omit({
  id: true,
  interactionCount: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCharacter = z.infer<typeof insertCharacterSchema>;
export type Character = typeof charactersTable.$inferSelect;
