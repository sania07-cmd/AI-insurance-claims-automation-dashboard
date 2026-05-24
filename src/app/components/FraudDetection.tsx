import { useEffect, useMemo, useState } from 'react';
import { Shield, AlertTriangle, CheckCircle, XCircle, Clock, TrendingUp, RefreshCw } from 'lucide-react';
import { useLocation } from 'react-router';
import type { FraudAnalysis } from '../../types/fraud';
import { formatApiError, getActiveClaims, getFraudAnalysis } from '../../services/api';
import { EmptyState, LoadingSkeleton, LoadingSpinner } from './ui/loading';

export function FraudDetection() {
  const location = useLocation();
  const queryClaimId = new URLSearchParams(location.search).get('claimId');

  const [claimId, setClaimId] = useState<string>(queryClaimId ?? '');
  const [analysis, setAnalysis] = useState<FraudAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setClaimId(queryClaimId ?? '');
  }, [queryClaimId]);

  useEffect(() => {
    let mounted = true;

    const loadClaimId = async () => {
      if (queryClaimId) {
        setClaimId(queryClaimId);
        return;
      }

      try {
        const activeClaims = await getActiveClaims();
        if (!mounted) {
          return;
        }

        const pendingReview = activeClaims.find((claim) => claim.status === 'pending_review') ?? activeClaims[0];
        if (pendingReview) {
          setClaimId(pendingReview.id);
        }
      } catch (requestError) {
        if (!mounted) {
          return;
        }
        setError(formatApiError(requestError));
      }
    };

    void loadClaimId();

    return () => {
      mounted = false;
    };
  }, [queryClaimId]);

  useEffect(() => {
    if (!claimId) {
      setLoading(false);
      return;
    }

    let mounted = true;

    const loadAnalysis = async () => {
      try {
        setError(null);
        const data = await getFraudAnalysis(claimId);
        if (!mounted) {
          return;
        }
        setAnalysis(data);
      } catch (requestError) {
        if (!mounted) {
          return;
        }
        setError(formatApiError(requestError));
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    void loadAnalysis();

    return () => {
      mounted = false;
    };
  }, [claimId]);

  const riskLevel = useMemo(() => {
    if (!analysis) {
      return { label: 'UNKNOWN', bg: 'bg-gray-50', border: 'border-gray-200', text: 'text-gray-700' };
    }

    if (analysis.riskLevel === 'critical') {
      return { label: 'CRITICAL', bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700' };
    }
    if (analysis.riskLevel === 'high') {
      return { label: 'HIGH', bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-700' };
    }
    if (analysis.riskLevel === 'medium') {
      return { label: 'MEDIUM', bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700' };
    }

    return { label: 'LOW', bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-700' };
  }, [analysis]);

  if (loading) {
    return (
      <div className="space-y-6">
        <LoadingSpinner label="Loading fraud analysis..." />
        <div className="bg-white rounded-xl border border-gray-200 p-6"><LoadingSkeleton lines={5} /></div>
        <div className="bg-white rounded-xl border border-gray-200 p-6"><LoadingSkeleton lines={8} /></div>
        <div className="bg-white rounded-xl border border-gray-200 p-6"><LoadingSkeleton lines={6} /></div>
      </div>
    );
  }

  if (error || !claimId || !analysis) {
    return (
      <EmptyState
        title="Unable to load fraud analysis"
        description={error ?? 'No fraud analysis was returned for the selected claim.'}
        action={
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
          >
            <RefreshCw size={16} />
            Retry
          </button>
        }
      />
    );
  }

  const fraudChecks = analysis.fraudChecks;
  const timeline = analysis.timeline;

  return (
    <div className="space-y-6">
      <div className={`${riskLevel.bg} border ${riskLevel.border} rounded-xl p-8`}>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-4">
              <Shield size={32} className={riskLevel.text} />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Fraud Detection Center</h1>
                <p className="text-sm text-gray-600">Claim ID: {analysis.claimId || claimId}</p>
              </div>
            </div>
            <div className="flex items-baseline gap-3">
              <span className="text-6xl font-bold text-gray-900">{analysis.fraudScore}</span>
              <span className="text-2xl text-gray-600">/ 100</span>
            </div>
            <div className={`inline-flex px-4 py-2 rounded-lg font-bold mt-4 ${riskLevel.bg} ${riskLevel.text} border ${riskLevel.border}`}>
              {riskLevel.label} RISK
            </div>
          </div>

          <div className="relative w-48 h-48">
            <svg className="transform -rotate-90 w-48 h-48">
              <circle cx="96" cy="96" r="70" stroke="#e5e7eb" strokeWidth="16" fill="none" />
              <circle
                cx="96"
                cy="96"
                r="70"
                stroke={
                  analysis.fraudScore >= 80 ? '#ef4444' :
                  analysis.fraudScore >= 60 ? '#f97316' :
                  analysis.fraudScore >= 40 ? '#f59e0b' :
                  '#10b981'
                }
                strokeWidth="16"
                fill="none"
                strokeDasharray={2 * Math.PI * 70}
                strokeDashoffset={2 * Math.PI * 70 * (1 - analysis.fraudScore / 100)}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <AlertTriangle size={48} className={riskLevel.text} />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">Fraud Analysis Results</h2>
          <div className="inline-flex items-center gap-2 text-sm text-gray-600">
            <Clock size={16} />
            <span>Review status: {analysis.reviewStatus ?? 'unknown'}</span>
          </div>
        </div>

        {analysis.aiReasoning && (
          <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
            <p className="font-semibold mb-1">AI Reasoning</p>
            <p>{analysis.aiReasoning}</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {fraudChecks.length > 0 ? (
            fraudChecks.map((check, idx) => {
              const Icon =
                check.status === 'pass' ? CheckCircle :
                check.status === 'failed' ? XCircle :
                AlertTriangle;

              const colorClass =
                check.status === 'pass' ? 'text-green-600 bg-green-50 border-green-200' :
                check.status === 'failed' ? 'text-red-600 bg-red-50 border-red-200' :
                'text-amber-600 bg-amber-50 border-amber-200';

              return (
                <div key={`${check.name}-${idx}`} className={`p-4 rounded-lg border ${colorClass}`}>
                  <div className="flex items-start gap-3">
                    <Icon size={20} className="flex-shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 mb-1">{check.name}</h3>
                      <p className="text-sm text-gray-700">{check.detail}</p>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-sm text-gray-600">No fraud checks were returned for this claim.</p>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">LangGraph Execution Flow</h2>
        <div className="space-y-3">
          {timeline.length > 0 ? (
            timeline.map((step, idx) => {
              const isLast = idx === timeline.length - 1;
              const Icon =
                step.status === 'success' ? CheckCircle :
                step.status === 'warning' ? AlertTriangle :
                Clock;

              const colorClass =
                step.status === 'success' ? 'text-green-600 bg-green-50 border-green-200' :
                step.status === 'warning' ? 'text-amber-600 bg-amber-50 border-amber-200' :
                step.status === 'pending' ? 'text-blue-600 bg-blue-50 border-blue-200' :
                'text-gray-400 bg-gray-50 border-gray-200';

              return (
                <div key={`${step.agent}-${idx}`} className="relative">
                  <div className={`flex items-start gap-4 p-4 rounded-lg border ${colorClass}`}>
                    <Icon size={20} className="flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-1">
                        <h3 className="font-semibold text-gray-900">{step.agent}</h3>
                        <span className="text-xs text-gray-600 font-mono">{step.time}</span>
                      </div>
                      <p className="text-sm text-gray-700">{step.output}</p>
                    </div>
                  </div>
                  {!isLast && <div className="ml-6 h-4 w-0.5 bg-gray-200" />}
                </div>
              );
            })
          ) : (
            <p className="text-sm text-gray-600">No timeline events were returned for this claim.</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-blue-50 rounded-lg">
              <TrendingUp size={20} className="text-blue-600" />
            </div>
            <h3 className="font-semibold text-gray-900">Review Status</h3>
          </div>
          <p className="text-2xl font-bold text-gray-900 mb-1">{analysis.reviewStatus ?? 'unknown'}</p>
          <p className="text-sm text-gray-600">Live backend review flag</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-indigo-50 rounded-lg">
              <Shield size={20} className="text-indigo-600" />
            </div>
            <h3 className="font-semibold text-gray-900">Claim ID</h3>
          </div>
          <p className="text-2xl font-bold text-gray-900 mb-1">{analysis.claimId || claimId}</p>
          <p className="text-sm text-gray-600">Fraud API response</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-purple-50 rounded-lg">
              <AlertTriangle size={20} className="text-purple-600" />
            </div>
            <h3 className="font-semibold text-gray-900">Risk Level</h3>
          </div>
          <p className="text-2xl font-bold text-gray-900 mb-1">{riskLevel.label}</p>
          <p className="text-sm text-gray-600">Derived from backend analysis</p>
        </div>
      </div>
    </div>
  );
}
