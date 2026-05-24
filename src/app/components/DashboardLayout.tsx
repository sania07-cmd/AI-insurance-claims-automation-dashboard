import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import {
  LayoutDashboard,
  FileText,
  AlertTriangle,
  CheckCircle,
  FileSearch,
  Activity,
  User,
  Shield
} from 'lucide-react';

interface DashboardLayoutProps {
  children: ReactNode;
}

interface NavItem {
  path: string;
  icon: React.ElementType;
  label: string;
}

interface NavSection {
  title: string;
  icon: React.ElementType;
  items: NavItem[];
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const location = useLocation();

  const navSections: NavSection[] = [
    {
      title: 'User Portal',
      icon: User,
      items: [
        { path: '/submit', icon: FileText, label: 'Submit Claim' },
        { path: '/claims', icon: FileSearch, label: 'Active Claims' },
        { path: '/monitoring', icon: Activity, label: 'Agent Monitoring' },
      ]
    },
    {
      title: 'Admin Portal',
      icon: Shield,
      items: [
        { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
        { path: '/fraud', icon: AlertTriangle, label: 'Fraud Detection' },
        { path: '/review', icon: CheckCircle, label: 'Human Review' },
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                AI Insurance Claims Automation Platform
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                LangGraph-powered intelligent claims processing system
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm font-medium">
                PolicyPulse v2.0
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-r border-gray-200 min-h-[calc(100vh-73px)] sticky top-[73px]">
          <nav className="p-4 space-y-6">
            {navSections.map((section) => {
              const SectionIcon = section.icon;
              return (
                <div key={section.title}>
                  {/* Section Header */}
                  <div className="flex items-center gap-2 px-4 py-2 mb-2">
                    <SectionIcon size={16} className="text-gray-500" />
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                      {section.title}
                    </span>
                  </div>

                  {/* Section Items */}
                  <div className="space-y-1">
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = location.pathname === item.path;
                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                            isActive
                              ? 'bg-blue-50 text-blue-700'
                              : 'text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          <Icon size={20} />
                          <span className="font-medium">{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
