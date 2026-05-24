import { useEffect, useMemo, useState } from 'react';
import { Activity, CheckCircle, AlertTriangle, Clock, Zap, Database, ArrowRight, Download, FileText, RefreshCw } from 'lucide-react';
import { useLocation } from 'react-router';
import type { ClaimSummary } from '../../types/claim';
import type { WorkflowAgent } from '../../types/workflow';
import { downloadReport, formatApiError, getActiveClaims, getAgentWorkflow } from '../../services/api';
import { EmptyState, LoadingSkeleton, LoadingSpinner } from './ui/loading';

export function AgentMonitoring() {
  const location = useLocation();
  const queryClaimId = new URLSearchParams(location.search).get('claimId');

  const [claimId, setClaimId] = useState<string>(queryClaimId ?? '');
  const [claims, setClaims] = useState<ClaimSummary[]>([]);
  const [workflow, setWorkflow] = useState<WorkflowAgent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    setClaimId(queryClaimId ?? '');
  }, [queryClaimId]);

  useEffect(() => {
    let mounted = true;

    const loadClaims = async () => {
      try {
        const activeClaims = await getActiveClaims();
        if (!mounted) {
          return;
        }

        setClaims(activeClaims);

        if (!queryClaimId && !claimId && activeClaims.length > 0) {
          setClaimId(activeClaims[0].id);
        }
      } catch (requestError) {
        if (!mounted) {
          return;
        }
        setError(formatApiError(requestError));
      }
    };

    void loadClaims();

    return () => {
      mounted = false;
    };
  }, [claimId, queryClaimId]);

  useEffect(() => {
    if (!claimId) {
      setLoading(false);
      return;
    }

    let mounted = true;

    const loadWorkflow = async () => {
      try {
        setError(null);
        const data = await getAgentWorkflow(claimId);
        if (!mounted) {
          return;
        }
        setWorkflow(data);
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

    void loadWorkflow();

    const interval = window.setInterval(() => {
      void loadWorkflow();
    }, 5000);

    return () => {
      mounted = false;
      window.clearInterval(interval);
    };
  }, [claimId]);

  const selectedClaim = useMemo(
    () => claims.find((item) => item.id === claimId) ?? null,
    [claims, claimId],
  );

  const statusConfig = {
    success: { icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200' },
    warning: { icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200' },
    pending: { icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200' },
    idle: { icon: Clock, color: 'text-gray-400', bg: 'bg-gray-50', border: 'border-gray-200' },
  };

  const totalExecutionTime = useMemo(() => {
    const totalSeconds = workflow.reduce((sum, agent) => {
      const parsedSeconds = Number.parseFloat(agent.executionTime.replace('s', ''));
      return sum + (Number.isFinite(parsedSeconds) ? parsedSeconds : 0);
    }, 0);

    return `${totalSeconds.toFixed(1)}s`;
  }, [workflow]);

  const totalTokens = useMemo(
    () => workflow.reduce((sum, agent) => sum + agent.tokens, 0),
    [workflow],
  );

  const executedAgents = workflow.filter((agent) => agent.status !== 'idle').length;
  const successRate = workflow.length
    ? Math.round((workflow.filter((agent) => agent.status === 'success').length / workflow.length) * 100)
    : 0;

  const handleDownloadReport = async () => {
    if (!claimId) {
      return;
    }

    try {
      setDownloading(true);
      const blob = await downloadReport(claimId);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${claimId}-agent-report.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <LoadingSpinner label="Loading agent workflow..." />
        <div className="bg-white rounded-xl border border-gray-200 p-8"><LoadingSkeleton lines={4} /></div>
        <div className="bg-white rounded-xl border border-gray-200 p-8"><LoadingSkeleton lines={6} /></div>
        <div className="bg-white rounded-xl border border-gray-200 p-6"><LoadingSkeleton lines={4} /></div>
      </div>
    );
  }

  if (error || !claimId) {
    return (
      <EmptyState
        title="Unable to load workflow monitoring"
        description={error ?? 'No claim id is available for workflow monitoring.'}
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
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-8 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Activity size={40} />
            <div>
              <h1 className="text-3xl font-bold">LangGraph Agent Monitoring</h1>
              <p className="text-blue-100 mt-1">Real-time multi-agent workflow visualization</p>
              <p className="text-blue-100 mt-2 text-sm">Claim: {selectedClaim?.id ?? claimId}</p>
            </div>
          </div>
          <button
            onClick={handleDownloadReport}
            disabled={downloading}
            className="flex items-center gap-2 px-6 py-3 bg-white text-blue-600 rounded-lg font-semibold hover:bg-blue-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {downloading ? (
              <>
                <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Download size={20} />
                Download Report
              </>
            )}
          </button>
        </div>
      </div>

      <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl border-2 border-purple-200 p-6">
        <div className="flex items-start gap-6">
          <div className="p-4 bg-white rounded-xl border-2 border-purple-300">
            <FileText size={48} className="text-purple-600" />
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-gray-900 mb-2">Agent Execution Report</h2>
            <p className="text-gray-700 mb-4">
              Comprehensive PDF report including agent workflow diagrams, performance metrics, execution timeline,
              token usage analytics, and system health indicators.
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div className="bg-white rounded-lg p-3 border border-purple-200">
                <p className="text-xs text-gray-600 mb-1">Report Type</p>
                <p className="text-sm font-semibold text-gray-900">Live Workflow</p>
              </div>
              <div className="bg-white rounded-lg p-3 border border-purple-200">
                <p className="text-xs text-gray-600 mb-1">Format</p>
                <p className="text-sm font-semibold text-gray-900">PDF</p>
              </div>
              <div className="bg-white rounded-lg p-3 border border-purple-200">
                <p className="text-xs text-gray-600 mb-1">Agents</p>
                <p className="text-sm font-semibold text-gray-900">{workflow.length}</p>
              </div>
              <div className="bg-white rounded-lg p-3 border border-purple-200">
                <p className="text-xs text-gray-600 mb-1">Claim</p>
                <p className="text-sm font-semibold text-gray-900">{selectedClaim?.id ?? claimId}</p>
              </div>
            </div>
            <button
              onClick={handleDownloadReport}
              disabled={downloading}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {downloading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Generating PDF...
                </>
              ) : (
                <>
                  <Download size={18} />
                  Download Full Report
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Agent Execution Graph</h2>
        {workflow.length > 0 ? (
          <div className="space-y-4">
            {workflow.map((agent, idx) => {
              const isLast = idx === workflow.length - 1;
              const config = statusConfig[agent.status];
              const Icon = config.icon;

              return (
                <div key={`${agent.name}-${idx}`}>
                  <div className={`flex items-center gap-6 p-6 rounded-xl border-2 ${config.border} ${config.bg}`}>
                    <div className={`p-4 bg-white rounded-xl border ${config.border}`}>
                      <Icon size={32} className={config.color} />
                    </div>

                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-gray-900 mb-1">{agent.name}</h3>
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <div className="flex items-center gap-2">
                          <Zap size={14} />
                          <span>Execution: {agent.executionTime}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Database size={14} />
                          <span>Tokens: {agent.tokens > 0 ? agent.tokens.toLocaleString() : '-'}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock size={14} />
                          <span>Model: {agent.model}</span>
                        </div>
                      </div>
                    </div>

                    <div className={`px-4 py-2 rounded-lg font-bold text-sm ${config.color} ${config.bg} border ${config.border}`}>
                      {agent.status.toUpperCase()}
                    </div>
                  </div>

                  {!isLast && (
                    <div className="flex justify-center py-2">
                      <ArrowRight size={24} className="text-gray-300 rotate-90" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-gray-600">No workflow agents were returned for this claim.</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard label="Total Execution Time" value={totalExecutionTime} subtext="Live from backend" color="blue" />
        <MetricCard label="Total Tokens Used" value={totalTokens.toLocaleString()} subtext="Live usage" color="indigo" />
        <MetricCard label="Agents Executed" value={`${executedAgents} / ${workflow.length}`} subtext="Active vs idle" color="purple" />
        <MetricCard label="Success Rate" value={`${successRate}%`} subtext="Live agent outcomes" color="green" />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Agent Execution Details</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase">Agent</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase">Status</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase">Execution Time</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase">Tokens</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase">Model</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase">Cache Hit</th>
              </tr>
            </thead>
            <tbody>
              {workflow.map((agent) => {
                const config = statusConfig[agent.status];

                return (
                  <tr key={agent.name} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-4 px-4 font-medium text-gray-900">{agent.name}</td>
                    <td className="py-4 px-4">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium border ${config.bg} ${config.color} ${config.border}`}>
                        {agent.status}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-sm text-gray-700 font-mono">{agent.executionTime}</td>
                    <td className="py-4 px-4 text-sm text-gray-700">{agent.tokens > 0 ? agent.tokens.toLocaleString() : '-'}</td>
                    <td className="py-4 px-4 text-sm text-gray-600">{agent.model}</td>
                    <td className="py-4 px-4">
                      {agent.status === 'success' && <span className="text-xs text-green-600 font-medium">Yes</span>}
                      {agent.status === 'idle' && <span className="text-xs text-gray-400">-</span>}
                      {agent.status !== 'success' && agent.status !== 'idle' && (
                        <span className="text-xs text-amber-600 font-medium">No</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-3">Workflow Polling</h3>
          <p className="text-2xl font-bold text-blue-600">5s</p>
          <p className="text-sm text-gray-600 mt-1">Auto refresh interval</p>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl border border-purple-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-3">Selected Claim</h3>
          <p className="text-2xl font-bold text-purple-600">{selectedClaim?.id ?? claimId}</p>
          <p className="text-sm text-gray-600 mt-1">{selectedClaim?.policyNumber ?? 'Claim loaded from URL or fallback'}</p>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl border border-green-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-3">Backend Status</h3>
          <p className="text-2xl font-bold text-green-600">Live</p>
          <p className="text-sm text-gray-600 mt-1">Polling FastAPI workflow API</p>
        </div>
      </div>
    </div>
  );
}

interface MetricCardProps {
  label: string;
  value: string;
  subtext: string;
  color: string;
}

function MetricCard({ label, value, subtext, color }: MetricCardProps) {
  const colorClasses = {
    blue: 'from-blue-50 to-blue-100 border-blue-200 text-blue-700',
    indigo: 'from-indigo-50 to-indigo-100 border-indigo-200 text-indigo-700',
    purple: 'from-purple-50 to-purple-100 border-purple-200 text-purple-700',
    green: 'from-green-50 to-green-100 border-green-200 text-green-700',
  };

  return (
    <div className={`bg-gradient-to-br ${colorClasses[color as keyof typeof colorClasses]} rounded-xl border p-6`}>
      <p className="text-sm text-gray-600 mb-2">{label}</p>
      <p className="text-3xl font-bold text-gray-900 mb-1">{value}</p>
      <p className="text-xs text-gray-600">{subtext}</p>
    </div>
  );
}
