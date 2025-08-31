import React, { useState, useEffect } from 'react';
import { ArrowLeft, Eye, Share2, Heart, Bookmark } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { User as SupabaseUser } from '@supabase/supabase-js';

interface TimelineData {
  id: string;
  title: string;
  description: string;
  view_count: number;
  created_at: string;
  user_profile: {
    full_name: string;
    email: string;
  };
  company_profile: {
    company_name: string;
    logo_url?: string;
    location?: string;
    field?: string;
    motto?: string;
  };
  years: Array<{
    id: string;
    title: string;
    description: string;
    media_url?: string;
    media_type?: string;
    order_index: number;
    months: Array<{
      id: string;
      title: string;
      description: string;
      media_url?: string;
      media_type?: string;
      order_index: number;
      gallery_items: Array<{
        id: string;
        title: string;
        description: string;
        media_url: string;
        media_type: string;
        gallery_type: string;
        duration?: string;
        order_index: number;
      }>;
    }>;
  }>;
}

interface TimelineViewerProps {
  timelineId: string;
  onBack: () => void;
  user?: SupabaseUser | null;
}

const TimelineViewer: React.FC<TimelineViewerProps> = ({ timelineId, onBack, user }) => {
  const [timeline, setTimeline] = useState<TimelineData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentYearIndex, setCurrentYearIndex] = useState(0);
  const [selectedYear, setSelectedYear] = useState<string | null>(null);
  const [currentMonthIndex, setCurrentMonthIndex] = useState(0);
  const [selectedMonth, setSelectedMonth] = useState<{ name: string; year: string } | null>(null);
  void currentYearIndex;
  void setCurrentYearIndex;
  void selectedYear;
  void setSelectedYear;
  void currentMonthIndex;
  void setCurrentMonthIndex;
  void selectedMonth;
  void setSelectedMonth;
  const [isLiked, setIsLiked] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);

  useEffect(() => {
    loadTimeline();
    if (user) {
      checkUserInteractions();
    }
  }, [timelineId, user]);

  const loadTimeline = async () => {
    try {
      setLoading(true);

      // Load timeline with all related data
      const { data: timelineData, error } = await supabase
        .from('user_timelines')
        .select(`
          id,
          title,
          description,
          view_count,
          created_at,
          profiles!inner(
            full_name,
            email,
            company_profiles(
              company_name,
              logo_url,
              location,
              field,
              motto
            )
          )
        `)
        .eq('id', timelineId)
        .eq('is_published', true)
        .limit(1);

      if (error || !timelineData || timelineData.length === 0) {
        console.error('Error loading timeline:', error);
        return;
      }

      const timeline: any = timelineData[0];

      // Load years
      const { data: yearsData } = await supabase
        .from('timeline_years')
        .select('*')
        .eq('timeline_id', timelineId)
        .order('order_index', { ascending: true });

      // Load months and gallery items for each year
      const yearsWithData = await Promise.all(
        (yearsData || []).map(async (year) => {
          const { data: monthsData } = await supabase
            .from('timeline_months')
            .select('*')
            .eq('timeline_year_id', year.id)
            .order('order_index', { ascending: true });

          const monthsWithGallery = await Promise.all(
            (monthsData || []).map(async (month) => {
              const { data: galleryData } = await supabase
                .from('timeline_gallery_items')
                .select('*')
                .eq('timeline_month_id', month.id)
                .order('order_index', { ascending: true });

              return {
                ...month,
                gallery_items: galleryData || []
              };
            })
          );

          return {
            ...year,
            months: monthsWithGallery
          };
        })
      );

      // Get likes count
      const { count: likesCount } = await supabase
        .from('likes')
        .select('*', { count: 'exact', head: true })
        .eq('item_id', timelineId)
        .eq('item_type', 'timeline');

      setLikesCount(likesCount || 0);

      const processedTimeline: TimelineData = {
        id: timeline.id,
        title: timeline.title,
        description: timeline.description,
        view_count: timeline.view_count,
        created_at: timeline.created_at,
        user_profile: {
          full_name: timeline.profiles.full_name || 'Anonymous User',
          email: timeline.profiles.email
        },
        company_profile: {
          company_name: timeline.profiles.company_profiles?.[0]?.company_name || 'Unnamed Company',
          logo_url: timeline.profiles.company_profiles?.[0]?.logo_url,
          location: timeline.profiles.company_profiles?.[0]?.location,
          field: timeline.profiles.company_profiles?.[0]?.field,
          motto: timeline.profiles.company_profiles?.[0]?.motto
        },
        years: yearsWithData
      };

      setTimeline(processedTimeline);
    } catch (error) {
      console.error('Error loading timeline:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkUserInteractions = async () => {
    if (!user) return;

    try {
      // Check if user has liked this timeline
      const { data: likeData, error: likeError } = await supabase
        .from('likes')
        .select('id')
        .eq('user_id', user.id)
        .eq('item_id', timelineId)
        .eq('item_type', 'timeline')
        .limit(1);

      if (!likeError) {
        setIsLiked(likeData && likeData.length > 0);
      }

      // Check if user has bookmarked this timeline
      const { data: bookmarkData, error: bookmarkError } = await supabase
        .from('bookmarks')
        .select('id')
        .eq('user_id', user.id)
        .eq('item_id', timelineId)
        .eq('type', 'timeline')
        .limit(1);

      if (!bookmarkError) {
        setIsBookmarked(bookmarkData && bookmarkData.length > 0);
      }
    } catch (error) {
      console.error('Error checking user interactions:', error);
    }
  };

  const handleLike = async () => {
    if (!user || !timeline) return;

    try {
      if (isLiked) {
        // Remove like
        const { error } = await supabase
          .from('likes')
          .delete()
          .eq('user_id', user.id)
          .eq('item_id', timelineId)
          .eq('item_type', 'timeline');
        
        if (!error) {
          setIsLiked(false);
          setLikesCount(prev => prev - 1);
        }
      } else {
        // Add like
        const { error } = await supabase
          .from('likes')
          .insert({
            user_id: user.id,
            item_id: timelineId,
            item_type: 'timeline'
          });
        
        if (!error) {
          setIsLiked(true);
          setLikesCount(prev => prev + 1);
        }
      }
    } catch (error) {
      console.error('Error toggling like:', error);
    }
  };

  const handleBookmark = async () => {
    if (!user || !timeline) return;

    try {
      if (isBookmarked) {
        // Remove bookmark
        const { error } = await supabase
          .from('bookmarks')
          .delete()
          .eq('user_id', user.id)
          .eq('item_id', timelineId)
          .eq('type', 'timeline');
        
        if (!error) {
          setIsBookmarked(false);
        }
      } else {
        // Add bookmark
        const { error } = await supabase
          .from('bookmarks')
          .insert({
            user_id: user.id,
            item_id: timelineId,
            type: 'timeline',
            title: timeline.title,
            description: timeline.description,
            media_url: timeline.years[0]?.media_url
          });
        
        if (!error) {
          setIsBookmarked(true);
        }
      }
    } catch (error) {
      console.error('Error toggling bookmark:', error);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-[300] bg-gradient-to-br from-gray-100 to-gray-300 flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8 shadow-lg">
          <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">Loading timeline...</p>
        </div>
      </div>
    );
  }

  if (!timeline) {
    return (
      <div className="fixed inset-0 z-[300] bg-gradient-to-br from-gray-100 to-gray-300 flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8 shadow-lg text-center">
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Timeline not found</h3>
          <p className="text-gray-600 mb-4">This timeline may have been removed or is no longer available.</p>
          <button
            onClick={onBack}
            className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  
  return (
    <div className="fixed inset-0 z-[300] bg-gradient-to-br from-gray-100 to-gray-300 timeline-viewer-enter">
      {/* Header */}
      <div className="bg-white/90 backdrop-blur-md border-b border-gray-200/50 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={onBack}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="font-medium">Back to Timelines</span>
            </button>

            {/* Timeline Info */}
            <div className="flex items-center gap-4">
              <div className="text-center">
                <h1 className="text-xl font-bold text-gray-900">{timeline.title}</h1>
                <p className="text-sm text-gray-600">{timeline.company_profile.company_name}</p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3">
              {user && (
                <>
                  <button
                    onClick={handleLike}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                      isLiked 
                        ? 'bg-red-100 text-red-600 hover:bg-red-200' 
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                    <span>{likesCount}</span>
                  </button>

                  <button
                    onClick={handleBookmark}
                    className={`p-2 rounded-lg transition-colors ${
                      isBookmarked 
                        ? 'bg-blue-100 text-blue-600 hover:bg-blue-200' 
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                  </button>
                </>
              )}

              <button className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition-colors">
                <Share2 className="w-4 h-4" />
                Share
              </button>

              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Eye className="w-4 h-4" />
                {timeline.view_count} views
              </div>
            </div>
          </div>

          {/* Timeline Description */}
          {timeline.description && (
            <div className="mt-4 p-4 bg-white/50 rounded-lg">
              <p className="text-gray-700">{timeline.description}</p>
              <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                <span>Created by {timeline.user_profile.full_name}</span>
                <span>•</span>
                <span>{formatDate(timeline.created_at)}</span>
                <span>•</span>
                <span>{timeline.years.length} years</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Timeline Content - Reuse the same structure as main app */}
      <div className="h-full pt-4">
        {/* For now, show a simplified view - you can integrate the full timeline interface here */}
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {timeline.years.map((year) => (
              <div
                key={year.id}
                className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-200/50 hover:shadow-xl transition-all duration-300 cursor-pointer"
                onClick={() => {
                  // Here you can implement the same year/month/gallery navigation
                  // For now, just show a simple view
                }}
              >
                <div className="relative h-48">
                  <img
                    src={year.media_url || 'https://images.pexels.com/photos/1070945/pexels-photo-1070945.jpeg?auto=compress&cs=tinysrgb&w=800'}
                    alt={year.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm rounded-full px-3 py-1">
                    <span className="text-gray-800 font-bold text-sm">{year.title}</span>
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-gray-900 mb-2">{year.title}</h3>
                  {year.description && (
                    <p className="text-gray-600 text-sm mb-3 line-clamp-2">{year.description}</p>
                  )}
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>{year.months.length} months</span>
                    <span className="text-blue-500 font-medium">Explore</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TimelineViewer;