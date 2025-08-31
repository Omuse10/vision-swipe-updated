import React, { useState, useRef } from 'react';
import { Upload, User, X } from 'lucide-react';

export interface CompanyLogoUploadProps {
  onLogoUpload?: (file: File) => void;
  currentLogo?: string;
  companyName?: string;
  user: any;
  storageData: any;
  onLogoUpdate: (logoUrl: string) => void; 
}

const CompanyLogoUpload: React.FC<CompanyLogoUploadProps> = ({
  onLogoUpload,
  currentLogo,
  companyName = "Your Company"
}) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentLogo || null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      onLogoUpload?.(file);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleRemoveLogo = () => {
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Company Logo</h3>
        {previewUrl && (
          <button
            onClick={handleRemoveLogo}
            className="text-red-500 hover:text-red-700 transition-colors"
            title="Remove logo"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <div
        className={`relative border-2 border-dashed rounded-lg p-6 transition-colors ${
          isDragging
            ? 'border-blue-400 bg-blue-50'
            : 'border-gray-300 hover:border-gray-400'
        }`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        {previewUrl ? (
          <div className="flex items-center space-x-4">
            <img
              src={previewUrl}
              alt="Company logo preview"
              className="w-16 h-16 object-contain rounded-lg border border-gray-200"
            />
            <div>
              <p className="text-sm font-medium text-gray-900">Logo uploaded</p>
              <p className="text-xs text-gray-500">Click to change or drag a new image</p>
            </div>
          </div>
        ) : (
          <div className="text-center">
            <div className="flex items-center justify-center space-x-4 mb-4">
              <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center border-2 border-gray-200">
                {companyName ? (
                  <span className="text-lg font-semibold text-gray-600">
                    {getInitials(companyName)}
                  </span>
                ) : (
                  <User className="w-8 h-8 text-gray-400" />
                )}
              </div>
              <div className="text-left">
                <p className="text-sm font-medium text-gray-900">Upload your logo</p>
                <p className="text-xs text-gray-500">PNG, JPG, or WEBP up to 5MB</p>
              </div>
            </div>
            <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-gray-600">
              Drag and drop your logo here, or{' '}
              <button
                onClick={() => fileInputRef.current?.click()}
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                browse files
              </button>
            </p>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileInput}
          className="hidden"
          id="logo-upload"
        />

        {previewUrl && (
          <button
            onClick={() => fileInputRef.current?.click()}
            className="absolute inset-0 w-full h-full bg-black bg-opacity-0 hover:bg-opacity-10 transition-all rounded-lg flex items-center justify-center opacity-0 hover:opacity-100"
          >
            <div className="bg-white rounded-lg px-3 py-2 shadow-lg">
              <Upload className="w-4 h-4 inline mr-2" />
              Change Logo
            </div>
          </button>
        )}
      </div>

      <div className="text-xs text-gray-500">
        <p>• Recommended size: 200x200px or larger</p>
        <p>• Square logos work best</p>
        <p>• Transparent backgrounds are supported</p>
      </div>
    </div>
  );
};

export default CompanyLogoUpload;