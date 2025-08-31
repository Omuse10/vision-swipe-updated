import React, { useState, useEffect } from 'react';
import { ArrowLeft, Search, X, Eye, Calendar, User, Star, TrendingUp, Filter, Grid, List } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Timeline {
  id: string;
  title: string;
  description: string;
  is_featured: boolean;
  view_count: number;
  created_at: string;
  user_profile: {
    full_name: string;
    email: string;
  };
  company_profile: {
    company_name: string;
    logo_url?: string;
  };
  preview_media?: {
    media_url: string;
    media_type: string;
  };
  years_count: number;
}

interface TimelineBrowserProps {
  onBack: () => void;
  onTimelineSelect: (timelineId: string) => void;
}

const TimelineBrowser: React.FC<TimelineBrowserProps> = ({ onBack, onTimelineSelect }) => {
  const [timelines, setTimelines] = useState<Timeline[]>([]);
  const [filteredTimelines, setFilteredTimelines] = useState<Timeline[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<'recent' | 'popular' | 'featured'>('recent');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    loadTimelines();
  }, []);

  useEffect(() => {
    filterAndSortTimelines();
  }, [timelines, searchQuery, sortBy]);

  const loadTimelines = async () => {
    try {
      setLoading(true);
      
      // Load published timelines with user and company profile data
      const { data: timelinesData, error } = await supabase
        .from('user_timelines')
        .select(`
          id,
          title,
          description,
          is_featured,
          view_count,
          created_at,
          profiles!inner(
            full_name,
            email,
            company_profiles(
              company_name,
              logo_url
            )
          )
        `)
        .eq('is_published', true)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading timelines:', error);
        return;
      }

      if (timelinesData) {
        // Process timelines and get additional data
        const processedTimelines = await Promise.all(
          timelinesData.map(async (timeline: any) => {
            // Get years count
            const { count: yearsCount } = await supabase
              .from('timeline_years')
              .select('*', { count: 'exact', head: true })
              .eq('timeline_id', timeline.id);

            // Get preview media (latest year's media)
            const { data: latestYear } = await supabase
              .from('timeline_years')
              .select('media_url, media_type')
              .eq('timeline_id', timeline.id)
              .order('created_at', { ascending: false })
              .limit(1)
              .single();

            return {
              id: timeline.id,
              title: timeline.title,
              description: timeline.description,
              is_featured: timeline.is_featured,
              view_count: timeline.view_count,
              created_at: timeline.created_at,
              user_profile: {
                full_name: timeline.profiles.full_name || 'Anonymous User',
                email: timeline.profiles.email
              },
              company_profile: {
                company_name: timeline.profiles.company_profiles?.[0]?.company_name || 'Unnamed Company',
                logo_url: timeline.profiles.company_profiles?.[0]?.logo_url
              },
              preview_media: latestYear ? {
                media_url: latestYear.media_url || 'https://images.pexels.com/photos/1070945/pexels-photo-1070945.jpeg?auto=compress&cs=tinysrgb&w=800',
                media_type: latestYear.media_type || 'image'
              } : undefined,
              years_count: yearsCount || 0
            };
          })
        );

        setTimelines(processedTimelines);
      }
    } catch (error) {
      console.error('Error loading timelines:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortTimelines = () => {
    let filtered = [...timelines];

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(timeline =>
        timeline.title.toLowerCase().includes(query) ||
        timeline.description.toLowerCase().includes(query) ||
        timeline.company_profile.company_name.toLowerCase().includes(query) ||
        timeline.user_profile.full_name.toLowerCase().includes(query)
      );
    }

    // Apply sorting
    switch (sortBy) {
      case 'popular':
        filtered.sort((a, b) => b.view_count - a.view_count);
        break;
      case 'featured':
        filtered.sort((a, b) => {
          if (a.is_featured && !b.is_featured) return -1;
          if (!a.is_featured && b.is_featured) return 1;
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        });
        break;
      case 'recent':
      default:
        filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        break;
    }

    setFilteredTimelines(filtered);
  };

  const handleTimelineClick = async (timeline: Timeline) => {
    // Increment view count
    await supabase
      .from('user_timelines')
      .update({ view_count: timeline.view_count + 1 })
      .eq('id', timeline.id);

    onTimelineSelect(timeline.id);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const renderTimelineCard = (timeline: Timeline) => {
    const isGridMode = viewMode === 'grid';
    
    return (
      <div
        key={timeline.id}
        className={`bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-200/50 hover:shadow-xl transition-all duration-300 cursor-pointer group ${
          isGridMode ? 'timeline-card-grid' : 'timeline-card-list flex'
        }`}
        onClick={() => handleTimelineClick(timeline)}
      >
        {/* Timeline Preview Image */}
        <div className={`relative ${isGridMode ? 'h-48' : 'w-48 h-32'} overflow-hidden`}>
          <img
            src={timeline.preview_media?.media_url || 'https://images.pexels.com/photos/1070945/pexels-photo-1070945.jpeg?auto=compress&cs=tinysrgb&w=800'}
            alt={timeline.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          
          {/* Featured Badge */}
          {timeline.is_featured && (
            <div className="absolute top-3 left-3 bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
              <Star className="w-3 h-3" />
              Featured
            </div>
          )}

          {/* View Count */}
          <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-sm text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
            <Eye className="w-3 h-3" />
            {timeline.view_count}
          </div>
        </div>

        {/* Timeline Info */}
        <div className={`p-4 ${isGridMode ? '' : 'flex-1'}`}>
          {/* Company Info */}
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center flex-shrink-0">
              {timeline.company_profile.logo_url ? (
                <img
                  src={timeline.company_profile.logo_url}
                  alt={timeline.company_profile.company_name}
                  className="w-6 h-6 rounded-full object-cover"
                />
              ) : (
                <User className="w-4 h-4 text-white" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="font-semibold text-gray-900 text-sm truncate">
                {timeline.company_profile.company_name}
              </h4>
              <p className="text-xs text-gray-500 truncate">
                by {timeline.user_profile.full_name}
              </p>
            </div>
          </div>

          {/* Timeline Title */}
          <h3 className="font-bold text-gray-900 text-lg mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">
            {timeline.title}
          </h3>

          {/* Timeline Description */}
          <p className="text-gray-600 text-sm mb-3 line-clamp-3">
            {timeline.description}
          </p>

          {/* Timeline Stats */}
          <div className="flex items-center justify-between text-xs text-gray-500">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {timeline.years_count} years
              </span>
              <span>{formatDate(timeline.created_at)}</span>
            </div>
            <div className="flex items-center gap-1 text-blue-500">
              <TrendingUp className="w-3 h-3" />
              <span className="font-medium">View Timeline</span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[300] bg-gradient-to-br from-gray-100 to-gray-300 timeline-browser-enter">
      {/* Header */}
      <div className="bg-white/90 backdrop-blur-md border-b border-gray-200/50 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={onBack}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="font-medium">Back to Vision Swipe</span>
            </button>
            
            <h1 className="text-2xl font-bold text-gray-900">Company Timelines</h1>
            
            <div className="flex items-center gap-3">
              {/* View Mode Toggle */}
              <div className="flex bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded-md transition-colors ${
                    viewMode === 'grid' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  <Grid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 rounded-md transition-colors ${
                    viewMode === 'list' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Search and Filters */}
          <div className="flex items-center gap-4">
            {/* Search Bar */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search timelines, companies, or creators..."
                className="w-full pl-10 pr-10 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
            >
              <option value="recent">Most Recent</option>
              <option value="popular">Most Popular</option>
              <option value="featured">Featured</option>
            </select>

            {/* Filter Button */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="px-4 py-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors flex items-center gap-2"
            >
              <Filter className="w-4 h-4" />
              Filters
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600">Loading timelines...</p>
            </div>
          </div>
        ) : filteredTimelines.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              {searchQuery ? 'No timelines found' : 'No timelines available'}
            </h3>
            <p className="text-gray-600">
              {searchQuery 
                ? 'Try adjusting your search terms or filters'
                : 'Be the first to create and publish a timeline!'
              }
            </p>
          </div>
        ) : (
          <>
            {/* Results Count */}
            <div className="mb-6">
              <p className="text-gray-600">
                {filteredTimelines.length} timeline{filteredTimelines.length !== 1 ? 's' : ''} found
                {searchQuery && ` for "${searchQuery}"`}
              </p>
            </div>

            {/* Timelines Grid/List */}
            <div className={`${
              viewMode === 'grid' 
                ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6' 
                : 'space-y-4'
            }`}>
              {filteredTimelines.map(renderTimelineCard)}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default TimelineBrowser;