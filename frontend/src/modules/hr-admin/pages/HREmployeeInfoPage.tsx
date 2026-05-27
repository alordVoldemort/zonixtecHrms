import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../../components/layout';
import { Users, Search, RefreshCw, ArrowLeft, User } from 'lucide-react';
import { employeeInfoService, type EmployeeInfoForm } from '../../employee/services/employeeInfoService';
import EmployeeInfoFormPanel from '../../employee/components/EmployeeInfoFormPanel';

type Row = EmployeeInfoForm & {
  user_name: string;
  user_email: string;
  employee_id: string;
  role: string;
  department: string;
};

export function HREmployeeInfoPage() {
  const [rows, setRows]           = useState<Row[]>([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [selected, setSelected]   = useState<Row | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await employeeInfoService.getAll();
      if (res.success && res.data) setRows(res.data as Row[]);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const filtered = rows.filter(r =>
    (r.user_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (r.employee_id || '').toLowerCase().includes(search.toLowerCase()) ||
    (r.department || '').toLowerCase().includes(search.toLowerCase())
  );

  const roleLabel = (role: string) =>
    role.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

  if (selected) {
    return (
      <DashboardLayout role="hr_admin" title="Employee Information">
        <div className="flex flex-col gap-5">
          <button
            onClick={() => setSelected(null)}
            className="flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-gray-900 w-fit"
          >
            <ArrowLeft className="h-4 w-4" /> Back to list
          </button>
          <div className="flex items-center gap-3 px-1">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-100">
              <User className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <p className="font-bold text-gray-900">{selected.user_name}</p>
              <p className="text-xs text-gray-500">{selected.employee_id} · {roleLabel(selected.role)}</p>
            </div>
          </div>
          <EmployeeInfoFormPanel readOnly prefill={selected} employeeName={selected.user_name} />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="hr_admin" title="Employee Information">
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-500 via-orange-600 to-amber-600 p-6 text-white shadow-xl">
          <div className="absolute -top-10 -right-10 h-36 w-36 rounded-full bg-white/10 blur-3xl" />
          <div className="flex items-center justify-between relative">
            <div>
              <h1 className="text-2xl font-bold">Employee Information</h1>
              <p className="mt-1 text-sm text-orange-100">Personal, emergency, address &amp; bank details submitted by employees</p>
            </div>
            <button onClick={load} className="flex items-center gap-2 rounded-xl bg-white/20 hover:bg-white/30 px-4 py-2 text-sm font-semibold transition">
              <RefreshCw className="h-4 w-4" /> Refresh
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, employee ID or department…"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-white"
          />
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex justify-center items-center py-16">
            <RefreshCw className="h-7 w-7 animate-spin text-orange-500" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center">
            <Users className="mx-auto h-12 w-12 text-gray-300 mb-3" />
            <p className="text-gray-500 font-medium">No employee information found</p>
            <p className="text-xs text-gray-400 mt-1">Employees need to fill in their information from the Documents page.</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Employee</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Blood Group</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Phone</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Emergency Contact</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Bank</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map(row => (
                    <tr key={row.user_id ?? row.user_email} className="hover:bg-orange-50/30 transition">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-gray-900">{row.user_name}</p>
                        <p className="text-xs text-gray-400">{row.employee_id} · {row.department || '—'}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        {row.blood_group
                          ? <span className="inline-block rounded-full bg-red-50 border border-red-200 px-2 py-0.5 text-xs font-bold text-red-700">{row.blood_group.toUpperCase()}</span>
                          : <span className="text-gray-300 text-xs">—</span>}
                      </td>
                      <td className="px-5 py-3.5 text-gray-600">{row.personal_phone || '—'}</td>
                      <td className="px-5 py-3.5">
                        {row.emergency_name
                          ? <span>{row.emergency_name} <span className="text-gray-400 text-xs">({row.emergency_relation})</span></span>
                          : <span className="text-gray-300 text-xs">—</span>}
                      </td>
                      <td className="px-5 py-3.5 text-gray-600">{row.bank_name || '—'}</td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={() => setSelected(row)}
                          className="rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-200 px-3 py-1.5 text-xs font-semibold text-orange-700 transition"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
