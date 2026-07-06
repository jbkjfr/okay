import { pgTable, serial, text, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const assetStatusEnum = pgEnum("asset_status", ["online", "offline", "unknown"]);

export const assetsTable = pgTable("assets", {
  id: serial("id").primaryKey(),
  robloxUrl: text("roblox_url").notNull(),
  placeId: text("place_id"),
  universeId: text("universe_id"),
  name: text("name").notNull().default("Unknown Game"),
  creator: text("creator").notNull().default("Unknown"),
  status: assetStatusEnum("status").notNull().default("unknown"),
  playing: integer("playing").notNull().default(0),
  visits: integer("visits").notNull().default(0),
  favorites: integer("favorites").notNull().default(0),
  maxPlayers: integer("max_players").notNull().default(0),
  discordInvite: text("discord_invite"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertAssetSchema = createInsertSchema(assetsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAsset = z.infer<typeof insertAssetSchema>;
export type Asset = typeof assetsTable.$inferSelect;
