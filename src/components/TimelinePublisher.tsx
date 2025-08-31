import React, { useState } from 'react';
import { Upload, CheckCircle, AlertCircle, Globe, Eye } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { User } from '@supabase/supabase-js';

interface TimelinePublisherProps {
  user: User;
  onPublishSuccess: () => void;
  hasContent: boolean;
}

const TimelinePublisher: React.FC<TimelinePublisherProps> = ({
  user,
  onPublishSuccess,
  hasContent
}) => {
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [publishUrl, setPublishUrl] = useState<string | null>(null);

  const handlePublish = async () => {
    if (!hasContent) {
      setError('Please add some content to your timeline before publishing');
      return;
    }

    setPublishing(true);
    setError(null);

    try {
      // Call the publish_timeline function
      const { error: publishError } = await supabase.rpc('publish_timeline', {
        user_uuid: user.id
      });

      if (publishError) {
        throw publishError;
      }

      // Get company profile for URL generation
      const { data: profile } = await supabase
        .from('company_profiles')
        .select('company_name')
        .eq('user_id', user.id)
        .single();

      if (profile) {
        const slug = profile.company_name
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .replace(/\s+/g, '-')
          .trim('-');
        
        setPublishUrl(`${window.location.origin}/timeline/${slug}`);
      }

      setPublished(true);
      onPublishSuccess();
    } catch (error: any) {
      console.error('Error publishing timeline:', error);
      setError(error.message || 'Failed to publish timeline');
    } finally {
      setPublishing(false);
    }
  };

  const copyUrl = async () => {
    if (publishUrl) {
      try {
        await navigator.clipboard.writeText(publishUrl);
        // You could add a toast notification here
      } catch (error) {
        console.error('Failed to copy URL:', error);
      }
    }
  };

  if (published) {
    return (
      <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200/50">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          
          <div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              Timeline Published Successfully!
            </h3>
            <p className="text-gray-600">
              Your timeline is now live and visible in the "View More Company Timelines" section.
            </p>
          </div>

          {publishUrl && (
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 mb-2">Your timeline URL:</p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={publishUrl}
                  readOnly
                  className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm"
                />
                <button
                  onClick={copyUrl}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm"
                >
                  Copy
                </button>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => window.open('/timelines', '_blank')}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-lg hover:shadow-lg transition-all"
            >
              <Eye className="w-4 h-4" />
              View in Gallery
            </button>
            
            <button
              onClick={() => setPublished(false)}
              className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Continue Editing
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200/50">
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-r from-green-400 to-blue-500 rounded-lg flex items-center justify-center">
            <Globe className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900">Publish Timeline</h3>
            <p className="text-sm text-gray-600">Make your timeline visible to everyone</p>
          </div>
        </div>

        <div className="bg-blue-50 rounded-lg p-4">
          <h4 className="font-semibold text-blue-900 mb-2">What happens when you publish?</h4>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Your timeline becomes publicly visible</li>
            <li>• It appears in the "View More Company Timelines" section</li>
            <li>• You get a shareable URL for your timeline</li>
            <li>• Changes you make will be reflected immediately</li>
          </ul>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <div className="flex items-center gap-2 text-red-700">
              <AlertCircle className="w-4 h-4" />
              <span className="text-sm font-medium">{error}</span>
            </div>
          </div>
        )}

        <button
          onClick={handlePublish}
          disabled={publishing || !hasContent}
          className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-gradient-to-r from-green-500 to-blue-500 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {publishing ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              Publishing Timeline...
            </>
          ) : (
            <>
              <Upload className="w-5 h-5" />
              Upload to Vision Swipe
            </>
          )}
        </button>

        {!hasContent && (
          <p className="text-xs text-gray-500 text-center">
            Add some content to your timeline before publishing
          </p>
        )}
      </div>
    </div>
  );
};

export default TimelinePublisher;