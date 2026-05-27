import { Search } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

const SearchBar = ({ value, onChange }: SearchBarProps) => (
  <div className="relative">
    <Search className="absolute left-3 sm:left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
    <input
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder="Search documents…"
      className="w-full rounded-xl border border-gray-200 bg-white py-2.5 sm:py-3 pl-9 sm:pl-11 pr-3 sm:pr-4 text-sm shadow-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-200 transition"
    />
  </div>
);

export default SearchBar;
