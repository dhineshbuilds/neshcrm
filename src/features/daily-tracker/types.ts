export interface DailyLogEntry {
  id: number;
  logDate: string; // YYYY-MM-DD (IST)
  summary: string;
  nextPlan: string;
  updatedAt: string; // ISO string
}

export interface DailyTrackerData {
  todayKey: string; // YYYY-MM-DD (IST)
  logs: DailyLogEntry[];
}
