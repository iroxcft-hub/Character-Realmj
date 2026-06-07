import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, memoriesTable } from "@workspace/db";
import {
  ListMemoriesParams,
  CreateMemoryParams,
  CreateMemoryBody,
  UpdateMemoryParams,
  UpdateMemoryBody,
  DeleteMemoryParams,
  PinMemoryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/conversations/:id/memories", async (req, res): Promise<void> => {
  const params = ListMemoriesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const memories = await db
    .select()
    .from(memoriesTable)
    .where(eq(memoriesTable.conversationId, params.data.id))
    .orderBy(desc(memoriesTable.isPinned), desc(memoriesTable.importance), desc(memoriesTable.createdAt));

  res.json(memories);
});

router.post("/conversations/:id/memories", async (req, res): Promise<void> => {
  const params = CreateMemoryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = CreateMemoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [memory] = await db
    .insert(memoriesTable)
    .values({
      conversationId: params.data.id,
      content: parsed.data.content,
      importance: parsed.data.importance ?? 5,
    })
    .returning();

  res.status(201).json(memory);
});

router.patch("/memories/:memoryId", async (req, res): Promise<void> => {
  const params = UpdateMemoryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateMemoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.content !== undefined) updateData.content = parsed.data.content;
  if (parsed.data.importance !== undefined) updateData.importance = parsed.data.importance;
  if (parsed.data.isPinned !== undefined) updateData.isPinned = parsed.data.isPinned;

  const [memory] = await db
    .update(memoriesTable)
    .set(updateData)
    .where(eq(memoriesTable.id, params.data.memoryId))
    .returning();

  if (!memory) {
    res.status(404).json({ error: "Memory not found" });
    return;
  }

  res.json(memory);
});

router.delete("/memories/:memoryId", async (req, res): Promise<void> => {
  const params = DeleteMemoryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(memoriesTable)
    .where(eq(memoriesTable.id, params.data.memoryId))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Memory not found" });
    return;
  }

  res.sendStatus(204);
});

router.post("/memories/:memoryId/pin", async (req, res): Promise<void> => {
  const params = PinMemoryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(memoriesTable)
    .where(eq(memoriesTable.id, params.data.memoryId));

  if (!existing) {
    res.status(404).json({ error: "Memory not found" });
    return;
  }

  const [memory] = await db
    .update(memoriesTable)
    .set({ isPinned: !existing.isPinned })
    .where(eq(memoriesTable.id, params.data.memoryId))
    .returning();

  res.json(memory);
});

export default router;
