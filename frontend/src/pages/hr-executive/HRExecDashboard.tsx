import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout';
import { useAuthStore } from '../../store';
import { recruitmentService, type RecruitmentStats } from '../../services/recruitmentService';
import PunchSection from '../../components/dashboard/PunchSection';
import {
  Users, UserPlus, UserCheck, UserX, Clock, Send,
  TrendingUp, ArrowRight, Briefcase, CalendarCheck
} from 'lucide-react';

const HRExecDashboard = () => {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<RecruitmentStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    recruitmentService.getStats()
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const statCards = stats ? [
    { label: 'Total Candidates', value: stats.total, icon: Users, color: 'bg-slate-100 text-slate-600' },
    { label: 'New This Month', value: stats.this_month, icon: UserPlus, color: 'bg-slate-100 text-slate-600' },
    { label: 'In Progress', value: stats.in_progress, icon: Clock, color: 'bg-slate-100 text-slate-600' },
    { label: 'Selected', value: stats.selected, icon: UserCheck, color: 'bg-slate-100 text-slate-600' },
    { label: 'Offer Sent', value: stats.offer_sent, icon: Send, color: 'bg-slate-100 text-slate-600' },
    { label: 'Joined', value: stats.joined, icon: Briefcase, color: 'bg-slate-100 text-slate-600' },
    { label: 'Rejected', value: stats.rejected, icon: UserX, color: 'bg-slate-100 text-slate-600' },
    { label: 'Upcoming Joinings', value: stats.upcoming_joinings, icon: CalendarCheck, color: 'bg-slate-100 text-slate-600' },
  ] : [];

  const statusColor: Record<string, string> = {
    new: 'bg-blue-50 text-blue-700',
    in_progress: 'bg-amber-50 text-amber-700',
    selected: 'bg-emerald-50 text-emerald-700',
    rejected: 'bg-red-50 text-red-700',
    offer_sent: 'bg-purple-50 text-purple-700',
    joined: 'bg-teal-50 text-teal-700',
    withdrawn: 'bg-slate-100 text-slate-600',
  };

  return (
    <DashboardLayout title="HR Executive Dashboard" role={user?.role || 'hr_executive'}>
      <div className="flex flex-col gap-6">
        {/* Welcome */}
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.name?.split(' ')[0] || 'HR Executive'}
          </h1>
          <p className="text-slate-500 mt-1">Recruitment overview and pipeline status</p>
        </div>

        {/* Punch Section */}
        <PunchSection />

        {/* Stats Grid */}
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white border border-gray-200 rounded-lg p-5 animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-24 mb-3" />
                <div className="h-8 bg-gray-200 rounded w-16" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {statCards.map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="bg-white border border-gray-200 rounded-lg p-5">
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-lg ${color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-semibold text-slate-900">{value}</p>
                    <p className="text-sm text-slate-500">{label}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Quick Actions + Recent Candidates */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Quick Actions */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-4">Quick Actions</h2>
            <div className="flex flex-col gap-3">
              <Link
                to="/hr-exec/recruitment"
                className="flex items-center justify-between px-4 py-3 bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition-colors"
              >
                <span className="flex items-center gap-2 text-sm font-medium">
                  <UserPlus className="w-4 h-4" /> Add Candidate
                </span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/hr-exec/employees"
                className="flex items-center justify-between px-4 py-3 border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <span className="flex items-center gap-2 text-sm font-medium">
                  <Users className="w-4 h-4" /> Employee Directory
                </span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Recent Candidates */}
          <div className="lg:col-span-2 bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Recent Candidates</h2>
              <Link to="/hr-exec/recruitment" className="text-sm text-slate-500 hover:text-slate-800 flex items-center gap-1">
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-gray-100">
              {stats?.recent?.length ? stats.recent.map(c => (
                <div key={c.id} className="flex items-center justify-between px-6 py-3.5 hover:bg-slate-50 transition-colors">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{c.full_name}</p>
                    <p className="text-xs text-slate-400">{c.position}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${statusColor[c.overall_status] || 'bg-slate-100 text-slate-600'}`}>
                      {c.overall_status.replace(/_/g, ' ')}
                    </span>
                    <TrendingUp className="w-3.5 h-3.5 text-slate-300" />
                  </div>
                </div>
              )) : (
                <div className="px-6 py-10 text-center text-sm text-slate-400">
                  No candidates yet. Start by adding one!
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export { HRExecDashboard };
export default HRExecDashboard;
