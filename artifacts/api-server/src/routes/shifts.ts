import { Router } from "express";
import { db, shiftsTable, travelDaysTable, settingsTable } from "@workspace/db";
import {
  CreateShiftBody,
  UpdateShiftBody,
  UpdateShiftParams,
  DeleteShiftParams,
  GetShiftParams,
  ListShiftsQueryParams,
} from "@workspace/api-zod";
import { eq, and, sql } from "drizzle-orm";

const router = Router();

function calcDays(startDate: string, endDate: string): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(diff + 1, 1);
}

async function shiftWithEarnings(shiftId: number) {
  const [shift] = await db.select().from(shiftsTable).where(eq(shiftsTable.id, shiftId));
  if (!shift) return null;

  const travelRows = await db
    .select()
    .from(travelDaysTable)
    .where(eq(travelDaysTable.shiftId, shiftId));

  const totalDays = calcDays(shift.startDate, shift.endDate);
  const travelDays = travelRows.length;
  const workDays = Math.max(totalDays - travelDays, 0);
  const dayRate = parseFloat(shift.dayRate);
  const earnings = workDays * dayRate + travelDays * dayRate * 0.5;

  return {
    id: shift.id,
    vesselName: shift.vesselName,
    startDate: shift.startDate,
    endDate: shift.endDate,
    status: shift.status,
    notes: shift.notes,
    totalDays,
    workDays,
    travelDays,
    dayRate,
    earnings: Math.round(earnings * 100) / 100,
    currency: shift.currency,
    createdAt: shift.createdAt.toISOString(),
  };
}

// GET /shifts
router.get("/shifts/earnings-summary", async (req, res) => {
  try {
    const shifts = await db.select().from(shiftsTable);
    const result: Record<string, { year: number; month: number; earnings: number; days: number; currency: string }> = {};

    for (const shift of shifts) {
      const travelRows = await db.select().from(travelDaysTable).where(eq(travelDaysTable.shiftId, shift.id));
      const totalDays = calcDays(shift.startDate, shift.endDate);
      const travelDays = travelRows.length;
      const workDays = Math.max(totalDays - travelDays, 0);
      const dayRate = parseFloat(shift.dayRate);
      const earnings = workDays * dayRate + travelDays * dayRate * 0.5;

      const start = new Date(shift.startDate);
      const key = `${start.getFullYear()}-${start.getMonth() + 1}`;
      if (!result[key]) {
        result[key] = { year: start.getFullYear(), month: start.getMonth() + 1, earnings: 0, days: 0, currency: shift.currency };
      }
      result[key].earnings += earnings;
      result[key].days += totalDays;
    }

    res.json(
      Object.values(result)
        .map((r) => ({ ...r, earnings: Math.round(r.earnings * 100) / 100 }))
        .sort((a, b) => a.year - b.year || a.month - b.month)
    );
  } catch (err) {
    req.log.error({ err }, "Failed to get earnings summary");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/shifts", async (req, res) => {
  const parsed = ListShiftsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }

  try {
    const { status } = parsed.data;
    let rows;
    if (status && status !== "all") {
      rows = await db.select().from(shiftsTable).where(eq(shiftsTable.status, status));
    } else {
      rows = await db.select().from(shiftsTable);
    }

    const results = await Promise.all(rows.map((r) => shiftWithEarnings(r.id)));
    res.json(results.filter(Boolean));
  } catch (err) {
    req.log.error({ err }, "Failed to list shifts");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /shifts
router.post("/shifts", async (req, res) => {
  const parsed = CreateShiftBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  try {
    // Get current day rate from settings if not overridden
    let dayRate = parsed.data.dayRate;
    if (dayRate == null) {
      const settingsRows = await db.select().from(settingsTable).limit(1);
      dayRate = settingsRows.length > 0 ? parseFloat(settingsRows[0].dayRate) : 0;
    }

    const currencyRows = await db.select().from(settingsTable).limit(1);
    const currency = currencyRows.length > 0 ? currencyRows[0].currency : "EUR";

    const [inserted] = await db
      .insert(shiftsTable)
      .values({
        vesselName: parsed.data.vesselName,
        startDate: parsed.data.startDate,
        endDate: parsed.data.endDate,
        status: parsed.data.status ?? "planned",
        notes: parsed.data.notes,
        dayRate: String(dayRate),
        currency,
      })
      .returning();

    const result = await shiftWithEarnings(inserted.id);
    res.status(201).json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to create shift");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /shifts/:id
router.get("/shifts/:id", async (req, res) => {
  const parsed = GetShiftParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  try {
    const result = await shiftWithEarnings(parsed.data.id);
    if (!result) {
      res.status(404).json({ error: "Shift not found" });
      return;
    }
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to get shift");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /shifts/:id
router.patch("/shifts/:id", async (req, res) => {
  const paramsParsed = UpdateShiftParams.safeParse({ id: Number(req.params.id) });
  const bodyParsed = UpdateShiftBody.safeParse(req.body);

  if (!paramsParsed.success || !bodyParsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  try {
    const updates: Record<string, unknown> = {};
    const body = bodyParsed.data;
    if (body.vesselName !== undefined) updates.vesselName = body.vesselName;
    if (body.startDate !== undefined) updates.startDate = body.startDate;
    if (body.endDate !== undefined) updates.endDate = body.endDate;
    if (body.status !== undefined) updates.status = body.status;
    if (body.notes !== undefined) updates.notes = body.notes;
    if (body.dayRate !== undefined && body.dayRate !== null) updates.dayRate = String(body.dayRate);
    if (body.currency !== undefined && body.currency !== null) updates.currency = body.currency;

    await db.update(shiftsTable).set(updates).where(eq(shiftsTable.id, paramsParsed.data.id));

    const result = await shiftWithEarnings(paramsParsed.data.id);
    if (!result) {
      res.status(404).json({ error: "Shift not found" });
      return;
    }
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to update shift");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /shifts/:id
router.delete("/shifts/:id", async (req, res) => {
  const parsed = DeleteShiftParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  try {
    await db.delete(shiftsTable).where(eq(shiftsTable.id, parsed.data.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete shift");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
