import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, charactersTable, conversationsTable, messagesTable } from "@workspace/db";
import {
  ListConversationsQueryParams,
  CreateConversationBody,
  GetConversationParams,
  DeleteConversationParams,
  ResetConversationParams,
  UpdateChatModeParams,
  UpdateChatModeBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

const characterFields = {
  id: charactersTable.id,
  name: charactersTable.name,
  description: charactersTable.description,
  personality: charactersTable.personality,
  scenario: charactersTable.scenario,
  greetingMessage: charactersTable.greetingMessage,
  exampleDialogues: charactersTable.exampleDialogues,
  backstory: charactersTable.backstory,
  tags: charactersTable.tags,
  relationshipStatus: charactersTable.relationshipStatus,
  category: charactersTable.category,
  avatarUrl: charactersTable.avatarUrl,
  coverImageUrl: charactersTable.coverImageUrl,
  isPublic: charactersTable.isPublic,
  isFavorite: charactersTable.isFavorite,
  interactionCount: charactersTable.interactionCount,
  likes: charactersTable.likes,
  dislikes: charactersTable.dislikes,
  fears: charactersTable.fears,
  weaknesses: charactersTable.weaknesses,
  speechStyle: charactersTable.speechStyle,
  characterRules: charactersTable.characterRules,
  lorebook: charactersTable.lorebook,
  createdAt: charactersTable.createdAt,
  updatedAt: charactersTable.updatedAt,
};

router.get("/conversations", async (req, res): Promise<void> => {
  const query = ListConversationsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const rows = await db
    .select({
      id: conversationsTable.id,
      characterId: conversationsTable.characterId,
      title: conversationsTable.title,
      mood: conversationsTable.mood,
      chatMode: conversationsTable.chatMode,
      createdAt: conversationsTable.createdAt,
      updatedAt: conversationsTable.updatedAt,
      character: characterFields,
      messageCount: sql<number>`(select count(*) from ${messagesTable} where ${messagesTable.conversationId} = ${conversationsTable.id})::int`,
    })
    .from(conversationsTable)
    .innerJoin(charactersTable, eq(conversationsTable.characterId, charactersTable.id))
    .where(
      query.data.characterId
        ? eq(conversationsTable.characterId, query.data.characterId)
        : undefined,
    )
    .orderBy(sql`${conversationsTable.updatedAt} DESC`);

  res.json(rows);
});

router.post("/conversations", async (req, res): Promise<void> => {
  const parsed = CreateConversationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [character] = await db
    .select()
    .from(charactersTable)
    .where(eq(charactersTable.id, parsed.data.characterId));

  if (!character) {
    res.status(404).json({ error: "Character not found" });
    return;
  }

  const title = parsed.data.title ?? `Chat with ${character.name}`;
  const chatMode = parsed.data.chatMode ?? "roleplay";

  const [conv] = await db
    .insert(conversationsTable)
    .values({ characterId: parsed.data.characterId, title, chatMode })
    .returning();

  await db
    .insert(messagesTable)
    .values({
      conversationId: conv.id,
      role: "assistant",
      content: character.greetingMessage,
    });

  const row = {
    ...conv,
    character,
    messageCount: 1,
  };

  res.status(201).json(row);
});

router.get("/conversations/:id", async (req, res): Promise<void> => {
  const params = GetConversationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .select({
      id: conversationsTable.id,
      characterId: conversationsTable.characterId,
      title: conversationsTable.title,
      mood: conversationsTable.mood,
      chatMode: conversationsTable.chatMode,
      createdAt: conversationsTable.createdAt,
      updatedAt: conversationsTable.updatedAt,
      character: characterFields,
      messageCount: sql<number>`(select count(*) from ${messagesTable} where ${messagesTable.conversationId} = ${conversationsTable.id})::int`,
    })
    .from(conversationsTable)
    .innerJoin(charactersTable, eq(conversationsTable.characterId, charactersTable.id))
    .where(eq(conversationsTable.id, params.data.id));

  if (!row) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const msgs = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, params.data.id))
    .orderBy(messagesTable.createdAt);

  res.json({ ...row, messages: msgs });
});

router.delete("/conversations/:id", async (req, res): Promise<void> => {
  const params = DeleteConversationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(conversationsTable)
    .where(eq(conversationsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  res.sendStatus(204);
});

router.post("/conversations/:id/reset", async (req, res): Promise<void> => {
  const params = ResetConversationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .select({
      id: conversationsTable.id,
      characterId: conversationsTable.characterId,
      title: conversationsTable.title,
      mood: conversationsTable.mood,
      chatMode: conversationsTable.chatMode,
      createdAt: conversationsTable.createdAt,
      updatedAt: conversationsTable.updatedAt,
      character: characterFields,
      messageCount: sql<number>`(select count(*) from ${messagesTable} where ${messagesTable.conversationId} = ${conversationsTable.id})::int`,
    })
    .from(conversationsTable)
    .innerJoin(charactersTable, eq(conversationsTable.characterId, charactersTable.id))
    .where(eq(conversationsTable.id, params.data.id));

  if (!row) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  // Delete all messages
  await db
    .delete(messagesTable)
    .where(eq(messagesTable.conversationId, params.data.id));

  // Re-insert greeting message
  await db
    .insert(messagesTable)
    .values({
      conversationId: params.data.id,
      role: "assistant",
      content: row.character.greetingMessage,
    });

  await db
    .update(conversationsTable)
    .set({ updatedAt: new Date() })
    .where(eq(conversationsTable.id, params.data.id));

  const msgs = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, params.data.id))
    .orderBy(messagesTable.createdAt);

  res.json({ ...row, messageCount: 1, messages: msgs });
});

router.patch("/conversations/:id/mode", async (req, res): Promise<void> => {
  const params = UpdateChatModeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateChatModeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(conversationsTable)
    .where(eq(conversationsTable.id, params.data.id));

  if (!existing) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  await db
    .update(conversationsTable)
    .set({ chatMode: parsed.data.chatMode })
    .where(eq(conversationsTable.id, params.data.id));

  const [row] = await db
    .select({
      id: conversationsTable.id,
      characterId: conversationsTable.characterId,
      title: conversationsTable.title,
      mood: conversationsTable.mood,
      chatMode: conversationsTable.chatMode,
      createdAt: conversationsTable.createdAt,
      updatedAt: conversationsTable.updatedAt,
      character: characterFields,
      messageCount: sql<number>`(select count(*) from ${messagesTable} where ${messagesTable.conversationId} = ${conversationsTable.id})::int`,
    })
    .from(conversationsTable)
    .innerJoin(charactersTable, eq(conversationsTable.characterId, charactersTable.id))
    .where(eq(conversationsTable.id, params.data.id));

  res.json(row);
});

export default router;
