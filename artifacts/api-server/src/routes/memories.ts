import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, memoriesTable } from "@workspace/db";
import { ListMemoriesParams } from "@workspace/api-zod";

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
    .orderBy(desc(memoriesTable.importance), desc(memoriesTable.createdAt));

  res.json(memories);
});

export default router;
