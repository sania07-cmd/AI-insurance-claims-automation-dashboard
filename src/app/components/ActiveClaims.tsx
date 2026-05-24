import { useEffect, useMemo, useState } from 'react';
import { FileSearch, Clock, AlertTriangle, TrendingUp, ChevronRight, RefreshCw } from 'lucide-react';
import { Link } from 'react-router';
import type { ClaimSummary, ClaimStatus } from '../../types/claim';
import { formatApiError, getActiveClaims } from '../../services/api';
import { EmptyState, LoadingSkeleton, LoadingSpinner } from './ui/loading';

export function ActiveClaims() {
  const [claims, setClaims] = useState<ClaimSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const loadClaims = async () => {
      try {
        setError(null);
        const data = await getActiveClaims();
        if (!mounted) {
          return;
        }
        setClaims(data);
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

    void loadClaims();

    const interval = window.setInterval(() => {
      void loadClaims();
    }, 10000);

    return () => {
      mounted = false;
      window.clearInterval(interval);
    };
  }, []);

  const activeClaims = useMemo(
    () => claims.filter((claim) => claim.status === 'processing' || claim.status === 'pending_review'),
    [claims],
  );

  const averageProcessingDays = useMemo(() => {
    if (!activeClaims.length) {
      return 0;
    }

    const totalDays = activeClaims.reduce<number>((sum, claim) => {
      const submittedAt = new Date(claim.submissionDate).getTime();
      const ageInDays = Number.isFinite(submittedAt)
        ? Math.max(0, (Date.now() - submittedAt) / 86400000)
        : 0;
      return sum + ageInDays;
    }, 0);

    return totalDays / activeClaims.length;
  }, [activeClaims]);

  const statusBadgeClass = (status: ClaimStatus) => {
    const classes: Record<ClaimStatus, string> = {
      processing: 'bg-blue-50 text-blue-700 border-blue-200',
      pending_review: 'bg-amber-50 text-amber-700 border-amber-200',
      approved: 'bg-green-50 text-green-700 border-green-200',
      rejected: 'bg-red-50 text-red-700 border-red-200',
    };
    return classes[status] || classes.processing;
  };

  const statusIcon = (status: ClaimStatus) => {
    if (status === 'processing') return <Clock size={16} className="text-blue-600" />;
    return <AlertTriangle size={16} className="text-amber-600" />;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <LoadingSpinner label="Loading active claims..." />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-6"><LoadingSkeleton lines={2} /></div>
          <div className="bg-white rounded-xl border border-gray-200 p-6"><LoadingSkeleton lines={2} /></div>
          <div className="bg-white rounded-xl border border-gray-200 p-6"><LoadingSkeleton lines={2} /></div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <LoadingSkeleton lines={5} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <EmptyState
          title="Unable to load active claims"
          description={error}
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
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Active Claims</h1>
          <p className="text-gray-600 mt-1">Track the status of your submitted insurance claims</p>
        </div>
        <Link
          to="/submit"
          className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 flex items-center gap-2"
        >
          Submit New Claim
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2.5 bg-blue-50 rounded-lg">
              <Clock size={24} className="text-blue-600" />
            </div>
            <h3 className="font-semibold text-gray-900">Processing</h3>
          </div>
          <p className="text-3xl font-bold text-gray-900">
            {activeClaims.filter(c => c.status === 'processing').length}
          </p>
          <p className="text-sm text-gray-600 mt-1">Claims in AI processing</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2.5 bg-amber-50 rounded-lg">
              <AlertTriangle size={24} className="text-amber-600" />
            </div>
            <h3 className="font-semibold text-gray-900">Pending Review</h3>
          </div>
          <p className="text-3xl font-bold text-gray-900">
            {activeClaims.filter(c => c.status === 'pending_review').length}
          </p>
          <p className="text-sm text-gray-600 mt-1">Awaiting manual review</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2.5 bg-indigo-50 rounded-lg">
              <TrendingUp size={24} className="text-indigo-600" />
            </div>
            <h3 className="font-semibold text-gray-900">Avg. Process Time</h3>
          </div>
          <p className="text-3xl font-bold text-gray-900">{averageProcessingDays.toFixed(1)} days</p>
          <p className="text-sm text-gray-600 mt-1">Live average from backend data</p>
        </div>
      </div>

      {/* Active Claims List */}
      {activeClaims.length > 0 ? (
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Your Active Claims</h2>
          </div>
          <div className="divide-y divide-gray-100">
            {activeClaims.map((claim) => (
              <Link
                key={claim.id}
                to={`/claims/${claim.id}`}
                className="flex items-center gap-6 p-6 hover:bg-gray-50 transition-colors group"
              >
                {/* Status Icon */}
                <div className={`p-4 rounded-xl border-2 ${
                  claim.status === 'processing'
                    ? 'bg-blue-50 border-blue-200'
                    : 'bg-amber-50 border-amber-200'
                }`}>
                  {statusIcon(claim.status)}
                </div>

                {/* Claim Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-mono font-bold text-gray-900">{claim.id}</h3>
                    <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium border ${statusBadgeClass(claim.status)}`}>
                      {claim.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 mb-2 line-clamp-1">{claim.description}</p>
                  <div className="flex items-center gap-4 text-xs text-gray-600">
                    <span>Policy: {claim.policyNumber}</span>
                    <span>•</span>
                    <span>Submitted: {new Date(claim.submissionDate).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>Amount: ${claim.demandedAmount.toLocaleString()}</span>
                  </div>
                </div>

                {/* Progress Indicator */}
                <div className="flex-shrink-0 w-48">
                  <div className="text-xs text-gray-600 mb-2">
                    {claim.status === 'processing' ? 'AI Analysis in Progress' : 'Awaiting Review'}
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full ${
                        claim.status === 'processing' ? 'bg-blue-600' : 'bg-amber-600'
                      }`}
                      style={{ width: claim.status === 'processing' ? '60%' : '80%' }}
                    />
                  </div>
                </div>

                {/* Fraud Score */}
                <div className="text-center">
                  <div className="text-xs text-gray-600 mb-1">Fraud Score</div>
                  <div className={`text-xl font-bold ${
                    claim.fraudScore > 70 ? 'text-red-600' :
                    claim.fraudScore > 40 ? 'text-amber-600' :
                    'text-green-600'
                  }`}>
                    {claim.fraudScore}
                  </div>
                </div>

                {/* Arrow */}
                <ChevronRight size={20} className="text-gray-400 group-hover:text-gray-600" />
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <EmptyState
          title="No Active Claims"
          description="You don't have any claims currently being processed."
          action={
            <Link
              to="/submit"
              className="inline-flex px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
            >
              Submit Your First Claim
            </Link>
          }
        />
      )}

      {/* Help Section */}
      <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl border border-indigo-200 p-6">
        <h3 className="font-semibold text-gray-900 mb-2">Understanding Claim Status</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Clock size={20} className="text-blue-600" />
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-1">Processing</h4>
              <p className="text-sm text-gray-700">
                Your claim is being analyzed by our AI agents. Documents and images are being reviewed automatically.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="p-2 bg-amber-100 rounded-lg">
              <AlertTriangle size={20} className="text-amber-600" />
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-1">Pending Review</h4>
              <p className="text-sm text-gray-700">
                Your claim requires human review by our claims adjusters. You'll be notified once a decision is made.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
