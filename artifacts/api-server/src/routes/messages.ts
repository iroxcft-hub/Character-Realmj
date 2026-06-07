import { Router, type IRouter } from "express";
import { eq, asc, desc } from "drizzle-orm";
import { db, charactersTable, conversationsTable, messagesTable, memoriesTable } from "@workspace/db";
import {
  ListMessagesParams,
  SendMessageParams,
  SendMessageBody,
  RegenerateMessageParams,
} from "@workspace/api-zod";
import { streamCharacterResponse, extractMemories, type ChatMessage } from "../lib/gemini";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.get("/conversations/:id/messages", async (req, res): Promise<void> => {
  const params = ListMessagesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const msgs = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, params.data.id))
    .orderBy(asc(messagesTable.createdAt));

  res.json(msgs);
});

router.post("/conversations/:id/messages", async (req, res): Promise<void> => {
  const params = SendMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = SendMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [conv] = await db
    .select()
    .from(conversationsTable)
    .where(eq(conversationsTable.id, params.data.id));

  if (!conv) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const [character] = await db
    .select()
    .from(charactersTable)
    .where(eq(charactersTable.id, conv.characterId));

  if (!character) {
    res.status(404).json({ error: "Character not found" });
    return;
  }

  const [userMsg] = await db
    .insert(messagesTable)
    .values({
      conversationId: params.data.id,
      role: "user",
      content: parsed.data.content,
    })
    .returning();

  await db
    .update(charactersTable)
    .set({ interactionCount: character.interactionCount + 1 })
    .where(eq(charactersTable.id, character.id));

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  res.write(`data: ${JSON.stringify({ userMessageId: userMsg.id })}\n\n`);

  const allMessages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, params.data.id))
    .orderBy(asc(messagesTable.createdAt));

  const chatMessages: ChatMessage[] = allMessages.map((m) => ({
    role: m.role as "user" | "assistant",
    content: m.content,
  }));

  const memories = await db
    .select()
    .from(memoriesTable)
    .where(eq(memoriesTable.conversationId, params.data.id))
    .orderBy(desc(memoriesTable.importance));

  try {
    const fullResponse = await streamCharacterResponse(
      character,
      chatMessages,
      memories,
      (chunk) => {
        res.write(`data: ${JSON.stringify({ content: chunk })}\n\n`);
      },
    );

    const [assistantMsg] = await db
      .insert(messagesTable)
      .values({
        conversationId: params.data.id,
        role: "assistant",
        content: fullResponse,
      })
      .returning();

    await db
      .update(conversationsTable)
      .set({ updatedAt: new Date() })
      .where(eq(conversationsTable.id, params.data.id));

    res.write(`data: ${JSON.stringify({ done: true, assistantMessageId: assistantMsg.id })}\n\n`);

    if (allMessages.length > 0 && allMessages.length % 10 === 0) {
      const newMemories = await extractMemories(character.name, chatMessages);
      if (newMemories.length > 0) {
        await db.insert(memoriesTable).values(
          newMemories.map((m) => ({
            conversationId: params.data.id,
            content: m.content,
            importance: m.importance,
          })),
        );
      }
    }
  } catch (err) {
    logger.error({ err }, "Error streaming character response");
    res.write(`data: ${JSON.stringify({ error: "Failed to generate response" })}\n\n`);
  } finally {
    res.end();
  }
});

router.post("/conversations/:id/messages/:msgId/regenerate", async (req, res): Promise<void> => {
  const params = RegenerateMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [conv] = await db
    .select()
    .from(conversationsTable)
    .where(eq(conversationsTable.id, params.data.id));

  if (!conv) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const [character] = await db
    .select()
    .from(charactersTable)
    .where(eq(charactersTable.id, conv.characterId));

  if (!character) {
    res.status(404).json({ error: "Character not found" });
    return;
  }

  await db
    .delete(messagesTable)
    .where(eq(messagesTable.id, params.data.msgId));

  const allMessages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, params.data.id))
    .orderBy(asc(messagesTable.createdAt));

  const chatMessages: ChatMessage[] = allMessages.map((m) => ({
    role: m.role as "user" | "assistant",
    content: m.content,
  }));

  const memories = await db
    .select()
    .from(memoriesTable)
    .where(eq(memoriesTable.conversationId, params.data.id))
    .orderBy(desc(memoriesTable.importance));

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  try {
    const fullResponse = await streamCharacterResponse(
      character,
      chatMessages,
      memories,
      (chunk) => {
        res.write(`data: ${JSON.stringify({ content: chunk })}\n\n`);
      },
    );

    const [assistantMsg] = await db
      .insert(messagesTable)
      .values({
        conversationId: params.data.id,
        role: "assistant",
        content: fullResponse,
      })
      .returning();

    res.write(`data: ${JSON.stringify({ done: true, assistantMessageId: assistantMsg.id })}\n\n`);
  } catch (err) {
    logger.error({ err }, "Error regenerating response");
    res.write(`data: ${JSON.stringify({ error: "Failed to regenerate response" })}\n\n`);
  } finally {
    res.end();
  }
});

export default router;
