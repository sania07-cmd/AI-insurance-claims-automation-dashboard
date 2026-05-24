import type { ClaimSummary } from './claim';

export interface DashboardKPIs {
  totalClaims: number;
  activeClaims: number;
  pendingReviews: number;
  autoApproved: number;
  fraudAlerts: number;
  totalSettlement: number;
}

export interface PipelineStage {
  stage: string;
  count: number;
  successRate: number;
  queue: number;
}

export interface ClaimsPerDayPoint {
  id?: number;
  date: string;
  claims: number;
}

export interface StatusDistributionItem {
  id: string;
  name: string;
  value: number;
  color: string;
}

export interface DashboardData {
  kpis: DashboardKPIs;
  pipeline: PipelineStage[];
  claimsPerDay: ClaimsPerDayPoint[];
  statusDistribution: StatusDistributionItem[];
  recentClaims: ClaimSummary[];
}
