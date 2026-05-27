import {
  CheckCircle2,
  CreditCard,
  Camera,
  PenTool,
  FileText,
  GraduationCap,
  BookOpen,
  Mail,
  Award,
  FileCheck,
  IndianRupee,
  Hash,
} from 'lucide-react';
import type { Document } from '../../../../types';

interface DocTypeItem {
  type: string;
  label: string;
  icon: React.ElementType;
  color: string;
}

interface SectionConfig {
  title: string;
  dotColor: string;
  borderColor: string;
  hoverBorderColor: string;
  hoverBgColor: string;
  items: DocTypeItem[];
}

const SECTIONS: SectionConfig[] = [
  {
    title: 'Identity Documents',
    dotColor: 'bg-orange-500',
    borderColor: 'border-orange-200',
    hoverBorderColor: 'hover:border-orange-400',
    hoverBgColor: 'hover:bg-orange-50',
    items: [
      { type: 'aadhaar_card', label: 'Aadhaar Card', icon: CreditCard, color: 'text-blue-600' },
      { type: 'pan_card',     label: 'PAN Card',     icon: CreditCard, color: 'text-indigo-600' },
      { type: 'photograph',   label: 'Photograph',   icon: Camera,     color: 'text-purple-600' },
      { type: 'signature',    label: 'Signature',    icon: PenTool,    color: 'text-pink-600' },
    ],
  },
  {
    title: 'Educational Documents',
    dotColor: 'bg-blue-500',
    borderColor: 'border-blue-200',
    hoverBorderColor: 'hover:border-blue-400',
    hoverBgColor: 'hover:bg-blue-50',
    items: [
      { type: '10th_marksheet',     label: '10th Marksheet',    icon: FileText,      color: 'text-blue-600' },
      { type: '12th_marksheet',     label: '12th Marksheet',    icon: FileText,      color: 'text-indigo-600' },
      { type: 'degree_marksheet',   label: 'Degree Marksheet',  icon: GraduationCap, color: 'text-purple-600' },
      { type: 'semester_marksheet', label: 'Semester Marksheet',icon: BookOpen,      color: 'text-blue-500' },
    ],
  },
  {
    title: 'Employment Documents',
    dotColor: 'bg-purple-500',
    borderColor: 'border-purple-200',
    hoverBorderColor: 'hover:border-purple-400',
    hoverBgColor: 'hover:bg-purple-50',
    items: [
      { type: 'offer_letter',      label: 'Offer Letter',      icon: Mail,         color: 'text-green-600' },
      { type: 'experience_letter', label: 'Experience Letter', icon: Award,        color: 'text-amber-600' },
      { type: 'relieving_letter',  label: 'Relieving Letter',  icon: FileCheck,    color: 'text-orange-600' },
      { type: 'salary_slip',       label: 'Salary Slip',       icon: IndianRupee,  color: 'text-emerald-600' },
      { type: 'uan_card',          label: 'UAN Card',          icon: Hash,         color: 'text-teal-600' },
    ],
  },
];

interface DocumentCategorySectionProps {
  documents: Document[];
  onUpload: (type: string, label: string) => void;
}

const DocumentCategorySection = ({ documents, onUpload }: DocumentCategorySectionProps) => (
  <div className="space-y-5">
    {SECTIONS.map(section => (
      <div key={section.title}>
        <h3 className="text-sm sm:text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
          <div className={`h-1 w-1 rounded-full ${section.dotColor}`} />
          {section.title}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
          {section.items.map(doc => {
            const hasDoc = documents.some(d => d.type === doc.type);
            const Icon = doc.icon;
            return (
              <button
                key={doc.type}
                onClick={() => onUpload(doc.type, doc.label)}
                className={`relative flex flex-col items-center gap-2 sm:gap-3 rounded-xl border-2 p-3 sm:p-4 transition-all hover:shadow-lg active:scale-95 overflow-hidden ${
                  hasDoc
                    ? 'border-green-400 bg-white'
                    : `${section.borderColor} bg-white ${section.hoverBorderColor} ${section.hoverBgColor}`
                }`}
              >
                {/* Dark fade overlay when uploaded */}
                {hasDoc && (
                  <div className="absolute inset-0 bg-black/45 rounded-xl z-10 flex flex-col items-center justify-center gap-1">
                    <div className="rounded-full bg-green-500 p-1.5">
                      <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                    </div>
                    <span className="text-[11px] sm:text-xs font-bold text-white mt-0.5">Uploaded</span>
                  </div>
                )}
                <Icon className={`h-10 w-10 sm:h-12 sm:w-12 ${doc.color}`} />
                <div className="text-center">
                  <span className="text-xs sm:text-sm font-semibold block text-gray-900">
                    {doc.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    ))}
  </div>
);

export default DocumentCategorySection;
