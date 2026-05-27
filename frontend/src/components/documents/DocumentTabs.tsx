import { Shield, Building2, Folder } from 'lucide-react';
import type { TabType } from '../../hooks/useDocuments';

interface Tab {
  key: TabType;
  label: string;
  icon: React.ElementType;
  desc: string;
}

const TABS: Tab[] = [
  { key: 'policy',  label: 'Policies',          icon: Shield,    desc: 'Company policies & rules' },
  { key: 'company', label: 'Company Documents',  icon: Building2, desc: 'HR-issued documents for you' },
  { key: 'personal',label: 'My Documents',       icon: Folder,    desc: 'Your personal files' },
];

interface DocumentTabsProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

const DocumentTabs = ({ activeTab, onTabChange }: DocumentTabsProps) => (
  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
    {TABS.map(tab => {
      const Icon = tab.icon;
      const isActive = activeTab === tab.key;
      return (
        <button
          key={tab.key}
          onClick={() => onTabChange(tab.key)}
          className={`relative flex items-center gap-2 sm:gap-3 rounded-xl border-2 p-3 sm:p-4 text-left transition-all ${
            isActive
              ? 'border-orange-500 bg-orange-50 shadow-sm'
              : 'border-gray-200 bg-white hover:border-orange-200 hover:bg-orange-50/30'
          }`}
        >
          <div className={`flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg ${
            isActive ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-500'
          }`}>
            <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className={`text-sm sm:text-base font-semibold ${isActive ? 'text-orange-700' : 'text-gray-800'}`}>
              {tab.label}
            </div>
            <div className="text-[11px] sm:text-xs text-gray-500 truncate hidden xs:block sm:block">
              {tab.desc}
            </div>
          </div>
          {isActive && (
            <span className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 h-2 w-2 rounded-full bg-orange-500" />
          )}
        </button>
      );
    })}
  </div>
);

export default DocumentTabs;
