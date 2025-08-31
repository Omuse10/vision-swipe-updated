import React, { useState } from 'react';
import { Upload, X, Plus, Image as ImageIcon, Video, ExternalLink, Tag as TagIcon, Calendar, Building2, FileText, AlertCircle, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { User } from '@supabase/supabase-js';

interface ProjectUploadSectionProps {
  user: User;
  storageData?: {
    storage_limit_mb: number;
    storage_used_mb: number;
    plan: string;
  };
  onStorageUpdate?: () => void;
}

interface ProjectData {
  title: string;
  organization: string;
  year: string;
  description: string;
  tags: string[];
  external_link: string;
  media_file: File | null;
  media_type: 'image' | 'video';
}

const ProjectUploadSection: React.FC<ProjectUploadSectionProps> = ({ 
  user, 
  storageData, 
  onStorageUpdate 
}) => {
  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ [key: number]: number }>({});
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 50 }, (_, i) => (currentYear - i).toString());

  const predefinedTags = [
    'AI', 'Machine Learning', 'Environment', 'Education', 'Healthcare', 'Technology',
    'Art', 'Design', 'Innovation', 'Sustainability', 'Research', 'Community',
    'Social Impact', 'Mobile App', 'Web Development', 'Data Science', 'IoT',
    'Blockchain', 'VR/AR', 'Gaming', 'Fintech', 'E-commerce'
  ];

  const addProject = () => {
    setProjects([...projects, {
      title: '',
      organization: '',
      year: currentYear.toString(),
      description: '',
      tags: [],
      external_link: '',
      media_file: null,
      media_type: 'image'
    }]);
  };

  const removeProject = (index: number) => {
    setProjects(projects.filter((_, i) => i !== index));
  };

  const updateProject = (index: number, field: keyof ProjectData, value: any) => {
    const updated = [...projects];
    updated[index] = { ...updated[index], [field]: value };
    setProjects(updated);
  };

  const addTag = (projectIndex: number, tag: string) => {
    const project = projects[projectIndex];
    if (tag.trim() && !project.tags.includes(tag.trim()) && project.tags.length < 10) {
      updateProject(projectIndex, 'tags', [...project.tags, tag.trim()]);
    }
  };

  const removeTag = (projectIndex: number, tagToRemove: string) => {
    const project = projects[projectIndex];
    updateProject(projectIndex, 'tags', project.tags.filter(tag => tag !== tagToRemove));
  };

  const handleFileSelect = (projectIndex: number, file: File) => {
    // Check file type
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    
    if (!isImage && !isVideo) {
      setError('Please select an image or video file');
      return;
    }

    // Check file size (convert to MB)
    const fileSizeMB = Math.ceil(file.size / (1024 * 1024));
    
    if (storageData && storageData.storage_limit_mb !== -1) {
      const availableStorage = storageData.storage_limit_mb - storageData.storage_used_mb;
      if (fileSizeMB > availableStorage) {
        setError(`File too large. You have ${availableStorage}MB available storage.`);
        return;
      }
    }

    updateProject(projectIndex, 'media_file', file);
    updateProject(projectIndex, 'media_type', isImage ? 'image' : 'video');
    setError(null);
  };

  const generateSlug = (title: string, organization: string) => {
    const combined = `${title}-${organization}`;
    return combined
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const uploadFile = async (file: File, projectId: string): Promise<string> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${projectId}.${fileExt}`;
    const filePath = `projects/${user.id}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('project-media')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true
      });

    if (uploadError) {
      throw uploadError;
    }

    const { data } = supabase.storage
      .from('project-media')
      .getPublicUrl(filePath);

    return data.publicUrl;
  };

  const checkStorageQuota = async (fileSizeMB: number): Promise<boolean> => {
    try {
      const { data, error } = await supabase.rpc('check_storage_quota', {
        user_uuid: user.id,
        file_size_mb: fileSizeMB
      });

      if (error) {
        console.error('Error checking storage quota:', error);
        return false;
      }

      return data;
    } catch (error) {
      console.error('Error checking storage quota:', error);
      return false;
    }
  };

  const updateStorageUsage = async (fileSizeMB: number) => {
    try {
      await supabase.rpc('update_storage_usage', {
        user_uuid: user.id,
        file_size_mb: fileSizeMB
      });
      onStorageUpdate?.();
    } catch (error) {
      console.error('Error updating storage usage:', error);
    }
  };

  const validateProject = (project: ProjectData): string | null => {
    if (!project.title.trim()) return 'Project title is required';
    if (!project.organization.trim()) return 'Organization name is required';
    if (!project.description.trim()) return 'Project description is required';
    if (!project.media_file) return 'Media file is required';
    return null;
  };

  const handleSubmit = async () => {
    if (projects.length === 0) {
      setError('Please add at least one project');
      return;
    }

    // Validate all projects
    for (let i = 0; i < projects.length; i++) {
      const validationError = validateProject(projects[i]);
      if (validationError) {
        setError(`Project ${i + 1}: ${validationError}`);
        return;
      }
    }

    setUploading(true);
    setError(null);
    setSuccess(null);

    try {
      const uploadedProjects = [];

      for (let i = 0; i < projects.length; i++) {
        const project = projects[i];
        setUploadProgress({ ...uploadProgress, [i]: 0 });

        // Check storage quota
        const fileSizeMB = Math.ceil(project.media_file!.size / (1024 * 1024));
        const hasQuota = await checkStorageQuota(fileSizeMB);
        
        if (!hasQuota) {
          setError(`Insufficient storage for project "${project.title}". Please upgrade your plan.`);
          return;
        }

        // Generate unique slug
        const baseSlug = generateSlug(project.title, project.organization);
        let slug = baseSlug;
        let counter = 1;

        // Check if slug exists
        while (true) {
          const { data: existingProject } = await supabase
            .from('projects')
            .select('id')
            .eq('slug', slug)
            .single();

          if (!existingProject) break;
          slug = `${baseSlug}-${counter}`;
          counter++;
        }

        setUploadProgress({ ...uploadProgress, [i]: 25 });

        // Upload media file
        const projectId = crypto.randomUUID();
        const mediaUrl = await uploadFile(project.media_file!, projectId);

        setUploadProgress({ ...uploadProgress, [i]: 75 });

        // Save project to database
        const { error: dbError } = await supabase
          .from('projects')
          .insert({
            id: projectId,
            user_id: user.id,
            title: project.title.trim(),
            organization: project.organization.trim(),
            year: project.year,
            description: project.description.trim(),
            media_url: mediaUrl,
            media_type: project.media_type,
            tags: project.tags,
            external_link: project.external_link.trim() || null,
            is_published: true,
            slug: slug,
            file_size_mb: fileSizeMB
          });

        if (dbError) {
          throw dbError;
        }

        // Update storage usage
        await updateStorageUsage(fileSizeMB);

        setUploadProgress({ ...uploadProgress, [i]: 100 });
        uploadedProjects.push(project.title);
      }

      setSuccess(`Successfully uploaded ${uploadedProjects.length} project(s): ${uploadedProjects.join(', ')}`);
      setProjects([]);
      setUploadProgress({});
    } catch (error: any) {
      console.error('Error uploading projects:', error);
      setError(error.message || 'Failed to upload projects. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const getTotalFileSize = () => {
    return projects.reduce((total, project) => {
      if (project.media_file) {
        return total + Math.ceil(project.media_file.size / (1024 * 1024));
      }
      return total;
    }, 0);
  };

  const canUpload = () => {
    if (!storageData) return false;
    if (storageData.storage_limit_mb === -1) return true; // Unlimited plan
    
    const totalFileSize = getTotalFileSize();
    const availableStorage = storageData.storage_limit_mb - storageData.storage_used_mb;
    return totalFileSize <= availableStorage;
  };

  return (
    <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200/50">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-100 rounded-lg">
            <Upload className="w-5 h-5 text-purple-600" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900">Project Gallery Upload</h3>
            <p className="text-sm text-gray-600">Add your projects to the Vision Swipe gallery</p>
          </div>
        </div>
        
        <button
          onClick={addProject}
          className="flex items-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-lg hover:shadow-lg transition-all"
        >
          <Plus className="w-4 h-4" />
          Add Project
        </button>
      </div>

      {/* Storage Warning */}
      {storageData && !canUpload() && projects.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-2 text-red-700 mb-2">
            <AlertCircle className="w-4 h-4" />
            <span className="font-medium">Insufficient Storage</span>
          </div>
          <p className="text-sm text-red-600">
            Total file size ({getTotalFileSize()}MB) exceeds available storage 
            ({storageData.storage_limit_mb - storageData.storage_used_mb}MB). 
            Please upgrade your plan or reduce file sizes.
          </p>
        </div>
      )}

      {/* Success Message */}
      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-2 text-green-700">
            <CheckCircle className="w-4 h-4" />
            <span className="font-medium">{success}</span>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-2 text-red-700">
            <AlertCircle className="w-4 h-4" />
            <span className="font-medium">{error}</span>
          </div>
        </div>
      )}

      {/* Projects List */}
      {projects.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-xl">
          <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h4 className="text-lg font-semibold text-gray-900 mb-2">No projects added yet</h4>
          <p className="text-gray-600 mb-4">Start by adding your first project to the gallery</p>
          <button
            onClick={addProject}
            className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-6 py-3 rounded-lg hover:shadow-lg transition-all"
          >
            Add Your First Project
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {projects.map((project, index) => (
            <div key={index} className="border border-gray-200 rounded-xl p-6 relative">
              {/* Remove Button */}
              <button
                onClick={() => removeProject(index)}
                className="absolute top-4 right-4 text-gray-400 hover:text-red-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Upload Progress */}
              {uploading && uploadProgress[index] !== undefined && (
                <div className="mb-4">
                  <div className="flex justify-between text-sm mb-1">
                    <span>Uploading...</span>
                    <span>{uploadProgress[index]}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress[index]}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left Column - Project Details */}
                <div className="space-y-4">
                  {/* Project Title */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Project Title *
                    </label>
                    <div className="relative">
                      <FileText className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={project.title}
                        onChange={(e) => updateProject(index, 'title', e.target.value)}
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        placeholder="Enter project title"
                        disabled={uploading}
                      />
                    </div>
                  </div>

                  {/* Organization */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Organization *
                    </label>
                    <div className="relative">
                      <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={project.organization}
                        onChange={(e) => updateProject(index, 'organization', e.target.value)}
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        placeholder="Enter organization name"
                        disabled={uploading}
                      />
                    </div>
                  </div>

                  {/* Year */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Year *
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <select
                        value={project.year}
                        onChange={(e) => updateProject(index, 'year', e.target.value)}
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent appearance-none bg-white"
                        disabled={uploading}
                      >
                        {years.map(year => (
                          <option key={year} value={year}>{year}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description *
                    </label>
                    <textarea
                      value={project.description}
                      onChange={(e) => updateProject(index, 'description', e.target.value)}
                      rows={3}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                      placeholder="Describe your project..."
                      disabled={uploading}
                    />
                  </div>

                  {/* External Link */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      External Link (Optional)
                    </label>
                    <div className="relative">
                      <ExternalLink className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="url"
                        value={project.external_link}
                        onChange={(e) => updateProject(index, 'external_link', e.target.value)}
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        placeholder="https://..."
                        disabled={uploading}
                      />
                    </div>
                  </div>
                </div>

                {/* Right Column - Media & Tags */}
                <div className="space-y-4">
                  {/* Media Upload */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Project Media *
                    </label>
                    
                    {!project.media_file ? (
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-purple-400 transition-colors">
                        <input
                          type="file"
                          accept="image/*,video/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleFileSelect(index, file);
                          }}
                          className="hidden"
                          id={`file-${index}`}
                          disabled={uploading}
                        />
                        <label htmlFor={`file-${index}`} className="cursor-pointer">
                          <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                          <p className="text-sm text-gray-600">
                            Click to upload image or video
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            Supports JPG, PNG, MP4, MOV
                          </p>
                        </label>
                      </div>
                    ) : (
                      <div className="relative">
                        <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                          <div className="flex items-center gap-3">
                            {project.media_type === 'image' ? (
                              <ImageIcon className="w-8 h-8 text-purple-500" />
                            ) : (
                              <Video className="w-8 h-8 text-purple-500" />
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-900 truncate">
                                {project.media_file.name}
                              </p>
                              <p className="text-xs text-gray-500">
                                {(project.media_file.size / (1024 * 1024)).toFixed(1)} MB
                              </p>
                            </div>
                            <button
                              onClick={() => {
                                updateProject(index, 'media_file', null);
                                updateProject(index, 'media_type', 'image');
                              }}
                              className="text-gray-400 hover:text-red-500 transition-colors"
                              disabled={uploading}
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Tags */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Tags (Optional)
                    </label>
                    
                    {/* Predefined Tags */}
                    <div className="mb-3">
                      <p className="text-xs text-gray-500 mb-2">Quick add:</p>
                      <div className="flex flex-wrap gap-2">
                        {predefinedTags.slice(0, 6).map(tag => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => addTag(index, tag)}
                            disabled={project.tags.includes(tag) || project.tags.length >= 10 || uploading}
                            className={`text-xs px-3 py-1 rounded-full border transition-all ${
                              project.tags.includes(tag)
                                ? 'bg-purple-100 border-purple-300 text-purple-700 cursor-not-allowed'
                                : 'bg-gray-50 border-gray-300 text-gray-600 hover:bg-purple-50 hover:border-purple-300'
                            }`}
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Custom Tag Input */}
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <TagIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Add custom tag"
                          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                          disabled={project.tags.length >= 10 || uploading}
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const input = e.target as HTMLInputElement;
                              addTag(index, input.value);
                              input.value = '';
                            }
                          }}
                        />
                      </div>
                    </div>

                    {/* Selected Tags */}
                    {project.tags.length > 0 && (
                      <div className="mt-3">
                        <div className="flex flex-wrap gap-2">
                          {project.tags.map((tag, tagIndex) => (
                            <span
                              key={tagIndex}
                              className="bg-purple-100 text-purple-700 text-sm px-3 py-1 rounded-full flex items-center gap-2"
                            >
                              #{tag}
                              <button
                                type="button"
                                onClick={() => removeTag(index, tag)}
                                className="text-purple-500 hover:text-purple-700"
                                disabled={uploading}
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          {project.tags.length}/10 tags
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Submit Button */}
          <div className="flex justify-end pt-4">
            <button
              onClick={handleSubmit}
              disabled={uploading || !canUpload() || projects.some(p => !validateProject(p))}
              className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-8 py-3 rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Uploading Projects...
                </div>
              ) : (
                `Upload ${projects.length} Project${projects.length !== 1 ? 's' : ''}`
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectUploadSection;