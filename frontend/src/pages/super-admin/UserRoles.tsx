import { useState, useEffect, useCallback, useRef } from 'react';
import { DashboardLayout } from '../../components/layout';
import { Button } from '../../components/ui';
import { getProfilePhotoUrl } from '../../services/profileService';
import api from '../../services/api';
import {
  Users, UserPlus, Search, Edit2, Trash2, Shield,
  Building2, CheckCircle2, XCircle, RefreshCw,
  ChevronLeft, ChevronRight, X, AlertTriangle,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────
type RoleValue = 'intern' | 'employee' | 'team_lead' | 'manager' | 'hr_executive' | 'hr_admin' | 'vp' | 'super_admin';
type StatusValue = 'active' | 'inactive' | 'on_leave' | 'terminated';

interface Employee {
  id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  designation: string | null;
  role: RoleValue;
  status: StatusValue;
  department_id: number | null;
  department_name: string | null;
  joining_date: string | null;
  profile_photo: string | null;
  manager_first_name: string | null;
  manager_last_name: string | null;
}

interface Department { id: number; name: string; code: string; }

interface Pagination {
  current_page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

interface SummaryStats { total: number; active: number; admins: number; inactive: number; }

interface AddForm {
  first_name: string; last_name: string; email: string; employee_id: string;
  phone: string; designation: string; role: string; department_id: string;
  password: string; joining_date: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Admin', hr_admin: 'HR Admin', hr_executive: 'HR Executive',
  vp: 'VP', manager: 'Manager', team_lead: 'Team Lead', employee: 'Employee', intern: 'Intern',
};

const ROLE_COLORS: Record<string, string> = {
  super_admin: 'bg-purple-100 text-purple-700', hr_admin: 'bg-blue-100 text-blue-700',
  hr_executive: 'bg-cyan-100 text-cyan-700', vp: 'bg-indigo-100 text-indigo-700',
  manager: 'bg-green-100 text-green-700', team_lead: 'bg-amber-100 text-amber-700',
  employee: 'bg-gray-100 text-gray-700', intern: 'bg-pink-100 text-pink-700',
};

const AVATAR_COLORS = ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-amber-500', 'bg-pink-500', 'bg-indigo-500'];
const avatarColor = (s: string) => AVATAR_COLORS[s.charCodeAt(0) % AVATAR_COLORS.length];
const initials = (f: string, l: string) => (f[0] + (l[0] ?? '')).toUpperCase();
const fmtDate = (d: string | null) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const INITIAL_ADD: AddForm = {
  first_name: '', last_name: '', email: '', employee_id: '',
  phone: '', designation: '', role: 'employee', department_id: '',
  password: '', joining_date: '',
};

// ─── Component ────────────────────────────────────────────────────────────────
export const UserRoles: React.FC = () => {
  const [employees, setEmployees]   = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [stats, setStats]           = useState<SummaryStats>({ total: 0, active: 0, admins: 0, inactive: 0 });
  const [pagination, setPagination] = useState<Pagination>({ current_page: 1, per_page: 20, total: 0, total_pages: 1 });
  const [isLoading, setIsLoading]   = useState(true);
  const [isTableLoading, setIsTableLoading] = useState(false);

  // Filters
  const [search, setSearch]         = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Modals
  const [showAdd, setShowAdd]                   = useState(false);
  const [editEmployee, setEditEmployee]         = useState<Employee | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState<Employee | null>(null);

  // Add form
  const [addForm, setAddForm]   = useState<AddForm>(INITIAL_ADD);
  const [addError, setAddError] = useState('');
  const [addLoading, setAddLoading] = useState(false);

  // Edit form
  const [editRole, setEditRole]     = useState<RoleValue>('employee');
  const [editStatus, setEditStatus] = useState<StatusValue>('active');
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError]   = useState('');

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Fetch summary stats (parallel, on mount + refresh) ──
  const fetchSummary = useCallback(async () => {
    try {
      const [totalRes, activeRes, adminRes, deptRes] = await Promise.all([
        api.get('/employees?per_page=1'),
        api.get('/employees?per_page=1&status=active'),
        api.get('/employees?per_page=1&role=super_admin,hr_admin,vp'),
        api.get('/departments'),
      ]);
      const totalPag  = totalRes.data?.data?.pagination;
      const activePag = activeRes.data?.data?.pagination;
      const adminPag  = adminRes.data?.data?.pagination;
      setStats({
        total:    totalPag?.total  ?? 0,
        active:   activePag?.total ?? 0,
        admins:   adminPag?.total  ?? 0,
        inactive: Math.max(0, (totalPag?.total ?? 0) - (activePag?.total ?? 0)),
      });
      const deptData = deptRes.data?.data;
      setDepartments(Array.isArray(deptData) ? deptData : []);
    } catch { /* non-critical */ }
  }, []);

  // ── Fetch employees list ──
  const fetchEmployees = useCallback(async (page = 1) => {
    setIsTableLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), per_page: '20' });
      if (search)       params.append('search', search);
      if (roleFilter)   params.append('role', roleFilter);
      if (deptFilter)   params.append('department_id', deptFilter);
      if (statusFilter) params.append('status', statusFilter);
      const res = await api.get(`/employees?${params.toString()}`);
      const d = res.data?.data;
      setEmployees(Array.isArray(d?.items) ? d.items : []);
      if (d?.pagination) setPagination(d.pagination);
    } catch { setEmployees([]); }
    finally { setIsTableLoading(false); }
  }, [search, roleFilter, deptFilter, statusFilter]);

  // ── Initial load ──
  useEffect(() => {
    Promise.all([fetchSummary(), fetchEmployees(1)]).finally(() => setIsLoading(false));
  }, []);

  // ── Re-fetch when dropdown filters change ──
  useEffect(() => {
    if (isLoading) return;
    setCurrentPage(1);
    fetchEmployees(1);
  }, [roleFilter, deptFilter, statusFilter]);

  // ── Debounced search ──
  const handleSearchChange = (val: string) => {
    setSearch(val);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { setCurrentPage(1); fetchEmployees(1); }, 400);
  };

  const goToPage = (pg: number) => { setCurrentPage(pg); fetchEmployees(pg); };

  const clearFilters = () => { setSearch(''); setRoleFilter(''); setDeptFilter(''); setStatusFilter(''); };

  // ── Add user ──
  const handleAddUser = async () => {
    setAddError('');
    if (!addForm.first_name || !addForm.last_name || !addForm.email || !addForm.employee_id || !addForm.password) {
      setAddError('Please fill all required fields.'); return;
    }
    setAddLoading(true);
    try {
      await api.post('/employees', { ...addForm, department_id: addForm.department_id || null, joining_date: addForm.joining_date || undefined });
      setShowAdd(false);
      setAddForm(INITIAL_ADD);
      fetchSummary();
      fetchEmployees(currentPage);
    } catch (err: unknown) { setAddError((err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Failed to create user.'); }
    finally { setAddLoading(false); }
  };

  // ── Edit role/status ──
  const openEdit = (emp: Employee) => {
    setEditEmployee(emp); setEditRole(emp.role); setEditStatus(emp.status); setEditError('');
  };

  const handleEditSave = async () => {
    if (!editEmployee) return;
    setEditLoading(true); setEditError('');
    try {
      const ops: Promise<any>[] = [];
      if (editRole   !== editEmployee.role)   ops.push(api.put(`/employees/${editEmployee.id}/role`,   { role: editRole }));
      if (editStatus !== editEmployee.status) ops.push(api.put(`/employees/${editEmployee.id}/status`, { status: editStatus }));
      if (ops.length === 0) { setEditEmployee(null); return; }
      await Promise.all(ops);
      setEditEmployee(null);
      fetchSummary(); fetchEmployees(currentPage);
    } catch (err: unknown) { setEditError((err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Update failed.'); }
    finally { setEditLoading(false); }
  };

  // ── Deactivate ──
  const handleDeactivate = async (emp: Employee) => {
    try {
      await api.delete(`/employees/${emp.id}`);
      setConfirmDeactivate(null);
      fetchSummary(); fetchEmployees(currentPage);
    } catch { setConfirmDeactivate(null); }
  };

  // ── Status badge ──
  const statusBadge = (s: StatusValue) => {
    const cfg: Record<StatusValue, { css: string; label: string; Icon: typeof CheckCircle2 }> = {
      active:     { css: 'bg-green-100 text-green-700', label: 'Active',     Icon: CheckCircle2 },
      inactive:   { css: 'bg-red-100 text-red-600',     label: 'Inactive',   Icon: XCircle },
      on_leave:   { css: 'bg-amber-100 text-amber-700', label: 'On Leave',   Icon: RefreshCw },
      terminated: { css: 'bg-gray-100 text-gray-500',   label: 'Terminated', Icon: XCircle },
    };
    const { css, label, Icon } = cfg[s] ?? cfg.inactive;
    return <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${css}`}><Icon className="w-3 h-3"/>{label}</span>;
  };

  if (isLoading) return (
    <DashboardLayout role="super_admin" title="User & Role Management">
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-4">
          <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
          <p className="text-gray-500">Loading users...</p>
        </div>
      </div>
    </DashboardLayout>
  );

  const hasFilters = !!(search || roleFilter || deptFilter || statusFilter);

  return (
    <DashboardLayout role="super_admin" title="User & Role Management">
      <div className="flex flex-col gap-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">User & Role Management</h1>
            <p className="text-gray-500 mt-1">Manage all users, roles, and access permissions</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => { fetchSummary(); fetchEmployees(currentPage); }}
              className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors"
            >
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
            <Button variant="primary" onClick={() => setShowAdd(true)}>
              <UserPlus className="w-4 h-4 mr-2" /> Add User
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {([
            { label: 'Total Users',  value: stats.total,    bg: 'bg-blue-50',   color: 'text-blue-600',   Icon: Users },
            { label: 'Active',       value: stats.active,   bg: 'bg-green-50',  color: 'text-green-600',  Icon: CheckCircle2 },
            { label: 'Inactive',     value: stats.inactive, bg: 'bg-red-50',    color: 'text-red-500',    Icon: XCircle },
            { label: 'Admins',       value: stats.admins,   bg: 'bg-purple-50', color: 'text-purple-600', Icon: Shield },
          ] as const).map((s, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${s.bg}`}><s.Icon className={`w-5 h-5 ${s.color}`}/></div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{s.value}</p>
                  <p className="text-sm text-gray-500">{s.label}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text" placeholder="Search by name, email or employee ID..."
                value={search} onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}
                className="px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm min-w-[130px]">
                <option value="">All Roles</option>
                {Object.entries(ROLE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
              <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}
                className="px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm min-w-[150px]">
                <option value="">All Departments</option>
                {departments.map(d => <option key={d.id} value={String(d.id)}>{d.name}</option>)}
              </select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm min-w-[120px]">
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="on_leave">On Leave</option>
                <option value="terminated">Terminated</option>
              </select>
              {hasFilters && (
                <button onClick={clearFilters}
                  className="flex items-center gap-1 px-3 py-2.5 text-sm text-red-500 border border-red-200 rounded-lg hover:bg-red-50 transition-colors">
                  <X className="w-4 h-4" /> Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">User</th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Role</th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Department</th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Joined</th>
                  <th className="text-right px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {isTableLoading ? (
                  <tr><td colSpan={6} className="py-16 text-center">
                    <RefreshCw className="w-6 h-6 text-blue-400 animate-spin mx-auto mb-2" />
                    <p className="text-sm text-gray-400">Loading...</p>
                  </td></tr>
                ) : employees.length === 0 ? (
                  <tr><td colSpan={6} className="py-16 text-center">
                    <Users className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                    <p className="text-sm text-gray-400">{hasFilters ? 'No users match your filters' : 'No users found'}</p>
                  </td></tr>
                ) : employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-full ${avatarColor(emp.first_name)} flex items-center justify-center text-white font-semibold text-sm overflow-hidden flex-shrink-0`}>
                          {emp.profile_photo
                            ? <img src={getProfilePhotoUrl(emp.profile_photo)!} alt="" className="w-full h-full object-cover"
                                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                            : initials(emp.first_name, emp.last_name)
                          }
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 text-sm">{emp.first_name} {emp.last_name}</p>
                          <p className="text-xs text-gray-400">{emp.email}</p>
                          <p className="text-xs text-gray-400 font-mono">{emp.employee_id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${ROLE_COLORS[emp.role] ?? 'bg-gray-100 text-gray-700'}`}>
                        <Shield className="w-3 h-3" />{ROLE_LABELS[emp.role] ?? emp.role}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {emp.department_name
                        ? <div className="flex items-center gap-1.5 text-sm text-gray-600"><Building2 className="w-3.5 h-3.5 text-gray-400"/>{emp.department_name}</div>
                        : <span className="text-xs text-gray-400">—</span>}
                    </td>
                    <td className="px-6 py-4">{statusBadge(emp.status)}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{fmtDate(emp.joining_date)}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openEdit(emp)} title="Edit role / status"
                          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                          <Edit2 className="w-4 h-4"/>
                        </button>
                        {emp.status !== 'inactive' && emp.status !== 'terminated' && (
                          <button onClick={() => setConfirmDeactivate(emp)} title="Deactivate user"
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                            <Trash2 className="w-4 h-4"/>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-6 py-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-sm text-gray-500">
              Showing <span className="font-medium">{employees.length}</span> of <span className="font-medium">{pagination.total}</span> users
            </p>
            {pagination.total_pages > 1 && (
              <div className="flex items-center gap-1">
                <button onClick={() => goToPage(currentPage - 1)} disabled={currentPage === 1}
                  className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                  <ChevronLeft className="w-4 h-4"/>
                </button>
                {Array.from({ length: Math.min(5, pagination.total_pages) }, (_, i) => {
                  const pg = Math.max(1, Math.min(currentPage - 2, pagination.total_pages - 4)) + i;
                  return (
                    <button key={pg} onClick={() => goToPage(pg)}
                      className={`min-w-[36px] h-9 rounded-lg text-sm font-medium transition-colors ${pg === currentPage ? 'bg-blue-600 text-white' : 'border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                      {pg}
                    </button>
                  );
                })}
                <button onClick={() => goToPage(currentPage + 1)} disabled={currentPage >= pagination.total_pages}
                  className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                  <ChevronRight className="w-4 h-4"/>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Add User Modal ──────────────────────────────────────────────────── */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
              <h2 className="text-lg font-semibold text-gray-900">Add New User</h2>
              <button onClick={() => setShowAdd(false)} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="w-5 h-5 text-gray-400"/>
              </button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              {addError && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0"/>{addError}
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">First Name <span className="text-red-500">*</span></label>
                  <input type="text" value={addForm.first_name} onChange={(e) => setAddForm(f => ({ ...f, first_name: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" placeholder="First name"/>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Last Name <span className="text-red-500">*</span></label>
                  <input type="text" value={addForm.last_name} onChange={(e) => setAddForm(f => ({ ...f, last_name: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" placeholder="Last name"/>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email Address <span className="text-red-500">*</span></label>
                <input type="email" value={addForm.email} onChange={(e) => setAddForm(f => ({ ...f, email: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" placeholder="user@company.com"/>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Employee ID <span className="text-red-500">*</span></label>
                  <input type="text" value={addForm.employee_id} onChange={(e) => setAddForm(f => ({ ...f, employee_id: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" placeholder="e.g. EMP001"/>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Password <span className="text-red-500">*</span></label>
                  <input type="password" value={addForm.password} onChange={(e) => setAddForm(f => ({ ...f, password: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" placeholder="Min 8 characters"/>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input type="tel" value={addForm.phone} onChange={(e) => setAddForm(f => ({ ...f, phone: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" placeholder="+91 XXXXX XXXXX"/>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Designation</label>
                  <input type="text" value={addForm.designation} onChange={(e) => setAddForm(f => ({ ...f, designation: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" placeholder="e.g. Software Engineer"/>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Role <span className="text-red-500">*</span></label>
                  <select value={addForm.role} onChange={(e) => setAddForm(f => ({ ...f, role: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm">
                    {Object.entries(ROLE_LABELS).filter(([v]) => v !== 'super_admin').map(([v, l]) => (
                      <option key={v} value={v}>{l}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                  <select value={addForm.department_id} onChange={(e) => setAddForm(f => ({ ...f, department_id: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm">
                    <option value="">No Department</option>
                    {departments.map(d => <option key={d.id} value={String(d.id)}>{d.name}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Joining Date</label>
                <input type="date" value={addForm.joining_date} onChange={(e) => setAddForm(f => ({ ...f, joining_date: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"/>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3 flex-shrink-0">
              <Button variant="outline" onClick={() => setShowAdd(false)} disabled={addLoading}>Cancel</Button>
              <Button variant="primary" onClick={handleAddUser} disabled={addLoading}>
                {addLoading ? <RefreshCw className="w-4 h-4 mr-2 animate-spin"/> : <UserPlus className="w-4 h-4 mr-2"/>}
                {addLoading ? 'Creating...' : 'Create User'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Edit Role / Status Modal ────────────────────────────────────────── */}
      {editEmployee && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Edit User</h2>
              <button onClick={() => setEditEmployee(null)} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="w-5 h-5 text-gray-400"/>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                <div className={`w-10 h-10 rounded-full ${avatarColor(editEmployee.first_name)} flex items-center justify-center text-white font-semibold text-sm flex-shrink-0`}>
                  {initials(editEmployee.first_name, editEmployee.last_name)}
                </div>
                <div>
                  <p className="font-medium text-gray-900 text-sm">{editEmployee.first_name} {editEmployee.last_name}</p>
                  <p className="text-xs text-gray-400">{editEmployee.email}</p>
                </div>
              </div>
              {editError && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0"/>{editError}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <select value={editRole} onChange={(e) => setEditRole(e.target.value as RoleValue)}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm">
                  {Object.entries(ROLE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select value={editStatus} onChange={(e) => setEditStatus(e.target.value as StatusValue)}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm">
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="on_leave">On Leave</option>
                  <option value="terminated">Terminated</option>
                </select>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setEditEmployee(null)} disabled={editLoading}>Cancel</Button>
              <Button variant="primary" onClick={handleEditSave} disabled={editLoading}>
                {editLoading && <RefreshCw className="w-4 h-4 mr-2 animate-spin"/>}
                {editLoading ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Confirm Deactivate Modal ────────────────────────────────────────── */}
      {confirmDeactivate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-red-100 rounded-xl flex-shrink-0">
                <AlertTriangle className="w-6 h-6 text-red-600"/>
              </div>
              <h2 className="text-lg font-semibold text-gray-900">Deactivate User</h2>
            </div>
            <p className="text-gray-600 text-sm mb-6">
              Are you sure you want to deactivate <strong>{confirmDeactivate.first_name} {confirmDeactivate.last_name}</strong>?
              They will lose access to the system immediately.
            </p>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setConfirmDeactivate(null)}>Cancel</Button>
              <button onClick={() => handleDeactivate(confirmDeactivate)}
                className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors">
                Deactivate
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default UserRoles;