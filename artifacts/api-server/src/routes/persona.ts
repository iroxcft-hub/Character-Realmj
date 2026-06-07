import { Router, type IRouter } from "express";
import { db, userPersonaTable } from "@workspace/db";
import { UpsertPersonaBody } from "@workspace/api-zod";
import { sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/persona", async (_req, res): Promise<void> => {
  const [persona] = await db
    .select()
    .from(userPersonaTable)
    .limit(1)
    .orderBy(userPersonaTable.createdAt);

  res.json(persona ?? null);
});

router.put("/persona", async (req, res): Promise<void> => {
  const parsed = UpsertPersonaBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const data = parsed.data;

  const [existing] = await db
    .select()
    .from(userPersonaTable)
    .limit(1);

  let persona;
  if (existing) {
    [persona] = await db
      .update(userPersonaTable)
      .set({
        name: data.name ?? null,
        age: data.age ?? null,
        gender: data.gender ?? null,
        hairColor: data.hairColor ?? null,
        eyeColor: data.eyeColor ?? null,
        skinTone: data.skinTone ?? null,
        height: data.height ?? null,
        likes: data.likes ?? null,
        dislikes: data.dislikes ?? null,
        hobbies: data.hobbies ?? null,
        personality: data.personality ?? null,
        avatarUrl: data.avatarUrl ?? null,
        updatedAt: sql`now()`,
      })
      .where(sql`id = ${existing.id}`)
      .returning();
  } else {
    [persona] = await db
      .insert(userPersonaTable)
      .values({
        name: data.name ?? null,
        age: data.age ?? null,
        gender: data.gender ?? null,
        hairColor: data.hairColor ?? null,
        eyeColor: data.eyeColor ?? null,
        skinTone: data.skinTone ?? null,
        height: data.height ?? null,
        likes: data.likes ?? null,
        dislikes: data.dislikes ?? null,
        hobbies: data.hobbies ?? null,
        personality: data.personality ?? null,
        avatarUrl: data.avatarUrl ?? null,
      })
      .returning();
  }

  res.json(persona);
});

export default router;
