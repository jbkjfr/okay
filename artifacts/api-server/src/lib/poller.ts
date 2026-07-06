import { eq } from "drizzle-orm";
import { db, assetsTable, eventsTable, settingsTable } from "@workspace/db";
import { fetchRobloxGameInfo } from "./roblox";
import { sendDiscordWebhook, buildStatusChangePayload } from "./discord";
import { logger } from "./logger";

const POLL_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

async function pollAsset(assetId: number): Promise<void> {
  const [asset] = await db
    .select()
    .from(assetsTable)
    .where(eq(assetsTable.id, assetId));

  if (!asset) return;

  const { info } = await fetchRobloxGameInfo(
    asset.robloxUrl,
    asset.placeId,
    asset.universeId,
  );

  if (!info) {
    logger.warn({ assetId }, "Poll: could not fetch Roblox info");
    return;
  }

  const newStatus = info.playing > 0 ? "online" : ("offline" as const);
  const statusChanged =
    asset.status !== "unknown" && asset.status !== newStatus;

  const [updated] = await db
    .update(assetsTable)
    .set({
      name: info.name,
      creator: info.creator,
      status: newStatus,
      playing: info.playing,
      visits: info.visits,
      favorites: info.favorites,
      maxPlayers: info.maxPlayers,
      updatedAt: new Date(),
    })
    .where(eq(assetsTable.id, assetId))
    .returning();

  if (!statusChanged) return;

  logger.info(
    { assetId, name: updated.name, newStatus },
    "Asset status changed",
  );

  const eventType =
    newStatus === "online" ? "status_online" : "status_offline";
  await db.insert(eventsTable).values({
    assetId: updated.id,
    assetName: updated.name,
    eventType,
    message: `"${updated.name}" is now ${newStatus.toUpperCase()}`,
  });

  // Discord notification
  const [settings] = await db.select().from(settingsTable);
  if (settings?.webhookUrl) {
    const payload = buildStatusChangePayload(
      updated.name,
      newStatus === "online",
      updated.playing,
      updated.robloxUrl,
      updated.creator,
      updated.discordInvite ?? undefined,
    );
    const sent = await sendDiscordWebhook(settings.webhookUrl, payload);
    if (sent) {
      await db.insert(eventsTable).values({
        assetId: updated.id,
        assetName: updated.name,
        eventType: "webhook_sent",
        message: `Discord @everyone notified: "${updated.name}" is ${newStatus.toUpperCase()}`,
      });
      logger.info({ assetId }, "Discord webhook sent");
    }
  }
}

async function pollAllAssets(): Promise<void> {
  const assets = await db.select().from(assetsTable);
  logger.info({ count: assets.length }, "Polling all assets");

  await Promise.allSettled(assets.map((a) => pollAsset(a.id)));
}

export function startPoller(): void {
  logger.info({ intervalMs: POLL_INTERVAL_MS }, "Starting asset poller");

  // Run immediately on start, then every 5 minutes
  void pollAllAssets();
  setInterval(() => void pollAllAssets(), POLL_INTERVAL_MS);
}
