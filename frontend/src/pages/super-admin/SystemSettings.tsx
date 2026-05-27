import { useState, useEffect } from 'react';
import {
  Save, Building2, Clock, Calendar, IndianRupee, Bell, Shield,
  RefreshCw, AlertCircle, CheckCircle2, ChevronRight, Loader2,
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout';
import api from '../../services/api';

type Settings = Record<string, string>;

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const TIMEZONES = [
  'Asia/Kolkata', 'UTC', 'America/New_York', 'America/Los_Angeles',
  'Europe/London', 'Europe/Berlin', 'Asia/Singapore', 'Asia/Tokyo',
];

const inputCls = 'w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm bg-white';

interface FieldRowProps {
  label: string;
  hint?: string;
  children: React.ReactNode;
}

const FieldRow: React.FC<FieldRowProps> = ({ label, hint, children }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
    {children}
    {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
  </div>
);

interface SwitchRowProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}

const SwitchRow: React.FC<SwitchRowProps> = ({ label, description, checked, onChange }) => (
  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
    <div>
      <p className="font-medium text-gray-900 text-sm">{label}</p>
      <p className="text-xs text-gray-500 mt-0.5">{description}</p>
    </div>
    <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
      <input type="checkbox" className="sr-only peer" checked={checked} onChange={e => onChange(e.target.checked)} />
      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" />
    </label>
  </div>
);

export const SystemSettings: React.FC = () => {
  const [settings, setSettings] = useState<Settings>({});
  const [original, setOriginal] = useState<Settings>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [activeSection, setActiveSection] = useState('company');

  // Helpers
  const val = (k: string, fb = '') => settings[k] ?? fb;
  const set = (k: string, v: string) => setSettings(s => ({ ...s, [k]: v }));
  const bval = (k: string, fb = false) => { const v = settings[k]; return v == null ? fb : (v === '1' || v === 'true'); };
  const bset = (k: string, v: boolean) => set(k, v ? '1' : '0');

  const weekends = (): string[] => {
    try { return JSON.parse(val('weekend_days', '["Saturday","Sunday"]')); }
    catch { return ['Saturday', 'Sunday']; }
  };
  const toggleDay = (day: string) => {
    const d = weekends();
    set('weekend_days', JSON.stringify(d.includes(day) ? d.filter(x => x !== day) : [...d, day]));
  };

  // Load settings on mount
  useEffect(() => {
    setLoading(true);
    api.get('/settings')
      .then(res => {
        const flat: Settings = {};
        Object.values(res.data?.data ?? {}).forEach((cat: unknown) => {
          Object.entries(cat as Record<string, { value: unknown }>).forEach(([k, v]) => {
            flat[k] = String(v?.value ?? '');
          });
        });
        setSettings(flat);
        setOriginal(flat);
      })
      .catch(() => setToast({ type: 'error', msg: 'Failed to load settings' }))
      .finally(() => setLoading(false));
  }, []);

  const hasChanges = JSON.stringify(settings) !== JSON.stringify(original);

  const handleSave = async () => {
    if (!hasChanges) return;
    setSaving(true);
    const changed: Settings = {};
    Object.entries(settings).forEach(([k, v]) => { if (v !== original[k]) changed[k] = v; });
    try {
      await api.put('/settings', changed);
      setOriginal({ ...settings });
      setToast({ type: 'success', msg: 'Settings saved successfully' });
    } catch {
      setToast({ type: 'error', msg: 'Failed to save settings. Please try again.' });
    } finally { setSaving(false); }
  };

  // Auto-dismiss toast
  useEffect(() => {
    if (toast) { const t = setTimeout(() => setToast(null), 3500); return () => clearTimeout(t); }
  }, [toast]);

  const sections = [
    { id: 'company', label: 'Company Info', icon: <Building2 className="w-5 h-5" />, description: 'Basic company information' },
    { id: 'attendance', label: 'Attendance', icon: <Clock className="w-5 h-5" />, description: 'Attendance rules & timing' },
    { id: 'leave', label: 'Leave Policy', icon: <Calendar className="w-5 h-5" />, description: 'Leave types & entitlements' },
    { id: 'payroll', label: 'Payroll', icon: <IndianRupee className="w-5 h-5" />, description: 'Salary & deductions' },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-5 h-5" />, description: 'Email & push settings' },
    { id: 'security', label: 'Security', icon: <Shield className="w-5 h-5" />, description: 'Password & authentication' },
  ];

  const renderSection = () => {
    if (loading) return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-7 h-7 text-blue-500 animate-spin" />
      </div>
    );

    switch (activeSection) {
      case 'company':
        return (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-5">
              <FieldRow label="Company Name">
                <input type="text" className={inputCls} value={val('company_name')} onChange={e => set('company_name', e.target.value)} placeholder="e.g. Zonixtec" />
              </FieldRow>
              <FieldRow label="Company Email">
                <input type="email" className={inputCls} value={val('company_email')} onChange={e => set('company_email', e.target.value)} placeholder="hr@company.com" />
              </FieldRow>
              <FieldRow label="Phone Number">
                <input type="tel" className={inputCls} value={val('company_phone')} onChange={e => set('company_phone', e.target.value)} placeholder="+91 98765 43210" />
              </FieldRow>
              <FieldRow label="Website">
                <input type="url" className={inputCls} value={val('company_website')} onChange={e => set('company_website', e.target.value)} placeholder="https://company.com" />
              </FieldRow>
              <FieldRow label="Timezone">
                <select className={inputCls} value={val('timezone', 'Asia/Kolkata')} onChange={e => set('timezone', e.target.value)}>
                  {TIMEZONES.map(tz => <option key={tz} value={tz}>{tz}</option>)}
                </select>
              </FieldRow>
            </div>
            <FieldRow label="Address">
              <textarea className={`${inputCls} resize-none`} rows={3} value={val('company_address')} onChange={e => set('company_address', e.target.value)} placeholder="Full company address..." />
            </FieldRow>
          </div>
        );

      case 'attendance':
        return (
          <div className="flex flex-col gap-5">
            <div className="bg-blue-50 rounded-xl p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-blue-800">Attendance Timing Rules</p>
                <p className="text-xs text-blue-600 mt-0.5">These times control how punch-in records are classified. Changes take effect from the next working day.</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-5">
              <FieldRow label="Punch Window Start" hint="Earliest allowed punch-in time">
                <input type="time" className={inputCls} value={val('punch_start_time', '09:40')} onChange={e => set('punch_start_time', e.target.value)} />
              </FieldRow>
              <FieldRow label="Punch Window End / Auto Punch-Out" hint="Late punch-in cutoff and auto punch-out time">
                <input type="time" className={inputCls} value={val('punch_window_end', '18:30')} onChange={e => set('punch_window_end', e.target.value)} />
              </FieldRow>
              <FieldRow label="Full Day Cutoff" hint="Punch in before this → full day (no late mark)">
                <input type="time" className={inputCls} value={val('full_day_cutoff', '10:15')} onChange={e => set('full_day_cutoff', e.target.value)} />
              </FieldRow>
              <FieldRow label="Half Day Cutoff" hint="Punch in after this → half day attendance">
                <input type="time" className={inputCls} value={val('half_day_cutoff', '11:30')} onChange={e => set('half_day_cutoff', e.target.value)} />
              </FieldRow>
              <FieldRow label="Min Working Hours / Day" hint="Hours required to count as a full day">
                <input type="number" className={inputCls} value={val('min_working_hours', '8')} onChange={e => set('min_working_hours', e.target.value)} min={1} max={12} />
              </FieldRow>
            </div>

            <div className="border-t border-gray-100 pt-4">
              <p className="text-sm font-semibold text-gray-700 mb-3">Late Mark Penalties</p>
              <div className="grid grid-cols-3 gap-4">
                <FieldRow label="Late Trigger (every Nth)" hint="Every Nth late mark in a month converts that day to half-day">
                  <input type="number" className={inputCls} value={val('late_half_day_trigger', '3')} onChange={e => set('late_half_day_trigger', e.target.value)} min={1} />
                </FieldRow>
                <FieldRow label="Half Day Penalty (marks)" hint="Reaching this many late marks/month → 1 half-day leave deducted">
                  <input type="number" className={inputCls} value={val('late_half_day_penalty', '5')} onChange={e => set('late_half_day_penalty', e.target.value)} min={1} />
                </FieldRow>
                <FieldRow label="Full Day Penalty (marks)" hint="Reaching this many late marks/month → 1 full-day leave deducted">
                  <input type="number" className={inputCls} value={val('late_full_day_penalty', '6')} onChange={e => set('late_full_day_penalty', e.target.value)} min={1} />
                </FieldRow>
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Weekend Days</p>
              <div className="flex flex-wrap gap-2">
                {DAYS.map(day => {
                  const isWeekend = weekends().includes(day);
                  return (
                    <button key={day} type="button" onClick={() => toggleDay(day)}
                      className={`px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
                        isWeekend ? 'bg-blue-100 border-blue-300 text-blue-700' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}>
                      {day.slice(0, 3)}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-gray-400 mt-1.5">Selected days are treated as non-working weekends</p>
            </div>
          </div>
        );

      case 'leave':
        return (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-5">
              <div className="bg-blue-50 rounded-xl p-5">
                <p className="text-sm font-semibold text-blue-800 mb-0.5">Casual Leave</p>
                <p className="text-xs text-blue-500 mb-3">Per year entitlement — no carry forward by default</p>
                <input type="number" className="w-full px-3 py-2 border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 text-blue-700 font-semibold text-lg bg-white" value={val('casual_monthly', '1')} onChange={e => set('casual_monthly', e.target.value)} min={0} />
                <p className="text-xs text-blue-500 mt-1">days per year</p>
              </div>
              <div className="bg-green-50 rounded-xl p-5">
                <p className="text-sm font-semibold text-green-800 mb-0.5">Sick Leave</p>
                <p className="text-xs text-green-500 mb-3">Per month entitlement — carries forward by default</p>
                <input type="number" className="w-full px-3 py-2 border border-green-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400 text-green-700 font-semibold text-lg bg-white" value={val('sick_monthly', '1')} onChange={e => set('sick_monthly', e.target.value)} min={0} />
                <p className="text-xs text-green-500 mt-1">days per month</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-5">
              <FieldRow label="Casual Leave Carry Forward" hint="Max casual days to carry to next year (0 = no carry forward)">
                <input type="number" className={inputCls} value={val('carry_forward_casual', '0')} onChange={e => set('carry_forward_casual', e.target.value)} min={0} />
              </FieldRow>
              <FieldRow label="Sick Leave Carry Forward (max)" hint="Set 999 for unlimited carry forward">
                <input type="number" className={inputCls} value={val('carry_forward_sick', '999')} onChange={e => set('carry_forward_sick', e.target.value)} min={0} />
              </FieldRow>
            </div>
            <SwitchRow
              label="Allow Half Day Leaves"
              description="Enable employees to apply for half day leaves"
              checked={bval('allow_half_day', true)}
              onChange={v => bset('allow_half_day', v)}
            />
          </div>
        );

      case 'payroll':
        return (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-5">
              <FieldRow label="Payment Day" hint="Day of month when salary is credited">
                <select className={inputCls} value={val('payment_day', '25')} onChange={e => set('payment_day', e.target.value)}>
                  {Array.from({ length: 28 }, (_, i) => <option key={i + 1} value={String(i + 1)}>{i + 1}</option>)}
                </select>
              </FieldRow>
              <FieldRow label="PF Percentage (%)" hint="Provident fund deduction percentage">
                <input type="number" className={inputCls} value={val('pf_percentage', '12')} onChange={e => set('pf_percentage', e.target.value)} min={0} max={100} step="0.01" />
              </FieldRow>
              <FieldRow label="ESI Percentage (%)" hint="ESI deduction percentage">
                <input type="number" className={inputCls} value={val('esi_percentage', '1.75')} onChange={e => set('esi_percentage', e.target.value)} min={0} max={100} step="0.01" />
              </FieldRow>
              <FieldRow label="Professional Tax (₹ / month)" hint="Fixed monthly professional tax amount">
                <input type="number" className={inputCls} value={val('professional_tax', '200')} onChange={e => set('professional_tax', e.target.value)} min={0} />
              </FieldRow>
            </div>
            <SwitchRow
              label="Enable Tax Calculation"
              description="Automatically calculate income tax based on salary slabs"
              checked={bval('enable_tax_calculation', true)}
              onChange={v => bset('enable_tax_calculation', v)}
            />
          </div>
        );

      case 'notifications':
        return (
          <div className="flex flex-col gap-5">
            <SwitchRow
              label="Email Notifications"
              description="Send transactional notifications via email"
              checked={bval('email_enabled', true)}
              onChange={v => bset('email_enabled', v)}
            />
            <SwitchRow
              label="Push Notifications"
              description="Browser push notifications for real-time alerts"
              checked={bval('push_enabled', true)}
              onChange={v => bset('push_enabled', v)}
            />
            <FieldRow label="Punch Reminder (minutes before office time)" hint="Send a reminder N minutes before the punch-in window opens">
              <input type="number" className={inputCls} value={val('punch_reminder', '15')} onChange={e => set('punch_reminder', e.target.value)} min={0} max={120} />
            </FieldRow>
          </div>
        );

      case 'security':
        return (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-5">
              <FieldRow label="Minimum Password Length">
                <input type="number" className={inputCls} value={val('min_password_length', '8')} onChange={e => set('min_password_length', e.target.value)} min={6} max={32} />
              </FieldRow>
              <FieldRow label="Password Expiry (days)" hint="Set 0 for passwords that never expire">
                <input type="number" className={inputCls} value={val('password_expiry_days', '90')} onChange={e => set('password_expiry_days', e.target.value)} min={0} />
              </FieldRow>
              <FieldRow label="Max Login Attempts" hint="Account locked after N consecutive failed attempts">
                <input type="number" className={inputCls} value={val('max_login_attempts', '5')} onChange={e => set('max_login_attempts', e.target.value)} min={1} max={20} />
              </FieldRow>
              <FieldRow label="Session Timeout (minutes)" hint="1440 = 24 hours · 0 = never expires">
                <input type="number" className={inputCls} value={val('session_timeout', '1440')} onChange={e => set('session_timeout', e.target.value)} min={0} />
              </FieldRow>
            </div>
            <SwitchRow
              label="Two-Factor Authentication"
              description="Require email OTP verification for all logins"
              checked={bval('two_factor_auth', true)}
              onChange={v => bset('two_factor_auth', v)}
            />
            <SwitchRow
              label="Device Verification"
              description="Verify new or unrecognised devices on first login"
              checked={bval('device_verification', true)}
              onChange={v => bset('device_verification', v)}
            />
          </div>
        );

      default: return null;
    }
  };

  const activeInfo = sections.find(s => s.id === activeSection)!;

  return (
    <DashboardLayout role="super_admin" title="System Settings">
      {/* Toast notification */}
      {toast && (
        <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-lg border text-sm font-medium ${
          toast.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          {toast.type === 'success'
            ? <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
            : <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" />}
          {toast.msg}
        </div>
      )}

      <div className="flex flex-col gap-6">
        {/* Page header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">System Settings</h1>
            <p className="text-gray-500 mt-0.5 text-sm">Configure system-wide settings and preferences</p>
          </div>
          <button
            onClick={handleSave}
            disabled={!hasChanges || saving || loading}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              hasChanges && !saving && !loading
                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm'
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            }`}
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>

        {/* Settings layout */}
        <div className="flex gap-6 items-start">
          {/* Sidebar */}
          <div className="w-64 flex-shrink-0">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100">
                <h3 className="font-semibold text-gray-900 text-sm">Settings</h3>
              </div>
              <nav className="p-2">
                {sections.map(section => (
                  <button key={section.id} onClick={() => setActiveSection(section.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                      activeSection === section.id ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'
                    }`}>
                    <div className={activeSection === section.id ? 'text-blue-600' : 'text-gray-400'}>
                      {section.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{section.label}</p>
                      <p className="text-xs text-gray-400 truncate">{section.description}</p>
                    </div>
                    <ChevronRight className={`w-4 h-4 flex-shrink-0 ${activeSection === section.id ? 'text-blue-500' : 'text-gray-300'}`} />
                  </button>
                ))}
              </nav>
            </div>
          </div>

          {/* Content panel */}
          <div className="flex-1 min-w-0">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
              {/* Section header */}
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-blue-50 rounded-xl text-blue-600">{activeInfo.icon}</div>
                  <div>
                    <h2 className="font-semibold text-gray-900">{activeInfo.label}</h2>
                    <p className="text-xs text-gray-500">{activeInfo.description}</p>
                  </div>
                </div>
                {hasChanges && !loading && (
                  <span className="flex items-center gap-1.5 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Unsaved Changes
                  </span>
                )}
              </div>
              {/* Section body */}
              <div className="p-6">
                {renderSection()}
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default SystemSettings;
