import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Calendar, Image, Video, Headphones, Clock, MapPin } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface SearchResult {
  id: string;
  type: 'year' | 'month' | 'gallery_item';
  title: string;
  description?: string;
  media_url?: string;
  media_type?: string;
  gallery_type?: string;
  year?: string;
  month?: string;
  created_at: string;
}

interface SearchBarProps {
  isVisible: boolean;
  onResultSelect: (result: SearchResult) => void;
  availableYears?: string[];
  availableMonths?: string[];
}

const SearchBar: React.FC<SearchBarProps> = ({ 
  isVisible, 
  onResultSelect, 
  availableYears = [], 
  availableMonths = [] 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [showQuickAccess, setShowQuickAccess] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Load recent searches from localStorage
    const saved = localStorage.getItem('visionswipe_recent_searches');
    if (saved) {
      setRecentSearches(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setShowQuickAccess(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      if (query.trim().length >= 2) {
        performSearch(query.trim());
        setShowQuickAccess(false);
      } else {
        setResults([]);
        setShowQuickAccess(query.length === 0);
      }
    }, 300);

    return () => clearTimeout(delayedSearch);
  }, [query]);

  const performSearch = async (searchQuery: string) => {
    setLoading(true);
    try {
      const searchResults: SearchResult[] = [];

      // Search in years
      const { data: years } = await supabase
        .from('years')
        .select(`
          id,
          title,
          description,
          media_url,
          media_type,
          created_at,
          profiles!inner(*)
        `)
        .or(`title.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%`)
        .limit(5);

      if (years) {
        years.forEach(year => {
          searchResults.push({
            id: year.id,
            type: 'year',
            title: year.title,
            description: year.description,
            media_url: year.media_url,
            media_type: year.media_type,
            created_at: year.created_at
          });
        });
      }

      // Search in months
      const { data: months } = await supabase
        .from('months')
        .select(`
          id,
          title,
          description,
          media_url,
          media_type,
          created_at,
          years!inner(
            title,
            profiles!inner(*)
          )
        `)
        .or(`title.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%`)
        .limit(5);

      if (months) {
        (months as any[]).forEach((month: any) => {
          searchResults.push({
            id: month.id,
            type: 'month',
            title: month.title,
            description: month.description,
            media_url: month.media_url,
            media_type: month.media_type,
            year: month.years?.title,
            created_at: month.created_at
          });
        });
      }

      // Search in gallery items
      const { data: galleryItems } = await supabase
        .from('gallery_items')
        .select(`
          id,
          title,
          description,
          media_url,
          media_type,
          gallery_type,
          created_at,
          months!inner(
            title,
            years!inner(
              title,
              profiles!inner(*)
            )
          )
        `)
        .or(`title.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%`)
        .limit(10);

      if (galleryItems) {
        (galleryItems as any[]).forEach((item: any) => {
          searchResults.push({
            id: item.id,
            type: 'gallery_item',
            title: item.title,
            description: item.description,
            media_url: item.media_url,
            media_type: item.media_type,
            gallery_type: item.gallery_type,
            year: item.months?.years?.title,
            month: item.months?.title,
            created_at: item.created_at
          });
        });
      }

      // Sort by relevance and date
      searchResults.sort((a, b) => {
        const aRelevance = a.title.toLowerCase().includes(searchQuery.toLowerCase()) ? 1 : 0;
        const bRelevance = b.title.toLowerCase().includes(searchQuery.toLowerCase()) ? 1 : 0;
        
        if (aRelevance !== bRelevance) {
          return bRelevance - aRelevance;
        }
        
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });

      setResults(searchResults.slice(0, 15));
    } catch (error) {
      console.error('Search error:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleResultClick = (result: SearchResult) => {
    // Add to recent searches
    const newRecentSearches = [query, ...recentSearches.filter(s => s !== query)].slice(0, 5);
    setRecentSearches(newRecentSearches);
    localStorage.setItem('visionswipe_recent_searches', JSON.stringify(newRecentSearches));

    onResultSelect(result);
    setIsOpen(false);
    setQuery('');
    setShowQuickAccess(false);
  };

  const handleQuickAccessClick = (item: string, type: 'year' | 'month') => {
    const result: SearchResult = {
      id: `quick-${type}-${item}`,
      type,
      title: item,
      created_at: new Date().toISOString()
    };
    
    onResultSelect(result);
    setIsOpen(false);
    setShowQuickAccess(false);
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem('visionswipe_recent_searches');
  };

  const getResultIcon = (result: SearchResult) => {
    if (result.type === 'year') {
      return <Calendar className="w-4 h-4 text-blue-500" />;
    }
    if (result.type === 'month') {
      return <Calendar className="w-4 h-4 text-green-500" />;
    }
    if (result.gallery_type === 'images') {
      return <Image className="w-4 h-4 text-purple-500" />;
    }
    if (result.gallery_type === 'videos') {
      return <Video className="w-4 h-4 text-red-500" />;
    }
    if (result.gallery_type === 'audios') {
      return <Headphones className="w-4 h-4 text-orange-500" />;
    }
    return <Search className="w-4 h-4 text-gray-500" />;
  };

  const getResultTypeLabel = (result: SearchResult) => {
    if (result.type === 'year') return 'Year';
    if (result.type === 'month') return 'Month';
    if (result.gallery_type === 'images') return 'Image';
    if (result.gallery_type === 'videos') return 'Video';
    if (result.gallery_type === 'audios') return 'Audio';
    return 'Content';
  };

  if (!isVisible) return null;

  return (
    <div ref={searchRef} className="relative">
      <div className="relative">
        <button
          onClick={() => {
            setIsOpen(true);
            setShowQuickAccess(true);
            setTimeout(() => inputRef.current?.focus(), 100);
          }}
          className={`bg-white/80 backdrop-blur-md rounded-full p-3 border border-gray-200/50 shadow-lg hover:bg-white/90 transition-all duration-300 ${
            isOpen ? 'ring-2 ring-blue-400 ring-opacity-50' : ''
          }`}
        >
          <Search className="w-5 h-5 text-gray-700" />
        </button>

        {/* Search Dropdown */}
        {isOpen && (
          <div className="absolute top-full right-0 mt-2 w-96 bg-white rounded-2xl shadow-2xl border border-gray-200/50 overflow-hidden z-50 search-dropdown-enter">
            {/* Search Input */}
            <div className="p-4 border-b border-gray-100">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search years, months, or content..."
                  className="w-full pl-10 pr-10 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all search-input"
                />
                {query && (
                  <button
                    onClick={() => {
                      setQuery('');
                      setResults([]);
                      setShowQuickAccess(true);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Search Results */}
            <div className="max-h-96 overflow-y-auto">
              {loading && (
                <div className="p-4 text-center">
                  <div className="inline-flex items-center gap-2 text-gray-500">
                    <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin search-loading"></div>
                    Searching...
                  </div>
                </div>
              )}

              {!loading && query.length >= 2 && results.length === 0 && (
                <div className="p-4 text-center text-gray-500 search-empty">
                  <Search className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                  <p>No results found for "{query}"</p>
                </div>
              )}

              {!loading && results.length > 0 && (
                <div className="py-2">
                  <div className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Search Results ({results.length})
                  </div>
                  {results.map((result) => (
                    <button
                      key={`${result.type}-${result.id}`}
                      onClick={() => handleResultClick(result)}
                      className="w-full px-4 py-3 hover:bg-gray-50 transition-colors text-left flex items-center gap-3 search-result"
                    >
                      <div className="flex-shrink-0">
                        {getResultIcon(result)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-gray-900 truncate">
                            {result.title}
                          </span>
                          <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                            {getResultTypeLabel(result)}
                          </span>
                        </div>
                        {result.description && (
                          <p className="text-sm text-gray-500 truncate">
                            {result.description}
                          </p>
                        )}
                        {(result.year || result.month) && (
                          <div className="flex items-center gap-1 mt-1 text-xs text-gray-400">
                            <MapPin className="w-3 h-3" />
                            {result.year && result.month ? `${result.year} • ${result.month}` : result.year}
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Quick Access - Years and Months */}
              {!loading && showQuickAccess && query.length < 2 && (
                <div className="py-2">
                  {/* Available Years */}
                  {availableYears.length > 0 && (
                    <div className="mb-4">
                      <div className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-2">
                        <Calendar className="w-3 h-3" />
                        Available Years
                      </div>
                      <div className="px-4">
                        <div className="grid grid-cols-3 gap-2">
                          {availableYears.slice(0, 6).map((year) => (
                            <button
                              key={year}
                              onClick={() => handleQuickAccessClick(year, 'year')}
                              className="p-2 text-sm bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg transition-colors font-medium"
                            >
                              {year}
                            </button>
                          ))}
                        </div>
                        {availableYears.length > 6 && (
                          <p className="text-xs text-gray-500 mt-2 text-center">
                            +{availableYears.length - 6} more years
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Available Months */}
                  {availableMonths && availableMonths.length > 0 && (
                    <div className="mb-4">
                      <div className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-2">
                        <Calendar className="w-3 h-3" />
                        Recent Months
                      </div>
                      <div className="px-4">
                        <div className="grid grid-cols-2 gap-2">
                          {availableMonths.slice(0, 4).map((month) => (
                            <button
                              key={month}
                              onClick={() => handleQuickAccessClick(month, 'month')}
                              className="p-2 text-sm bg-green-50 hover:bg-green-100 text-green-700 rounded-lg transition-colors font-medium"
                            >
                              {month}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Recent Searches */}
              {!loading && query.length < 2 && recentSearches.length > 0 && (
                <div className="py-2">
                  <div className="px-4 py-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                      Recent Searches
                    </span>
                    <button
                      onClick={clearRecentSearches}
                      className="text-xs text-blue-500 hover:text-blue-600 filter-clear"
                    >
                      Clear
                    </button>
                  </div>
                  {recentSearches.map((search, index) => (
                    <button
                      key={index}
                      onClick={() => setQuery(search)}
                      className="w-full px-4 py-2 hover:bg-gray-50 transition-colors text-left flex items-center gap-3 search-suggestion"
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <Clock className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-700">{search}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Empty State */}
              {!loading && query.length < 2 && recentSearches.length === 0 && availableYears.length === 0 && (
                <div className="p-8 text-center text-gray-500 search-empty">
                  <Search className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="text-sm">Start typing to search content</p>
                  <p className="text-xs text-gray-400 mt-1">
                    Search by year, month, or content title
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchBar;