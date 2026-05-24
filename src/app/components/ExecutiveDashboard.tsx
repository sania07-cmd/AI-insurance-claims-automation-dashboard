import { useEffect, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  FileText,
  AlertCircle,
  CheckCircle,
  DollarSign,
  Clock,
  ArrowRight,
  MoreVertical,
  RefreshCw,
} from 'lucide-react';
import {
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Link } from 'react-router';
import type { ClaimStatus, ClaimSummary } from '../../types/claim';
import type { DashboardKPIs, PipelineStage, ClaimsPerDayPoint, StatusDistributionItem } from '../../types/dashboard';
import {
  formatApiError,
  getClaims,
  getClaimsPerDay,
  getDashboardKPIs,
  getPipeline,
  getStatusDistribution,
} from '../../services/api';
import { EmptyState, LoadingSkeleton, LoadingSpinner } from './ui/loading';

interface DashboardState {
  kpis: DashboardKPIs;
  pipeline: PipelineStage[];
  claimsPerDay: ClaimsPerDayPoint[];
  statusDistribution: StatusDistributionItem[];
  recentClaims: ClaimSummary[];
}

export function ExecutiveDashboard() {
  const [data, setData] = useState<DashboardState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const loadDashboard = async () => {
      try {
        setError(null);
        const [kpis, pipeline, statusDistribution, claimsPerDay, claims] = await Promise.all([
          getDashboardKPIs(),
          getPipeline(),
          getStatusDistribution(),
          getClaimsPerDay(),
          getClaims(),
        ]);

        if (!mounted) {
          return;
        }

        const recentClaims = [...claims]
          .sort((left, right) => new Date(right.submissionDate).getTime() - new Date(left.submissionDate).getTime())
          .slice(0, 5);

        setData({ kpis, pipeline, claimsPerDay, statusDistribution, recentClaims });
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

    void loadDashboard();

    return () => {
      mounted = false;
    };
  }, []);

  const statusBadgeClass = (status: ClaimStatus) => {
    const classes: Record<ClaimStatus, string> = {
      processing: 'bg-blue-50 text-blue-700 border-blue-200',
      pending_review: 'bg-amber-50 text-amber-700 border-amber-200',
      approved: 'bg-green-50 text-green-700 border-green-200',
      rejected: 'bg-red-50 text-red-700 border-red-200',
    };
    return classes[status] || classes.processing;
  };

  const loadingState = (
    <div className="space-y-6">
      <LoadingSpinner label="Loading dashboard..." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="bg-white rounded-xl border border-gray-200 p-5">
            <LoadingSkeleton lines={2} />
          </div>
        ))}
      </div>
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <LoadingSkeleton lines={4} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-6"><LoadingSkeleton lines={6} /></div>
        <div className="bg-white rounded-xl border border-gray-200 p-6"><LoadingSkeleton lines={6} /></div>
      </div>
    </div>
  );

  if (loading) {
    return loadingState;
  }

  if (error || !data) {
    return (
      <EmptyState
        title="Unable to load dashboard data"
        description={error ?? 'No dashboard data is available right now.'}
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

  const { kpis, pipeline, claimsPerDay, statusDistribution, recentClaims } = data;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KPICard title="Total Claims" value={kpis.totalClaims.toLocaleString()} trend={12} icon={FileText} color="blue" />
        <KPICard title="Active Claims" value={kpis.activeClaims.toLocaleString()} trend={-3} icon={Clock} color="indigo" />
        <KPICard title="Pending Reviews" value={kpis.pendingReviews.toLocaleString()} trend={5} icon={AlertCircle} color="amber" />
        <KPICard title="Auto Approved" value={kpis.autoApproved.toLocaleString()} trend={18} icon={CheckCircle} color="green" />
        <KPICard title="Fraud Alerts" value={kpis.fraudAlerts.toLocaleString()} trend={-8} icon={AlertCircle} color="red" />
        <KPICard title="Total Settlement" value={`$${(kpis.totalSettlement / 1000000).toFixed(1)}M`} trend={15} icon={DollarSign} color="green" />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Claims Pipeline</h2>
        <div className="grid grid-cols-1 lg:grid-cols-7 gap-3">
          {pipeline.map((stage, idx) => (
            <div key={stage.stage}>
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-100">
                <div className="text-xs font-medium text-gray-600 mb-2">{stage.stage}</div>
                <div className="text-2xl font-bold text-gray-900 mb-1">{stage.count}</div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="text-xs text-green-600 font-medium">{stage.successRate}%</div>
                  {stage.queue > 0 && <div className="text-xs text-amber-600">Queue: {stage.queue}</div>}
                </div>
                <div className="w-full bg-gray-200 rounded-full h-1.5">
                  <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: `${stage.successRate}%` }} />
                </div>
              </div>
              {idx < pipeline.length - 1 && (
                <div className="hidden lg:flex items-center justify-center mt-8">
                  <ArrowRight size={20} className="text-gray-400" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Claims Processed Per Day</h2>
          <div style={{ width: '100%', height: 250 }}>
            <ResponsiveContainer key="line-chart-container">
              <LineChart data={claimsPerDay} margin={{ top: 5, right: 5, left: 5, bottom: 5 }} id="line-chart-unique">
                <CartesianGrid key="grid" strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis key="x-axis" dataKey="date" stroke="#9ca3af" fontSize={12} />
                <YAxis key="y-axis" stroke="#9ca3af" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Line type="monotone" dataKey="claims" stroke="#3b82f6" strokeWidth={3} dot={{ fill: '#3b82f6', r: 4 }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Claim Status Distribution</h2>
          <div style={{ width: '100%', height: 250 }}>
            <ResponsiveContainer key="pie-chart-container">
              <PieChart margin={{ top: 0, right: 0, left: 0, bottom: 0 }} id="pie-chart-unique">
                <Pie
                  data={statusDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={2}
                  dataKey="value"
                  nameKey="name"
                  isAnimationActive={false}
                >
                  {statusDistribution.map((entry) => (
                    <Cell key={entry.id} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 space-y-2">
            {statusDistribution.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-gray-700">{item.name}</span>
                </div>
                <span className="font-medium text-gray-900">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">AI Performance Metrics</h2>
        <div className="flex items-center justify-around">
          <GaugeMetric label="Fraud Detection Accuracy" value={94.7} color="green" />
          <GaugeMetric label="Document OCR Accuracy" value={98.2} color="blue" />
          <GaugeMetric label="Image Analysis Confidence" value={91.3} color="indigo" />
          <GaugeMetric label="Auto-Approval Rate" value={65.2} color="amber" />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">Recent Claims</h2>
          <Link to="/claims" className="text-sm text-blue-600 hover:text-blue-700 font-medium">
            View All →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase">Claim ID</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase">Policy Number</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase">Status</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase">Fraud Score</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase">Demanded</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase">Granted</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase">Submitted</th>
                <th className="text-right py-3 px-4 text-xs font-semibold text-gray-600 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {recentClaims.map((claim) => (
                <tr key={claim.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-4 px-4">
                    <Link to={`/claims/${claim.id}`} className="font-mono text-sm text-blue-600 hover:text-blue-700">
                      {claim.id}
                    </Link>
                  </td>
                  <td className="py-4 px-4 text-sm text-gray-700">{claim.policyNumber}</td>
                  <td className="py-4 px-4">
                    <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium border ${statusBadgeClass(claim.status)}`}>
                      {claim.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-semibold text-sm ${
                          claim.fraudScore > 70 ? 'text-red-600' : claim.fraudScore > 40 ? 'text-amber-600' : 'text-green-600'
                        }`}
                      >
                        {claim.fraudScore}
                      </span>
                      <span className="text-xs text-gray-500">/100</span>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-sm font-medium text-gray-900">${claim.demandedAmount.toLocaleString()}</td>
                  <td className="py-4 px-4 text-sm font-medium text-gray-900">
                    {claim.grantedAmount !== null ? `$${claim.grantedAmount.toLocaleString()}` : '-'}
                  </td>
                  <td className="py-4 px-4 text-sm text-gray-600">{new Date(claim.submissionDate).toLocaleDateString()}</td>
                  <td className="py-4 px-4 text-right">
                    <button className="p-1 hover:bg-gray-100 rounded">
                      <MoreVertical size={18} className="text-gray-500" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

interface KPICardProps {
  title: string;
  value: string;
  trend: number;
  icon: React.ElementType;
  color: string;
}

function KPICard({ title, value, trend, icon: Icon, color }: KPICardProps) {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    amber: 'bg-amber-50 text-amber-600',
    green: 'bg-green-50 text-green-600',
    red: 'bg-red-50 text-red-600',
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-center justify-between mb-3">
        <div className={`p-2.5 rounded-lg ${colorClasses[color as keyof typeof colorClasses]}`}>
          <Icon size={20} />
        </div>
        {trend !== 0 && (
          <div className={`flex items-center gap-1 text-xs font-medium ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
            {trend > 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <div className="text-2xl font-bold text-gray-900 mb-1">{value}</div>
      <div className="text-xs text-gray-600">{title}</div>
    </div>
  );
}

interface GaugeMetricProps {
  label: string;
  value: number;
  color: string;
}

function GaugeMetric({ label, value, color }: GaugeMetricProps) {
  const colorClasses = {
    green: 'text-green-600',
    blue: 'text-blue-600',
    indigo: 'text-indigo-600',
    amber: 'text-amber-600',
  };

  const strokeColors = {
    green: '#10b981',
    blue: '#3b82f6',
    indigo: '#6366f1',
    amber: '#f59e0b',
  };

  const circumference = 2 * Math.PI * 45;
  const strokeDashoffset = circumference - (value / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-32 h-32">
        <svg className="transform -rotate-90 w-32 h-32">
          <circle cx="64" cy="64" r="45" stroke="#e5e7eb" strokeWidth="10" fill="none" />
          <circle
            cx="64"
            cy="64"
            r="45"
            stroke={strokeColors[color as keyof typeof strokeColors]}
            strokeWidth="10"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`text-2xl font-bold ${colorClasses[color as keyof typeof colorClasses]}`}>
            {value}%
          </span>
        </div>
      </div>
      <div className="text-sm text-gray-700 text-center mt-3 max-w-[140px]">{label}</div>
    </div>
  );
}
