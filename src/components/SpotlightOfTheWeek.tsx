import React, { useState, useEffect } from 'react';
import { X, Play, Calendar, Star, TrendingUp, Eye, Sparkles } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface SpotlightContent {
  id: string;
  type: 'year' | 'month' | 'gallery_item' | 'timeline';
  title: string;
  description: string;
  media_url: string;
  media_type: string;
  gallery_type?: string;
  year?: string;
  month?: string;
  timeline_id?: string;
  created_at: string;
  trending_score?: number;
  view_count?: number;
  company_name?: string;
}

interface SpotlightOfTheWeekProps {
  isVisible: boolean;
  onNavigate: (content: SpotlightContent) => void;
}

const SpotlightOfTheWeek: React.FC<SpotlightOfTheWeekProps> = ({ isVisible, onNavigate }) => {
  const [spotlightContent, setSpotlightContent] = useState<SpotlightContent | null>(null);
  const [isDismissed, setIsDismissed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [weekNumber, setWeekNumber] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    // Calculate current week number
    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const weekNum = Math.ceil(((now.getTime() - startOfYear.getTime()) / 86400000 + startOfYear.getDay() + 1) / 7);
    setWeekNumber(weekNum);

    // Check if spotlight was dismissed this week
    const dismissedWeek = localStorage.getItem('spotlight_dismissed_week');
    if (dismissedWeek === weekNum.toString()) {
      setIsDismissed(true);
      setLoading(false);
      return;
    }

    loadSpotlightContent();
  }, []);

  const loadSpotlightContent = async () => {
    try {
      setLoading(true);
      
      // Get trending content from multiple sources
      const spotlightCandidates: SpotlightContent[] = [];

      // Get trending timelines
      const { data: timelines } = await supabase
        .from('user_timelines')
        .select(`
          id,
          title,
          description,
          view_count,
          created_at,
          profiles!inner(
            company_profiles(company_name)
          )
        `)
        .eq('is_published', true)
        .order('view_count', { ascending: false })
        .limit(3);

      if (timelines) {
        for (const timeline of timelines as any[]) {
          // Get preview media from latest year
          const { data: latestYear } = await supabase
            .from('timeline_years')
            .select('media_url, media_type')
            .eq('timeline_id', timeline.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();

          spotlightCandidates.push({
            id: timeline.id,
            type: 'timeline',
            title: timeline.title,
            description: timeline.description || 'Explore this amazing timeline',
            media_url: latestYear?.media_url || 'https://images.pexels.com/photos/1070945/pexels-photo-1070945.jpeg?auto=compress&cs=tinysrgb&w=800',
            media_type: latestYear?.media_type || 'image',
            created_at: timeline.created_at,
            view_count: timeline.view_count,
            company_name: timeline.profiles?.company_profiles?.[0]?.company_name,
            trending_score: (timeline.view_count || 0) * 2 + Math.random() * 50
          });
        }
      }

      // Get recent gallery items from public profiles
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
              profiles!inner(
                company_profiles!inner(
                  company_name,
                  is_public
                )
              )
            )
          )
        `)
        .eq('months.years.profiles.company_profiles.is_public', true)
        .order('created_at', { ascending: false })
        .limit(5);

      if (galleryItems) {
        (galleryItems as any[]).forEach(item => {
          spotlightCandidates.push({
            id: item.id,
            type: 'gallery_item',
            title: item.title,
            description: item.description || 'Featured content from our gallery',
            media_url: item.media_url,
            media_type: item.media_type,
            gallery_type: item.gallery_type,
            year: item.months?.years?.title,
            month: item.months?.title,
            created_at: item.created_at,
            company_name: item.months?.years?.profiles?.company_profiles?.[0]?.company_name,
            trending_score: Math.random() * 100 + 20
          });
        });
      }

      // Get recent years from public profiles
      const { data: years } = await supabase
        .from('years')
        .select(`
          id,
          title,
          description,
          media_url,
          media_type,
          created_at,
          profiles!inner(
            company_profiles!inner(
              company_name,
              is_public
            )
          )
        `)
        .eq('profiles.company_profiles.is_public', true)
        .order('created_at', { ascending: false })
        .limit(3);

      if (years) {
        (years as any[]).forEach(year => {
          spotlightCandidates.push({
            id: year.id,
            type: 'year',
            title: year.title,
            description: year.description || 'Discover this year\'s highlights',
            media_url: year.media_url || 'https://images.pexels.com/photos/1070945/pexels-photo-1070945.jpeg?auto=compress&cs=tinysrgb&w=800',
            media_type: year.media_type || 'image',
            created_at: year.created_at,
            company_name: year.profiles?.company_profiles?.[0]?.company_name,
            trending_score: Math.random() * 80 + 30
          });
        });
      }

      // Select spotlight content based on trending score and recency
      if (spotlightCandidates.length > 0) {
        // Weight recent content higher
        const now = Date.now();
        const weightedCandidates = spotlightCandidates.map(item => ({
          ...item,
          weighted_score: (item.trending_score || 0) + 
            Math.max(0, 50 - (now - new Date(item.created_at).getTime()) / (1000 * 60 * 60 * 24))
        }));

        const spotlight = weightedCandidates.sort((a, b) => b.weighted_score - a.weighted_score)[0];
        setSpotlightContent(spotlight);
      } else {
        // Fallback content
        setSpotlightContent({
          id: 'fallback',
          type: 'year',
          title: '2024 Highlights',
          description: 'Discover the most amazing creative works and artistic expressions from this year.',
          media_url: 'https://images.pexels.com/photos/1070945/pexels-photo-1070945.jpeg?auto=compress&cs=tinysrgb&w=800',
          media_type: 'image',
          created_at: new Date().toISOString(),
          trending_score: 95,
          company_name: 'Vision Swipe Community'
        });
      }
    } catch (error) {
      console.error('Error loading spotlight content:', error);
      // Set fallback content on error
      setSpotlightContent({
        id: 'fallback',
        type: 'year',
        title: '2024 Highlights',
        description: 'Discover the most amazing creative works and artistic expressions from this year.',
        media_url: 'https://images.pexels.com/photos/1070945/pexels-photo-1070945.jpeg?auto=compress&cs=tinysrgb&w=800',
        media_type: 'image',
        created_at: new Date().toISOString(),
        trending_score: 95,
        company_name: 'Vision Swipe Community'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDismiss = () => {
    setIsAnimating(true);
    setTimeout(() => {
      setIsDismissed(true);
      localStorage.setItem('spotlight_dismissed_week', weekNumber.toString());
    }, 300);
  };

  const handleClick = () => {
    if (spotlightContent) {
      onNavigate(spotlightContent);
    }
  };

  const getContentTypeLabel = (content: SpotlightContent) => {
    if (content.type === 'timeline') return 'Featured Timeline';
    if (content.type === 'year') return 'Year Showcase';
    if (content.type === 'month') return 'Monthly Collection';
    if (content.gallery_type === 'images') return 'Featured Image';
    if (content.gallery_type === 'videos') return 'Featured Video';
    if (content.gallery_type === 'audios') return 'Featured Audio';
    return 'Featured Content';
  };

  const getContentIcon = (content: SpotlightContent) => {
    if (content.media_type === 'video' || content.gallery_type === 'videos') {
      return <Play className="w-5 h-5 text-white" />;
    }
    return <Sparkles className="w-5 h-5 text-white" />;
  };

  if (!isVisible || isDismissed || loading || !spotlightContent) {
    return null;
  }

  return (
    <div className={`fixed top-6 left-1/2 -translate-x-1/2 z-40 w-full max-w-2xl px-6 transition-all duration-300 ${isAnimating ? 'opacity-0 transform scale-95' : 'opacity-100 transform scale-100'}`}>
      <div className="bg-white/95 backdrop-blur-md rounded-3xl shadow-2xl border border-gray-200/50 overflow-hidden spotlight-enter spotlight-pulse">
        {/* Spotlight Header */}
        <div className="bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500 p-4 relative spotlight-glow">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-white/20 rounded-full p-2 animate-pulse">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-white font-bold text-lg flex items-center gap-2">
                  <Star className="w-4 h-4" />
                  Spotlight of the Week
                </h3>
                <p className="text-white/80 text-sm">Week {weekNumber} • Trending Now</p>
              </div>
            </div>
            <button
              onClick={handleDismiss}
              className="bg-white/20 hover:bg-white/30 rounded-full p-2 transition-colors group"
              aria-label="Dismiss spotlight"
            >
              <X className="w-4 h-4 text-white group-hover:scale-110 transition-transform" />
            </button>
          </div>
        </div>

        {/* Spotlight Content */}
        <div 
          className="p-6 cursor-pointer group hover:bg-gray-50/50 transition-all duration-300 spotlight-hover"
          onClick={handleClick}
        >
          <div className="flex gap-6">
            {/* Media Preview */}
            <div className="relative w-32 h-32 flex-shrink-0 rounded-2xl overflow-hidden shadow-lg">
              <img
                src={spotlightContent.media_url}
                alt={spotlightContent.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              
              {/* Media Type Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent flex items-end justify-start p-3">
                <div className="bg-black/60 backdrop-blur-sm rounded-full p-2">
                  {getContentIcon(spotlightContent)}
                </div>
              </div>

              {/* Trending Badge */}
              <div className="absolute top-2 right-2 bg-gradient-to-r from-orange-400 to-red-500 text-white text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1 trending-badge">
                <Eye className="w-3 h-3" />
                HOT
              </div>
            </div>

            {/* Content Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <span className="bg-gradient-to-r from-purple-100 to-pink-100 text-purple-700 text-xs font-semibold px-3 py-1 rounded-full">
                  {getContentTypeLabel(spotlightContent)}
                </span>
                {spotlightContent.company_name && (
                  <span className="text-gray-500 text-xs flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {spotlightContent.company_name}
                  </span>
                )}
              </div>

              <h4 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-purple-600 transition-colors">
                {spotlightContent.title}
              </h4>

              <p className="text-gray-600 text-sm leading-relaxed mb-4 line-clamp-3">
                {spotlightContent.description}
              </p>

              {/* Action Hint */}
              <div className="flex items-center gap-2 text-purple-600 text-sm font-medium group-hover:gap-3 transition-all action-dots">
                <span>Click to explore</span>
                <div className="flex gap-1">
                  <div className="w-1 h-1 bg-purple-400 rounded-full group-hover:w-2 group-hover:h-2 transition-all"></div>
                  <div className="w-1 h-1 bg-purple-400 rounded-full group-hover:w-2 group-hover:h-2 transition-all delay-75"></div>
                  <div className="w-1 h-1 bg-purple-400 rounded-full group-hover:w-2 group-hover:h-2 transition-all delay-150"></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Spotlight Footer */}
        <div className="px-6 pb-4">
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Updates weekly with trending content
            </span>
            <span>Dismiss to hide until next week</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SpotlightOfTheWeek;