export type MonthKey = string

export interface MonthMetrics {
  month: MonthKey
  groupCount: number | null
  studentCount: number | null
  totalChurn: number | null
  churnRate: number | null // percent
  substitutions: number | null
}

export interface TrainerRecord {
  mentor: string
  trainer: string
  months: MonthMetrics[]
  trend: number | null // "balance de permanencia"
  screenStudents: number | null // percent of students sharing screen
}

export interface RegionData {
  region: "ES" | "MX"
  months: MonthKey[] // ordered month labels present in the file
  trainers: TrainerRecord[]
}

export interface CombinedTrainer {
  trainer: string
  es: TrainerRecord | null
  mx: TrainerRecord | null
}
