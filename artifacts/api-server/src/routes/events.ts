import { Router, type IRouter } from "express";
import { desc } from "drizzle-orm";
import { db, eventsTable } from "@workspace/db";
import { ListEventsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/events", async (_req, res): Promise<void> => {
  const events = await db
    .select()
    .from(eventsTable)
    .orderBy(desc(eventsTable.createdAt))
    .limit(200);

  res.json(
    ListEventsResponse.parse(
      events.map((e) => ({
        ...e,
        createdAt: e.createdAt.toISOString(),
      })),
    ),
  );
});

export default router;
