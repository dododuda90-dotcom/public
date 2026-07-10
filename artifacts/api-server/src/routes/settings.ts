import { Router } from "express";
import { db, settingsTable } from "@workspace/db";
import { UpdateSettingsBody } from "@workspace/api-zod";
import { eq } from "drizzle-orm";

const router = Router();

async function getOrCreateSettings() {
  const rows = await db.select().from(settingsTable).limit(1);
  if (rows.length > 0) return rows[0];
  const [created] = await db
    .insert(settingsTable)
    .values({ dayRate: "300", currency: "EUR" })
    .returning();
  return created;
}

function formatSettings(s: typeof settingsTable.$inferSelect) {
  return {
    id: s.id,
    dayRate: parseFloat(s.dayRate),
    currency: s.currency,
    rotationOnDays: s.rotationOnDays ?? null,
    rotationOffDays: s.rotationOffDays ?? null,
    rotationStartDate: s.rotationStartDate ?? null,
  };
}

// GET /settings
router.get("/settings", async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    res.json(formatSettings(settings));
  } catch (err) {
    req.log.error({ err }, "Failed to get settings");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /settings
router.put("/settings", async (req, res) => {
  const parsed = UpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  try {
    const existing = await getOrCreateSettings();
    const updates: Record<string, unknown> = {};
    if (parsed.data.dayRate !== undefined) updates.dayRate = String(parsed.data.dayRate);
    if (parsed.data.currency !== undefined) updates.currency = parsed.data.currency;
    if ("rotationOnDays" in parsed.data) updates.rotationOnDays = parsed.data.rotationOnDays ?? null;
    if ("rotationOffDays" in parsed.data) updates.rotationOffDays = parsed.data.rotationOffDays ?? null;
    if ("rotationStartDate" in parsed.data) updates.rotationStartDate = parsed.data.rotationStartDate ?? null;

    const [updated] = await db
      .update(settingsTable)
      .set(updates)
      .where(eq(settingsTable.id, existing.id))
      .returning();

    res.json(formatSettings(updated));
  } catch (err) {
    req.log.error({ err }, "Failed to update settings");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
