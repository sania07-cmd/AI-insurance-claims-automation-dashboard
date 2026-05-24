export type ClaimStatus = 'processing' | 'pending_review' | 'approved' | 'rejected';

export type DamageSeverity = 'minor' | 'moderate' | 'severe';

export interface Attachment {
  id: string;
  name: string;
  url?: string;
  mimeType?: string;
  size?: number;
}

export interface ClaimSummary {
  id: string;
  policyNumber: string;
  status: ClaimStatus;
  fraudScore: number;
  demandedAmount: number;
  grantedAmount: number | null;
  submissionDate: string;
  description: string;
  images: Attachment[];
  documents: Attachment[];
  damageSeverity: DamageSeverity;
  estimatedRepairCost: number;
  confidenceScore: number;
  pdfReportUrl?: string;
}

export interface ClaimDetail extends ClaimSummary {
  damageTypes: string[];
  aiAnalysis: string;
  reviewStatus?: string;
  aiRecommendation?: string;
  notes?: string;
}

export interface CreateClaimRequest {
  description: string;
  demanded_amount: number;
  raw_docs?: string[];
  raw_images?: string[];
  policy_number?: string | null;
}

export interface CreateClaimResponse {
  claim_id: string;
  status: 'pending_human_review' | 'approved' | 'rejected' | 'unknown';
  fraud_score?: number;
  fraud_analysis?: string;
  granted_amount?: number;
  pdf_report_url?: string;
  message?: string;
  claim?: ClaimDetail;
}

export interface UploadResponse {
  file_id: string;
  file_name?: string;
  url?: string;
}
