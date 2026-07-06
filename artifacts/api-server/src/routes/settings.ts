import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, settingsTable, eventsTable, assetsTable } from "@workspace/db";
import {
  GetSettingsResponse,
  UpdateSettingsBody,
  UpdateSettingsResponse,
  TestWebhookResponse,
} from "@workspace/api-zod";
import {
  sendDiscordWebhook,
  buildTestPayload,
  buildStatusChangePayload,
} from "../lib/discord";

const router: IRouter = Router();

async function getOrCreateSettings() {
  const [existing] = await db.select().from(settingsTable);
  if (existing) return existing;
  const [created] = await db.insert(settingsTable).values({}).returning();
  return created;
}

router.get("/settings", async (_req, res): Promise<void> => {
  const settings = await getOrCreateSettings();
  res.json(GetSettingsResponse.parse({ webhookUrl: settings.webhookUrl ?? null }));
});

router.put("/settings", async (req, res): Promise<void> => {
  const parsed = UpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existing = await getOrCreateSettings();
  const [updated] = await db
    .update(settingsTable)
    .set({ webhookUrl: parsed.data.webhookUrl ?? null })
    .where(eq(settingsTable.id, existing.id))
    .returning();

  res.json(UpdateSettingsResponse.parse({ webhookUrl: updated.webhookUrl ?? null }));
});

router.post("/settings/test-webhook", async (req, res): Promise<void> => {
  const settings = await getOrCreateSettings();
  if (!settings.webhookUrl) {
    res.status(400).json({ error: "No webhook URL configured" });
    return;
  }

  const type = req.body?.type as string | undefined;

  let payload;
  if (type === "online" || type === "offline") {
    // Use the asset with the most players as the example
    const [asset] = await db
      .select()
      .from(assetsTable)
      .orderBy(desc(assetsTable.playing))
      .limit(1);

    if (!asset) {
      // Fallback to diagnostic if no assets exist
      payload = buildTestPayload();
    } else {
      payload = buildStatusChangePayload(
        asset.name,
        type === "online",
        asset.playing,
        asset.robloxUrl,
        asset.creator,
        asset.discordInvite ?? undefined,
      );
    }
  } else {
    payload = buildTestPayload();
  }

  const sent = await sendDiscordWebhook(settings.webhookUrl, payload);

  if (!sent) {
    res.status(400).json({ error: "Failed to send webhook — check the URL" });
    return;
  }

  await db.insert(eventsTable).values({
    eventType: "test_webhook",
    message: `Test webhook sent successfully (${type ?? "diagnostic"})`,
  });

  res.json(TestWebhookResponse.parse({ ok: true }));
});

export default router;
