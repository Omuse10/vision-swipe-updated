import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, Image as ImageIcon, AlertCircle, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { User } from '@supabase/supabase-js';

interface ProjectGalleryToggleProps {
  user: User;
  onToggleChange?: (enabled: boolean) => void;
}

const ProjectGalleryToggle: React.FC<ProjectGalleryToggleProps> = ({ user, onToggleChange }) => {
  const [isEnabled, setIsEnabled] = useState(false);
  const [projectCount, setProjectCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadToggleState();
  }, [user]);

  const loadToggleState = async () => {
    try {
      setLoading(true);
      
      // Get current toggle state from company profile
      const { data: profile, error: profileError } = await supabase
        .from('company_profiles')
        .select('show_project_gallery')
        .eq('user_id', user.id)
        .single();

      if (profileError && profileError.code !== 'PGRST116') {
        console.error('Error loading profile:', profileError);
        return;
      }

      // Count published projects
      const { count, error: countError } = await supabase
        .from('projects')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('is_published', true);

      if (countError) {
        console.error('Error counting projects:', countError);
        return;
      }

      setProjectCount(count || 0);
      setIsEnabled(profile?.show_project_gallery || false);
    } catch (error) {
      console.error('Error loading toggle state:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async () => {
    if (projectCount === 0 && !isEnabled) {
      setError('You need at least one published project to enable your public gallery.');
      return;
    }

    setUpdating(true);
    setError(null);

    try {
      const newState = !isEnabled;
      
      // Call the toggle function
      const { data, error } = await supabase.rpc('toggle_project_gallery_visibility', {
        user_uuid: user.id,
        show_gallery: newState
      });

      if (error) {
        throw error;
      }

      // The function returns the actual state (might be false if no projects)
      const actualState = data as boolean;
      setIsEnabled(actualState);
      onToggleChange?.(actualState);

      if (newState && !actualState) {
        setError('Cannot enable gallery without published projects.');
      }
    } catch (error: any) {
      console.error('Error toggling gallery visibility:', error);
      setError(error.message || 'Failed to update gallery visibility');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl p-4 border border-gray-200">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
          <div className="h-3 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  const canEnable = projectCount > 0;

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className={`p-2 rounded-lg ${isEnabled ? 'bg-green-100' : 'bg-gray-100'}`}>
          <ImageIcon className={`w-5 h-5 ${isEnabled ? 'text-green-600' : 'text-gray-500'}`} />
        </div>
        <div>
          <h3 className="font-semibold text-gray-900">Project Gallery Visibility</h3>
          <p className="text-sm text-gray-600">Control whether your projects appear on your public timeline</p>
        </div>
      </div>

      {/* Toggle Switch */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={handleToggle}
            disabled={updating || (!canEnable && !isEnabled)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
              isEnabled 
                ? 'bg-green-500' 
                : canEnable 
                  ? 'bg-gray-300 hover:bg-gray-400' 
                  : 'bg-gray-200 cursor-not-allowed'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                isEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
          
          <div className="flex items-center gap-2">
            {isEnabled ? (
              <Eye className="w-4 h-4 text-green-600" />
            ) : (
              <EyeOff className="w-4 h-4 text-gray-500" />
            )}
            <span className={`text-sm font-medium ${isEnabled ? 'text-green-600' : 'text-gray-500'}`}>
              {isEnabled ? 'Gallery Visible' : 'Gallery Hidden'}
            </span>
          </div>
        </div>

        {updating && (
          <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        )}
      </div>

      {/* Status Information */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">Published Projects:</span>
          <span className={`font-medium ${projectCount > 0 ? 'text-green-600' : 'text-gray-500'}`}>
            {projectCount} project{projectCount !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Status Messages */}
        {isEnabled && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
            <div className="flex items-center gap-2 text-green-700">
              <CheckCircle className="w-4 h-4" />
              <span className="text-sm font-medium">Project Gallery is visible on your public timeline</span>
            </div>
            <p className="text-xs text-green-600 mt-1">
              Visitors can swipe through your {projectCount} published project{projectCount !== 1 ? 's' : ''}
            </p>
          </div>
        )}

        {!isEnabled && projectCount > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="flex items-center gap-2 text-blue-700">
              <EyeOff className="w-4 h-4" />
              <span className="text-sm font-medium">Project Gallery is hidden from your public timeline</span>
            </div>
            <p className="text-xs text-blue-600 mt-1">
              Enable to show your {projectCount} published project{projectCount !== 1 ? 's' : ''} to visitors
            </p>
          </div>
        )}

        {!isEnabled && projectCount === 0 && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <div className="flex items-center gap-2 text-yellow-700">
              <AlertCircle className="w-4 h-4" />
              <span className="text-sm font-medium">No published projects</span>
            </div>
            <p className="text-xs text-yellow-600 mt-1">
              Upload and publish at least one project to enable your public gallery
            </p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <div className="flex items-center gap-2 text-red-700">
              <AlertCircle className="w-4 h-4" />
              <span className="text-sm font-medium">{error}</span>
            </div>
          </div>
        )}
      </div>

      {/* Help Text */}
      <div className="mt-4 pt-4 border-t border-gray-100">
        <h4 className="text-sm font-medium text-gray-900 mb-2">How it works:</h4>
        <ul className="text-xs text-gray-600 space-y-1">
          <li>• When enabled, your projects appear in a swipable gallery on your public timeline</li>
          <li>• Visitors can browse through your project portfolio</li>
          <li>• The toggle automatically disables if you delete all projects</li>
          <li>• Only published projects are shown in the public gallery</li>
        </ul>
      </div>
    </div>
  );
};

export default ProjectGalleryToggle;