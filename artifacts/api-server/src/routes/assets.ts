import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, assetsTable, eventsTable, settingsTable } from "@workspace/db";
import {
  CreateAssetBody,
  CreateAssetResponse,
  DeleteAssetParams,
  RefreshAssetParams,
  ListAssetsResponse,
  RefreshAssetResponse,
  DeleteAssetResponse,
} from "@workspace/api-zod";
import { fetchRobloxGameInfo } from "../lib/roblox";
import { sendDiscordWebhook, buildStatusChangePayload } from "../lib/discord";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.get("/assets", async (req, res): Promise<void> => {
  const assets = await db
    .select()
    .from(assetsTable)
    .orderBy(assetsTable.createdAt);
  res.json(
    ListAssetsResponse.parse(
      assets.map((a) => ({
        ...a,
        updatedAt: a.updatedAt.toISOString(),
      })),
    ),
  );
});

router.post("/assets", async (req, res): Promise<void> => {
  const parsed = CreateAssetBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { robloxUrl, discordInvite } = parsed.data;

  req.log.info({ robloxUrl }, "Fetching Roblox game info for new asset");
  const { info, placeId, universeId } = await fetchRobloxGameInfo(robloxUrl);

  if (!info) {
    req.log.warn({ robloxUrl }, "Could not fetch Roblox game info");
  }

  const [asset] = await db
    .insert(assetsTable)
    .values({
      robloxUrl,
      placeId,
      universeId,
      name: info?.name ?? "Unknown Game",
      creator: info?.creator ?? "Unknown",
      status: info == null ? "unknown" : (info.playing > 0 ? "online" : "offline"),
      playing: info?.playing ?? 0,
      visits: info?.visits ?? 0,
      favorites: info?.favorites ?? 0,
      maxPlayers: info?.maxPlayers ?? 0,
      discordInvite: discordInvite ?? null,
    })
    .returning();

  // Log the event
  await db.insert(eventsTable).values({
    assetId: asset.id,
    assetName: asset.name,
    eventType: "asset_added",
    message: `Started monitoring "${asset.name}"`,
  });

  req.log.info({ assetId: asset.id, name: asset.name }, "Asset added");

  res.status(201).json(
    CreateAssetResponse.parse({
      ...asset,
      updatedAt: asset.updatedAt.toISOString(),
    }),
  );
});

router.delete("/assets/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteAssetParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [asset] = await db
    .delete(assetsTable)
    .where(eq(assetsTable.id, params.data.id))
    .returning();

  if (!asset) {
    res.status(404).json({ error: "Asset not found" });
    return;
  }

  await db.insert(eventsTable).values({
    assetId: asset.id,
    assetName: asset.name,
    eventType: "asset_removed",
    message: `Stopped monitoring "${asset.name}"`,
  });

  req.log.info({ assetId: asset.id, name: asset.name }, "Asset removed");
  res.json(DeleteAssetResponse.parse({ ok: true }));
});

router.post("/assets/:id/refresh", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = RefreshAssetParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(assetsTable)
    .where(eq(assetsTable.id, params.data.id));

  if (!existing) {
    res.status(404).json({ error: "Asset not found" });
    return;
  }

  req.log.info({ assetId: existing.id }, "Refreshing asset");
  const { info, placeId, universeId } = await fetchRobloxGameInfo(
    existing.robloxUrl,
    existing.placeId,
    existing.universeId,
  );

  if (!info) {
    res.status(200).json(
      RefreshAssetResponse.parse({
        ...existing,
        updatedAt: existing.updatedAt.toISOString(),
      }),
    );
    return;
  }

  const newStatus = info.playing > 0 ? "online" : ("offline" as const);
  const statusChanged = existing.status !== newStatus && existing.status !== "unknown";

  const [updated] = await db
    .update(assetsTable)
    .set({
      placeId: placeId ?? existing.placeId,
      universeId: universeId ?? existing.universeId,
      name: info.name,
      creator: info.creator,
      status: newStatus,
      playing: info.playing,
      visits: info.visits,
      favorites: info.favorites,
      maxPlayers: info.maxPlayers,
      updatedAt: new Date(),
    })
    .where(eq(assetsTable.id, existing.id))
    .returning();

  if (statusChanged) {
    const eventType = newStatus === "online" ? "status_online" : "status_offline";
    await db.insert(eventsTable).values({
      assetId: updated.id,
      assetName: updated.name,
      eventType,
      message: `"${updated.name}" is now ${newStatus.toUpperCase()}`,
    });

    // Send Discord notification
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
          message: `Discord notified: "${updated.name}" is ${newStatus.toUpperCase()}`,
        });
      }
    }
  }

  res.json(
    RefreshAssetResponse.parse({
      ...updated,
      updatedAt: updated.updatedAt.toISOString(),
    }),
  );
});

export default router;
