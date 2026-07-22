export interface RevenueMonth {
  month: string;
  revenue: number;
  count: number;
}

export interface ConversionFunnel {
  totalLeads: number;
  funnel: { stage: string; count: number }[];
  lostCount: number;
  overallConversionRate: number;
}

export interface PerformanceEntry {
  userId: string;
  name: string;
  role: string;
  revenueWon: number;
  dealsWon: number;
  tasksCompleted: number;
}

export interface RankedEntry extends PerformanceEntry {
  rank: number;
}