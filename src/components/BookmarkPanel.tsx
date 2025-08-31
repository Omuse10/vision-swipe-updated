import React, { useState, useEffect } from 'react';
import { X, Bookmark, Calendar, Building2, Image as ImageIcon, Video, Headphones, ExternalLink, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { User } from '@supabase/supabase-js';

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

interface BookmarkPanelProps {
  isOpen: boolean;
  onClose: () => void;
  user?: User | null;
  onNavigate: (bookmark: BookmarkItem) => void;
}

const BookmarkPanel: React.FC<BookmarkPanelProps> = ({ isOpen, onClose, user, onNavigate }) => {
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'year' | 'month' | 'gallery_item' | 'timeline' | 'project'>('all');

  useEffect(() => {
    if (isOpen && user) {
      loadBookmarks();
    }
  }, [isOpen, user]);

  const loadBookmarks = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      const { data: bookmarksData, error } = await supabase
        .from('bookmarks')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading bookmarks:', error);
        return;
      }

      setBookmarks(bookmarksData || []);
    } catch (error) {
      console.error('Error loading bookmarks:', error);
    } finally {
      setLoading(false);
    }
  };

  const removeBookmark = async (bookmarkId: string) => {
    try {
      const { error } = await supabase
        .from('bookmarks')
        .delete()
        .eq('id', bookmarkId);

      if (error) {
        console.error('Error removing bookmark:', error);
        return;
      }

      setBookmarks(prev => prev.filter(b => b.id !== bookmarkId));
    } catch (error) {
      console.error('Error removing bookmark:', error);
    }
  };

  const getIcon = (bookmark: BookmarkItem) => {
    if (bookmark.type === 'year') return <Calendar className="w-4 h-4 text-blue-500" />;
    if (bookmark.type === 'month') return <Calendar className="w-4 h-4 text-green-500" />;
    if (bookmark.type === 'timeline') return <Calendar className="w-4 h-4 text-purple-500" />;
    if (bookmark.type === 'project') return <Building2 className="w-4 h-4 text-orange-500" />;
    if (bookmark.media_type === 'image') return <ImageIcon className="w-4 h-4 text-purple-500" />;
    if (bookmark.media_type === 'video') return <Video className="w-4 h-4 text-red-500" />;
    if (bookmark.media_type === 'audio') return <Headphones className="w-4 h-4 text-orange-500" />;
    return <Bookmark className="w-4 h-4 text-gray-500" />;
  };

  const getTypeLabel = (type: string) => {
    const labels = {
      year: 'Year',
      month: 'Month',
      gallery_item: 'Gallery Item',
      timeline: 'Timeline',
      project: 'Project'
    };
    return labels[type as keyof typeof labels] || type;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const filteredBookmarks = filter === 'all' 
    ? bookmarks 
    : bookmarks.filter(bookmark => bookmark.type === filter);

  const filterCounts = {
    all: bookmarks.length,
    year: bookmarks.filter(b => b.type === 'year').length,
    month: bookmarks.filter(b => b.type === 'month').length,
    gallery_item: bookmarks.filter(b => b.type === 'gallery_item').length,
    timeline: bookmarks.filter(b => b.type === 'timeline').length,
    project: bookmarks.filter(b => b.type === 'project').length
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[400] bg-black/50 backdrop-blur-sm flex items-center justify-end">
      <div className="bg-white h-full w-full max-w-md shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 to-purple-500 p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <Bookmark className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Bookmarks</h2>
                <p className="text-white/80 text-sm">Your saved content</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Filter Tabs */}
          <div className="flex gap-2 overflow-x-auto">
            {Object.entries(filterCounts).map(([type, count]) => (
              <button
                key={type}
                onClick={() => setFilter(type as any)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                  filter === type
                    ? 'bg-white/20 text-white'
                    : 'text-white/70 hover:text-white hover:bg-white/10'
                }`}
              >
                <span>{getTypeLabel(type)}</span>
                {count > 0 && (
                  <span className="bg-white/20 text-xs px-2 py-0.5 rounded-full">
                    {count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-gray-600">Loading bookmarks...</p>
              </div>
            </div>
          ) : filteredBookmarks.length === 0 ? (
            <div className="text-center py-20">
              <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <Bookmark className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                {filter === 'all' ? 'No bookmarks yet' : `No ${getTypeLabel(filter).toLowerCase()}s bookmarked`}
              </h3>
              <p className="text-gray-600">
                {filter === 'all' 
                  ? 'Start bookmarking content to see it here'
                  : `Bookmark some ${getTypeLabel(filter).toLowerCase()}s to see them here`
                }
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredBookmarks.map((bookmark) => (
                <div
                  key={bookmark.id}
                  className="bg-gray-50 rounded-2xl p-4 hover:bg-gray-100 transition-colors group"
                >
                  <div className="flex gap-4">
                    {/* Media Preview */}
                    {bookmark.media_url && (
                      <div className="w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden bg-gray-200">
                        <img
                          src={bookmark.media_url}
                          alt={bookmark.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          {getIcon(bookmark)}
                          <span className="text-xs bg-gray-200 text-gray-600 px-2 py-1 rounded-full">
                            {getTypeLabel(bookmark.type)}
                          </span>
                        </div>
                        <button
                          onClick={() => removeBookmark(bookmark.id)}
                          className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500 transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <h4 className="font-semibold text-gray-900 mb-1 truncate">
                        {bookmark.title}
                      </h4>

                      {bookmark.description && (
                        <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                          {bookmark.description}
                        </p>
                      )}

                      {(bookmark.year || bookmark.month) && (
                        <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
                          <Calendar className="w-3 h-3" />
                          {bookmark.year && bookmark.month 
                            ? `${bookmark.year} • ${bookmark.month}`
                            : bookmark.year || bookmark.month
                          }
                        </div>
                      )}

                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500">
                          Saved {formatDate(bookmark.created_at)}
                        </span>
                        <button
                          onClick={() => onNavigate(bookmark)}
                          className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                        >
                          <span>View</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookmarkPanel;