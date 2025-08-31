import React, { useState, useEffect, useRef } from 'react';
import { Filter, Image, Video, Headphones, ChevronDown, Check } from 'lucide-react';

interface FilterOptions {
  contentTypes: string[];
  yearRange: {
    start: string;
    end: string;
  };
  monthRange: {
    start: string;
    end: string;
  };
}

interface FilterMenuProps {
  isVisible: boolean;
  onFiltersChange: (filters: FilterOptions) => void;
  availableYears: string[];
}

const FilterMenu: React.FC<FilterMenuProps> = ({ isVisible, onFiltersChange, availableYears }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [filters, setFilters] = useState<FilterOptions>({
    contentTypes: [],
    yearRange: { start: '', end: '' },
    monthRange: { start: '', end: '' }
  });
  const [activeFiltersCount, setActiveFiltersCount] = useState(0);
  const filterRef = useRef<HTMLDivElement>(null);

  const contentTypeOptions = [
    { value: 'images', label: 'Images', icon: Image, color: 'text-purple-500' },
    { value: 'videos', label: 'Videos', icon: Video, color: 'text-red-500' },
    { value: 'audios', label: 'Podcasts & Audio', icon: Headphones, color: 'text-orange-500' }
  ];

  const monthOptions = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    // Count active filters
    let count = 0;
    if (filters.contentTypes.length > 0) count++;
    if (filters.yearRange.start || filters.yearRange.end) count++;
    if (filters.monthRange.start || filters.monthRange.end) count++;
    
    setActiveFiltersCount(count);
    onFiltersChange(filters);
  }, [filters, onFiltersChange]);

  const toggleContentType = (type: string) => {
    setFilters(prev => ({
      ...prev,
      contentTypes: prev.contentTypes.includes(type)
        ? prev.contentTypes.filter(t => t !== type)
        : [...prev.contentTypes, type]
    }));
  };

  const updateYearRange = (field: 'start' | 'end', value: string) => {
    setFilters(prev => ({
      ...prev,
      yearRange: { ...prev.yearRange, [field]: value }
    }));
  };

  const updateMonthRange = (field: 'start' | 'end', value: string) => {
    setFilters(prev => ({
      ...prev,
      monthRange: { ...prev.monthRange, [field]: value }
    }));
  };

  const clearAllFilters = () => {
    setFilters({
      contentTypes: [],
      yearRange: { start: '', end: '' },
      monthRange: { start: '', end: '' }
    });
  };

  const clearContentTypes = () => {
    setFilters(prev => ({ ...prev, contentTypes: [] }));
  };

  const clearYearRange = () => {
    setFilters(prev => ({ ...prev, yearRange: { start: '', end: '' } }));
  };

  const clearMonthRange = () => {
    setFilters(prev => ({ ...prev, monthRange: { start: '', end: '' } }));
  };

  if (!isVisible) return null;

  return (
    <div ref={filterRef} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`bg-white/80 backdrop-blur-md rounded-full p-3 border border-gray-200/50 shadow-lg hover:bg-white/90 transition-all duration-300 relative ${
          isOpen ? 'ring-2 ring-blue-400 ring-opacity-50' : ''
        }`}
      >
        <Filter className="w-5 h-5 text-gray-700" />
        {activeFiltersCount > 0 && (
          <div className="absolute -top-1 -right-1 w-5 h-5 bg-blue-500 text-white text-xs rounded-full flex items-center justify-center font-medium">
            {activeFiltersCount}
          </div>
        )}
      </button>

      {/* Filter Dropdown */}
      {isOpen && (
        <div className="absolute top-full right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-gray-200/50 overflow-hidden z-50 filter-dropdown-enter">
          {/* Header */}
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Filters</h3>
            {activeFiltersCount > 0 && (
              <button
                onClick={clearAllFilters}
                className="text-sm text-blue-500 hover:text-blue-600 font-medium"
              >
                Clear All
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {/* Content Type Filter */}
            <div className="p-4 border-b border-gray-100">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-medium text-gray-900 flex items-center gap-2">
                  <div className="w-2 h-2 bg-purple-400 rounded-full"></div>
                  Content Type
                </h4>
                {filters.contentTypes.length > 0 && (
                  <button
                    onClick={clearContentTypes}
                    className="text-xs text-gray-500 hover:text-gray-700"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="space-y-2">
                {contentTypeOptions.map((option) => {
                  const Icon = option.icon;
                  const isSelected = filters.contentTypes.includes(option.value);
                  
                  return (
                    <button
                      key={option.value}
                      onClick={() => toggleContentType(option.value)}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${
                        isSelected 
                          ? 'bg-blue-50 border-2 border-blue-200' 
                          : 'bg-gray-50 border-2 border-transparent hover:bg-gray-100'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${option.color}`} />
                      <span className="flex-1 text-left text-sm font-medium text-gray-700">
                        {option.label}
                      </span>
                      {isSelected && (
                        <Check className="w-4 h-4 text-blue-500" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Year Range Filter */}
            <div className="p-4 border-b border-gray-100">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-medium text-gray-900 flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                  Year Range
                </h4>
                {(filters.yearRange.start || filters.yearRange.end) && (
                  <button
                    onClick={clearYearRange}
                    className="text-xs text-gray-500 hover:text-gray-700"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">From</label>
                  <div className="relative">
                    <select
                      value={filters.yearRange.start}
                      onChange={(e) => updateYearRange('start', e.target.value)}
                      className="w-full p-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white"
                    >
                      <option value="">Any year</option>
                      {availableYears.map(year => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">To</label>
                  <div className="relative">
                    <select
                      value={filters.yearRange.end}
                      onChange={(e) => updateYearRange('end', e.target.value)}
                      className="w-full p-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white"
                    >
                      <option value="">Any year</option>
                      {availableYears.map(year => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>

            {/* Month Range Filter */}
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-medium text-gray-900 flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                  Month Range
                </h4>
                {(filters.monthRange.start || filters.monthRange.end) && (
                  <button
                    onClick={clearMonthRange}
                    className="text-xs text-gray-500 hover:text-gray-700"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">From</label>
                  <div className="relative">
                    <select
                      value={filters.monthRange.start}
                      onChange={(e) => updateMonthRange('start', e.target.value)}
                      className="w-full p-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white"
                    >
                      <option value="">Any month</option>
                      {monthOptions.map(month => (
                        <option key={month} value={month}>{month}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">To</label>
                  <div className="relative">
                    <select
                      value={filters.monthRange.end}
                      onChange={(e) => updateMonthRange('end', e.target.value)}
                      className="w-full p-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white"
                    >
                      <option value="">Any month</option>
                      {monthOptions.map(month => (
                        <option key={month} value={month}>{month}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          {activeFiltersCount > 0 && (
            <div className="p-4 border-t border-gray-100 bg-gray-50">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">
                  {activeFiltersCount} filter{activeFiltersCount !== 1 ? 's' : ''} applied
                </span>
                <button
                  onClick={() => setIsOpen(false)}
                  className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors font-medium"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default FilterMenu;