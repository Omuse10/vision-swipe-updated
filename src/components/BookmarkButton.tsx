import React, { useState, useEffect } from 'react';
import { Bookmark } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { User } from '@supabase/supabase-js';

interface BookmarkButtonProps {
  itemId: string;
  itemType: 'year' | 'month' | 'gallery_item' | 'timeline' | 'project';
  title: string;
  description?: string;
  mediaUrl?: string;
  mediaType?: string;
  year?: string;
  month?: string;
  user?: User | null;
  className?: string;
  showCount?: boolean;
}

const BookmarkButton: React.FC<BookmarkButtonProps> = ({
  itemId,
  itemType,
  title,
  description,
  mediaUrl,
  mediaType,
  year,
  month,
  user,
  className = '',
  showCount = false
}) => {
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [bookmarkCount, setBookmarkCount] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      checkBookmarkStatus();
    }
    if (showCount) {
      loadBookmarkCount();
    }
  }, [itemId, user]);

  const checkBookmarkStatus = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('bookmarks')
        .select('id')
        .eq('user_id', user.id)
        .eq('item_id', itemId)
        .eq('type', itemType)
        .limit(1);

      if (error) {
        console.error('Error checking bookmark status:', error);
        setIsBookmarked(false);
        return;
      }

      setIsBookmarked(data && data.length > 0);
    } catch (error) {
      console.error('Error checking bookmark status:', error);
      setIsBookmarked(false);
    }
  };

  const loadBookmarkCount = async () => {
    try {
      const { count, error } = await supabase
        .from('bookmarks')
        .select('*', { count: 'exact', head: true })
        .eq('item_id', itemId)
        .eq('type', itemType);

      if (error) {
        console.error('Error loading bookmark count:', error);
        setBookmarkCount(0);
        return;
      }

      setBookmarkCount(count || 0);
    } catch (error) {
      console.error('Error loading bookmark count:', error);
      setBookmarkCount(0);
    }
  };

  const handleBookmark = async (e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (!user || loading) return;

    setLoading(true);
    setIsAnimating(true);

    try {
      if (isBookmarked) {
        // Remove bookmark
        const { error } = await supabase
          .from('bookmarks')
          .delete()
          .eq('user_id', user.id)
          .eq('item_id', itemId)
          .eq('type', itemType);

        if (error) {
          console.error('Error removing bookmark:', error);
          return;
        }

        setIsBookmarked(false);
        if (showCount) {
          setBookmarkCount(prev => Math.max(0, prev - 1));
        }
      } else {
        // Add bookmark
        const { error } = await supabase
          .from('bookmarks')
          .insert({
            user_id: user.id,
            item_id: itemId,
            type: itemType,
            title,
            description: description || '',
            media_url: mediaUrl,
            media_type: mediaType,
            year,
            month
          });

        if (error) {
          console.error('Error adding bookmark:', error);
          return;
        }

        setIsBookmarked(true);
        if (showCount) {
          setBookmarkCount(prev => prev + 1);
        }
      }
    } catch (error) {
      console.error('Error toggling bookmark:', error);
    } finally {
      setLoading(false);
      // Reset animation after a delay
      setTimeout(() => setIsAnimating(false), 600);
    }
  };

  if (!user) {
    return null; // Don't show bookmark button for non-authenticated users
  }

  return (
    <button
      onClick={handleBookmark}
      disabled={loading}
      className={`
        group relative flex items-center gap-2 p-2 rounded-lg transition-all duration-200
        ${isBookmarked 
          ? 'bg-blue-100 text-blue-600 hover:bg-blue-200' 
          : 'bg-white/80 text-gray-600 hover:bg-white hover:text-blue-600'
        }
        ${isAnimating ? 'bookmark-animate' : ''}
        ${loading ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105 active:scale-95'}
        ${className}
      `}
      aria-label={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
    >
      <Bookmark 
        className={`
          w-4 h-4 transition-all duration-300
          ${isBookmarked ? 'fill-current bookmark-filled' : 'bookmark-empty'}
          ${isAnimating ? 'bookmark-bounce' : ''}
        `} 
      />
      
      {showCount && bookmarkCount > 0 && (
        <span className="text-sm font-medium">
          {bookmarkCount}
        </span>
      )}

      {/* Ripple effect */}
      {isAnimating && (
        <div className="absolute inset-0 rounded-lg bg-blue-400 opacity-20 animate-ping pointer-events-none" />
      )}

      {/* Tooltip */}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
        {isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
      </div>
    </button>
  );
};

export default BookmarkButton;