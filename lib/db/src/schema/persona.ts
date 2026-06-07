import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const userPersonaTable = pgTable("user_persona", {
  id: serial("id").primaryKey(),
  name: text("name"),
  age: text("age"),
  gender: text("gender"),
  hairColor: text("hair_color"),
  eyeColor: text("eye_color"),
  skinTone: text("skin_tone"),
  height: text("height"),
  likes: text("likes"),
  dislikes: text("dislikes"),
  hobbies: text("hobbies"),
  personality: text("personality"),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertUserPersonaSchema = createInsertSchema(userPersonaTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertUserPersona = z.infer<typeof insertUserPersonaSchema>;
export type UserPersona = typeof userPersonaTable.$inferSelect;
