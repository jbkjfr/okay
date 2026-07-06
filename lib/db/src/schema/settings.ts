import { pgTable, serial, text } from "drizzle-orm/pg-core";

export const settingsTable = pgTable("settings", {
  id: serial("id").primaryKey(),
  webhookUrl: text("webhook_url"),
});

export type Settings = typeof settingsTable.$inferSelect;
