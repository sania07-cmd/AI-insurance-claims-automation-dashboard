import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle, XCircle, FileText, Send, RefreshCw } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import type { ClaimDetail } from '../../types/claim';
import { formatApiError, getActiveClaims, getClaim } from '../../services/api';
import { EmptyState, LoadingSkeleton, LoadingSpinner } from './ui/loading';

export function HumanReview() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClaimId = new URLSearchParams(location.search).get('claimId');

  const [claim, setClaim] = useState<ClaimDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [actionLabel, setActionLabel] = useState('');

  useEffect(() => {
    let mounted = true;

    const loadClaim = async () => {
      try {
        setError(null);

        let claimId = queryClaimId;
        if (!claimId) {
          const activeClaims = await getActiveClaims();
          const pendingClaim = activeClaims.find((item) => item.status === 'pending_review') ?? activeClaims[0];
          claimId = pendingClaim?.id ?? '';
        }

        if (!claimId) {
          throw new Error('No claim is available for human review.');
        }

        const claimData = await getClaim(claimId);
        if (!mounted) {
          return;
        }
        setClaim(claimData);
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

    void loadClaim();

    return () => {
      mounted = false;
    };
  }, [queryClaimId]);

  const handleApprove = () => {
    setActionLabel('approved');
    setSubmitted(true);
    setTimeout(() => navigate('/'), 2000);
  };

  const handleReject = () => {
    setActionLabel('rejected');
    setSubmitted(true);
    setTimeout(() => navigate('/'), 2000);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <LoadingSpinner label="Loading review queue..." />
        <div className="bg-white rounded-xl border border-gray-200 p-6"><LoadingSkeleton lines={4} /></div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6"><LoadingSkeleton lines={5} /></div>
          <div className="bg-white rounded-xl border border-gray-200 p-6"><LoadingSkeleton lines={5} /></div>
        </div>
      </div>
    );
  }

  if (error || !claim) {
    return (
      <EmptyState
        title="Unable to load human review case"
        description={error ?? 'No claim was returned for manual review.'}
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

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto mt-20">
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
            <CheckCircle size={32} className="text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Review {actionLabel === 'approved' ? 'Approved' : 'Rejected'}</h2>
          <p className="text-gray-600">Returning to dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-6">
        <div className="flex items-center gap-4">
          <AlertTriangle size={32} className="text-amber-600 flex-shrink-0" />
          <div>
            <h1 className="text-xl font-bold text-amber-900 mb-1">Claim Requires Manual Review</h1>
            <p className="text-amber-700">
              This claim has been flagged by the AI fraud detection system and requires human oversight before final decision.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Claim Summary</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <label className="text-sm font-medium text-gray-600">Claim ID</label>
            <p className="text-lg font-bold text-gray-900 mt-1 font-mono">{claim.id}</p>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-600">Policy Number</label>
            <p className="text-lg font-bold text-gray-900 mt-1">{claim.policyNumber}</p>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-600">Fraud Score</label>
            <p className="text-lg font-bold text-red-600 mt-1">{claim.fraudScore} / 100</p>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-600">Demanded Amount</label>
            <p className="text-lg font-bold text-gray-900 mt-1">${claim.demandedAmount.toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">AI Recommendation</h2>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Suggested Action</label>
              <div className="flex items-center gap-2 mt-2">
                <AlertTriangle size={20} className="text-amber-600" />
                <span className="font-semibold text-amber-900">Additional Investigation Required</span>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Predicted Settlement</label>
              <p className="text-2xl font-bold text-gray-900 mt-1">${claim.estimatedRepairCost.toLocaleString()}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Confidence Level</label>
              <div className="flex items-center gap-3 mt-2">
                <div className="flex-1 bg-white rounded-full h-2.5 border border-blue-200">
                  <div className="bg-blue-600 h-2.5 rounded-full" style={{ width: `${claim.confidenceScore}%` }} />
                </div>
                <span className="text-sm font-bold text-gray-900">{claim.confidenceScore}%</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Risk Factors Identified</h2>
          <div className="space-y-3">
            <RiskFactor icon={XCircle} severity="high" text="Image metadata inconsistencies detected" />
            <RiskFactor icon={AlertTriangle} severity="medium" text="Similar claim filed 8 months ago" />
            <RiskFactor icon={AlertTriangle} severity="medium" text="Claim frequency above policy average" />
            <RiskFactor icon={AlertTriangle} severity="medium" text="Incident location outside normal zone" />
            <RiskFactor icon={CheckCircle} severity="low" text="Policy coverage verified and active" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Evidence Review</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
            <FileText size={24} className="text-blue-600 mb-2" />
            <p className="font-medium text-gray-900 mb-1">Documents</p>
            <p className="text-sm text-gray-600">{claim.documents.length} files uploaded</p>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
            <FileText size={24} className="text-indigo-600 mb-2" />
            <p className="font-medium text-gray-900 mb-1">Damage Images</p>
            <p className="text-sm text-gray-600">{claim.images.length} images analyzed</p>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
            <FileText size={24} className="text-purple-600 mb-2" />
            <p className="font-medium text-gray-900 mb-1">AI Reports</p>
            <p className="text-sm text-gray-600">Backend analysis available</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Review Decision</h2>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Grant Amount <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-lg">$</span>
              <input
                type="number"
                value={claim.estimatedRepairCost.toString()}
                readOnly
                className="w-full pl-10 pr-4 py-3 text-lg border border-gray-300 rounded-lg bg-gray-50"
              />
            </div>
            <p className="text-sm text-gray-600 mt-2">
              AI Suggested: ${claim.estimatedRepairCost.toLocaleString()} • Demanded: ${claim.demandedAmount.toLocaleString()}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Decision Notes <span className="text-red-500">*</span>
            </label>
            <textarea
              placeholder="Provide detailed reasoning for your decision..."
              rows={6}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-gray-200">
            <button
              onClick={handleApprove}
              className="px-4 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 flex items-center justify-center gap-2"
            >
              <CheckCircle size={20} />
              Approve Claim
            </button>
            <button
              onClick={handleReject}
              className="px-4 py-3 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 flex items-center justify-center gap-2"
            >
              <XCircle size={20} />
              Reject Claim
            </button>
            <button className="px-4 py-3 bg-amber-600 text-white rounded-lg font-medium hover:bg-amber-700 flex items-center justify-center gap-2">
              <FileText size={20} />
              Request Docs
            </button>
            <button className="px-4 py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 flex items-center justify-center gap-2">
              <Send size={20} />
              Escalate
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface RiskFactorProps {
  icon: React.ElementType;
  severity: 'high' | 'medium' | 'low';
  text: string;
}

function RiskFactor({ icon: Icon, severity, text }: RiskFactorProps) {
  const colorClass =
    severity === 'high' ? 'text-red-600 bg-red-50 border-red-200' :
    severity === 'medium' ? 'text-amber-600 bg-amber-50 border-amber-200' :
    'text-green-600 bg-green-50 border-green-200';

  return (
    <div className={`flex items-center gap-3 p-3 rounded-lg border ${colorClass}`}>
      <Icon size={18} className="flex-shrink-0" />
      <span className="text-sm font-medium text-gray-900">{text}</span>
    </div>
  );
}
