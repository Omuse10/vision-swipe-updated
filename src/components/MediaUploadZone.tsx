import React, { useState, useCallback } from 'react';
import { Upload, X, Image as ImageIcon, Video, Headphones, File, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { User } from '@supabase/supabase-js';

interface UploadedFile {
  id: string;
  file: File;
  preview?: string;
  caption: string;
  uploading: boolean;
  uploaded: boolean;
  url?: string;
  error?: string;
}

interface MediaUploadZoneProps {
  user: User;
  onFilesChange: (files: UploadedFile[]) => void;
  maxFiles?: number;
  acceptedTypes?: string[];
  storageData?: {
    storage_limit_mb: number;
    storage_used_mb: number;
  };
}

const MediaUploadZone: React.FC<MediaUploadZoneProps> = ({
  user,
  onFilesChange,
  maxFiles = 10,
  acceptedTypes = ['image/*', 'video/*', 'audio/*'],
  storageData
}) => {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);

  const getBucketName = (fileType: string) => {
    if (fileType.startsWith('image/')) return 'timeline-images';
    if (fileType.startsWith('video/')) return 'timeline-videos';
    if (fileType.startsWith('audio/')) return 'timeline-audio';
    return 'timeline-images'; // fallback
  };

  const getFileIcon = (fileType: string) => {
    if (fileType.startsWith('image/')) return <ImageIcon className="w-8 h-8 text-purple-500" />;
    if (fileType.startsWith('video/')) return <Video className="w-8 h-8 text-red-500" />;
    if (fileType.startsWith('audio/')) return <Headphones className="w-8 h-8 text-orange-500" />;
    return <File className="w-8 h-8 text-gray-500" />;
  };

  const validateFile = (file: File): string | null => {
    // Check file size (50MB limit)
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
      return 'File size must be less than 50MB';
    }

    // Check storage quota
    if (storageData && storageData.storage_limit_mb !== -1) {
      const fileSizeMB = Math.ceil(file.size / (1024 * 1024));
      const availableStorage = storageData.storage_limit_mb - storageData.storage_used_mb;
      if (fileSizeMB > availableStorage) {
        return `Insufficient storage. You have ${availableStorage}MB available.`;
      }
    }

    // Check file type
    const allowedTypes = [
      'image/jpeg', 'image/png', 'image/webp', 'image/gif',
      'video/mp4', 'video/quicktime', 'video/webm',
      'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp3'
    ];
    
    if (!allowedTypes.includes(file.type)) {
      return 'File type not supported';
    }

    return null;
  };

  const uploadFile = async (file: File): Promise<string> => {
    const bucketName = getBucketName(file.type);
    const fileExt = file.name.split('.').pop();
    const fileName = `${user.id}/${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (uploadError) {
      throw uploadError;
    }

    const { data } = supabase.storage
      .from(bucketName)
      .getPublicUrl(fileName);

    // Save to media_uploads table
    const fileSizeMB = Math.ceil(file.size / (1024 * 1024));
    await supabase
      .from('media_uploads')
      .insert({
        user_id: user.id,
        file_name: file.name,
        file_url: data.publicUrl,
        file_type: file.type.startsWith('image/') ? 'image' : 
                  file.type.startsWith('video/') ? 'video' : 'audio',
        file_size_mb: fileSizeMB,
        mime_type: file.type
      });

    return data.publicUrl;
  };

  const handleFiles = useCallback(async (newFiles: FileList | File[]) => {
    const fileArray = Array.from(newFiles);
    
    if (files.length + fileArray.length > maxFiles) {
      alert(`Maximum ${maxFiles} files allowed`);
      return;
    }

    const validFiles: UploadedFile[] = [];
    
    for (const file of fileArray) {
      const error = validateFile(file);
      if (error) {
        alert(`${file.name}: ${error}`);
        continue;
      }

      const uploadedFile: UploadedFile = {
        id: Math.random().toString(36).substr(2, 9),
        file,
        caption: '',
        uploading: false,
        uploaded: false
      };

      // Create preview for images
      if (file.type.startsWith('image/')) {
        uploadedFile.preview = URL.createObjectURL(file);
      }

      validFiles.push(uploadedFile);
    }

    const updatedFiles = [...files, ...validFiles];
    setFiles(updatedFiles);
    onFilesChange(updatedFiles);
  }, [files, maxFiles, onFilesChange, storageData]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files);
    }
  }, [handleFiles]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files);
    }
  };

  const removeFile = (id: string) => {
    const updatedFiles = files.filter(f => f.id !== id);
    setFiles(updatedFiles);
    onFilesChange(updatedFiles);
  };

  const updateCaption = (id: string, caption: string) => {
    const updatedFiles = files.map(f => 
      f.id === id ? { ...f, caption } : f
    );
    setFiles(updatedFiles);
    onFilesChange(updatedFiles);
  };

  const uploadAllFiles = async () => {
    setUploading(true);
    
    const updatedFiles = [...files];
    
    for (let i = 0; i < updatedFiles.length; i++) {
      if (!updatedFiles[i].uploaded) {
        updatedFiles[i].uploading = true;
        setFiles([...updatedFiles]);
        
        try {
          const url = await uploadFile(updatedFiles[i].file);
          updatedFiles[i].url = url;
          updatedFiles[i].uploaded = true;
          updatedFiles[i].uploading = false;
        } catch (error: any) {
          updatedFiles[i].error = error.message;
          updatedFiles[i].uploading = false;
        }
        
        setFiles([...updatedFiles]);
      }
    }
    
    setUploading(false);
    onFilesChange(updatedFiles);
  };

  return (
    <div className="space-y-6">
      {/* Upload Zone */}
      <div
        className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-300 ${
          dragActive 
            ? 'border-blue-500 bg-blue-50' 
            : 'border-gray-300 hover:border-gray-400'
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          type="file"
          multiple
          accept={acceptedTypes.join(',')}
          onChange={handleFileInput}
          className="hidden"
          id="file-upload"
        />
        
        <div className="space-y-4">
          <div className="flex justify-center">
            <Upload className="w-12 h-12 text-gray-400" />
          </div>
          
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Upload Media Files
            </h3>
            <p className="text-gray-600 mb-4">
              Drag and drop files here, or click to browse
            </p>
            
            <label
              htmlFor="file-upload"
              className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-lg hover:shadow-lg transition-all cursor-pointer"
            >
              <Upload className="w-4 h-4 mr-2" />
              Choose Files
            </label>
          </div>
          
          <div className="text-xs text-gray-500">
            <p>Supported: Images (JPG, PNG, WebP), Videos (MP4, MOV), Audio (MP3, WAV)</p>
            <p>Max file size: 50MB • Max files: {maxFiles}</p>
          </div>
        </div>
      </div>

      {/* File List */}
      {files.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-lg font-semibold text-gray-900">
              Uploaded Files ({files.length}/{maxFiles})
            </h4>
            
            {files.some(f => !f.uploaded) && (
              <button
                onClick={uploadAllFiles}
                disabled={uploading}
                className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50"
              >
                {uploading ? 'Uploading...' : 'Upload All'}
              </button>
            )}
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {files.map((file) => (
              <div
                key={file.id}
                className="bg-white border border-gray-200 rounded-xl p-4 space-y-3"
              >
                {/* File Preview */}
                <div className="flex items-center gap-3">
                  <div className="flex-shrink-0">
                    {file.preview ? (
                      <img
                        src={file.preview}
                        alt={file.file.name}
                        className="w-12 h-12 object-cover rounded-lg"
                      />
                    ) : (
                      getFileIcon(file.file.type)
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {file.file.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {(file.file.size / (1024 * 1024)).toFixed(1)} MB
                    </p>
                  </div>
                  
                  <button
                    onClick={() => removeFile(file.id)}
                    className="text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Caption Input */}
                <input
                  type="text"
                  value={file.caption}
                  onChange={(e) => updateCaption(file.id, e.target.value)}
                  placeholder="Add a caption (optional)"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />

                {/* Status */}
                <div className="flex items-center justify-between text-xs">
                  {file.uploading && (
                    <span className="text-blue-600 flex items-center gap-1">
                      <div className="w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                      Uploading...
                    </span>
                  )}
                  
                  {file.uploaded && (
                    <span className="text-green-600 flex items-center gap-1">
                      <div className="w-3 h-3 bg-green-600 rounded-full"></div>
                      Uploaded
                    </span>
                  )}
                  
                  {file.error && (
                    <span className="text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {file.error}
                    </span>
                  )}
                  
                  {!file.uploading && !file.uploaded && !file.error && (
                    <span className="text-gray-500">Ready to upload</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default MediaUploadZone;