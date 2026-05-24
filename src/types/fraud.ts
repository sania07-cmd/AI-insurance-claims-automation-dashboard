export type FraudCheckStatus = 'pass' | 'warning' | 'failed';

export type TimelineStatus = 'success' | 'warning' | 'pending' | 'idle';

export interface FraudCheck {
  name: string;
  status: FraudCheckStatus;
  detail: string;
}

export interface FraudTimelineStep {
  agent: string;
  time: string;
  output: string;
  status: TimelineStatus;
}

export interface FraudAnalysis {
  claimId: string;
  fraudScore: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  reviewStatus?: string;
  aiReasoning?: string;
  fraudChecks: FraudCheck[];
  timeline: FraudTimelineStep[];
}
