import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../../components/layout';
import { Badge } from '../../../components/ui';
import { employeeService } from '../services';
import { getProfilePhotoUrl } from '../services/profileService';
import api from '../../../services/api';
import { 
  Users,
  User,
  Search,
  Edit2,
  Eye,
  UserPlus,
  Mail,
  Phone,
  RefreshCw,
  X,
  CheckCircle2,
  XCircle,
  Building2,
  Calendar,
  EyeOff,
  AlertCircle,
  Briefcase,
  LayoutGrid,
  Code2,
  TestTube2,
  Palette,
  BarChart3,
  Megaphone,
  Headphones,
  Settings,
  Globe
} from 'lucide-react';

interface Employee {
  id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  department_id: number | null;
  department_name: string;
  designation: string;
  role: string;
  joining_date: string;
  status: string;
  reporting_to: number | null;
  manager_first_name?: string;
  manager_last_name?: string;
  profile_photo?: string;
}

interface Department {
  id: number;
  name: string;
}

interface NewEmployeeForm {
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  password: string;
  department_id: string;
  designation: string;
  role: string;
  joining_date: string;
  reporting_to: string;
}

export const EmployeeManagement: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [managers, setManagers] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [selectedRole, setSelectedRole] = useState('all');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState<NewEmployeeForm>({
    employee_id: '',
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    password: '',
    department_id: '',
    designation: '',
    role: 'employee',
    joining_date: new Date().toISOString().split('T')[0],
    reporting_to: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [employeesRes, departmentsRes] = await Promise.all([
        api.get('/employees', { params: { per_page: 100 } }).catch(() => null),
        api.get('/departments').catch(() => null)
      ]);

      // Handle different response structures
      let empData: Employee[] = [];
      if (employeesRes && employeesRes.data) {
        if (Array.isArray(employeesRes.data)) {
          empData = employeesRes.data;
        } else if (employeesRes.data?.data) {
          if (Array.isArray(employeesRes.data.data)) {
            empData = employeesRes.data.data;
          } else if (employeesRes.data.data?.data && Array.isArray(employeesRes.data.data.data)) {
            empData = employeesRes.data.data.data;
          } else if (employeesRes.data.data?.items && Array.isArray(employeesRes.data.data.items)) {
            empData = employeesRes.data.data.items;
          }
        } else if (employeesRes.data?.items && Array.isArray(employeesRes.data.items)) {
          empData = employeesRes.data.items;
        }
      }
      
      // Validate and set employees
      if (Array.isArray(empData) && empData.length > 0) {
        setEmployees(empData);
      } else if (Array.isArray(empData)) {
        setEmployees([]);
        setError(null);
      } else {
        setEmployees([]);
        setError('Unable to load employees: unexpected data format from server.');
      }
      
      // Handle departments — merge API data with default departments
      const defaultDepartments: Department[] = [
        { id: -1, name: 'Development' },
        { id: -2, name: 'Testing' },
        { id: -3, name: 'UI/UX Design' },
        { id: -4, name: 'Graphic Designer' },
        { id: -5, name: 'Data Analysis' },
        { id: -6, name: 'Human Resources' },
        { id: -7, name: 'Engineering' },
        { id: -8, name: 'Marketing' },
        { id: -9, name: 'Sales' },
        { id: -10, name: 'Finance' },
        { id: -11, name: 'Operations' },
        { id: -12, name: 'DevOps' },
        { id: -13, name: 'Support' },
        { id: -14, name: 'IT' },
        { id: -15, name: 'Administration' },
        { id: -16, name: 'Management' },
      ];

      let deptData: Department[] = [];
      if (departmentsRes?.data) {
        if (Array.isArray(departmentsRes.data)) {
          deptData = departmentsRes.data;
        } else if (departmentsRes.data?.data) {
          deptData = Array.isArray(departmentsRes.data.data) ? departmentsRes.data.data : [];
        }
      }

      // Merge: use API departments first, then add any defaults not already present
      const apiDeptNames = new Set(deptData.map((d: Department) => d.name?.toLowerCase()));
      const missingDefaults = defaultDepartments.filter(d => !apiDeptNames.has(d.name.toLowerCase()));
      const mergedDepts = [...deptData, ...missingDefaults];
      setDepartments(mergedDepts);
      
      // Get managers (all employees that can be reporting managers)
      const managersRes = await api.get('/employees', { 
        params: { per_page: 100 } 
      }).catch(() => null);
      
      let mgrData: Employee[] = [];
      if (managersRes?.data) {
        if (Array.isArray(managersRes.data)) {
          mgrData = managersRes.data;
        } else if (managersRes.data?.data) {
          if (Array.isArray(managersRes.data.data)) {
            mgrData = managersRes.data.data;
          } else if (managersRes.data.data?.data && Array.isArray(managersRes.data.data.data)) {
            mgrData = managersRes.data.data.data;
          } else if (managersRes.data.data?.items && Array.isArray(managersRes.data.data.items)) {
            mgrData = managersRes.data.data.items;
          }
        } else if (managersRes.data?.items && Array.isArray(managersRes.data.items)) {
          mgrData = managersRes.data.items;
        }
      }
      setManagers(mgrData);

    } catch (err: unknown) {
      setError('Failed to load data: ' + ((err as { message?: string })?.message || 'Unknown error'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateEmployee = async () => {
    const isIntern = formData.role === 'intern';
    if ((!isIntern && !formData.employee_id) || !formData.first_name || !formData.last_name || !formData.email || !formData.password) {
      setError(isIntern
        ? 'Please fill all required fields (First Name, Last Name, Email, Password)'
        : 'Please fill all required fields (Employee ID, First Name, Last Name, Email, Password)');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const payload: Record<string, unknown> = {
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        role: formData.role,
        designation: formData.designation?.trim() || '',
        joining_date: formData.joining_date || new Date().toISOString().split('T')[0]
      };
      if (formData.employee_id.trim()) {
        payload.employee_id = formData.employee_id.trim();
      }

      if (formData.phone?.trim()) {
        payload.phone = formData.phone.trim();
      }
      if (formData.department_id) {
        let deptId = parseInt(formData.department_id);
        // If negative ID → it's a default dept not yet in DB, create it first
        if (deptId < 0) {
          const dept = departments.find(d => d.id === deptId);
          if (dept) {
            try {
              const code = dept.name.replace(/[^A-Za-z]/g, '').substring(0, 6).toUpperCase();
              const createRes = await api.post('/departments', { name: dept.name, code, description: `${dept.name} Department` });
              const newId = createRes.data?.data?.id || createRes.data?.id;
              if (newId) {
                deptId = newId;
              } else {
                // Department might already exist, try to find it
                const deptListRes = await api.get('/departments');
                const allDepts = Array.isArray(deptListRes.data) ? deptListRes.data : (deptListRes.data?.data || []);
                const existing = allDepts.find((d: Department) => d.name?.toLowerCase() === dept.name.toLowerCase());
                deptId = existing?.id || 0;
              }
            } catch {
              // Department might already exist - fetch and find it
              try {
                const deptListRes = await api.get('/departments');
                const allDepts = Array.isArray(deptListRes.data) ? deptListRes.data : (deptListRes.data?.data || []);
                const existing = allDepts.find((d: Department) => d.name?.toLowerCase() === dept.name.toLowerCase());
                deptId = existing?.id || 0;
              } catch { deptId = 0; }
            }
          }
        }
        if (deptId > 0) {
          payload.department_id = deptId;
        }
      }
      if (formData.reporting_to) {
        payload.reporting_to = parseInt(formData.reporting_to);
      }

      const response = await employeeService.createEmployee(payload as Parameters<typeof employeeService.createEmployee>[0]);

      if (response.success) {
        const emailSent = (response.data as unknown as Record<string, unknown>)?.email_sent;
        setSuccess(
          emailSent 
            ? `Employee created successfully! Welcome email sent to ${formData.email}` 
            : 'Employee created successfully! (Welcome email could not be sent)'
        );
        setShowAddModal(false);
        resetForm();
        fetchData();
        setTimeout(() => setSuccess(null), 3000);
      } else {
        setError(response.message || 'Failed to create employee');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { errors?: Record<string, string[]>; message?: string } } };
      if (e.response?.data?.errors) {
        const errorMessages = Object.values(e.response.data.errors).flat().join(', ');
        setError(errorMessages || 'Validation failed');
      } else {
        setError(e.response?.data?.message || 'Failed to create employee');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (employee: Employee, newStatus: string) => {
    try {
      await api.put(`/employees/${employee.id}/status`, { status: newStatus });
      setSuccess(`Employee status updated to ${newStatus}`);
      fetchData();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError('Failed to update status');
    }
  };

  const handleEditEmployee = (employee: Employee) => {
    setSelectedEmployee(employee);
    setFormData({
      employee_id: employee.employee_id,
      first_name: employee.first_name,
      last_name: employee.last_name,
      email: employee.email,
      phone: employee.phone || '',
      password: '',
      department_id: employee.department_id ? String(employee.department_id) : '',
      designation: employee.designation || '',
      role: employee.role,
      joining_date: employee.joining_date || '',
      reporting_to: employee.reporting_to ? String(employee.reporting_to) : ''
    });
    setShowEditModal(true);
  };

  const handleUpdateEmployee = async () => {
    if (!selectedEmployee) return;
    
    setIsSubmitting(true);
    setError(null);

    try {
      let resolvedDeptId: number | null = formData.department_id ? parseInt(formData.department_id) : null;
      
      // If negative ID → default dept not yet in DB, create it first
      if (resolvedDeptId && resolvedDeptId < 0) {
        const dept = departments.find(d => d.id === resolvedDeptId);
        if (dept) {
          try {
            const code = dept.name.replace(/[^A-Za-z]/g, '').substring(0, 6).toUpperCase();
            const createRes = await api.post('/departments', { name: dept.name, code, description: `${dept.name} Department` });
            const newId = createRes.data?.data?.id || createRes.data?.id;
            if (newId) {
              resolvedDeptId = newId;
            } else {
              const deptListRes = await api.get('/departments');
              const allDepts = Array.isArray(deptListRes.data) ? deptListRes.data : (deptListRes.data?.data || []);
              const existing = allDepts.find((d: Department) => d.name?.toLowerCase() === dept.name.toLowerCase());
              resolvedDeptId = existing?.id || null;
            }
          } catch {
            try {
              const deptListRes = await api.get('/departments');
              const allDepts = Array.isArray(deptListRes.data) ? deptListRes.data : (deptListRes.data?.data || []);
              const existing = allDepts.find((d: Department) => d.name?.toLowerCase() === dept.name.toLowerCase());
              resolvedDeptId = existing?.id || null;
            } catch { resolvedDeptId = null; }
          }
        }
      }

      const payload: Record<string, unknown> = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        phone: formData.phone || null,
        department_id: resolvedDeptId && resolvedDeptId > 0 ? resolvedDeptId : null,
        designation: formData.designation || null,
        reporting_to: formData.reporting_to ? parseInt(formData.reporting_to) : null
      };

      const response = await api.put(`/employees/${selectedEmployee.id}`, payload);
      
      if (response.data?.success || response.status === 200) {
        setSuccess('Employee updated successfully!');
        setShowEditModal(false);
        resetForm();
        setSelectedEmployee(null);
        fetchData();
        setTimeout(() => setSuccess(null), 3000);
      } else {
        setError(response.data?.message || 'Failed to update employee');
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to update employee');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      employee_id: '',
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      password: '',
      department_id: '',
      designation: '',
      role: 'employee',
      joining_date: new Date().toISOString().split('T')[0],
      reporting_to: ''
    });
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: 'success' | 'warning' | 'danger' | 'info'; label: string }> = {
      active: { variant: 'success', label: 'Active' },
      inactive: { variant: 'danger', label: 'Inactive' },
      on_leave: { variant: 'warning', label: 'On Leave' },
      terminated: { variant: 'danger', label: 'Terminated' }
    };
    const cfg = config[status] || { variant: 'info', label: status };
    return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
  };

  const getRoleBadge = (role: string) => {
    const config: Record<string, { color: string; label: string }> = {
      intern: { color: 'bg-teal-100 text-teal-700', label: 'Intern' },
      employee: { color: 'bg-gray-100 text-gray-700', label: 'Employee' },
      hr_executive: { color: 'bg-cyan-100 text-cyan-700', label: 'HR Executive' },
      team_lead: { color: 'bg-blue-100 text-blue-700', label: 'Team Lead' },
      manager: { color: 'bg-purple-100 text-purple-700', label: 'Manager' },
      hr_admin: { color: 'bg-emerald-100 text-emerald-700', label: 'HR Admin' },
      vp: { color: 'bg-violet-100 text-violet-700', label: 'Vice President' },
      super_admin: { color: 'bg-amber-100 text-amber-700', label: 'Super Admin' }
    };
    const cfg = config[role] || { color: 'bg-gray-100 text-gray-700', label: role };
    return <span className={`inline-flex items-center whitespace-nowrap px-2 py-1 text-xs font-medium rounded-full ${cfg.color}`}>{cfg.label}</span>;
  };

  const filteredEmployees = employees.filter(emp => {
    const matchesSearch = searchQuery === '' || 
      `${emp.first_name} ${emp.last_name}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.employee_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.email?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesDept = selectedDepartment === 'all' || 
      emp.department_name === selectedDepartment ||
      String(emp.department_id) === selectedDepartment;
    
    const matchesRole = selectedRole === 'all' || emp.role === selectedRole;
    
    return matchesSearch && matchesDept && matchesRole;
  });

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'N/A';
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const stats = {
    total: employees.length,
    active: employees.filter(e => e.status === 'active').length,
    onLeave: employees.filter(e => e.status === 'on_leave').length,
    inactive: employees.filter(e => e.status === 'inactive' || e.status === 'terminated').length
  };

  if (isLoading) {
    return (
      <DashboardLayout role="hr_admin" title="Employee Management">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4">
            <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin" />
            <p className="text-gray-500">Loading employees...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="hr_admin" title="Employee Management">
      <div className="flex flex-col gap-6">
        {/* Success/Error Messages */}
        {success && (
          <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-xl">
            <CheckCircle2 className="w-5 h-5 text-green-600" />
            <span className="text-green-700">{success}</span>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
            <XCircle className="w-5 h-5 text-red-600" />
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Debug Info */}
        {employees.length === 0 && !isLoading && !error && (
          <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
            <AlertCircle className="w-5 h-5 text-amber-600" />
            <div className="flex-1">
              <p className="text-amber-700 font-medium">No employees found</p>
              <p className="text-sm text-amber-600">The employee list is empty. Please check:</p>
              <ul className="text-xs text-amber-600 mt-2 ml-4 list-disc">
                <li>Employees have been created in the system</li>
                <li>Your API endpoint is responding correctly</li>
                <li>Backend service is running</li>
                <li>Open browser DevTools (F12) → Console to see detailed API response logs</li>
              </ul>
            </div>
            <button
              onClick={fetchData}
              className="px-3 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors text-sm font-medium whitespace-nowrap"
            >
              Retry
            </button>
          </div>
        )}

        {/* API Debug Panel - Development Mode */}
        {employees.length === 0 && !isLoading && import.meta.env.DEV && (
          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-xl">
            <details className="cursor-pointer">
              <summary className="text-sm font-medium text-blue-700">API Debug Information</summary>
              <div className="mt-3 space-y-2 text-xs font-mono text-blue-600 bg-white p-3 rounded border border-blue-100 max-h-64 overflow-y-auto">
                <div>API Base URL: {import.meta.env.VITE_API_URL || 'https://team.zonixtec.com/backend/api'}</div>
                <div>Endpoint: /employees</div>
                <div>Response Status: Check F12 Console for details</div>
                <div className="mt-2 text-blue-700">Troubleshooting Steps:</div>
                <div>1. Check browser console (F12) for API response</div>
                <div>2. Verify backend service is running</div>
                <div>3. Check network tab for failed requests</div>
                <div>4. Ensure auth token is valid</div>
              </div>
            </details>
          </div>
        )}

        {/* Header */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-800 p-4 sm:p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold truncate">Employee Management</h1>
              <p className="mt-0.5 sm:mt-1 text-sm sm:text-base text-emerald-100">Manage all employees in your organization</p>
            </div>
            <button
              onClick={() => setShowAddModal(true)}
              className="flex-shrink-0 flex items-center gap-2 px-3 sm:px-4 py-2 sm:py-2.5 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-xl transition-colors font-medium text-white text-sm"
            >
              <UserPlus className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden sm:inline">Add Employee</span>
              <span className="sm:hidden">Add</span>
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-4 sm:p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-blue-50 group-hover:bg-blue-100 transition-colors"></div>
            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm text-gray-500">Total</p>
                <p className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1 sm:mt-2">{stats.total}</p>
              </div>
              <div className="p-2 sm:p-3 bg-blue-50 rounded-xl group-hover:bg-blue-100 transition-colors">
                <Users className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-4 sm:p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-green-50 group-hover:bg-green-100 transition-colors"></div>
            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm text-gray-500">Active</p>
                <p className="text-2xl sm:text-3xl font-bold text-green-600 mt-1 sm:mt-2">{stats.active}</p>
              </div>
              <div className="p-2 sm:p-3 bg-green-50 rounded-xl group-hover:bg-green-100 transition-colors">
                <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-4 sm:p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-amber-50 group-hover:bg-amber-100 transition-colors"></div>
            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm text-gray-500">On Leave</p>
                <p className="text-2xl sm:text-3xl font-bold text-amber-600 mt-1 sm:mt-2">{stats.onLeave}</p>
              </div>
              <div className="p-2 sm:p-3 bg-amber-50 rounded-xl group-hover:bg-amber-100 transition-colors">
                <Calendar className="w-5 h-5 sm:w-6 sm:h-6 text-amber-600" />
              </div>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-4 sm:p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-red-50 group-hover:bg-red-100 transition-colors"></div>
            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm text-gray-500">Inactive</p>
                <p className="text-2xl sm:text-3xl font-bold text-red-600 mt-1 sm:mt-2">{stats.inactive}</p>
              </div>
              <div className="p-2 sm:p-3 bg-red-50 rounded-xl group-hover:bg-red-100 transition-colors">
                <XCircle className="w-5 h-5 sm:w-6 sm:h-6 text-red-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Department Filter Pills */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 sm:px-5 pt-4 sm:pt-5 pb-3">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-semibold text-gray-700">Filter by Department</h3>
            </div>
            {selectedDepartment !== 'all' && (
              <button
                onClick={() => setSelectedDepartment('all')}
                className="flex items-center gap-1 text-xs text-emerald-600 hover:text-emerald-700 font-medium"
              >
                <X className="w-3 h-3" /> Clear
              </button>
            )}
          </div>

          {/* Mobile: horizontal scroll row */}
          <div className="sm:hidden px-4 pb-4 overflow-x-auto scrollbar-hide">
            <div className="flex gap-2 w-max">
              <button
                onClick={() => setSelectedDepartment('all')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border flex-shrink-0 ${
                  selectedDepartment === 'all'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-gray-50 text-gray-700 border-gray-200'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                All
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  selectedDepartment === 'all' ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-600'
                }`}>{employees.length}</span>
              </button>

              {departments.map(dept => {
                const count = employees.filter(e => e.department_name === dept.name || String(e.department_id) === String(dept.id)).length;
                if (count === 0) return null;
                const isActive = selectedDepartment === dept.name;
                const deptKey = dept.name.toLowerCase();
                const deptConfig: Record<string, { icon: React.ComponentType<{className?: string}>, color: string, activeColor: string }> = {
                  development: { icon: Code2, color: 'bg-blue-50 text-blue-700 border-blue-200', activeColor: 'bg-blue-600 text-white border-blue-600' },
                  testing: { icon: TestTube2, color: 'bg-purple-50 text-purple-700 border-purple-200', activeColor: 'bg-purple-600 text-white border-purple-600' },
                  design: { icon: Palette, color: 'bg-pink-50 text-pink-700 border-pink-200', activeColor: 'bg-pink-600 text-white border-pink-600' },
                  designer: { icon: Palette, color: 'bg-pink-50 text-pink-700 border-pink-200', activeColor: 'bg-pink-600 text-white border-pink-600' },
                  'ui/ux design': { icon: Palette, color: 'bg-pink-50 text-pink-700 border-pink-200', activeColor: 'bg-pink-600 text-white border-pink-600' },
                  'graphic designer': { icon: Palette, color: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200', activeColor: 'bg-fuchsia-600 text-white border-fuchsia-600' },
                  'data analytics': { icon: BarChart3, color: 'bg-cyan-50 text-cyan-700 border-cyan-200', activeColor: 'bg-cyan-600 text-white border-cyan-600' },
                  'data analysis': { icon: BarChart3, color: 'bg-cyan-50 text-cyan-700 border-cyan-200', activeColor: 'bg-cyan-600 text-white border-cyan-600' },
                  marketing: { icon: Megaphone, color: 'bg-orange-50 text-orange-700 border-orange-200', activeColor: 'bg-orange-600 text-white border-orange-600' },
                  hr: { icon: Users, color: 'bg-emerald-50 text-emerald-700 border-emerald-200', activeColor: 'bg-emerald-600 text-white border-emerald-600' },
                  'human resources': { icon: Users, color: 'bg-emerald-50 text-emerald-700 border-emerald-200', activeColor: 'bg-emerald-600 text-white border-emerald-600' },
                  support: { icon: Headphones, color: 'bg-amber-50 text-amber-700 border-amber-200', activeColor: 'bg-amber-600 text-white border-amber-600' },
                  it: { icon: Settings, color: 'bg-slate-50 text-slate-700 border-slate-200', activeColor: 'bg-slate-600 text-white border-slate-600' },
                  sales: { icon: Globe, color: 'bg-green-50 text-green-700 border-green-200', activeColor: 'bg-green-600 text-white border-green-600' },
                  management: { icon: Users, color: 'bg-indigo-50 text-indigo-700 border-indigo-200', activeColor: 'bg-indigo-600 text-white border-indigo-600' },
                  administration: { icon: Users, color: 'bg-rose-50 text-rose-700 border-rose-200', activeColor: 'bg-rose-600 text-white border-rose-600' },
                  engineering: { icon: Settings, color: 'bg-sky-50 text-sky-700 border-sky-200', activeColor: 'bg-sky-600 text-white border-sky-600' },
                  finance: { icon: BarChart3, color: 'bg-teal-50 text-teal-700 border-teal-200', activeColor: 'bg-teal-600 text-white border-teal-600' },
                  operations: { icon: Settings, color: 'bg-stone-50 text-stone-700 border-stone-200', activeColor: 'bg-stone-600 text-white border-stone-600' },
                  devops: { icon: Code2, color: 'bg-violet-50 text-violet-700 border-violet-200', activeColor: 'bg-violet-600 text-white border-violet-600' },
                };
                const config = deptConfig[deptKey] || { icon: Building2, color: 'bg-gray-50 text-gray-700 border-gray-200', activeColor: 'bg-gray-700 text-white border-gray-700' };
                const DeptIcon = config.icon;
                return (
                  <button
                    key={dept.id}
                    onClick={() => setSelectedDepartment(isActive ? 'all' : dept.name)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border flex-shrink-0 ${
                      isActive ? `${config.activeColor} shadow-sm` : config.color
                    }`}
                  >
                    <DeptIcon className="w-3.5 h-3.5" />
                    {dept.name}
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-black/5 text-inherit'
                    }`}>{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Desktop: wrapping pills */}
          <div className="hidden sm:flex flex-wrap gap-1.5 px-4 pb-4">
            <button
              onClick={() => setSelectedDepartment('all')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border ${
                selectedDepartment === 'all'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-500/25'
                  : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100 hover:border-gray-300'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              All
              <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                selectedDepartment === 'all' ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-600'
              }`}>{employees.length}</span>
            </button>

            {departments.map(dept => {
              const count = employees.filter(e => e.department_name === dept.name || String(e.department_id) === String(dept.id)).length;
              if (count === 0) return null;
              const isActive = selectedDepartment === dept.name;
              const deptKey = dept.name.toLowerCase();

              const deptConfig: Record<string, { icon: React.ComponentType<{className?: string}>, color: string, activeColor: string, shadow: string }> = {
                development: { icon: Code2, color: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100', activeColor: 'bg-blue-600 text-white border-blue-600 shadow-blue-500/25', shadow: 'shadow-md' },
                testing: { icon: TestTube2, color: 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100', activeColor: 'bg-purple-600 text-white border-purple-600 shadow-purple-500/25', shadow: 'shadow-md' },
                design: { icon: Palette, color: 'bg-pink-50 text-pink-700 border-pink-200 hover:bg-pink-100', activeColor: 'bg-pink-600 text-white border-pink-600 shadow-pink-500/25', shadow: 'shadow-md' },
                designer: { icon: Palette, color: 'bg-pink-50 text-pink-700 border-pink-200 hover:bg-pink-100', activeColor: 'bg-pink-600 text-white border-pink-600 shadow-pink-500/25', shadow: 'shadow-md' },
                'ui/ux design': { icon: Palette, color: 'bg-pink-50 text-pink-700 border-pink-200 hover:bg-pink-100', activeColor: 'bg-pink-600 text-white border-pink-600 shadow-pink-500/25', shadow: 'shadow-md' },
                'graphic designer': { icon: Palette, color: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 hover:bg-fuchsia-100', activeColor: 'bg-fuchsia-600 text-white border-fuchsia-600 shadow-fuchsia-500/25', shadow: 'shadow-md' },
                'data analytics': { icon: BarChart3, color: 'bg-cyan-50 text-cyan-700 border-cyan-200 hover:bg-cyan-100', activeColor: 'bg-cyan-600 text-white border-cyan-600 shadow-cyan-500/25', shadow: 'shadow-md' },
                'data analysis': { icon: BarChart3, color: 'bg-cyan-50 text-cyan-700 border-cyan-200 hover:bg-cyan-100', activeColor: 'bg-cyan-600 text-white border-cyan-600 shadow-cyan-500/25', shadow: 'shadow-md' },
                marketing: { icon: Megaphone, color: 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100', activeColor: 'bg-orange-600 text-white border-orange-600 shadow-orange-500/25', shadow: 'shadow-md' },
                hr: { icon: Users, color: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100', activeColor: 'bg-emerald-600 text-white border-emerald-600 shadow-emerald-500/25', shadow: 'shadow-md' },
                'human resources': { icon: Users, color: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100', activeColor: 'bg-emerald-600 text-white border-emerald-600 shadow-emerald-500/25', shadow: 'shadow-md' },
                support: { icon: Headphones, color: 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100', activeColor: 'bg-amber-600 text-white border-amber-600 shadow-amber-500/25', shadow: 'shadow-md' },
                it: { icon: Settings, color: 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100', activeColor: 'bg-slate-600 text-white border-slate-600 shadow-slate-500/25', shadow: 'shadow-md' },
                sales: { icon: Globe, color: 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100', activeColor: 'bg-green-600 text-white border-green-600 shadow-green-500/25', shadow: 'shadow-md' },
                management: { icon: Users, color: 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100', activeColor: 'bg-indigo-600 text-white border-indigo-600 shadow-indigo-500/25', shadow: 'shadow-md' },
                administration: { icon: Users, color: 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100', activeColor: 'bg-rose-600 text-white border-rose-600 shadow-rose-500/25', shadow: 'shadow-md' },
                engineering: { icon: Settings, color: 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100', activeColor: 'bg-sky-600 text-white border-sky-600 shadow-sky-500/25', shadow: 'shadow-md' },
                finance: { icon: BarChart3, color: 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100', activeColor: 'bg-teal-600 text-white border-teal-600 shadow-teal-500/25', shadow: 'shadow-md' },
                operations: { icon: Settings, color: 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100', activeColor: 'bg-stone-600 text-white border-stone-600 shadow-stone-500/25', shadow: 'shadow-md' },
                devops: { icon: Code2, color: 'bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100', activeColor: 'bg-violet-600 text-white border-violet-600 shadow-violet-500/25', shadow: 'shadow-md' },
              };

              const config = deptConfig[deptKey] || { icon: Building2, color: 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100', activeColor: 'bg-gray-700 text-white border-gray-700 shadow-gray-500/25', shadow: 'shadow-md' };
              const DeptIcon = config.icon;

              return (
                <button
                  key={dept.id}
                  onClick={() => setSelectedDepartment(isActive ? 'all' : dept.name)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border ${
                    isActive ? `${config.activeColor} shadow-sm` : config.color
                  }`}
                >
                  <DeptIcon className="w-3.5 h-3.5" />
                  {dept.name}
                  <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-black/5 text-inherit'
                  }`}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Role Filter */}
        <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
            {/* Search */}
            <div className="flex-1 min-w-0 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name, ID, or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
              />
            </div>
            {/* Role filter + refresh row */}
            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="flex-1 sm:flex-none min-w-[130px] px-3 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm bg-white"
              >
                <option value="all">All Roles</option>
                <option value="intern">Intern</option>
                <option value="employee">Employee</option>
                <option value="team_lead">Team Lead</option>
                <option value="manager">Manager</option>
                <option value="hr_executive">HR Executive</option>
                <option value="hr_admin">HR Admin</option>
                <option value="vp">Vice President</option>
                <option value="super_admin">Super Admin</option>
              </select>
              {selectedDepartment !== 'all' && (
                <div className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-700">
                  <Building2 className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="font-medium truncate max-w-[120px]">{selectedDepartment}</span>
                  <button onClick={() => setSelectedDepartment('all')} className="ml-1 p-0.5 hover:bg-emerald-100 rounded flex-shrink-0">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <button
                onClick={fetchData}
                className="p-2.5 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors flex-shrink-0"
                title="Refresh"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Employees — mobile cards + desktop table */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          {filteredEmployees.length === 0 ? (
            <div className="p-12 text-center">
              <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900">No employees found</h3>
              <p className="text-gray-500 mt-1">Try adjusting your search or filters</p>
            </div>
          ) : (
            <>
              {/* ── Mobile cards (hidden on sm+) ── */}
              <div className="sm:hidden divide-y divide-gray-100">
                {filteredEmployees.map((employee) => (
                  <div key={employee.id} className="p-4 hover:bg-gray-50 transition-colors">
                    {/* Top row: avatar + name + actions */}
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 flex-shrink-0 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-semibold overflow-hidden">
                        {employee.profile_photo ? (
                          <img src={getProfilePhotoUrl(employee.profile_photo)!} className="w-full h-full object-cover" alt="" />
                        ) : (
                          employee.first_name?.charAt(0) || 'E'
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900 truncate">{employee.first_name} {employee.last_name}</p>
                        <p className="text-xs text-gray-400 truncate">{employee.employee_id} · {employee.email}</p>
                      </div>
                      {/* Action buttons top-right */}
                      <div className="flex items-center gap-0.5 flex-shrink-0">
                        <button
                          onClick={() => { setSelectedEmployee(employee); setShowViewModal(true); }}
                          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="View"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEditEmployee(employee)}
                          className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {employee.status === 'active' ? (
                          <button
                            onClick={() => handleStatusChange(employee, 'inactive')}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Deactivate"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleStatusChange(employee, 'active')}
                            className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                            title="Activate"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Detail rows — all labels aligned left, values right */}
                    <div className="mt-3 rounded-lg bg-gray-50 border border-gray-100 divide-y divide-gray-100 text-sm">
                      <div className="flex items-center justify-between px-3 py-2">
                        <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">Department</span>
                        <span className="text-xs text-gray-700 font-medium text-right">{employee.department_name || 'N/A'}</span>
                      </div>
                      <div className="flex items-center justify-between px-3 py-2">
                        <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">Designation</span>
                        <span className="text-xs text-gray-700 font-medium text-right">{employee.designation || 'N/A'}</span>
                      </div>
                      <div className="flex items-center justify-between px-3 py-2">
                        <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">Role</span>
                        <span>{getRoleBadge(employee.role)}</span>
                      </div>
                      <div className="flex items-center justify-between px-3 py-2">
                        <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">Status</span>
                        <span>{getStatusBadge(employee.status)}</span>
                      </div>
                      <div className="flex items-center justify-between px-3 py-2">
                        <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">Joined Date</span>
                        <span className="text-xs text-gray-700 font-medium whitespace-nowrap">{formatDate(employee.joining_date)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* ── Desktop table (hidden below sm) ── */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">Employee</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">Department</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">Role</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">Status</th>
                      <th className="hidden md:table-cell px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">Joined Date</th>
                      <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredEmployees.map((employee) => (
                      <tr key={employee.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 flex-shrink-0 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-semibold overflow-hidden">
                              {employee.profile_photo ? (
                                <img src={getProfilePhotoUrl(employee.profile_photo)!} className="w-full h-full object-cover" alt="" />
                              ) : (
                                employee.first_name?.charAt(0) || 'E'
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-gray-900 truncate">{employee.first_name} {employee.last_name}</p>
                              <p className="text-xs text-gray-500 truncate">{employee.employee_id} · {employee.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-gray-400 flex-shrink-0" />
                            <span className="text-sm text-gray-700">{employee.department_name || 'N/A'}</span>
                          </div>
                          <p className="text-xs text-gray-400 mt-0.5 pl-6">{employee.designation || 'N/A'}</p>
                        </td>
                        <td className="px-6 py-4">
                          {getRoleBadge(employee.role)}
                        </td>
                        <td className="px-6 py-4">
                          {getStatusBadge(employee.status)}
                        </td>
                        <td className="hidden md:table-cell px-6 py-4 text-sm text-gray-700 whitespace-nowrap">
                          {formatDate(employee.joining_date)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => { setSelectedEmployee(employee); setShowViewModal(true); }}
                              className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="View"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleEditEmployee(employee)}
                              className="p-2 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                              title="Edit"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            {employee.status === 'active' ? (
                              <button
                                onClick={() => handleStatusChange(employee, 'inactive')}
                                className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                title="Deactivate"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            ) : (
                              <button
                                onClick={() => handleStatusChange(employee, 'active')}
                                className="p-2 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                                title="Activate"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Add Employee Modal */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
              <div className="px-4 sm:px-6 py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
                <h2 className="text-base sm:text-xl font-bold text-gray-900">Add New Employee</h2>
                <button onClick={() => { setShowAddModal(false); resetForm(); }} className="p-1.5 hover:bg-gray-100 rounded-lg">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="p-4 sm:p-6 space-y-3 sm:space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Employee ID {formData.role === 'intern' ? <span className="text-gray-400 font-normal">(Optional)</span> : '*'}
                    </label>
                    <input
                      type="text"
                      value={formData.employee_id}
                      onChange={(e) => setFormData({...formData, employee_id: e.target.value})}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      placeholder={formData.role === 'intern' ? 'e.g. INT001 (auto-generated if blank)' : 'EMP001'}
                    />
                    {formData.role === 'intern' && (
                      <p className="text-xs text-teal-600 mt-1">Leave blank — a unique intern ID will be auto-generated.</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      placeholder="employee@company.com"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">First Name *</label>
                    <input
                      type="text"
                      value={formData.first_name}
                      onChange={(e) => setFormData({...formData, first_name: e.target.value})}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      placeholder="Zonixtec"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Last Name *</label>
                    <input
                      type="text"
                      value={formData.last_name}
                      onChange={(e) => setFormData({...formData, last_name: e.target.value})}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      placeholder="Zonixtec"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      placeholder="+91 98765 43210"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Password *</label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={formData.password}
                        onChange={(e) => setFormData({...formData, password: e.target.value})}
                        className="w-full px-4 py-2.5 pr-10 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                        placeholder="Min 8 characters"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                    <select
                      value={formData.department_id}
                      onChange={(e) => setFormData({...formData, department_id: e.target.value})}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white"
                    >
                      <option value="">Select Department</option>
                      {departments.map(dept => (
                        <option key={dept.id} value={dept.id}>{dept.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Designation</label>
                    <input
                      type="text"
                      value={formData.designation}
                      onChange={(e) => setFormData({...formData, designation: e.target.value})}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      placeholder="Software Engineer"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Role *</label>
                    <select
                      value={formData.role}
                      onChange={(e) => setFormData({...formData, role: e.target.value})}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white text-gray-900 font-medium hover:border-emerald-300 transition-colors"
                    >
                      <option value="intern">Intern</option>
                      <option value="employee">Employee</option>
                      <option value="team_lead">Team Lead</option>
                      <option value="manager">Manager</option>
                      <option value="hr_executive">HR Executive</option>
                      <option value="hr_admin">HR Admin</option>
                      <option value="vp">Vice President</option>
                    </select>
                    <p className="text-xs text-gray-500 mt-1">Select employee role/designation</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Reports To</label>
                    <select
                      value={formData.reporting_to}
                      onChange={(e) => setFormData({...formData, reporting_to: e.target.value})}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white text-gray-900 hover:border-emerald-300 transition-colors"
                    >
                      <option value="">Select Manager</option>
                      {managers && managers.length > 0 ? (
                        managers
                          .filter(mgr => ['team_lead', 'manager', 'hr_executive', 'hr_admin', 'vp', 'super_admin'].includes(mgr.role))
                          .map(mgr => (
                            <option key={mgr.id} value={mgr.id}>
                              {mgr.first_name} {mgr.last_name} ({mgr.role?.replace('_', ' ')})
                            </option>
                          ))
                      ) : (
                        <option value="">No employees available</option>
                      )}
                    </select>
                    <p className="text-xs text-gray-500 mt-1">Who does this employee report to?</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Joining Date</label>
                  <input
                    type="date"
                    value={formData.joining_date}
                    onChange={(e) => setFormData({...formData, joining_date: e.target.value})}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="px-4 sm:px-6 py-4 border-t border-gray-100 flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 bg-gray-50/50">
                <button
                  onClick={() => { setShowAddModal(false); resetForm(); }}
                  className="w-full sm:w-auto px-4 py-2.5 text-sm font-medium text-gray-700 border border-gray-200 bg-white rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateEmployee}
                  disabled={isSubmitting}
                  className="w-full sm:w-auto px-6 py-2.5 text-sm font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                  {isSubmitting ? 'Creating...' : 'Create Employee'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* View Employee Modal */}
        {showViewModal && selectedEmployee && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">

              {/* Header bar */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0">
                <h2 className="text-base font-semibold text-gray-800">Employee Details</h2>
                <button onClick={() => setShowViewModal(false)} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              {/* Scrollable body */}
              <div className="overflow-y-auto flex-1">

                {/* Profile hero */}
                <div className="bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-700 px-6 pt-6 pb-8 relative overflow-hidden">
                  <div className="absolute inset-0 bg-white/5 backdrop-blur-[1px]" />
                  <div className="relative flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl ring-2 ring-white/40 bg-white/20 flex items-center justify-center text-white text-2xl font-bold overflow-hidden flex-shrink-0">
                      {selectedEmployee.profile_photo ? (
                        <img src={getProfilePhotoUrl(selectedEmployee.profile_photo)!} className="w-full h-full object-cover" />
                      ) : (
                        <span>{selectedEmployee.first_name?.charAt(0) || 'E'}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-lg font-bold text-white leading-tight truncate">
                        {selectedEmployee.first_name} {selectedEmployee.last_name}
                      </h3>
                      <p className="text-emerald-100 text-sm mt-0.5 truncate">{selectedEmployee.designation || 'No designation'}</p>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        {getRoleBadge(selectedEmployee.role)}
                        {getStatusBadge(selectedEmployee.status)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Info cards */}
                <div className="px-6 py-5 space-y-4">

                  {/* Row 1 — Employee ID + Phone */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex items-start gap-3 p-3.5 bg-gray-50 rounded-xl border border-gray-100">
                      <div className="p-2 bg-emerald-100 rounded-lg flex-shrink-0">
                        <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0" /></svg>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wide">Employee ID</p>
                        <p className="text-sm font-semibold text-gray-800 mt-0.5">{selectedEmployee.employee_id || 'N/A'}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-3.5 bg-gray-50 rounded-xl border border-gray-100">
                      <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
                        <Phone className="w-4 h-4 text-blue-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wide">Phone</p>
                        <p className="text-sm font-semibold text-gray-800 mt-0.5 truncate">{selectedEmployee.phone || 'N/A'}</p>
                      </div>
                    </div>
                  </div>

                  {/* Email — full width */}
                  <div className="flex items-start gap-3 p-3.5 bg-gray-50 rounded-xl border border-gray-100">
                    <div className="p-2 bg-violet-100 rounded-lg flex-shrink-0">
                      <Mail className="w-4 h-4 text-violet-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wide">Email</p>
                      <p className="text-sm font-semibold text-gray-800 mt-0.5 break-all">{selectedEmployee.email}</p>
                    </div>
                  </div>

                  {/* Row 2 — Department + Joining Date */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex items-start gap-3 p-3.5 bg-gray-50 rounded-xl border border-gray-100">
                      <div className="p-2 bg-amber-100 rounded-lg flex-shrink-0">
                        <Building2 className="w-4 h-4 text-amber-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wide">Department</p>
                        <p className="text-sm font-semibold text-gray-800 mt-0.5 truncate">{selectedEmployee.department_name || 'N/A'}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-3.5 bg-gray-50 rounded-xl border border-gray-100">
                      <div className="p-2 bg-pink-100 rounded-lg flex-shrink-0">
                        <Calendar className="w-4 h-4 text-pink-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wide">Joined On</p>
                        <p className="text-sm font-semibold text-gray-800 mt-0.5">{formatDate(selectedEmployee.joining_date)}</p>
                      </div>
                    </div>
                  </div>

                  {/* Reports To — full width */}
                  <div className="flex items-start gap-3 p-3.5 bg-gray-50 rounded-xl border border-gray-100">
                    <div className="p-2 bg-cyan-100 rounded-lg flex-shrink-0">
                      <Users className="w-4 h-4 text-cyan-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wide">Reports To</p>
                      <p className="text-sm font-semibold text-gray-800 mt-0.5">
                        {selectedEmployee.manager_first_name
                          ? `${selectedEmployee.manager_first_name} ${selectedEmployee.manager_last_name}`
                          : 'N/A'}
                      </p>
                    </div>
                  </div>

                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 flex-shrink-0 bg-gray-50/50">
                <button
                  onClick={() => setShowViewModal(false)}
                  className="px-4 py-2 text-sm font-medium bg-white text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Close
                </button>
                <button
                  onClick={() => { setShowViewModal(false); handleEditEmployee(selectedEmployee); }}
                  className="px-4 py-2 text-sm font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors flex items-center gap-1.5"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Edit Employee
                </button>
              </div>

            </div>
          </div>
        )}

        {/* Edit Employee Modal */}
        {showEditModal && selectedEmployee && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
              <div className="px-4 sm:px-6 py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
                <h2 className="text-base sm:text-xl font-bold text-gray-900">Edit Employee</h2>
                <button onClick={() => { setShowEditModal(false); resetForm(); setSelectedEmployee(null); }} className="p-1.5 hover:bg-gray-100 rounded-lg">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 sm:p-6 space-y-5">
                {/* Basic Information */}
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Basic Information
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">First Name *</label>
                      <input
                        type="text"
                        value={formData.first_name}
                        onChange={(e) => setFormData({...formData, first_name: e.target.value})}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Last Name *</label>
                      <input
                        type="text"
                        value={formData.last_name}
                        onChange={(e) => setFormData({...formData, last_name: e.target.value})}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Contact Information */}
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    Contact Information
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({...formData, email: e.target.value})}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                      <input
                        type="text"
                        value={formData.phone}
                        onChange={(e) => setFormData({...formData, phone: e.target.value})}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Work Information */}
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <Briefcase className="w-4 h-4" />
                    Work Information
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                      <select
                        value={formData.department_id}
                        onChange={(e) => setFormData({...formData, department_id: e.target.value})}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      >
                        <option value="">Select Department</option>
                        {departments.map(dept => (
                          <option key={dept.id} value={dept.id}>{dept.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Designation</label>
                      <input
                        type="text"
                        value={formData.designation}
                        onChange={(e) => setFormData({...formData, designation: e.target.value})}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Team Assignment - This is the key field for assigning to Team Lead */}
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <h3 className="text-sm font-semibold text-blue-800 mb-4 flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    Team Assignment (Reports To)
                  </h3>
                  <p className="text-xs text-blue-600 mb-3">
                    Assign this employee to a Team Lead or Manager. They will appear in that person's team for task assignment and management.
                  </p>
                  <select
                    value={formData.reporting_to}
                    onChange={(e) => setFormData({...formData, reporting_to: e.target.value})}
                    className="w-full px-4 py-2.5 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                  >
                    <option value="">No Reporting Manager</option>
                    {managers.filter(m => ['team_lead', 'manager', 'hr_executive', 'hr_admin', 'vp', 'super_admin'].includes(m.role)).map(mgr => (
                      <option key={mgr.id} value={mgr.id}>
                        {mgr.first_name} {mgr.last_name} ({mgr.role?.replace('_', ' ').toUpperCase()})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="px-4 sm:px-6 py-4 border-t border-gray-100 flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 bg-gray-50/50">
                <button
                  onClick={() => { setShowEditModal(false); resetForm(); setSelectedEmployee(null); }}
                  className="w-full sm:w-auto px-4 py-2.5 text-sm font-medium text-gray-700 border border-gray-200 bg-white rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateEmployee}
                  disabled={isSubmitting}
                  className="w-full sm:w-auto px-6 py-2.5 text-sm font-medium bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-lg hover:from-emerald-600 hover:to-teal-600 disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default EmployeeManagement;
