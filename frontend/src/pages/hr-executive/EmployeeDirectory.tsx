import { useState, useEffect, type ReactNode } from 'react';
import { DashboardLayout } from '../../components/layout';
import { useAuthStore } from '../../store';
import { recruitmentService } from '../../services/recruitmentService';
import { getProfilePhotoUrl } from '../../services/profileService';
import api from '../../services/api';
import {
  Search, Users, X, Mail, Phone, MapPin, Briefcase, Calendar,
  Building2, FileText, Download, User, ShieldCheck, ChevronDown
} from 'lucide-react';

interface Employee {
  id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string | null;
  gender: string | null;
  address: string | null;
  role: string;
  designation: string;
  joining_date: string;
  status: string;
  profile_photo: string | null;
  blood_group: string | null;
  emergency_contact: string | null;
  emergency_contact_name: string | null;
  department_name: string | null;
}

const humanize = (s: string) => s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

const EmployeeDirectory = () => {
  const { user } = useAuthStore();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [departments, setDepartments] = useState<{ id: number; name: string }[]>([]);
  const [selected, setSelected] = useState<Employee | null>(null);
  const [docs, setDocs] = useState<any[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);

  useEffect(() => {
    api.get('/departments').then(r => setDepartments(r.data?.data?.departments || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    recruitmentService.getEmployees({ search, department_id: deptFilter })
      .then(data => {
        if (Array.isArray(data)) {
          setEmployees(data);
        } else {
          setEmployees([]);
        }
      })
      .catch(() => {
        setEmployees([]);
      })
      .finally(() => setLoading(false));
  }, [search, deptFilter]);

  const openEmployee = async (emp: Employee) => {
    setSelected(emp);
    setDocsLoading(true);
    try {
      const d = await recruitmentService.getEmployeeDocuments(emp.id);
      setDocs(d);
    } catch { setDocs([]); }
    setDocsLoading(false);
  };

  return (
    <DashboardLayout title="Employee Directory" role={user?.role || 'hr_executive'}>
      <div className="flex flex-col gap-5">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Employee Directory</h1>
          <p className="text-slate-500 text-sm mt-0.5">View all employee information and documents</p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, email, employee ID…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
            />
          </div>
          <div className="relative">
            <select
              value={deptFilter}
              onChange={e => setDeptFilter(e.target.value)}
              className="appearance-none border border-slate-200 rounded-lg pl-4 pr-10 py-2.5 text-sm text-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-300"
            >
              <option value="">All Departments</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[...Array(9)].map((_, i) => (
              <div key={i} className="bg-white border border-gray-200 rounded-lg p-5 animate-pulse">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-11 h-11 rounded-full bg-gray-200" />
                  <div>
                    <div className="h-4 bg-gray-200 rounded w-32 mb-1.5" />
                    <div className="h-3 bg-gray-100 rounded w-24" />
                  </div>
                </div>
                <div className="h-3 bg-gray-200 rounded w-40 mb-2" />
                <div className="h-3 bg-gray-200 rounded w-28" />
              </div>
            ))}
          </div>
        ) : employees.length === 0 ? (
          <div className="text-center py-20">
            <Users className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            <p className="text-slate-400 text-sm">No employees found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {employees.map(emp => (
              <div
                key={emp.id}
                onClick={() => openEmployee(emp)}
                className="bg-white border border-gray-200 rounded-lg p-5 hover:border-slate-400 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-11 h-11 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-semibold text-sm overflow-hidden">
                    {emp.profile_photo ? (
                      <img src={getProfilePhotoUrl(emp.profile_photo)!} className="w-full h-full rounded-full object-cover" />
                    ) : (
                      `${emp.first_name?.[0] || ''}${emp.last_name?.[0] || ''}`
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{emp.first_name} {emp.last_name}</p>
                    <p className="text-xs text-slate-400">{emp.employee_id} · {emp.designation || emp.role}</p>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <p className="text-xs text-slate-500 flex items-center gap-1.5"><Mail className="w-3 h-3" /> {emp.email}</p>
                  <p className="text-xs text-slate-500 flex items-center gap-1.5"><Building2 className="w-3 h-3" /> {emp.department_name || '—'}</p>
                  <p className="text-xs text-slate-500 flex items-center gap-1.5"><Calendar className="w-3 h-3" /> Joined {emp.joining_date || '—'}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ════════ Employee Detail Modal ════════ */}
        {selected && (
          <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 overflow-y-auto">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl my-8">
              {/* header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold overflow-hidden">
                    {selected.profile_photo ? (
                      <img src={getProfilePhotoUrl(selected.profile_photo)!} className="w-full h-full rounded-full object-cover" />
                    ) : (
                      `${selected.first_name?.[0] || ''}${selected.last_name?.[0] || ''}`
                    )}
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">{selected.first_name} {selected.last_name}</h2>
                    <p className="text-xs text-slate-400">{selected.employee_id} · {selected.designation}</p>
                  </div>
                </div>
                <button onClick={() => { setSelected(null); setDocs([]); }} className="p-1.5 rounded hover:bg-slate-100"><X className="w-5 h-5 text-slate-500" /></button>
              </div>

              <div className="px-6 py-5 max-h-[72vh] overflow-y-auto">
                {/* Status */}
                <div className="flex items-center gap-2 mb-5">
                  <span className={`inline-block px-2.5 py-1 text-xs font-medium rounded-full ${
                    selected.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                  }`}>{humanize(selected.status)}</span>
                  <span className="inline-block px-2.5 py-1 text-xs font-medium rounded-full bg-slate-100 text-slate-600">{humanize(selected.role)}</span>
                </div>

                {/* Personal Info */}
                <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Personal Information</h3>
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <InfoItem icon={<Mail className="w-3.5 h-3.5" />} label="Email" value={selected.email} />
                  <InfoItem icon={<Phone className="w-3.5 h-3.5" />} label="Phone" value={selected.phone || '—'} />
                  <InfoItem icon={<Calendar className="w-3.5 h-3.5" />} label="Date of Birth" value={selected.date_of_birth || '—'} />
                  <InfoItem icon={<User className="w-3.5 h-3.5" />} label="Gender" value={humanize(selected.gender || '—')} />
                  <InfoItem icon={<MapPin className="w-3.5 h-3.5" />} label="Address" value={selected.address || '—'} />
                  <InfoItem icon={<ShieldCheck className="w-3.5 h-3.5" />} label="Blood Group" value={selected.blood_group || '—'} />
                </div>

                {/* Employment Info */}
                <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Employment Details</h3>
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <InfoItem icon={<Building2 className="w-3.5 h-3.5" />} label="Department" value={selected.department_name || '—'} />
                  <InfoItem icon={<Briefcase className="w-3.5 h-3.5" />} label="Designation" value={selected.designation || '—'} />
                  <InfoItem icon={<Calendar className="w-3.5 h-3.5" />} label="Joining Date" value={selected.joining_date || '—'} />
                  <InfoItem icon={<ShieldCheck className="w-3.5 h-3.5" />} label="Role" value={humanize(selected.role)} />
                </div>

                {/* Emergency Contact */}
                {(selected.emergency_contact || selected.emergency_contact_name) && (
                  <>
                    <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Emergency Contact</h3>
                    <div className="grid grid-cols-2 gap-4 mb-6">
                      <InfoItem icon={<User className="w-3.5 h-3.5" />} label="Name" value={selected.emergency_contact_name || '—'} />
                      <InfoItem icon={<Phone className="w-3.5 h-3.5" />} label="Phone" value={selected.emergency_contact || '—'} />
                    </div>
                  </>
                )}

                {/* Documents */}
                <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Documents & Certificates</h3>
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  {docsLoading ? (
                    <div className="py-8 text-center text-sm text-slate-400 animate-pulse">Loading documents…</div>
                  ) : docs.length > 0 ? (
                    <div className="divide-y divide-gray-100">
                      {docs.map((doc: any) => (
                        <div key={doc.id} className="flex items-center justify-between px-4 py-3 hover:bg-slate-50 transition-colors">
                          <div className="flex items-center gap-3">
                            <FileText className="w-4 h-4 text-slate-400" />
                            <div>
                              <p className="text-sm font-medium text-slate-700">{doc.title || doc.file_name || 'Document'}</p>
                              <p className="text-xs text-slate-400">{doc.type ? humanize(doc.type) : 'File'} · {new Date(doc.created_at).toLocaleDateString()}</p>
                            </div>
                          </div>
                          {doc.file_path && (
                            <a href={`${api.defaults.baseURL?.replace('/api', '')}/${doc.file_path}`} target="_blank" rel="noreferrer" className="p-1.5 rounded hover:bg-slate-100">
                              <Download className="w-4 h-4 text-slate-500" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center py-10 text-sm text-slate-400">No documents available for this employee</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

const InfoItem = ({ icon, label, value }: { icon: ReactNode; label: string; value: string }) => (
  <div className="flex items-start gap-2">
    <div className="p-1.5 bg-slate-100 rounded text-slate-500 mt-0.5">{icon}</div>
    <div>
      <p className="text-[10px] uppercase text-slate-400 font-semibold">{label}</p>
      <p className="text-sm text-slate-700">{value}</p>
    </div>
  </div>
);

export { EmployeeDirectory };
export default EmployeeDirectory;
