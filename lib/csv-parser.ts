import type { RegionData, TrainerRecord, MonthMetrics, MonthKey } from "./types"

// Minimal robust CSV parser (handles quoted fields and commas inside quotes)
function parseCSV(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    const next = text[i + 1]

    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"'
        i++
      } else if (char === '"') {
        inQuotes = false
      } else {
        field += char
      }
    } else {
      if (char === '"') {
        inQuotes = true
      } else if (char === ",") {
        row.push(field)
        field = ""
      } else if (char === "\r") {
        // ignore
      } else if (char === "\n") {
        row.push(field)
        rows.push(row)
        row = []
        field = ""
      } else {
        field += char
      }
    }
  }
  // last field/row
  if (field.length > 0 || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows
}

function toNum(raw: string | undefined): number | null {
  if (raw === undefined) return null
  const v = raw.trim()
  if (v === "" || v === "#N/A" || v === "N/A") return null
  const n = Number(v.replace("%", ""))
  return Number.isFinite(n) ? n : null
}

const HEADER_MAP: Record<string, keyof Omit<MonthMetrics, "month">> = {
  "Monthly Group Count": "groupCount",
  "Monthly Student Count": "studentCount",
  "Total Churn Count": "totalChurn",
  "Churn Rate (%)": "churnRate",
  "Completed Substitutions (Monthly)": "substitutions",
}

/**
 * Parses a Quality "Resumen" CSV (ES or MX). The layout:
 * - Row 0: month labels positioned at the start of each month block
 * - Row 1: column headers (block width varies between ES/MX)
 * - Row 2+: one row per trainer
 * Trailing columns include "Trend" (balance de permanencia) and "Screen students".
 */
export function parseRegionCSV(text: string, region: "ES" | "MX"): RegionData {
  const rows = parseCSV(text)
  if (rows.length < 3) return { region, months: [], trainers: [] }

  const monthRow = rows[0]
  const headerRow = rows[1]

  // Identify identity columns
  const trainerCol = headerRow.findIndex((h) => h.trim() === "Trainer")
  let mentorCol = headerRow.findIndex((h) => h.trim() === "Mentor")
  if (mentorCol === -1) mentorCol = trainerCol - 1

  const trendCol = headerRow.findIndex((h) => h.trim() === "Trend")
  const screenCol = headerRow.findIndex((h) => h.trim() === "Screen students")

  // Determine month block start columns: a non-empty cell in monthRow at/after trainerCol
  // and before the trend column.
  const blockBound = trendCol === -1 ? headerRow.length : trendCol
  const blockStarts: { col: number; label: string }[] = []
  for (let c = trainerCol + 1; c < blockBound; c++) {
    const label = (monthRow[c] ?? "").trim()
    if (label !== "") {
      blockStarts.push({ col: c, label })
    }
  }

  const months: MonthKey[] = blockStarts.map((b) => b.label)

  const trainers: TrainerRecord[] = []
  for (let r = 2; r < rows.length; r++) {
    const cells = rows[r]
    const trainerName = (cells[trainerCol] ?? "").trim()
    if (trainerName === "") continue

    const mentor = (cells[mentorCol] ?? "").trim()

    const monthMetrics: MonthMetrics[] = blockStarts.map((block, idx) => {
      const start = block.col
      const end = idx + 1 < blockStarts.length ? blockStarts[idx + 1].col : blockBound
      const metrics: MonthMetrics = {
        month: block.label,
        groupCount: null,
        studentCount: null,
        totalChurn: null,
        churnRate: null,
        substitutions: null,
      }
      for (let c = start; c < end; c++) {
        const key = HEADER_MAP[(headerRow[c] ?? "").trim()]
        if (key) {
          metrics[key] = toNum(cells[c])
        }
      }
      return metrics
    })

    trainers.push({
      mentor,
      trainer: trainerName,
      months: monthMetrics,
      trend: trendCol !== -1 ? toNum(cells[trendCol]) : null,
      screenStudents: screenCol !== -1 ? toNum(cells[screenCol]) : null,
    })
  }

  return { region, months, trainers }
}

// Returns the last month that has any non-null data for a trainer record.
export function lastReportedMonthIndex(record: TrainerRecord): number {
  for (let i = record.months.length - 1; i >= 0; i--) {
    const m = record.months[i]
    if (m.groupCount !== null || m.studentCount !== null) return i
  }
  return record.months.length - 1
}
