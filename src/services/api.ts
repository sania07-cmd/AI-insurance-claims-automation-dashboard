import type { ClaimDetail, ClaimSummary, CreateClaimRequest, CreateClaimResponse, UploadResponse } from '../types/claim';
import type { DashboardKPIs, PipelineStage, ClaimsPerDayPoint, StatusDistributionItem } from '../types/dashboard';
import type { FraudAnalysis } from '../types/fraud';
import type { WorkflowAgent } from '../types/workflow';

const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

function joinUrl(path: string) {
  return `${API_BASE_URL.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
}

function resolveBackendUrl(path?: string | null) {
  if (!path) {
    return undefined;
  }

  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  return joinUrl(path);
}

function normalizeClaimStatus(raw: any) {
  const status = String(raw?.status ?? raw?.claim_status ?? raw?.reviewStatus ?? raw?.review_status ?? 'processing');

  if (status === 'pending_human_review') {
    return 'pending_review' as const;
  }

  if (status === 'processing' || status === 'pending_review' || status === 'approved' || status === 'rejected') {
    return status as const;
  }

  return 'processing' as const;
}

function toArray<T>(value: T[] | undefined | null): T[] {
  return Array.isArray(value) ? value : [];
}

function toNumber(value: unknown, fallback = 0) {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeAttachment(item: any, fallbackPrefix: string, index: number) {
  if (typeof item === 'string') {
    return {
      id: `${fallbackPrefix}-${index}`,
      name: item,
      url: undefined,
    };
  }

  return {
    id: String(item?.file_id ?? item?.id ?? item?.name ?? `${fallbackPrefix}-${index}`),
    name: String(item?.file_name ?? item?.filename ?? item?.name ?? item?.id ?? `${fallbackPrefix}-${index}`),
    url: item?.url ?? item?.download_url,
    mimeType: item?.mime_type ?? item?.mimeType,
    size: item?.size,
  };
}

function normalizeClaimSummary(raw: any): ClaimSummary {
  const images = toArray(raw?.images ?? raw?.image_files ?? raw?.image_names).map((item, index) =>
    normalizeAttachment(item, 'image', index),
  );
  const documents = toArray(raw?.documents ?? raw?.document_files ?? raw?.document_names).map((item, index) =>
    normalizeAttachment(item, 'document', index),
  );

  return {
    id: String(raw?.id ?? raw?.claim_id ?? ''),
    policyNumber: String(raw?.policyNumber ?? raw?.policy_number ?? ''),
    status: normalizeClaimStatus(raw),
    fraudScore: toNumber(raw?.fraudScore ?? raw?.fraud_score),
    demandedAmount: toNumber(raw?.demandedAmount ?? raw?.demanded_amount),
    grantedAmount: raw?.grantedAmount ?? raw?.granted_amount ?? null,
    submissionDate: String(raw?.submissionDate ?? raw?.submission_date ?? new Date().toISOString()),
    description: String(raw?.description ?? ''),
    images,
    documents,
    damageSeverity: raw?.damageSeverity ?? raw?.damage_severity ?? 'moderate',
    estimatedRepairCost: toNumber(raw?.estimatedRepairCost ?? raw?.estimated_repair_cost),
    confidenceScore: toNumber(raw?.confidenceScore ?? raw?.confidence_score),
    pdfReportUrl: raw?.pdfReportUrl ?? raw?.pdf_report_url,
  };
}

function normalizeClaimDetail(raw: any): ClaimDetail {
  const summary = normalizeClaimSummary(raw);
  return {
    ...summary,
    damageTypes: toArray(raw?.damageTypes ?? raw?.damage_types),
    aiAnalysis: String(raw?.aiAnalysis ?? raw?.ai_analysis ?? raw?.analysis ?? raw?.ai_reasoning ?? ''),
    reviewStatus: raw?.reviewStatus ?? raw?.review_status,
    aiRecommendation: raw?.aiRecommendation ?? raw?.ai_recommendation,
    notes: raw?.notes,
  };
}

function normalizeDashboardKpis(raw: any): DashboardKPIs {
  return {
    totalClaims: toNumber(raw?.totalClaims ?? raw?.total_claims),
    activeClaims: toNumber(raw?.activeClaims ?? raw?.active_claims),
    pendingReviews: toNumber(raw?.pendingReviews ?? raw?.pending_reviews),
    autoApproved: toNumber(raw?.autoApproved ?? raw?.auto_approved),
    fraudAlerts: toNumber(raw?.fraudAlerts ?? raw?.fraud_alerts),
    totalSettlement: toNumber(raw?.totalSettlement ?? raw?.total_settlement),
  };
}

function normalizePipelineStages(raw: any): PipelineStage[] {
  return toArray(raw).map((item: any) => ({
    stage: String(item?.stage ?? ''),
    count: toNumber(item?.count),
    successRate: toNumber(item?.successRate ?? item?.success_rate),
    queue: toNumber(item?.queue),
  }));
}

function normalizeClaimsPerDay(raw: any): ClaimsPerDayPoint[] {
  return toArray(raw).map((item: any) => ({
    id: item?.id,
    date: String(item?.date ?? ''),
    claims: toNumber(item?.claims),
  }));
}

function normalizeStatusDistribution(raw: any): StatusDistributionItem[] {
  return toArray(raw).map((item: any) => ({
    id: String(item?.id ?? item?.name ?? ''),
    name: String(item?.name ?? ''),
    value: toNumber(item?.value),
    color: String(item?.color ?? '#3b82f6'),
  }));
}

function normalizeWorkflowAgents(raw: any): WorkflowAgent[] {
  return toArray(raw).map((item: any) => ({
    name: String(item?.name ?? item?.agent_name ?? ''),
    status: item?.status,
    executionTime: String(item?.execution_time ?? item?.executionTime ?? '-'),
    tokens: toNumber(item?.tokens),
    model: String(item?.model ?? 'unknown'),
  }));
}

function normalizeFraudAnalysis(raw: any): FraudAnalysis {
  return {
    claimId: String(raw?.claimId ?? raw?.claim_id ?? ''),
    fraudScore: toNumber(raw?.fraudScore ?? raw?.fraud_score),
    riskLevel: raw?.riskLevel ?? raw?.risk_level ?? 'medium',
    reviewStatus: raw?.reviewStatus ?? raw?.review_status,
    aiReasoning: raw?.aiReasoning ?? raw?.ai_reasoning,
    fraudChecks: toArray(raw?.fraudChecks ?? raw?.fraud_checks),
    timeline: toArray(raw?.timeline),
  };
}

async function readApiError(response: Response) {
  const fallback = `${response.status} ${response.statusText}`.trim();

  try {
    const payload = await response.json();
    if (typeof payload?.detail === 'string') {
      return payload.detail;
    }
    if (Array.isArray(payload?.detail)) {
      return payload.detail
        .map((item: { msg?: string; loc?: string[] }) => item?.msg ?? item?.loc?.join('.') ?? 'Invalid request')
        .join(', ');
    }
    if (typeof payload?.message === 'string') {
      return payload.message;
    }
    return fallback;
  } catch {
    return fallback || 'Request failed';
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(joinUrl(path), {
    ...init,
    headers: {
      ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(init.headers ?? {}),
    },
  });

  if (!response.ok) {
    throw new ApiError(await readApiError(response), response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

async function uploadFile(path: string, file: File, onProgress?: (progress: number) => void): Promise<UploadResponse> {
  return new Promise<UploadResponse>((resolve, reject) => {
    const formData = new FormData();
    formData.append('file', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', joinUrl(path));
    xhr.responseType = 'json';

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const payload = xhr.response ?? {};
        resolve({
          file_id: String(payload.file_id ?? payload.id ?? payload.fileId ?? ''),
          file_name: payload.file_name ?? payload.fileName ?? file.name,
          url: payload.url ?? payload.download_url,
        });
        return;
      }

      reject(new ApiError(`Upload failed (${xhr.status})`, xhr.status, xhr.response));
    };

    xhr.onerror = () => reject(new ApiError('Network error while uploading file', 0));
    xhr.send(formData);
  });
}

export function getApiBaseUrl() {
  return API_BASE_URL;
}

export function getBackendUrl(path?: string | null) {
  return resolveBackendUrl(path);
}

export function formatApiError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return 'The requested resource could not be found.';
    }
    if (error.status === 422) {
      return error.message || 'Please check the submitted fields and try again.';
    }
    if (error.status >= 500) {
      return 'The server encountered an error. Please try again in a moment.';
    }
    return error.message || 'A request error occurred.';
  }

  if (error instanceof Error) {
    if (/fetch|network/i.test(error.message)) {
      return 'Unable to reach the API server. Check that FastAPI is running on http://localhost:8000.';
    }
    return error.message;
  }

  return 'An unexpected error occurred.';
}

export async function getDashboardKPIs(signal?: AbortSignal) {
  const data = await request<any>('/api/dashboard/kpis', { signal });
  return normalizeDashboardKpis(data?.data ?? data);
}

export async function getPipeline(signal?: AbortSignal) {
  const data = await request<any>('/api/dashboard/pipeline', { signal });
  return normalizePipelineStages(data?.data ?? data);
}

export async function getStatusDistribution(signal?: AbortSignal) {
  const data = await request<any>('/api/dashboard/status-distribution', { signal });
  return normalizeStatusDistribution(data?.data ?? data);
}

export async function getClaimsPerDay(signal?: AbortSignal) {
  const data = await request<any>('/api/dashboard/claims-per-day', { signal });
  return normalizeClaimsPerDay(data?.data ?? data);
}

export async function getClaims(signal?: AbortSignal) {
  const data = await request<any>('/api/claims', { signal });
  const items = data?.data ?? data?.items ?? data;
  return toArray(items).map(normalizeClaimSummary);
}

export async function getActiveClaims(signal?: AbortSignal) {
  const data = await request<any>('/api/claims/active', { signal });
  const items = data?.data ?? data?.items ?? data;
  return toArray(items).map(normalizeClaimSummary);
}

export async function getClaim(id: string, signal?: AbortSignal) {
  const data = await request<any>(`/api/claims/${encodeURIComponent(id)}`, { signal });
  return normalizeClaimDetail(data?.data ?? data);
}

export async function createClaim(payload: CreateClaimRequest) {
  const data = await request<any>('/api/claims/submit', {
    method: 'POST',
    body: JSON.stringify({
      description: payload.description,
      demanded_amount: payload.demanded_amount,
      raw_docs: payload.raw_docs ?? [],
      raw_images: payload.raw_images ?? [],
      policy_number: payload.policy_number ?? null,
    }),
  });

  const normalized = data?.data ?? data;
  return {
    claim_id: String(normalized?.claim_id ?? normalized?.id ?? ''),
    status: String(normalized?.status ?? 'unknown') as CreateClaimResponse['status'],
    fraud_score: normalized?.fraud_score ?? normalized?.fraudScore,
    fraud_analysis: normalized?.fraud_analysis ?? normalized?.fraudAnalysis,
    granted_amount: normalized?.granted_amount ?? normalized?.grantedAmount,
    pdf_report_url: normalized?.pdf_report_url ?? normalized?.pdfReportUrl,
    message: normalized?.message,
    claim: normalized?.claim ? normalizeClaimDetail(normalized.claim) : undefined,
  } satisfies CreateClaimResponse;
}

export async function getFraudAnalysis(claimId: string, signal?: AbortSignal) {
  const data = await request<any>(`/api/fraud/${encodeURIComponent(claimId)}`, { signal });
  return normalizeFraudAnalysis(data?.data ?? data);
}

export async function getAgentWorkflow(claimId: string, signal?: AbortSignal) {
  const data = await request<any>(`/api/workflows/${encodeURIComponent(claimId)}/agents`, { signal });
  return normalizeWorkflowAgents(data?.data ?? data);
}

export async function uploadDocument(file: File, onProgress?: (progress: number) => void) {
  return uploadFile('/api/upload/document', file, onProgress);
}

export async function uploadImage(file: File, onProgress?: (progress: number) => void) {
  return uploadFile('/api/upload/image', file, onProgress);
}

export async function getReport(claimId: string, signal?: AbortSignal) {
  return request<any>(`/api/reports/${encodeURIComponent(claimId)}`, { signal });
}

export async function downloadReport(claimId: string, signal?: AbortSignal) {
  const response = await fetch(joinUrl(`/api/reports/${encodeURIComponent(claimId)}/download`), { signal });
  if (!response.ok) {
    throw new ApiError(await readApiError(response), response.status);
  }

  return response.blob();
}
