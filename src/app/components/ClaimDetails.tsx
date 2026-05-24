import { useEffect, useState } from 'react';
import { Image, FileText, CheckCircle, AlertTriangle, Clock, Download, RefreshCw } from 'lucide-react';
import { Link, useParams } from 'react-router';
import type { ClaimDetail, ClaimStatus } from '../../types/claim';
import { downloadReport, formatApiError, getBackendUrl, getClaim } from '../../services/api';
import { EmptyState, LoadingSkeleton, LoadingSpinner } from './ui/loading';

export function ClaimDetails() {
  const { id } = useParams();
  const [claim, setClaim] = useState<ClaimDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  useEffect(() => {
    if (!id) {
      setError('Claim ID is missing from the route.');
      setLoading(false);
      return;
    }

    let mounted = true;

    const loadClaim = async () => {
      try {
        setError(null);
        const data = await getClaim(id);
        if (!mounted) {
          return;
        }
        setClaim(data);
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
  }, [id]);

  const statusBadgeClass = (status: ClaimStatus) => {
    const classes: Record<ClaimStatus, string> = {
      processing: 'bg-blue-50 text-blue-700 border-blue-200',
      pending_review: 'bg-amber-50 text-amber-700 border-amber-200',
      approved: 'bg-green-50 text-green-700 border-green-200',
      rejected: 'bg-red-50 text-red-700 border-red-200',
    };
    return classes[status] || classes.processing;
  };

  const handleGenerateReport = async () => {
    if (!claim) {
      return;
    }

    if (claim.pdfReportUrl) {
      const reportUrl = getBackendUrl(claim.pdfReportUrl);
      if (reportUrl) {
        window.open(reportUrl, '_blank', 'noopener,noreferrer');
        return;
      }
    }

    try {
      setReportLoading(true);
      const blob = await downloadReport(claim.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${claim.id}-report.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } finally {
      setReportLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <LoadingSpinner label="Loading claim details..." />
        <div className="bg-white rounded-xl border border-gray-200 p-6"><LoadingSkeleton lines={3} /></div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6"><LoadingSkeleton lines={6} /></div>
          <div className="bg-white rounded-xl border border-gray-200 p-6"><LoadingSkeleton lines={6} /></div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-6"><LoadingSkeleton lines={6} /></div>
      </div>
    );
  }

  if (error || !claim) {
    return (
      <EmptyState
        title="Unable to load claim details"
        description={error ?? 'No claim data returned from the API.'}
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

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{claim.id}</h1>
            <p className="text-gray-600">Policy: {claim.policyNumber}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`inline-flex px-4 py-2 rounded-lg text-sm font-semibold border ${statusBadgeClass(claim.status)}`}>
              {claim.status.replace('_', ' ').toUpperCase()}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-6 text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <Clock size={16} />
            <span>Submitted: {new Date(claim.submissionDate).toLocaleString()}</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Claim Narrative</h2>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-600">Customer Description</label>
            <p className="text-gray-900 mt-1">{claim.description}</p>
          </div>
          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-200">
            <div>
              <label className="text-sm font-medium text-gray-600">AI Confidence Score</label>
              <div className="flex items-center gap-3 mt-2">
                <div className="flex-1 bg-gray-200 rounded-full h-2.5">
                  <div className="bg-blue-600 h-2.5 rounded-full" style={{ width: `${claim.confidenceScore}%` }} />
                </div>
                <span className="text-lg font-bold text-gray-900">{claim.confidenceScore}%</span>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600">Damage Severity</label>
              <div className="mt-2">
                <span
                  className={`inline-flex px-3 py-1.5 rounded-lg text-sm font-semibold ${
                    claim.damageSeverity === 'severe'
                      ? 'bg-red-100 text-red-700'
                      : claim.damageSeverity === 'moderate'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-green-100 text-green-700'
                  }`}
                >
                  {claim.damageSeverity.toUpperCase()}
                </span>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600">Fraud Score</label>
              <p className="text-2xl font-bold text-red-600 mt-1">{claim.fraudScore} / 100</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600">Repair Estimate</label>
              <p className="text-2xl font-bold text-gray-900 mt-1">${claim.estimatedRepairCost.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      {claim.aiAnalysis && (
        <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl border border-indigo-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">AI Analysis</h2>
          <p className="text-gray-800 leading-7">{claim.aiAnalysis}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Uploaded Images</h2>
          <div className="grid grid-cols-2 gap-4">
            {claim.images.length > 0 ? (
              claim.images.map((image) => (
                <div key={image.id} className="group relative">
                  <div className="aspect-video bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg flex items-center justify-center border border-blue-200 overflow-hidden">
                    {image.url ? (
                      <img src={image.url} alt={image.name} className="h-full w-full object-cover" />
                    ) : (
                      <Image size={48} className="text-blue-300" />
                    )}
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-xs text-gray-600 truncate">{image.name}</span>
                    <CheckCircle size={14} className="text-green-600 flex-shrink-0" />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-600">No images returned for this claim.</p>
            )}
          </div>
        </div>

        <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl border border-indigo-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">AI Image Assessment</h2>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-gray-700">Detected Damage</label>
              <div className="flex flex-wrap gap-2 mt-2">
                {claim.damageTypes.length > 0 ? (
                  claim.damageTypes.map((type) => (
                    <span key={type} className="px-3 py-1 bg-white rounded-lg text-sm text-gray-700 border border-indigo-200">
                      {type}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-gray-600">No damage tags returned.</span>
                )}
              </div>
            </div>
            <div className="pt-3 border-t border-indigo-200">
              <label className="text-sm font-medium text-gray-700">Estimated Repair Cost</label>
              <p className="text-2xl font-bold text-gray-900 mt-1">${claim.estimatedRepairCost.toLocaleString()}</p>
            </div>
            <div className="pt-3 border-t border-indigo-200">
              <label className="text-sm font-medium text-gray-700">Detection Confidence</label>
              <div className="flex items-center gap-3 mt-2">
                <div className="flex-1 bg-white rounded-full h-2.5 border border-indigo-200">
                  <div className="bg-indigo-600 h-2.5 rounded-full" style={{ width: `${claim.confidenceScore}%` }} />
                </div>
                <span className="text-lg font-bold text-gray-900">{claim.confidenceScore}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Insurance Document Analysis</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <label className="text-sm font-medium text-gray-600 mb-2 block">Uploaded Documents</label>
            <div className="space-y-2">
              {claim.documents.length > 0 ? (
                claim.documents.map((document) => (
                  <div key={document.id} className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <FileText size={24} className="text-blue-600" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{document.name}</p>
                      <p className="text-xs text-gray-500">PDF • Uploaded</p>
                    </div>
                    {document.url ? (
                      <a href={document.url} target="_blank" rel="noreferrer" className="p-2 hover:bg-gray-200 rounded-lg">
                        <Download size={18} className="text-gray-600" />
                      </a>
                    ) : (
                      <span className="p-2 text-gray-400">
                        <Download size={18} />
                      </span>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-600">No documents returned for this claim.</p>
              )}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-600 mb-2 block">Extracted Information</label>
            <div className="space-y-3">
              <InfoRow label="Policy Number" value={claim.policyNumber} confidence={98} />
              <InfoRow label="Coverage Type" value="Comprehensive" confidence={95} />
              <InfoRow label="Coverage Limit" value="$50,000" confidence={97} />
              <InfoRow label="Policy Status" value="Active" confidence={99} />
              <InfoRow label="Expiry Date" value="Dec 31, 2026" confidence={96} />
            </div>
          </div>
        </div>
      </div>

      {claim.status === 'pending_review' && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6">
          <div className="flex items-start gap-4">
            <AlertTriangle className="text-amber-600 flex-shrink-0" size={24} />
            <div className="flex-1">
              <h3 className="font-semibold text-amber-900 mb-1">Claim Requires Human Review</h3>
              <p className="text-sm text-amber-700 mb-4">This claim has been flagged for manual review due to elevated fraud risk score.</p>
              <Link to="/review" className="inline-flex px-4 py-2 bg-amber-600 text-white rounded-lg font-medium hover:bg-amber-700">
                Review Claim →
              </Link>
            </div>
          </div>
        </div>
      )}

      <div className="flex gap-4">
        <Link
          to={`/fraud?claimId=${claim.id}`}
          className="flex-1 px-6 py-4 bg-white border border-gray-200 rounded-xl text-center font-medium text-gray-700 hover:bg-gray-50"
        >
          View Fraud Analysis
        </Link>
        <Link
          to={`/monitoring?claimId=${claim.id}`}
          className="flex-1 px-6 py-4 bg-white border border-gray-200 rounded-xl text-center font-medium text-gray-700 hover:bg-gray-50"
        >
          View Agent Timeline
        </Link>
        <button
          onClick={handleGenerateReport}
          disabled={reportLoading}
          className="flex-1 px-6 py-4 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 disabled:opacity-60"
        >
          {reportLoading ? 'Generating...' : 'Generate Report'}
        </button>
      </div>
    </div>
  );
}

interface InfoRowProps {
  label: string;
  value: string;
  confidence: number;
}

function InfoRow({ label, value, confidence }: InfoRowProps) {
  return (
    <div className="p-3 bg-white rounded-lg border border-gray-200">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-gray-600">{label}</span>
        <span className="text-xs text-green-600 font-medium">{confidence}%</span>
      </div>
      <p className="text-sm font-medium text-gray-900">{value}</p>
      <div className="mt-2 w-full bg-gray-200 rounded-full h-1">
        <div className="bg-green-600 h-1 rounded-full" style={{ width: `${confidence}%` }} />
      </div>
    </div>
  );
}
