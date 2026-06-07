import { Router, type IRouter } from "express";
import { eq, ilike, or, sql, and } from "drizzle-orm";
import { db, charactersTable, conversationsTable, messagesTable } from "@workspace/db";
import {
  ListCharactersQueryParams,
  CreateCharacterBody,
  GetCharacterParams,
  UpdateCharacterParams,
  UpdateCharacterBody,
  DeleteCharacterParams,
  ToggleFavoriteParams,
  UploadAvatarParams,
  UploadAvatarBody,
  ForkCharacterParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/characters", async (req, res): Promise<void> => {
  const query = ListCharactersQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { search, category, isPublic, isFavorite, tag } = query.data;

  const conditions = [];

  if (search) {
    conditions.push(
      or(
        ilike(charactersTable.name, `%${search}%`),
        ilike(charactersTable.description, `%${search}%`),
        ilike(charactersTable.personality, `%${search}%`),
        ilike(charactersTable.tags, `%${search}%`),
      ),
    );
  }

  if (category) {
    conditions.push(eq(charactersTable.category, category));
  }

  if (isPublic !== undefined) {
    conditions.push(eq(charactersTable.isPublic, isPublic));
  }

  if (isFavorite !== undefined) {
    conditions.push(eq(charactersTable.isFavorite, isFavorite));
  }

  if (tag) {
    conditions.push(sql`${tag} = ANY(${charactersTable.tags})`);
  }

  const characters =
    conditions.length > 0
      ? await db
          .select()
          .from(charactersTable)
          .where(and(...conditions))
          .orderBy(sql`${charactersTable.interactionCount} DESC`, charactersTable.createdAt)
      : await db
          .select()
          .from(charactersTable)
          .orderBy(sql`${charactersTable.interactionCount} DESC`, charactersTable.createdAt);

  res.json(characters);
});

router.post("/characters", async (req, res): Promise<void> => {
  const parsed = CreateCharacterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [character] = await db
    .insert(charactersTable)
    .values({
      name: parsed.data.name,
      description: parsed.data.description,
      personality: parsed.data.personality,
      scenario: parsed.data.scenario ?? null,
      greetingMessage: parsed.data.greetingMessage,
      exampleDialogues: parsed.data.exampleDialogues ?? null,
      backstory: parsed.data.backstory ?? null,
      tags: parsed.data.tags ?? [],
      relationshipStatus: parsed.data.relationshipStatus ?? null,
      category: parsed.data.category,
      avatarUrl: parsed.data.avatarUrl ?? null,
      coverImageUrl: parsed.data.coverImageUrl ?? null,
      isPublic: parsed.data.isPublic ?? true,
      likes: parsed.data.likes ?? null,
      dislikes: parsed.data.dislikes ?? null,
      fears: parsed.data.fears ?? null,
      weaknesses: parsed.data.weaknesses ?? null,
      speechStyle: parsed.data.speechStyle ?? null,
      characterRules: parsed.data.characterRules ?? null,
      lorebook: parsed.data.lorebook ?? null,
    })
    .returning();

  res.status(201).json(character);
});

router.get("/characters/featured", async (_req, res): Promise<void> => {
  const characters = await db
    .select()
    .from(charactersTable)
    .where(eq(charactersTable.isPublic, true))
    .orderBy(sql`${charactersTable.interactionCount} DESC`)
    .limit(12);

  res.json(characters);
});

router.get("/characters/categories", async (_req, res): Promise<void> => {
  const result = await db
    .select({
      category: charactersTable.category,
      count: sql<number>`count(*)::int`,
    })
    .from(charactersTable)
    .groupBy(charactersTable.category)
    .orderBy(sql`count(*) DESC`);

  const categories = result.map((r, i) => ({
    id: i + 1,
    name: r.category,
    slug: r.category.toLowerCase().replace(/\s+/g, "-"),
    description: null,
    characterCount: r.count,
  }));

  res.json(categories);
});

router.get("/characters/stats", async (_req, res): Promise<void> => {
  const [charStats] = await db
    .select({
      total: sql<number>`count(*)::int`,
      publicCount: sql<number>`count(*) filter (where ${charactersTable.isPublic})::int`,
      favoriteCount: sql<number>`count(*) filter (where ${charactersTable.isFavorite})::int`,
      categoryCount: sql<number>`count(distinct ${charactersTable.category})::int`,
    })
    .from(charactersTable);

  const [convStats] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(conversationsTable);

  const [msgStats] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(messagesTable);

  res.json({
    totalCharacters: charStats?.total ?? 0,
    publicCharacters: charStats?.publicCount ?? 0,
    favoriteCharacters: charStats?.favoriteCount ?? 0,
    totalConversations: convStats?.total ?? 0,
    totalMessages: msgStats?.total ?? 0,
    categories: charStats?.categoryCount ?? 0,
  });
});

router.get("/characters/:id", async (req, res): Promise<void> => {
  const params = GetCharacterParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [character] = await db
    .select()
    .from(charactersTable)
    .where(eq(charactersTable.id, params.data.id));

  if (!character) {
    res.status(404).json({ error: "Character not found" });
    return;
  }

  res.json(character);
});

router.patch("/characters/:id", async (req, res): Promise<void> => {
  const params = UpdateCharacterParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateCharacterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  const d = parsed.data;
  if (d.name !== undefined) updateData.name = d.name;
  if (d.description !== undefined) updateData.description = d.description;
  if (d.personality !== undefined) updateData.personality = d.personality;
  if (d.scenario !== undefined) updateData.scenario = d.scenario;
  if (d.greetingMessage !== undefined) updateData.greetingMessage = d.greetingMessage;
  if (d.exampleDialogues !== undefined) updateData.exampleDialogues = d.exampleDialogues;
  if (d.backstory !== undefined) updateData.backstory = d.backstory;
  if (d.tags !== undefined) updateData.tags = d.tags;
  if (d.relationshipStatus !== undefined) updateData.relationshipStatus = d.relationshipStatus;
  if (d.category !== undefined) updateData.category = d.category;
  if (d.avatarUrl !== undefined) updateData.avatarUrl = d.avatarUrl;
  if (d.coverImageUrl !== undefined) updateData.coverImageUrl = d.coverImageUrl;
  if (d.isPublic !== undefined) updateData.isPublic = d.isPublic;
  if (d.likes !== undefined) updateData.likes = d.likes;
  if (d.dislikes !== undefined) updateData.dislikes = d.dislikes;
  if (d.fears !== undefined) updateData.fears = d.fears;
  if (d.weaknesses !== undefined) updateData.weaknesses = d.weaknesses;
  if (d.speechStyle !== undefined) updateData.speechStyle = d.speechStyle;
  if (d.characterRules !== undefined) updateData.characterRules = d.characterRules;
  if (d.lorebook !== undefined) updateData.lorebook = d.lorebook;

  const [character] = await db
    .update(charactersTable)
    .set(updateData)
    .where(eq(charactersTable.id, params.data.id))
    .returning();

  if (!character) {
    res.status(404).json({ error: "Character not found" });
    return;
  }

  res.json(character);
});

router.delete("/characters/:id", async (req, res): Promise<void> => {
  const params = DeleteCharacterParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(charactersTable)
    .where(eq(charactersTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Character not found" });
    return;
  }

  res.sendStatus(204);
});

router.post("/characters/:id/favorite", async (req, res): Promise<void> => {
  const params = ToggleFavoriteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(charactersTable)
    .where(eq(charactersTable.id, params.data.id));

  if (!existing) {
    res.status(404).json({ error: "Character not found" });
    return;
  }

  const [character] = await db
    .update(charactersTable)
    .set({ isFavorite: !existing.isFavorite })
    .where(eq(charactersTable.id, params.data.id))
    .returning();

  res.json(character);
});

router.post("/characters/:id/avatar", async (req, res): Promise<void> => {
  const params = UploadAvatarParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UploadAvatarBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [character] = await db
    .update(charactersTable)
    .set({ avatarUrl: parsed.data.avatarUrl })
    .where(eq(charactersTable.id, params.data.id))
    .returning();

  if (!character) {
    res.status(404).json({ error: "Character not found" });
    return;
  }

  res.json(character);
});

router.post("/characters/:id/fork", async (req, res): Promise<void> => {
  const params = ForkCharacterParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [original] = await db
    .select()
    .from(charactersTable)
    .where(eq(charactersTable.id, params.data.id));

  if (!original) {
    res.status(404).json({ error: "Character not found" });
    return;
  }

  const [forked] = await db
    .insert(charactersTable)
    .values({
      name: `${original.name} (Remix)`,
      description: original.description,
      personality: original.personality,
      scenario: original.scenario,
      greetingMessage: original.greetingMessage,
      exampleDialogues: original.exampleDialogues,
      backstory: original.backstory,
      tags: original.tags,
      relationshipStatus: original.relationshipStatus,
      category: original.category,
      avatarUrl: original.avatarUrl,
      coverImageUrl: original.coverImageUrl,
      isPublic: false,
      likes: original.likes,
      dislikes: original.dislikes,
      fears: original.fears,
      weaknesses: original.weaknesses,
      speechStyle: original.speechStyle,
      characterRules: original.characterRules,
      lorebook: original.lorebook,
    })
    .returning();

  res.status(201).json(forked);
});

export default router;
