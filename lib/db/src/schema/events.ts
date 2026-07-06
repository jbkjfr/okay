import { pgTable, serial, text, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const eventTypeEnum = pgEnum("event_type", [
  "status_online",
  "status_offline",
  "asset_added",
  "asset_removed",
  "webhook_sent",
  "test_webhook",
]);

export const eventsTable = pgTable("events", {
  id: serial("id").primaryKey(),
  assetId: integer("asset_id"),
  assetName: text("asset_name"),
  eventType: eventTypeEnum("event_type").notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertEventSchema = createInsertSchema(eventsTable).omit({
  id: true,
  createdAt: true,
});

export type InsertEvent = z.infer<typeof insertEventSchema>;
export type Event = typeof eventsTable.$inferSelect;
