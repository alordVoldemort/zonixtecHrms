import { useState, useEffect } from 'react';
import { User, HeartPulse, MapPin, Building2, Save, CheckCircle2, AlertCircle, Pencil, X } from 'lucide-react';
import { employeeInfoService, EMPTY_FORM, type EmployeeInfoForm } from '../services/employeeInfoService';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const STEPS = [
  { key: 'personal',   label: 'Personal',  icon: User       },
  { key: 'emergency',  label: 'Emergency', icon: HeartPulse },
  { key: 'address',    label: 'Address',   icon: MapPin     },
  { key: 'bank',       label: 'Bank',      icon: Building2  },
] as const;
type StepKey = typeof STEPS[number]['key'];

// ── read-only value display ───────────────────────────────────────────────────
function InfoRow({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">{label}</span>
      <span className="text-sm font-medium text-gray-800 break-words">
        {value || <span className="text-gray-300 font-normal italic">Not provided</span>}
      </span>
    </div>
  );
}

// ── editable input / select ───────────────────────────────────────────────────
function Field({
  label, value, onChange, type = 'text', options, placeholder, maxLength,
}: {
  label: string; value: string; onChange: (v: string) => void;
  type?: string; options?: string[]; placeholder?: string; maxLength?: number;
}) {
  const cls = 'w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 transition';
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">{label}</label>
      {options ? (
        <select value={value} onChange={e => onChange(e.target.value)} className={cls}>
          <option value="">Select…</option>
          {options.map(o => <option key={o} value={o.toLowerCase()}>{o}</option>)}
        </select>
      ) : (
        <input
          type={type} value={value} onChange={e => onChange(e.target.value)}
          placeholder={placeholder} maxLength={maxLength}
          className={cls}
        />
      )}
    </div>
  );
}

interface Props {
  readOnly?: boolean;
  prefill?: EmployeeInfoForm | null;
  employeeName?: string;
}

export default function EmployeeInfoFormPanel({ readOnly = false, prefill, employeeName }: Props) {
  const [form, setForm]       = useState<EmployeeInfoForm>(EMPTY_FORM);
  const [saving, setSaving]   = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError]     = useState('');
  const [loaded, setLoaded]   = useState(false);
  const [editing, setEditing] = useState(false);
  const [step, setStep]       = useState<StepKey>('personal');

  const hasData   = loaded && !!form.full_name;
  const isEditing = !readOnly && (editing || !hasData);

  useEffect(() => {
    if (prefill !== undefined) {
      setForm(prefill ?? EMPTY_FORM);
      setLoaded(true);
      return;
    }
    employeeInfoService.get()
      .then((res: { success: boolean; data?: EmployeeInfoForm | null }) => {
        if (res.success && res.data) setForm({ ...EMPTY_FORM, ...res.data });
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, [prefill]);

  const set = (k: keyof EmployeeInfoForm) => (v: string) =>
    setForm((f: EmployeeInfoForm) => ({ ...f, [k]: v }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      const res = await employeeInfoService.save(form);
      if (res.success) {
        setSuccess(true); setEditing(false);
        setTimeout(() => setSuccess(false), 4000);
      } else {
        setError(res.message || 'Failed to save');
      }
    } catch { setError('Failed to save. Please try again.'); }
    finally   { setSaving(false); }
  };

  if (!loaded) {
    return (
      <div className="flex items-center justify-center py-10">
        <div className="h-7 w-7 rounded-full border-4 border-orange-400 border-t-transparent animate-spin" />
      </div>
    );
  }

  const activeIdx = STEPS.findIndex(s => s.key === step);

  // ── step content ────────────────────────────────────────────────────────────
  const renderStep = () => {
    if (step === 'personal') return isEditing ? (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Full Name"      value={form.full_name}      onChange={set('full_name')}      placeholder="As per Aadhaar" />
        <Field label="Date of Birth"  value={form.date_of_birth}  onChange={set('date_of_birth')}  type="date" />
        <Field label="Blood Group"    value={form.blood_group}    onChange={set('blood_group')}    options={BLOOD_GROUPS} />
        <Field label="Gender"         value={form.gender}         onChange={set('gender')}         options={['Male','Female','Other']} />
        <Field label="Marital Status" value={form.marital_status} onChange={set('marital_status')} options={['Single','Married','Divorced','Widowed']} />
        <Field label="Mother Tongue"  value={form.mother_tongue}  onChange={set('mother_tongue')}  placeholder="e.g. Hindi" />
        <Field label="Personal Phone" value={form.personal_phone} onChange={set('personal_phone')} type="tel" placeholder="10-digit mobile" maxLength={15} />
        <Field label="Personal Email" value={form.personal_email} onChange={set('personal_email')} type="email" placeholder="personal@email.com" />
        <Field label="Aadhaar Number" value={form.aadhaar_number} onChange={set('aadhaar_number')} placeholder="12-digit number" maxLength={12} />
        <Field label="PAN Number"     value={form.pan_number}     onChange={set('pan_number')}     placeholder="ABCDE1234F" maxLength={10} />
      </div>
    ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <InfoRow label="Full Name"      value={form.full_name} />
        <InfoRow label="Date of Birth"  value={form.date_of_birth} />
        <InfoRow label="Blood Group"    value={form.blood_group?.toUpperCase()} />
        <InfoRow label="Gender"         value={form.gender} />
        <InfoRow label="Marital Status" value={form.marital_status} />
        <InfoRow label="Mother Tongue"  value={form.mother_tongue} />
        <InfoRow label="Personal Phone" value={form.personal_phone} />
        <InfoRow label="Personal Email" value={form.personal_email} />
        <InfoRow label="Aadhaar Number" value={form.aadhaar_number} />
        <InfoRow label="PAN Number"     value={form.pan_number?.toUpperCase()} />
      </div>
    );

    if (step === 'emergency') return isEditing ? (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Contact Person Name" value={form.emergency_name}     onChange={set('emergency_name')}     placeholder="Full name" />
        <Field label="Relation"            value={form.emergency_relation} onChange={set('emergency_relation')} placeholder="e.g. Father, Spouse" />
        <div className="sm:col-span-2">
          <Field label="Phone Number" value={form.emergency_phone} onChange={set('emergency_phone')} type="tel" placeholder="Contact number" maxLength={15} />
        </div>
      </div>
    ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <InfoRow label="Contact Person" value={form.emergency_name} />
        <InfoRow label="Relation"       value={form.emergency_relation} />
        <InfoRow label="Phone Number"   value={form.emergency_phone} />
      </div>
    );

    if (step === 'address') return isEditing ? (
      <div className="flex flex-col gap-4">
        <div>
          <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Current Address</label>
          <textarea value={form.current_address} onChange={e => set('current_address')(e.target.value)}
            rows={3} placeholder="House/Flat No., Street, City, State, PIN"
            className="mt-1 w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 transition resize-none" />
        </div>
        <button type="button" onClick={() => set('permanent_address')(form.current_address)}
          className="self-start text-xs font-semibold text-orange-600 hover:text-orange-700 bg-orange-50 hover:bg-orange-100 rounded-lg px-3 py-1.5 transition">
          ↓ Same as current address
        </button>
        <div>
          <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Permanent Address</label>
          <textarea value={form.permanent_address} onChange={e => set('permanent_address')(e.target.value)}
            rows={3} placeholder="House/Flat No., Street, City, State, PIN"
            className="mt-1 w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 transition resize-none" />
        </div>
      </div>
    ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <InfoRow label="Current Address"   value={form.current_address} />
        <InfoRow label="Permanent Address" value={form.permanent_address} />
      </div>
    );

    if (step === 'bank') return isEditing ? (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Bank Name"      value={form.bank_name}      onChange={set('bank_name')}      placeholder="e.g. State Bank of India" />
        <Field label="Branch Name"    value={form.branch_name}    onChange={set('branch_name')}    placeholder="Branch location" />
        <Field label="Account Number" value={form.account_number} onChange={set('account_number')} placeholder="Bank account number" />
        <Field label="IFSC Code"      value={form.ifsc_code}      onChange={set('ifsc_code')}      placeholder="e.g. SBIN0001234" maxLength={11} />
        <Field label="UAN Number"     value={form.uan_number}     onChange={set('uan_number')}     placeholder="12-digit UAN" maxLength={12} />
      </div>
    ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <InfoRow label="Bank Name"      value={form.bank_name} />
        <InfoRow label="Branch Name"    value={form.branch_name} />
        <InfoRow label="Account Number" value={form.account_number} />
        <InfoRow label="IFSC Code"      value={form.ifsc_code?.toUpperCase()} />
        <InfoRow label="UAN Number"     value={form.uan_number} />
      </div>
    );
  };

  return (
    <div className="rounded-2xl bg-white border border-gray-200 shadow-sm overflow-hidden">

      {/* ── Top bar ────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100">
            <User className="h-4 w-4 text-orange-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900">
              {employeeName ? `${employeeName}'s Information` : 'My Information'}
            </p>
            <p className="text-xs text-gray-400">Personal details, emergency contact, address &amp; bank</p>
          </div>
        </div>
        {!readOnly && hasData && (
          <button
            type="button"
            onClick={() => { setEditing(e => !e); setError(''); }}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              editing
                ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                : 'bg-orange-50 text-orange-600 hover:bg-orange-100'
            }`}
          >
            {editing ? <><X className="h-3.5 w-3.5" /> Cancel</> : <><Pencil className="h-3.5 w-3.5" /> Edit</>}
          </button>
        )}
      </div>

      {/* ── Alerts ─────────────────────────────────────────────────────────── */}
      {(success || error) && (
        <div className="px-5 pt-4">
          {success && (
            <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800 font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-green-500" /> Information saved successfully!
            </div>
          )}
          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" /> {error}
            </div>
          )}
        </div>
      )}

      {/* ── Step tabs ──────────────────────────────────────────────────────── */}
      <div className="flex border-b border-gray-100 px-5 pt-4 gap-1 overflow-x-auto">
        {STEPS.map((s, i) => {
          const Icon    = s.icon;
          const isActive = step === s.key;
          const isDone  = i < activeIdx;
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => setStep(s.key)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-t-lg text-xs font-semibold whitespace-nowrap border-b-2 transition-all -mb-px ${
                isActive
                  ? 'border-orange-500 text-orange-600 bg-orange-50'
                  : isDone
                  ? 'border-transparent text-green-600 hover:text-orange-500'
                  : 'border-transparent text-gray-400 hover:text-gray-700'
              }`}
            >
              {isDone && !isActive
                ? <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                : <Icon className="h-3.5 w-3.5" />
              }
              {s.label}
            </button>
          );
        })}
      </div>

      {/* ── Step body ──────────────────────────────────────────────────────── */}
      <form onSubmit={handleSave}>
        <div className="p-5 min-h-[180px]">
          {renderStep()}
        </div>

        {/* ── Footer ─────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-5 py-3 bg-gray-50 border-t border-gray-100 gap-3">
          <button
            type="button"
            onClick={() => setStep(STEPS[Math.max(0, activeIdx - 1)].key)}
            disabled={activeIdx === 0}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-gray-500 bg-white border border-gray-200 hover:bg-gray-100 disabled:opacity-40 transition"
          >
            ← Previous
          </button>

          <span className="text-[11px] text-gray-400 font-medium">{activeIdx + 1} / {STEPS.length}</span>

          {activeIdx < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => setStep(STEPS[activeIdx + 1].key)}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-orange-500 hover:bg-orange-600 transition"
            >
              Next →
            </button>
          ) : isEditing ? (
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-1.5 px-5 py-2 rounded-lg text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 disabled:opacity-60 transition"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving…' : 'Save All'}
            </button>
          ) : (
            <div className="w-20" />
          )}
        </div>
      </form>
    </div>
  );
}
