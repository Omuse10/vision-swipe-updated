import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, Play, Volume2, Image as ImageIcon, Video, Headphones } from 'lucide-react';

interface GalleryItem {
  id: string;
  title: string;
  description?: string;
  media_url: string;
  media_type: string;
  gallery_type: string;
  duration?: string;
}

interface GalleryInterfaceProps {
  monthName: string;
  year: string;
  onBack: () => void;
}

const GalleryInterface: React.FC<GalleryInterfaceProps> = ({ monthName, year, onBack }) => {
  const [expandedGallery, setExpandedGallery] = useState<string | null>(null);
  const [activeGallery, setActiveGallery] = useState<string | null>(null);
  const [lastClickTime, setLastClickTime] = useState<{ [key: string]: number }>({});

  const imagesRef = useRef<HTMLDivElement>(null);
  const videosRef = useRef<HTMLDivElement>(null);
  const audiosRef = useRef<HTMLDivElement>(null);

  // Sample gallery data - in a real app, this would come from your database
  const galleryData: GalleryItem[] = [
    // Images
    {
      id: '1',
      title: 'African Heritage Portrait',
      description: 'Traditional cultural artwork',
      media_url: 'https://images.pexels.com/photos/1070945/pexels-photo-1070945.jpeg?auto=compress&cs=tinysrgb&w=600',
      media_type: 'image',
      gallery_type: 'images'
    },
    {
      id: '2',
      title: 'Contemporary Expression',
      description: 'Modern artistic interpretation',
      media_url: 'https://images.pexels.com/photos/1183992/pexels-photo-1183992.jpeg?auto=compress&cs=tinysrgb&w=600',
      media_type: 'image',
      gallery_type: 'images'
    },
    {
      id: '3',
      title: 'Cultural Fusion',
      description: 'Blend of traditional and modern',
      media_url: 'https://images.pexels.com/photos/1070946/pexels-photo-1070946.jpeg?auto=compress&cs=tinysrgb&w=600',
      media_type: 'image',
      gallery_type: 'images'
    },
    {
      id: '4',
      title: 'Artistic Vision',
      description: 'Creative expression showcase',
      media_url: 'https://images.pexels.com/photos/1183994/pexels-photo-1183994.jpeg?auto=compress&cs=tinysrgb&w=600',
      media_type: 'image',
      gallery_type: 'images'
    },
    {
      id: '5',
      title: 'Digital Innovation',
      description: 'Modern digital artwork',
      media_url: 'https://images.pexels.com/photos/1070947/pexels-photo-1070947.jpeg?auto=compress&cs=tinysrgb&w=600',
      media_type: 'image',
      gallery_type: 'images'
    },
    // Videos
    {
      id: '6',
      title: 'Art Process Documentary',
      description: 'Behind the scenes creation',
      media_url: 'https://images.pexels.com/photos/1070945/pexels-photo-1070945.jpeg?auto=compress&cs=tinysrgb&w=600',
      media_type: 'video',
      gallery_type: 'videos',
      duration: '5:32'
    },
    {
      id: '7',
      title: 'Cultural Interview',
      description: 'Artist discussion',
      media_url: 'https://images.pexels.com/photos/1183992/pexels-photo-1183992.jpeg?auto=compress&cs=tinysrgb&w=600',
      media_type: 'video',
      gallery_type: 'videos',
      duration: '12:45'
    },
    {
      id: '8',
      title: 'Studio Tour',
      description: 'Workspace exploration',
      media_url: 'https://images.pexels.com/photos/1070946/pexels-photo-1070946.jpeg?auto=compress&cs=tinysrgb&w=600',
      media_type: 'video',
      gallery_type: 'videos',
      duration: '8:20'
    },
    {
      id: '9',
      title: 'Technique Showcase',
      description: 'Artistic methods revealed',
      media_url: 'https://images.pexels.com/photos/1183994/pexels-photo-1183994.jpeg?auto=compress&cs=tinysrgb&w=600',
      media_type: 'video',
      gallery_type: 'videos',
      duration: '15:10'
    },
    // Audios
    {
      id: '10',
      title: 'Artist Podcast: Creative Journey',
      description: 'Personal story and inspiration',
      media_url: 'https://images.pexels.com/photos/1070945/pexels-photo-1070945.jpeg?auto=compress&cs=tinysrgb&w=600',
      media_type: 'audio',
      gallery_type: 'audios',
      duration: '45:30'
    },
    {
      id: '11',
      title: 'Cultural Music Inspiration',
      description: 'Traditional sounds influence',
      media_url: 'https://images.pexels.com/photos/1183992/pexels-photo-1183992.jpeg?auto=compress&cs=tinysrgb&w=600',
      media_type: 'audio',
      gallery_type: 'audios',
      duration: '32:15'
    },
    {
      id: '12',
      title: 'Studio Sessions',
      description: 'Creative process audio',
      media_url: 'https://images.pexels.com/photos/1070946/pexels-photo-1070946.jpeg?auto=compress&cs=tinysrgb&w=600',
      media_type: 'audio',
      gallery_type: 'audios',
      duration: '28:45'
    },
    {
      id: '13',
      title: 'Art Philosophy Discussion',
      description: 'Deep thoughts on creativity',
      media_url: 'https://images.pexels.com/photos/1183994/pexels-photo-1183994.jpeg?auto=compress&cs=tinysrgb&w=600',
      media_type: 'audio',
      gallery_type: 'audios',
      duration: '52:20'
    }
  ];

  const images = galleryData.filter(item => item.gallery_type === 'images');
  const videos = galleryData.filter(item => item.gallery_type === 'videos');
  const audios = galleryData.filter(item => item.gallery_type === 'audios');

  const handleGalleryClick = (galleryType: string) => {
    const now = Date.now();
    const lastClick = lastClickTime[galleryType] || 0;
    
    if (now - lastClick < 300) {
      // Double click detected
      setExpandedGallery(galleryType);
    } else {
      // Single click - set as active gallery
      setActiveGallery(galleryType);
    }
    
    setLastClickTime({ ...lastClickTime, [galleryType]: now });
  };

  const handleGalleryScroll = (e: React.WheelEvent, galleryType: string) => {
    if (activeGallery !== galleryType && !expandedGallery) {
      e.preventDefault();
      return;
    }
  };

  const renderGalleryItem = (item: GalleryItem, isExpanded: boolean = false) => {
    const isVideo = item.gallery_type === 'videos';
    const isAudio = item.gallery_type === 'audios';

    return (
      <div
        key={item.id}
        className={`bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-200/50 hover:shadow-xl transition-all duration-300 cursor-pointer group ${
          isExpanded ? 'mb-6' : 'mb-4'
        }`}
      >
        <div className="relative">
          {!isAudio ? (
            <img
              src={item.media_url}
              alt={item.title}
              className={`w-full object-cover group-hover:scale-105 transition-transform duration-300 ${
                isExpanded ? 'h-64' : 'h-48'
              }`}
            />
          ) : (
            <div className={`w-full bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center ${
              isExpanded ? 'h-64' : 'h-48'
            }`}>
              <Volume2 className="w-16 h-16 text-white" />
            </div>
          )}
          
          {/* Play button overlay for videos and audios */}
          {(isVideo || isAudio) && (
            <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <div className="bg-white/90 backdrop-blur-sm rounded-full p-4 shadow-lg">
                <Play className="w-8 h-8 text-gray-800" />
              </div>
            </div>
          )}

          {/* Duration badge for videos and audios */}
          {item.duration && (
            <div className="absolute bottom-3 right-3 bg-black/80 backdrop-blur-sm rounded-full px-3 py-1">
              <span className="text-white text-sm font-medium">{item.duration}</span>
            </div>
          )}
        </div>
        
        <div className={`p-4 ${isExpanded ? 'p-6' : ''}`}>
          <h3 className={`font-bold text-gray-800 mb-2 ${isExpanded ? 'text-xl' : 'text-lg'}`}>
            {item.title}
          </h3>
          {item.description && (
            <p className={`text-gray-600 ${isExpanded ? 'text-base' : 'text-sm'}`}>
              {item.description}
            </p>
          )}
        </div>
      </div>
    );
  };

  const renderGalleryColumn = (items: GalleryItem[], galleryType: string, icon: React.ReactNode, title: string) => {
    const isActive = activeGallery === galleryType;
    const refMap = {
      images: imagesRef,
      videos: videosRef,
      audios: audiosRef
    };

    return (
      <div
        className={`flex-1 transition-all duration-300 ${
          isActive ? 'ring-2 ring-blue-400 ring-opacity-50' : ''
        }`}
        onClick={() => handleGalleryClick(galleryType)}
        onWheel={(e) => handleGalleryScroll(e, galleryType)}
      >
        <div className="bg-white/80 backdrop-blur-md rounded-2xl p-6 h-full border border-gray-200/50 shadow-lg">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-gradient-to-br from-blue-400 to-purple-500 rounded-full p-3 shadow-lg">
              {icon}
            </div>
            <h2 className="text-2xl font-bold text-gray-800">{title}</h2>
          </div>
          
          <div
            ref={refMap[galleryType as keyof typeof refMap]}
            className="h-[calc(100vh-200px)] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent pr-2"
            style={{ scrollBehavior: 'smooth' }}
          >
            {items.map(item => renderGalleryItem(item))}
          </div>
        </div>
      </div>
    );
  };

  const renderExpandedGallery = () => {
    if (!expandedGallery) return null;

    const itemsMap = {
      images,
      videos,
      audios
    } as const;
    const items = (itemsMap as any)[expandedGallery as keyof typeof itemsMap] || [];

    const titles = {
      images: 'Images',
      videos: 'Videos',
      audios: 'Podcasts & Audio'
    };

    const icons = {
      images: <ImageIcon className="w-6 h-6 text-white" />,
      videos: <Video className="w-6 h-6 text-white" />,
      audios: <Headphones className="w-6 h-6 text-white" />
    };

    return (
      <div className="fixed inset-0 z-[300] bg-gradient-to-br from-gray-100 to-gray-300 gallery-expanded-enter">
        {/* Header */}
        <div className="absolute top-6 left-6 right-6 z-50 flex items-center justify-between">
          <button
            onClick={() => setExpandedGallery(null)}
            className="bg-white/80 backdrop-blur-md rounded-full p-3 border border-gray-200/50 shadow-lg hover:bg-white/90 transition-all duration-300 flex items-center gap-2"
          >
            <ArrowLeft className="w-5 h-5 text-gray-700" />
            <span className="text-gray-700 text-sm font-medium">Back to Gallery</span>
          </button>
          <div className="bg-white/80 backdrop-blur-md rounded-full px-6 py-3 border border-gray-200/50 shadow-lg flex items-center gap-3">
            <div className="bg-gradient-to-br from-blue-400 to-purple-500 rounded-full p-2">
              {icons[expandedGallery as keyof typeof icons]}
            </div>
            <span className="text-gray-800 font-bold text-lg">
              {titles[expandedGallery as keyof typeof titles]}
            </span>
          </div>
        </div>

        {/* Expanded Gallery Content */}
        <div className="pt-24 pb-8 px-8 h-full overflow-y-auto">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map((item: GalleryItem) => renderGalleryItem(item, true))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (expandedGallery) {
          setExpandedGallery(null);
        } else {
          onBack();
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [expandedGallery, onBack]);

  return (
    <>
      <div className="fixed inset-0 z-[250] bg-gradient-to-br from-gray-100 to-gray-300 gallery-interface-enter">
        {/* Header */}
        <div className="absolute top-6 left-6 right-6 z-50 flex items-center justify-between">
          <button
            onClick={onBack}
            className="bg-white/80 backdrop-blur-md rounded-full p-3 border border-gray-200/50 shadow-lg hover:bg-white/90 transition-all duration-300 flex items-center gap-2"
          >
            <ArrowLeft className="w-5 h-5 text-gray-700" />
            <span className="text-gray-700 text-sm font-medium">Back to Months</span>
          </button>
          <div className="bg-white/80 backdrop-blur-md rounded-full px-6 py-3 border border-gray-200/50 shadow-lg">
            <span className="text-gray-800 font-bold text-lg">{monthName} {year}</span>
          </div>
        </div>

        {/* Gallery Columns */}
        <div className="pt-24 pb-8 px-8 h-full">
          <div className="flex gap-6 h-full">
            {renderGalleryColumn(images, 'images', <ImageIcon className="w-6 h-6 text-white" />, 'Images')}
            {renderGalleryColumn(videos, 'videos', <Video className="w-6 h-6 text-white" />, 'Videos')}
            {renderGalleryColumn(audios, 'audios', <Headphones className="w-6 h-6 text-white" />, 'Podcasts & Audio')}
          </div>
        </div>

        {/* Instructions */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50">
          <div className="bg-white/80 backdrop-blur-md rounded-full px-6 py-3 border border-gray-200/50 shadow-lg">
            <span className="text-gray-700 text-sm">Click to focus • Double-click to expand</span>
          </div>
        </div>
      </div>

      {/* Expanded Gallery Overlay */}
      {renderExpandedGallery()}
    </>
  );
};

export default GalleryInterface;