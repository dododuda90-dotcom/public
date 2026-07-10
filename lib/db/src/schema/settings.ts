import { pgTable, serial, numeric, text, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const settingsTable = pgTable("settings", {
  id: serial("id").primaryKey(),
  dayRate: numeric("day_rate", { precision: 10, scale: 2 }).notNull().default("0"),
  currency: text("currency").notNull().default("EUR"),
  rotationOnDays: integer("rotation_on_days"),
  rotationOffDays: integer("rotation_off_days"),
  rotationStartDate: text("rotation_start_date"),
});

export const insertSettingsSchema = createInsertSchema(settingsTable).omit({ id: true });
export type InsertSettings = z.infer<typeof insertSettingsSchema>;
export type Settings = typeof settingsTable.$inferSelect;
