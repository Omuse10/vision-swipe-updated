import React, { useState, useEffect } from 'react';
import { RotateCcw, Plus, ChevronLeft, ChevronRight, ArrowLeft, Bookmark, Upload } from 'lucide-react';
import GalleryInterface from './GalleryInterface';
import CompanyProfileFAB from './CompanyProfileFAB';
import AuthModal from './AuthModal';
import EditorPage from './EditorPage';
import SearchBar from './SearchBar';
import FilterMenu from './FilterMenu';
import SpotlightOfTheWeek from './SpotlightOfTheWeek';
import TimelineBrowser from './TimelineBrowser';
import TimelineViewer from './TimelineViewer';
import ProjectGallery from './ProjectGallery';
import ProjectUploadForm from './ProjectUploadForm';
import BookmarkPanel from './BookmarkPanel';
import BookmarkButton from './BookmarkButton';
import { supabase } from '../lib/supabase';
import { User } from '@supabase/supabase-js';
import { Session } from '@supabase/supabase-js';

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

interface SpotlightContent {
  id: string;
  type: 'year' | 'month' | 'gallery_item' | 'timeline' | 'project';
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
}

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

interface BookmarkItem {
  id: string;
  item_id: string;
  type: 'year' | 'month' | 'gallery_item' | 'timeline' | 'project';
  title: string;
  description?: string;
  media_url?: string;
  media_type?: string;
  year?: string;
  month?: string;
  created_at: string;
}

function App() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isScrolling, setIsScrolling] = useState(false);
  const [selectedYear, setSelectedYear] = useState<string | null>(null);
  const [currentMonthIndex, setCurrentMonthIndex] = useState(0);
  const [selectedMonth, setSelectedMonth] = useState<{ name: string; year: string } | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [showTimelineBrowser, setShowTimelineBrowser] = useState(false);
  const [showProjectGallery, setShowProjectGallery] = useState(false);
  const [showProjectUpload, setShowProjectUpload] = useState(false);
  const [showBookmarkPanel, setShowBookmarkPanel] = useState(false);
  const [selectedTimelineId, setSelectedTimelineId] = useState<string | null>(null);
  const [selectedProjectSlug, setSelectedProjectSlug] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [logoClickCount, setLogoClickCount] = useState(0);
  const [logoClickTimer, setLogoClickTimer] = useState<NodeJS.Timeout | null>(null);
  const [filters, setFilters] = useState<FilterOptions>({
    contentTypes: [],
    yearRange: { start: '', end: '' },
    monthRange: { start: '', end: '' }
  });

  // Real data from database
  const [years, setYears] = useState<any[]>([]);
  const [months, setMonths] = useState<any[]>([]);
  const [companyProfile, setCompanyProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [filteredYears, setFilteredYears] = useState<any[]>([]);

  // Animation states
  const [cardTransitions, setCardTransitions] = useState<{ [key: string]: string }>({});
  const [swipeDirection, setSwipeDirection] = useState<'up' | 'down' | null>(null);

  if (swipeDirection === 'up') {
    setCardTransitions(prev => ({ ...prev, [currentIndex]: 'card-swipe-in-up' }));
  } else if (swipeDirection === 'down') {
    setCardTransitions(prev => ({ ...prev, [currentIndex]: 'card-swipe-in-down' }));
  }

  // Sample fallback data
  const fallbackArtworks = [
    {
      id: 1,
      year: '2016',
      image: 'https://images.pexels.com/photos/1070945/pexels-photo-1070945.jpeg?auto=compress&cs=tinysrgb&w=800',
      title: 'Cultural Heritage'
    },
    {
      id: 2,
      year: '2017',
      image: 'https://images.pexels.com/photos/1183992/pexels-photo-1183992.jpeg?auto=compress&cs=tinysrgb&w=800',
      title: 'Traditional Architecture'
    },
    {
      id: 3,
      year: '2018',
      image: 'https://images.pexels.com/photos/1070946/pexels-photo-1070946.jpeg?auto=compress&cs=tinysrgb&w=800',
      title: 'Modern Expression'
    },
    {
      id: 4,
      year: '2019',
      image: 'https://images.pexels.com/photos/1183994/pexels-photo-1183994.jpeg?auto=compress&cs=tinysrgb&w=800',
      title: 'Contemporary Art'
    },
    {
      id: 5,
      year: '2020',
      image: 'https://images.pexels.com/photos/1070947/pexels-photo-1070947.jpeg?auto=compress&cs=tinysrgb&w=800',
      title: 'Digital Innovation'
    }
  ];

  const fallbackMonths = [
    {
      id: 1,
      name: 'January',
      image: 'https://images.pexels.com/photos/1183992/pexels-photo-1183992.jpeg?auto=compress&cs=tinysrgb&w=600'
    },
    {
      id: 2,
      name: 'February',
      image: 'https://images.pexels.com/photos/1070945/pexels-photo-1070945.jpeg?auto=compress&cs=tinysrgb&w=600'
    },
    {
      id: 3,
      name: 'March',
      image: 'https://images.pexels.com/photos/1183994/pexels-photo-1183994.jpeg?auto=compress&cs=tinysrgb&w=600'
    },
    {
      id: 4,
      name: 'April',
      image: 'https://images.pexels.com/photos/1070946/pexels-photo-1070946.jpeg?auto=compress&cs=tinysrgb&w=600'
    },
    {
      id: 5,
      name: 'May',
      image: 'https://images.pexels.com/photos/1070947/pexels-photo-1070947.jpeg?auto=compress&cs=tinysrgb&w=600'
    },
    {
      id: 6,
      name: 'June',
      image: 'https://images.pexels.com/photos/1183992/pexels-photo-1183992.jpeg?auto=compress&cs=tinysrgb&w=600'
    },
    {
      id: 7,
      name: 'July',
      image: 'https://images.pexels.com/photos/1070945/pexels-photo-1070945.jpeg?auto=compress&cs=tinysrgb&w=600'
    },
    {
      id: 8,
      name: 'August',
      image: 'https://images.pexels.com/photos/1183994/pexels-photo-1183994.jpeg?auto=compress&cs=tinysrgb&w=600'
    },
    {
      id: 9,
      name: 'September',
      image: 'https://images.pexels.com/photos/1070946/pexels-photo-1070946.jpeg?auto=compress&cs=tinysrgb&w=600'
    },
    {
      id: 10,
      name: 'October',
      image: 'https://images.pexels.com/photos/1070947/pexels-photo-1070947.jpeg?auto=compress&cs=tinysrgb&w=600'
    },
    {
      id: 11,
      name: 'November',
      image: 'https://images.pexels.com/photos/1183992/pexels-photo-1183992.jpeg?auto=compress&cs=tinysrgb&w=600'
    },
    {
      id: 12,
      name: 'December',
      image: 'https://images.pexels.com/photos/1070945/pexels-photo-1070945.jpeg?auto=compress&cs=tinysrgb&w=600'
    }
  ];

  useEffect(() => {
    // Check for existing session
    supabase.auth.getSession().then(({ data: { session  }}) => {
      setUser(session?.user ?? null);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event: string, session: Session | null) => {
      setUser(session?.user ?? null);
    });

    loadPublicData();

    // Check for project URL
    const path = window.location.pathname;
    const projectMatch = path.match(/^\/projects\/([^\/]+)\/(.+)$/);
    if (projectMatch) {
      const [, , slug] = projectMatch;
      setSelectedProjectSlug(slug);
      setShowProjectGallery(true);
    }

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    // Apply filters to years
    let filtered = [...years];

    // Filter by year range
    if (filters.yearRange.start || filters.yearRange.end) {
      filtered = filtered.filter(year => {
        const yearTitle = year.title;
        const startYear = filters.yearRange.start;
        const endYear = filters.yearRange.end;

        if (startYear && endYear) {
          return yearTitle >= startYear && yearTitle <= endYear;
        } else if (startYear) {
          return yearTitle >= startYear;
        } else if (endYear) {
          return yearTitle <= endYear;
        }
        return true;
      });
    }

    setFilteredYears(filtered);
    
    // Reset current index if it's out of bounds
    if (currentIndex >= filtered.length && filtered.length > 0) {
      setCurrentIndex(0);
    }
  }, [years, filters, currentIndex]);

  const loadPublicData = async () => {
    try {
      // Load public company profiles and their years
      const { data: profiles } = await supabase
        .from('company_profiles')
        .select(`
          *,
          profiles!inner(*)
        `)
        .eq('is_public', true)
        .eq('is_published', true)
        .limit(1);

      if (profiles && profiles.length > 0) {
        setCompanyProfile(profiles[0]);
        
        // Load years for this profile
        const { data: yearsData } = await supabase
          .from('years')
          .select('*')
          .eq('user_id', profiles[0].user_id)
          .order('order_index', { ascending: true });
        
        if (yearsData && yearsData.length > 0) {
          setYears(yearsData);
        }
      }
    } catch (error) {
      console.error('Error loading public data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogoClick = () => {
    setLogoClickCount(prev => prev + 1);
    
    if (logoClickTimer) {
      clearTimeout(logoClickTimer);
    }
    
    const timer = setTimeout(() => {
      setLogoClickCount(0);
    }, 2000);
    
    setLogoClickTimer(timer);
    
    if (logoClickCount === 2) { // Third click (0, 1, 2)
      if (user) {
        // User is already authenticated, go directly to editor
        setShowEditor(true);
      } else {
        // User needs to authenticate first
        setShowAuthModal(true);
      }
      setLogoClickCount(0);
      if (logoClickTimer) {
        clearTimeout(logoClickTimer);
      }
    }
  };

  const handleAuthSuccess = () => {
    setShowEditor(true);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setShowEditor(false);
    setUser(null);
  };

  const handleMoreTimelinesClick = () => {
    setShowTimelineBrowser(true);
  };

  const handleTimelineSelect = (timelineId: string) => {
    setSelectedTimelineId(timelineId);
    setShowTimelineBrowser(false);
  };

  const handleBackFromTimelineViewer = () => {
    setSelectedTimelineId(null);
    setShowTimelineBrowser(true);
  };

  const handleBackFromTimelineBrowser = () => {
    setShowTimelineBrowser(false);
  };

  const handleProjectGalleryClick = () => {
    setShowProjectGallery(true);
  };

  const handleBackFromProjectGallery = () => {
    setShowProjectGallery(false);
    setSelectedProjectSlug(null);
    // Update URL
    window.history.pushState({}, '', '/');
  };

  const handleProjectUploadClick = () => {
    if (user) {
      setShowProjectUpload(true);
    } else {
      setShowAuthModal(true);
    }
  };

  const handleProjectUploadSuccess = () => {
    // Refresh project gallery if it's open
    if (showProjectGallery) {
      // The ProjectGallery component will handle reloading
    }
  };

  const handleBookmarkNavigation = (bookmark: BookmarkItem) => {
    setShowBookmarkPanel(false);
    
    if (bookmark.type === 'project') {
      setShowProjectGallery(true);
      // Navigate to specific project if needed
    } else if (bookmark.type === 'timeline') {
      setSelectedTimelineId(bookmark.item_id);
    } else {
      // Handle other bookmark types (year, month, gallery_item)
      // Navigate to the appropriate section
    }
  };

  const handleSearchResult = (result: SearchResult) => {
    if (result.type === 'year') {
      // Find the year and navigate to it
      const yearIndex = artworks.findIndex(artwork => artwork.year === result.title);
      if (yearIndex !== -1) {
        setCurrentIndex(yearIndex);
      }
    } else if (result.type === 'month') {
      // Navigate to the year first, then open the month
      if (result.year) {
        const yearIndex = artworks.findIndex(artwork => artwork.year === result.year);
        if (yearIndex !== -1) {
          setCurrentIndex(yearIndex);
          setTimeout(() => {
            openYearMonths(result.year!);
          }, 500);
        }
      }
    } else if (result.type === 'gallery_item') {
      // Navigate to the specific gallery item
      if (result.year && result.month) {
        const yearIndex = artworks.findIndex(artwork => artwork.year === result.year);
        if (yearIndex !== -1) {
          setCurrentIndex(yearIndex);
          setTimeout(() => {
            openYearMonths(result.year!);
            setTimeout(() => {
              openMonthGallery(result.month!, result.year!);
            }, 500);
          }, 500);
        }
      }
    }
  };

  const handleSpotlightNavigation = (content: SpotlightContent) => {
    if (content.type === 'timeline') {
      // Navigate to timeline browser and select the timeline
      setSelectedTimelineId(content.id);
      return;
    }

    if (content.type === 'project') {
      // Navigate to project gallery
      setShowProjectGallery(true);
      return;
    }

    if (content.type === 'year') {
      const yearIndex = artworks.findIndex(artwork => artwork.year === content.title);
      if (yearIndex !== -1) {
        setCurrentIndex(yearIndex);
      }
    } else if (content.type === 'month') {
      if (content.year) {
        const yearIndex = artworks.findIndex(artwork => artwork.year === content.year);
        if (yearIndex !== -1) {
          setCurrentIndex(yearIndex);
          setTimeout(() => {
            openYearMonths(content.year!);
          }, 500);
        }
      }
    } else if (content.type === 'gallery_item') {
      if (content.year && content.month) {
        const yearIndex = artworks.findIndex(artwork => artwork.year === content.year);
        if (yearIndex !== -1) {
          setCurrentIndex(yearIndex);
          setTimeout(() => {
            openYearMonths(content.year!);
            setTimeout(() => {
              openMonthGallery(content.month!, content.year!);
            }, 500);
          }, 500);
        }
      }
    }
  };

  const handleFiltersChange = (newFilters: FilterOptions) => {
    setFilters(newFilters);
  };

  // Use filtered data if available, otherwise fallback
  const artworks = filteredYears.length > 0 ? filteredYears.map(year => ({
    id: year.id,
    year: year.title,
    image: year.media_url || year.file_url || 'https://images.pexels.com/photos/1070945/pexels-photo-1070945.jpeg?auto=compress&cs=tinysrgb&w=800',
    title: year.description || year.title
  })) : (years.length > 0 ? years.map(year => ({
    id: year.id,
    year: year.title,
    image: year.media_url || year.file_url || 'https://images.pexels.com/photos/1070945/pexels-photo-1070945.jpeg?auto=compress&cs=tinysrgb&w=800',
    title: year.description || year.title
  })) : fallbackArtworks);

  // Get available years for filter dropdown
  const availableYears = years.length > 0 
    ? years.map(year => year.title).sort()
    : fallbackArtworks.map(artwork => artwork.year).sort();

  // Get available months for search quick access
  const availableMonths = months.length > 0 
    ? months.map(month => month.title)
    : fallbackMonths.map(month => month.name);

  const handleScroll = (event: React.WheelEvent) => {
    if (isScrolling || selectedYear || selectedMonth) return;
    
    setIsScrolling(true);
    
    const direction = event.deltaY > 0 ? 'down' : 'up';
    setSwipeDirection(direction);
    
    if (event.deltaY > 0 && currentIndex < artworks.length - 1) {
      // Animate current card out
      setCardTransitions(prev => ({
        ...prev,
        [currentIndex]: 'card-swipe-out-up'
      }));
      
      setTimeout(() => {
        setCurrentIndex(prev => prev + 1);
        setCardTransitions(prev => ({
          ...prev,
          [currentIndex]: '',
          [currentIndex + 1]: 'card-swipe-in-down'
        }));
      }, 150);
    } else if (event.deltaY < 0 && currentIndex > 0) {
      // Animate current card out
      setCardTransitions(prev => ({
        ...prev,
        [currentIndex]: 'card-swipe-out-down'
      }));
      
      setTimeout(() => {
        setCurrentIndex(prev => prev - 1);
        setCardTransitions(prev => ({
          ...prev,
          [currentIndex]: '',
          [currentIndex - 1]: 'card-swipe-in-up'
        }));
      }, 150);
    }
    
    setTimeout(() => {
      setIsScrolling(false);
      setSwipeDirection(null);
      setCardTransitions({});
    }, 800);
  };

  const handleMonthScroll = (event: React.WheelEvent) => {
    event.preventDefault();
    if (event.deltaX > 0 || event.deltaY > 0) {
      scrollToMonth('right');
    } else {
      scrollToMonth('left');
    }
  };

  const getCardPosition = (index: number) => {
    const diff = index - currentIndex;
    const baseTranslateY = diff * 120;
    const scale = index === currentIndex ? 1 : 0.85;
    const opacity = Math.abs(diff) > 2 ? 0 : 1 - Math.abs(diff) * 0.3;
    const zIndex = artworks.length - Math.abs(diff);
    
    // Add micro-animation classes
    const transitionClass = cardTransitions[index] || '';
    
    return {
      transform: `translateY(${baseTranslateY}px) scale(${scale})`,
      opacity,
      zIndex,
      className: transitionClass
    };
  };

  const openYearMonths = async (year: string) => {
    setSelectedYear(year);
    setCurrentMonthIndex(0);
    
    // Load months for this year if we have real data
    if (years.length > 0) {
      const yearData = years.find(y => y.title === year);
      if (yearData) {
        const { data: monthsData } = await supabase
          .from('months')
          .select('*')
          .eq('year_id', yearData.id)
          .order('order_index', { ascending: true });
        
        if (monthsData) {
          setMonths(monthsData);
        }
      }
    }
  };

  const closeYearMonths = () => {
    setSelectedYear(null);
  };

  const openMonthGallery = (monthName: string, year: string) => {
    setSelectedMonth({ name: monthName, year });
  };

  const closeMonthGallery = () => {
    setSelectedMonth(null);
  };

  const scrollToMonth = (direction: 'left' | 'right') => {
    const monthsToUse = months.length > 0 ? months : fallbackMonths;
    if (direction === 'left' && currentMonthIndex > 0) {
      setCurrentMonthIndex(prev => prev - 1);
    } else if (direction === 'right' && currentMonthIndex < monthsToUse.length - 1) {
      setCurrentMonthIndex(prev => prev + 1);
    }
  };

  // Prevent body scroll when months view or gallery is open
  useEffect(() => {
    if (selectedYear || selectedMonth) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [selectedYear, selectedMonth]);

  // Handle keyboard navigation for months
  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if (selectedYear && !selectedMonth) {
        if (event.key === 'ArrowLeft') {
          scrollToMonth('left');
        } else if (event.key === 'ArrowRight') {
          scrollToMonth('right');
        } else if (event.key === 'Escape') {
          closeYearMonths();
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [selectedYear, selectedMonth, currentMonthIndex]);

  // Show project gallery if requested
  if (showProjectGallery) {
    return (
      <ProjectGallery
        onBack={handleBackFromProjectGallery}
        user={user}
        initialProjectSlug={selectedProjectSlug ?? ''}
      />
    );
  }

  // Show timeline viewer if a timeline is selected
  if (selectedTimelineId) {
    return (
      <TimelineViewer
        timelineId={selectedTimelineId}
        onBack={handleBackFromTimelineViewer}
        user={user}
      />
    );
  }

  // Show timeline browser if requested
  if (showTimelineBrowser) {
    return (
      <TimelineBrowser
        onBack={handleBackFromTimelineBrowser}
        onTimelineSelect={handleTimelineSelect}
      />
    );
  }

  // Show editor if user is authenticated and editor is requested
  if (showEditor && user) {
    return (
      <EditorPage
        onBack={() => setShowEditor(false)}
        onSignOut={handleSignOut}
        userId={user.id}
      />
    );
  }

  // Render Gallery Interface
  if (selectedMonth) {
    return (
      <GalleryInterface
        monthName={selectedMonth.name}
        year={selectedMonth.year}
        onBack={closeMonthGallery}
      />
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-100 to-gray-300 flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8 shadow-lg">
          <div className="animate-spin w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">Loading Vision Swipe...</p>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="min-h-screen bg-gradient-to-br from-gray-100 to-gray-300 relative overflow-hidden"
      onWheel={selectedYear ? handleMonthScroll : handleScroll}
    >
      {/* Auth Modal */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      {/* Project Upload Form */}
      {user && (
        <ProjectUploadForm
          isOpen={showProjectUpload}
          onClose={() => setShowProjectUpload(false)}
          onSuccess={handleProjectUploadSuccess}
          user={user}
        />
      )}

      {/* Bookmark Panel */}
      <BookmarkPanel
        isOpen={showBookmarkPanel}
        onClose={() => setShowBookmarkPanel(false)}
        user={user}
        onNavigate={handleBookmarkNavigation}
      />

      {/* Spotlight of the Week */}
      <SpotlightOfTheWeek
        isVisible={!selectedYear && !selectedMonth}
        onNavigate={handleSpotlightNavigation}
      />

      {/* Months Interface */}
      {selectedYear && (
        <div className="fixed inset-0 z-[200] bg-gradient-to-br from-gray-100 to-gray-300 months-interface-enter">
          {/* Months Header */}
          <div className="absolute top-6 left-6 right-6 z-50 flex items-center justify-between">
            <button
              onClick={closeYearMonths}
              className="bg-white/80 backdrop-blur-md rounded-full p-3 border border-gray-200/50 shadow-lg hover:bg-white/90 transition-all duration-300 flex items-center gap-2"
            >
              <ArrowLeft className="w-5 h-5 text-gray-700" />
              <span className="text-gray-700 text-sm font-medium">Back to Years</span>
            </button>
            <div className="bg-white/80 backdrop-blur-md rounded-full px-6 py-3 border border-gray-200/50 shadow-lg">
              <span className="text-gray-800 font-bold text-lg">{selectedYear}</span>
            </div>
          </div>

          {/* Navigation Arrows */}
          <button
            onClick={() => scrollToMonth('left')}
            disabled={currentMonthIndex === 0}
            className={`absolute left-6 top-1/2 -translate-y-1/2 z-50 bg-white/80 backdrop-blur-md rounded-full p-4 border border-gray-200/50 shadow-lg transition-all duration-300 nav-arrow ${
              currentMonthIndex === 0 
                ? 'opacity-50 cursor-not-allowed' 
                : 'hover:bg-white/90 hover:scale-110'
            }`}
          >
            <ChevronLeft className="w-6 h-6 text-gray-700" />
          </button>

          <button
            onClick={() => scrollToMonth('right')}
            disabled={currentMonthIndex === (months.length > 0 ? months : fallbackMonths).length - 1}
            className={`absolute right-6 top-1/2 -translate-y-1/2 z-50 bg-white/80 backdrop-blur-md rounded-full p-4 border border-gray-200/50 shadow-lg transition-all duration-300 nav-arrow ${
              currentMonthIndex === (months.length > 0 ? months : fallbackMonths).length - 1
                ? 'opacity-50 cursor-not-allowed' 
                : 'hover:bg-white/90 hover:scale-110'
            }`}
          >
            <ChevronRight className="w-6 h-6 text-gray-700" />
          </button>

          {/* Months Container */}
          <div className="flex items-center justify-center min-h-screen px-20">
            <div className="relative w-full max-w-6xl h-[600px] overflow-hidden months-container">
              <div 
                className="flex transition-transform duration-500 ease-out h-full"
                style={{ transform: `translateX(-${currentMonthIndex * 100}%)` }}
              >
                {(months.length > 0 ? months : fallbackMonths).map((month) => (
                  <div
                    key={month.id}
                    className="flex-shrink-0 w-full h-full flex items-center justify-center px-8"
                  >
                    <div 
                      className="relative w-96 h-full bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-200/50 month-card group hover:shadow-3xl transition-all duration-300 cursor-pointer"
                      onClick={() => openMonthGallery(month.title || month.name, selectedYear)}
                    >
                      {/* Month Title */}
                      <div className="absolute top-6 left-6 z-10 bg-white/95 backdrop-blur-sm rounded-full px-6 py-3 shadow-lg">
                        <span className="text-gray-800 font-bold text-xl">{month.title || month.name}</span>
                      </div>
                      
                      {/* Bookmark Button */}
                      <div className="absolute top-6 right-6 z-10">
                        <BookmarkButton
                          itemId={month.id}
                          itemType="month"
                          title={month.title || month.name}
                          description={month.description}
                          mediaUrl={month.media_url || month.file_url || month.image}
                          mediaType={month.media_type}
                          year={selectedYear}
                          month={month.title || month.name}
                          user={user}
                        />
                      </div>
                      
                      {/* Month Image */}
                      <img
                        src={month.media_url || month.file_url || month.image}
                        alt={`${month.title || month.name} ${selectedYear}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      
                      {/* Hover Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                        <div className="bg-white/90 backdrop-blur-sm rounded-full px-6 py-3 shadow-lg">
                          <span className="text-gray-800 font-medium">View Gallery</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Month Indicators */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-50 flex gap-2">
            {(months.length > 0 ? months : fallbackMonths).map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentMonthIndex(index)}
                className={`w-3 h-3 rounded-full transition-all duration-300 month-indicator ${
                  index === currentMonthIndex 
                    ? 'bg-gradient-to-r from-orange-400 to-yellow-500 scale-125' 
                    : 'bg-white/60 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Original Years Interface */}
      {!selectedYear && (
        <>
          {/* Top Navigation */}
          <div className="absolute top-6 right-6 z-50 flex items-center gap-4">
            <button 
              onClick={handleMoreTimelinesClick}
              className="bg-white/80 backdrop-blur-md rounded-full px-6 py-3 border border-gray-200/50 shadow-lg hover:bg-white/90 transition-all duration-300"
            >
              <span className="text-gray-700 text-sm font-medium">Explore More Timelines</span>
            </button>
            
            {/* Global Bookmark Button */}
            <button
              onClick={() => setShowBookmarkPanel(true)}
              className="bg-white/80 backdrop-blur-md rounded-full p-3 border border-gray-200/50 shadow-lg hover:bg-white/90 transition-all duration-300"
            >
              <Bookmark className="w-5 h-5 text-gray-700" />
            </button>
            
            <div className="flex gap-2">
              <div className="w-3 h-3 bg-gray-800 rounded-full"></div>
              <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
              <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
              <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
            </div>
            <SearchBar
              isVisible={!selectedYear && !selectedMonth}
              onResultSelect={handleSearchResult}
              availableYears={availableYears}
              availableMonths={availableMonths}
            />
          </div>

          {/* Left Side Project Gallery Button */}
          <div className="absolute left-6 top-1/2 -translate-y-1/2 z-50">
            <button
              onClick={handleProjectGalleryClick}
              className="bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-2xl px-6 py-8 shadow-2xl hover:shadow-3xl transition-all duration-300 hover:scale-105 border border-purple-400/50 backdrop-blur-md"
            >
              <div className="text-center">
                <div className="text-lg font-bold mb-1">project</div>
                <div className="text-lg font-bold">gallery</div>
              </div>
            </button>
          </div>

          {/* Side Navigation */}
          <div className="absolute top-1/2 right-6 -translate-y-1/2 z-50 flex flex-col gap-3">
            <button className="bg-white/80 backdrop-blur-md rounded-full p-3 border border-gray-200/50 shadow-lg hover:bg-white/90 transition-all duration-300">
              <RotateCcw className="w-5 h-5 text-gray-700" />
            </button>
            
            {user && (
              <button
                onClick={handleProjectUploadClick}
                className="bg-white/80 backdrop-blur-md rounded-full p-3 border border-gray-200/50 shadow-lg hover:bg-white/90 transition-all duration-300"
                title="Upload Project"
              >
                <Upload className="w-5 h-5 text-gray-700" />
              </button>
            )}
            
            <button className="bg-white/80 backdrop-blur-md rounded-full p-3 border border-gray-200/50 shadow-lg hover:bg-white/90 transition-all duration-300">
              <Plus className="w-5 h-5 text-gray-700" />
            </button>
            <FilterMenu
              isVisible={!selectedYear && !selectedMonth}
              onFiltersChange={handleFiltersChange}
              availableYears={availableYears}
            />
          </div>

          {/* Vertical Card Stack */}
          <div className="flex items-center justify-center min-h-screen relative">
            <div className="relative w-96 h-[500px]">
              {artworks.map((artwork, index) => {
                const position = getCardPosition(index);
                return (
                  <div
                    key={artwork.id}
                    className={`absolute inset-0 transition-all duration-700 ease-out cursor-pointer year-card ${position.className}`}
                    style={{
                      transform: position.transform,
                      opacity: position.opacity,
                      zIndex: position.zIndex
                    }}
                    onClick={() => index === currentIndex && openYearMonths(artwork.year)}
                  >
                    <div className="relative w-full h-full bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-200/50 hover:shadow-3xl transition-shadow duration-300">
                      {/* Year Tag */}
                      <div className="absolute top-6 left-6 z-10 bg-white/95 backdrop-blur-sm rounded-full px-4 py-2 shadow-lg">
                        <span className="text-gray-800 font-bold text-lg">{artwork.year}</span>
                      </div>
                      
                      {/* Bookmark Button */}
                      {index === currentIndex && (
                        <div className="absolute top-6 right-6 z-10">
                          <BookmarkButton
                            itemId={artwork.id}
                            itemType="year"
                            title={artwork.year}
                            description={artwork.title}
                            mediaUrl={artwork.image}
                            mediaType="image"
                            year={artwork.year}
                            user={user}
                          />
                        </div>
                      )}
                      
                      {/* Artwork Image */}
                      <img
                        src={artwork.image}
                        alt={`Artwork from ${artwork.year}`}
                        className="w-full h-full object-cover"
                      />
                      
                      {/* Overlay for non-active cards */}
                      {index !== currentIndex && (
                        <div className="absolute inset-0 bg-black/20"></div>
                      )}

                      {/* Hover overlay for active card */}
                      {index === currentIndex && (
                        <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300 flex items-center justify-center hover-overlay">
                          <div className="bg-white/90 backdrop-blur-sm rounded-full px-6 py-3 shadow-lg">
                            <span className="text-gray-800 font-medium">View Months</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Scroll Indicator */}
          <div className="absolute right-8 top-1/2 -translate-y-1/2 z-40">
            <div className="flex flex-col gap-2">
              {artworks.map((_, index) => (
                <div
                  key={index}
                  className={`w-2 h-8 rounded-full transition-all duration-300 ${
                    index === currentIndex 
                      ? 'bg-gray-800' 
                      : 'bg-gray-400/50'
                  }`}
                />
              ))}
            </div>
          </div>
        </>
      )}

      {/* Vision Swipe Logo - Relocated to Bottom Left */}
      <div className="fixed bottom-6 left-6 z-50">
        <button
          onClick={handleLogoClick}
          className="flex items-center gap-3 bg-white/90 backdrop-blur-md rounded-2xl px-4 py-3 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 border border-gray-200/50 group logo-click-feedback"
        >
          <div className="relative">
            <img
              src="/Screenshot_2025-06-24_at_21.45.29-removebg-preview (1).png"
              alt="Vision Swipe Logo"
              className="w-10 h-10 object-contain"
            />
            {/* Triple-click indicator */}
            {logoClickCount > 0 && (
              <div className="absolute -top-1 -right-1 w-5 h-5 bg-orange-500 text-white text-xs rounded-full flex items-center justify-center font-bold animate-pulse">
                {logoClickCount}
              </div>
            )}
          </div>
          <div className="text-left">
            <div className="font-bold text-gray-800 text-sm group-hover:text-orange-600 transition-colors">
              VISION
            </div>
            <div className="text-xs text-gray-600 group-hover:text-orange-500 transition-colors">
              SWIPE
            </div>
          </div>
        </button>
      </div>

      {/* Floating Action Button for Company Profile */}
      <CompanyProfileFAB 
        isVisible={!selectedYear && !selectedMonth} 
        companyProfile={companyProfile}
      />
    </div>
  );
}

export default App;