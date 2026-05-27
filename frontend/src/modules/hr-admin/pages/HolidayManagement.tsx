import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../../components/layout';
import { Badge } from '../../../components/ui';
import api from '../../../services/api';
import { 
  Calendar,
  Plus,
  Edit2,
  Trash2,
  Search,
  RefreshCw,
  XCircle,
  CheckCircle2,
  PartyPopper,
  Building2,
  Star,
  X
} from 'lucide-react';
import { format, parseISO } from 'date-fns';

interface Holiday {
  id: number;
  name: string;
  date: string;
  type: 'national' | 'company' | 'optional';
  description: string;
}

export const HolidayManagement: React.FC = () => {
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  const [showModal, setShowModal] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState<Holiday | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [selectedType, setSelectedType] = useState('all');

  const [formData, setFormData] = useState({
    name: '',
    date: '',
    type: 'national',
    description: ''
  });

  useEffect(() => {
    fetchHolidays();
  }, [selectedYear]);

  const fetchHolidays = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await api.get('/holidays', { params: { year: selectedYear } });
      const data = response.data?.data || [];
      setHolidays(Array.isArray(data) ? data : []);
    } catch {
      setError('Failed to load holidays');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenModal = (holiday?: Holiday) => {
    if (holiday) {
      setEditingHoliday(holiday);
      setFormData({
        name: holiday.name,
        date: holiday.date,
        type: holiday.type,
        description: holiday.description || ''
      });
    } else {
      setEditingHoliday(null);
      setFormData({ name: '', date: '', type: 'national', description: '' });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingHoliday(null);
    setFormData({ name: '', date: '', type: 'national', description: '' });
  };

  const handleSave = async () => {
    if (!formData.name || !formData.date) {
      setError('Please fill all required fields');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      if (editingHoliday) {
        await api.put(`/holidays/${editingHoliday.id}`, formData);
        setSuccess('Holiday updated successfully');
      } else {
        await api.post('/holidays', formData);
        setSuccess('Holiday added successfully');
      }
      handleCloseModal();
      fetchHolidays();
    } catch {
      setError('Failed to save holiday');
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setSuccess(null), 3000);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this holiday?')) return;

    try {
      await api.delete(`/holidays/${id}`);
      setSuccess('Holiday deleted successfully');
      fetchHolidays();
    } catch (err) {
      setError('Failed to delete holiday');
    }
    setTimeout(() => setSuccess(null), 3000);
  };

  const getTypeBadge = (type: string) => {
    const config: Record<string, { variant: 'success' | 'info' | 'warning', icon: React.ReactNode }> = {
      national: { variant: 'success', icon: <PartyPopper className="w-3 h-3 mr-1" /> },
      company: { variant: 'info', icon: <Building2 className="w-3 h-3 mr-1" /> },
      optional: { variant: 'warning', icon: <Star className="w-3 h-3 mr-1" /> }
    };
    const { variant, icon } = config[type] || { variant: 'warning', icon: null };
    return (
      <Badge variant={variant} className="flex items-center">
        {icon}
        {type.charAt(0).toUpperCase() + type.slice(1)}
      </Badge>
    );
  };

  const filteredHolidays = holidays.filter(holiday => {
    const matchesSearch = holiday.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = selectedType === 'all' || holiday.type === selectedType;
    const matchesYear = new Date(holiday.date).getFullYear().toString() === selectedYear;
    return matchesSearch && matchesType && matchesYear;
  });

  const groupedHolidays = filteredHolidays.reduce((acc, holiday) => {
    try {
      const month = format(parseISO(holiday.date), 'MMMM');
      if (!acc[month]) acc[month] = [];
      acc[month].push(holiday);
    } catch {
      // Skip invalid dates
    }
    return acc;
  }, {} as Record<string, Holiday[]>);

  // Stats
  const stats = {
    total: filteredHolidays.length,
    national: filteredHolidays.filter(h => h.type === 'national').length,
    company: filteredHolidays.filter(h => h.type === 'company').length,
    optional: filteredHolidays.filter(h => h.type === 'optional').length
  };

  if (isLoading) {
    return (
      <DashboardLayout role="hr_admin" title="Holiday Management">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4">
            <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin" />
            <p className="text-gray-500">Loading holidays...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="hr_admin" title="Holiday Management">
      <div className="flex flex-col gap-6">
        {/* Success/Error Messages */}
        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" />
            {success}
          </div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2">
            <XCircle className="w-5 h-5" />
            {error}
          </div>
        )}

        {/* Page Header */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold">Holiday Management</h1>
                <p className="mt-1 text-emerald-100">Manage company holidays and calendar</p>
              </div>
              <button 
                onClick={() => handleOpenModal()}
                className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-xl transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Holiday
              </button>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-blue-50 group-hover:bg-blue-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total Holidays</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">{stats.total}</p>
                <div className="mt-2 flex items-center gap-1 text-sm text-blue-600">
                  <Calendar className="w-4 h-4" />
                  <span>In {selectedYear}</span>
                </div>
              </div>
              <div className="p-3 bg-blue-50 rounded-xl group-hover:bg-blue-100 transition-colors">
                <Calendar className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-green-50 group-hover:bg-green-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">National Holidays</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">{stats.national}</p>
                <div className="mt-2 flex items-center gap-1 text-sm text-green-600">
                  <PartyPopper className="w-4 h-4" />
                  <span>Government declared</span>
                </div>
              </div>
              <div className="p-3 bg-green-50 rounded-xl group-hover:bg-green-100 transition-colors">
                <PartyPopper className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-purple-50 group-hover:bg-purple-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Company Holidays</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">{stats.company}</p>
                <div className="mt-2 flex items-center gap-1 text-sm text-purple-600">
                  <Building2 className="w-4 h-4" />
                  <span>Organization specific</span>
                </div>
              </div>
              <div className="p-3 bg-purple-50 rounded-xl group-hover:bg-purple-100 transition-colors">
                <Building2 className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-amber-50 group-hover:bg-amber-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Optional Holidays</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">{stats.optional}</p>
                <div className="mt-2 flex items-center gap-1 text-sm text-amber-600">
                  <Star className="w-4 h-4" />
                  <span>Employee choice</span>
                </div>
              </div>
              <div className="p-3 bg-amber-50 rounded-xl group-hover:bg-amber-100 transition-colors">
                <Star className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-[200px] relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search holidays..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            >
              <option value="2024">2024</option>
              <option value="2025">2025</option>
              <option value="2026">2026</option>
              <option value="2027">2027</option>
            </select>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            >
              <option value="all">All Types</option>
              <option value="national">National</option>
              <option value="company">Company</option>
              <option value="optional">Optional</option>
            </select>
          </div>
        </div>

        {/* Holiday List */}
        {Object.keys(groupedHolidays).length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Holidays Found</h3>
            <p className="text-gray-500 mb-4">No holidays found for the selected criteria</p>
            <button
              onClick={() => handleOpenModal()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add First Holiday
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {Object.entries(groupedHolidays).map(([month, monthHolidays]) => (
              <div key={month} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 bg-gray-50">
                  <h3 className="font-semibold text-gray-900">{month} {selectedYear}</h3>
                </div>
                <div className="divide-y divide-gray-50">
                  {monthHolidays.map((holiday) => (
                    <div key={holiday.id} className="px-5 py-4 hover:bg-gray-50 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                            holiday.type === 'national' ? 'bg-green-100' :
                            holiday.type === 'company' ? 'bg-purple-100' : 'bg-amber-100'
                          }`}>
                            <Calendar className={`w-6 h-6 ${
                              holiday.type === 'national' ? 'text-green-600' :
                              holiday.type === 'company' ? 'text-purple-600' : 'text-amber-600'
                            }`} />
                          </div>
                          <div>
                            <div className="flex items-center gap-3">
                              <h4 className="font-medium text-gray-900">{holiday.name}</h4>
                              {getTypeBadge(holiday.type)}
                            </div>
                            <p className="text-sm text-gray-500 mt-1">
                              {(() => {
                                try {
                                  return format(parseISO(holiday.date), 'EEEE, MMMM d, yyyy');
                                } catch {
                                  return holiday.date;
                                }
                              })()}
                            </p>
                            {holiday.description && (
                              <p className="text-sm text-gray-400 mt-1">{holiday.description}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleOpenModal(holiday)}
                            className="p-2 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(holiday.id)}
                            className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add/Edit Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleCloseModal}></div>
            <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg mx-4">
              <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-900">
                  {editingHoliday ? 'Edit Holiday' : 'Add Holiday'}
                </h2>
                <button 
                  onClick={handleCloseModal}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Holiday Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter holiday name"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  >
                    <option value="national">National Holiday</option>
                    <option value="company">Company Holiday</option>
                    <option value="optional">Optional Holiday</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Enter holiday description (optional)"
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                  <button
                    onClick={handleCloseModal}
                    className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={!formData.name || !formData.date || isSubmitting}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {isSubmitting && <RefreshCw className="w-4 h-4 animate-spin" />}
                    {editingHoliday ? 'Update' : 'Add'} Holiday
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default HolidayManagement;
