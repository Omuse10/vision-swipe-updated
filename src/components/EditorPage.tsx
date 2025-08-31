import React, { useState, useEffect } from 'react';
import { ArrowLeft, Building2, Calendar, Image, Video, Headphones, Plus, Trash2, Eye, EyeOff, Upload, Settings, HardDrive } from 'lucide-react';
import { supabase } from '../lib/supabase';
import StorageMeter from './StorageMeter';
import ProjectUploadSection from './ProjectUploadSection';
import MediaUploadZone from './MediaUploadZone';
import TimelinePublisher from './TimelinePublisher';
import ProjectGalleryToggle from './ProjectGalleryToggle';
import CompanyLogoUpload from './CompanyLogoUpload';

interface EditorPageProps {
  onBack: () => void;
  onSignOut: () => void;
  userId: string;
}

interface CompanyProfile {
  id?: string;
  company_name: string;
  location: string;
  field: string;
  email: string;
  motto: string;
  logo_url?: string;
  is_public: boolean;
  is_published?: boolean;
  show_project_gallery?: boolean;
}

interface Year {
  id?: string;
  title: string;
  description: string;
  media_url?: string;
  media_type?: string;
  file_url?: string;
  order_index: number;
}

interface Month {
  id?: string;
  year_id?: string;
  title: string;
  description: string;
  media_url?: string;
  media_type?: string;
  file_url?: string;
  order_index: number;
}

interface GalleryItem {
  id?: string;
  month_id?: string;
  title: string;
  description: string;
  media_url: string;
  media_type: string;
  gallery_type: string;
  duration?: string;
  file_url?: string;
  order_index: number;
}

const EditorPage: React.FC<EditorPageProps> = ({ onBack, onSignOut, userId }) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'timeline' | 'media' | 'projects' | 'storage' | 'publish' | 'branding' | 'yearManager'>('profile');
  const [companyProfile, setCompanyProfile] = useState<CompanyProfile>({
    company_name: 'Sanaa Studios',
    location: 'Kenya',
    field: 'Art Studio',
    email: 'sanaastudio@gmail.com',
    motto: 'Where African soul meets creative expression.',
    is_public: true,
    is_published: false,
    show_project_gallery: false
  });
  const [years, setYears] = useState<Year[]>([]);
  const [months, setMonths] = useState<{ [yearId: string]: Month[] }>({});
  const [galleryItems, setGalleryItems] = useState<{ [monthId: string]: GalleryItem[] }>({});
  const [selectedYear, setSelectedYear] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [storageData, setStorageData] = useState<any>(null);
  const [uploadedFiles, setUploadedFiles] = useState<any[]>([]);
  void galleryItems;
  void selectedYear;
  void setSelectedYear;
  void selectedMonth;
  void setSelectedMonth;

  useEffect(() => {
    loadUserData();
    loadCompanyProfile();
    loadTimelineData();
  }, [userId]);

  const loadUserData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const loadCompanyProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('company_profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error && (error as any).code !== 'PGRST116') {
        console.error('Error loading company profile:', error);
        return;
      }

      if (data) {
        setCompanyProfile(data);
      }
    } catch (error) {
      console.error('Error loading company profile:', error);
    }
  };

  const loadTimelineData = async () => {
    try {
      setLoading(true);

      // Load years
      const { data: yearsData, error: yearsError } = await supabase
        .from('years')
        .select('*')
        .eq('user_id', userId)
        .order('order_index', { ascending: true });

      if (yearsError) {
        console.error('Error loading years:', yearsError);
        return;
      }

      setYears(yearsData || []);

      // Load months for each year
      if (yearsData && yearsData.length > 0) {
        const monthsData: { [yearId: string]: Month[] } = {};
        const galleryData: { [monthId: string]: GalleryItem[] } = {};

        for (const year of yearsData) {
          const { data: yearMonths, error: monthsError } = await supabase
            .from('months')
            .select('*')
            .eq('year_id', year.id)
            .order('order_index', { ascending: true });

          if (monthsError) {
            console.error('Error loading months:', monthsError);
            continue;
          }

          monthsData[year.id!] = yearMonths || [];

          // Load gallery items for each month
          for (const month of yearMonths || []) {
            const { data: monthGallery, error: galleryError } = await supabase
              .from('gallery_items')
              .select('*')
              .eq('month_id', month.id)
              .order('order_index', { ascending: true });

            if (galleryError) {
              console.error('Error loading gallery items:', galleryError);
              continue;
            }

            galleryData[month.id!] = monthGallery || [];
          }
        }

        setMonths(monthsData);
        setGalleryItems(galleryData);
      }
    } catch (error) {
      console.error('Error loading timeline data:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveCompanyProfile = async () => {
    try {
      setSaving(true);

      const { data, error } = await supabase
        .from('company_profiles')
        .upsert({
          user_id: userId,
          ...companyProfile
        })
        .select()
        .single();

      if (error) {
        console.error('Error saving company profile:', error);
        return;
      }

      setCompanyProfile(data);
    } catch (error) {
      console.error('Error saving company profile:', error);
    } finally {
      setSaving(false);
    }
  };
  
  // --- FIXED addYear: stable id, functional update, initialize months, select new year ---
  const addYear = () => {
    const currentYear = new Date().getFullYear();
    const newId = `local-${Date.now()}`; // temporary local id (string)
    const newYear: Year = {
      id: newId,
      title: currentYear.toString(),
      description: '',
      order_index: years.length
    };

    // functional update to avoid stale closure
    setYears((prev) => [...prev, newYear]);

    // initialize months for the new year id so addMonth works right away
    setMonths((prev) => ({ ...prev, [newId]: [] }));

    // select the newly added year
    setSelectedYear(newId);

    // clear selected month
    setSelectedMonth(null);
  };

  const updateYear = (index: number, field: keyof Year, value: any) => {
    const updated = [...years];
    updated[index] = { ...updated[index], [field]: value };
    setYears(updated);
  };


  const deleteYear = async (index: number) => {
    const year = years[index];
    if (year.id) {
      try {
        const { error } = await supabase
          .from('years')
          .delete()
          .eq('id', year.id);

        if (error) {
          console.error('Error deleting year:', error);
          return;
        }
      } catch (error) {
        console.error('Error deleting year:', error);
        return;
      }
    }

    const updated = years.filter((_, i) => i !== index);
    setYears(updated);
    
    // Clean up months and gallery items
    if (year.id) {
      delete months[year.id];
      setMonths({ ...months });
    }
  };

  const addMonth = (yearId: string) => {
    const yearMonths = months[yearId] || [];
    const newMonth: Month = {
      year_id: yearId,
      title: `Month ${yearMonths.length + 1}`,
      description: '',
      order_index: yearMonths.length
    };
    
    setMonths({
      ...months,
      [yearId]: [...yearMonths, newMonth]
    });
  };

  const saveTimeline = async () => {
    try {
      setSaving(true);

      // Save years
      for (let i = 0; i < years.length; i++) {
        const year = years[i];
        const yearData = {
          user_id: userId,
          title: year.title,
          description: year.description,
          media_url: year.media_url,
          media_type: year.media_type,
          file_url: year.file_url,
          order_index: i
        };

        if (year.id && String(year.id).startsWith('local-')) {
          // local placeholder: create new remote record
          const { data, error } = await supabase
            .from('years')
            .insert(yearData)
            .select()
            .single();

          if (error) {
            console.error('Error creating year:', error);
            continue;
          }

          // replace local id with real id in state (immutable update)
          setYears(prevYears => prevYears.map((y, idx) => idx === i ? { ...y, id: data.id } : y));
        } else if (year.id) {
          // Update existing year
          const { error } = await supabase
            .from('years')
            .update(yearData)
            .eq('id', year.id);

          if (error) {
            console.error('Error updating year:', error);
            continue;
          }
        } else {
          // fallback: insert if somehow no id
          const { data, error } = await supabase
            .from('years')
            .insert(yearData)
            .select()
            .single();

          if (error) {
            console.error('Error creating year:', error);
            continue;
          }

          setYears(prev => prev.map((y, idx) => idx === i ? { ...y, id: data.id } : y));
        }
      }

      // Save months and gallery items
      for (const yearId of Object.keys(months)) {
        const yearMonths = months[yearId];
        
        for (let i = 0; i < yearMonths.length; i++) {
          const month = yearMonths[i];
          const monthData = {
            year_id: yearId,
            title: month.title,
            description: month.description,
            media_url: month.media_url,
            media_type: month.media_type,
            file_url: month.file_url,
            order_index: i
          };

          if (month.id) {
            // Update existing month
            const { error } = await supabase
              .from('months')
              .update(monthData)
              .eq('id', month.id);

            if (error) {
              console.error('Error updating month:', error);
              continue;
            }
          } else {
            // Create new month
            const { data, error } = await supabase
              .from('months')
              .insert(monthData)
              .select()
              .single();

            if (error) {
              console.error('Error creating month:', error);
              continue;
            }

            // Update the month with the new ID
            yearMonths[i].id = data.id;
          }
        }
      }

      // Reload data to ensure consistency
      await loadTimelineData();
    } catch (error) {
      console.error('Error saving timeline:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleStorageUpdate = (data: any) => {
    setStorageData(data);
  };

  const handleFilesChange = (files: any[]) => {
    setUploadedFiles(files);
  };

  const handlePublishSuccess = () => {
    // Reload company profile to get updated publish status
    loadCompanyProfile();
  };

  const handleProjectGalleryToggle = (enabled: boolean) => {
    setCompanyProfile(prev => ({
      ...prev,
      show_project_gallery: enabled
    }));
  };

  const handleLogoUpdate = (logoUrl: string) => {
    setCompanyProfile(prev => ({
      ...prev,
      logo_url: logoUrl
    }));
  };

  const hasContent = () => {
    return years.length > 0 || uploadedFiles.some(f => f.uploaded);
  };

  const renderProfileTab = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200/50">
        <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <Building2 className="w-5 h-5 text-blue-500" />
          Company Profile
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Company Name
            </label>
            <input
              type="text"
              value={companyProfile.company_name}
              onChange={(e) => setCompanyProfile({ ...companyProfile, company_name: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Location
            </label>
            <input
              type="text"
              value={companyProfile.location}
              onChange={(e) => setCompanyProfile({ ...companyProfile, location: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Field
            </label>
            <input
              type="text"
              value={companyProfile.field}
              onChange={(e) => setCompanyProfile({ ...companyProfile, field: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email
            </label>
            <input
              type="email"
              value={companyProfile.email}
              onChange={(e) => setCompanyProfile({ ...companyProfile, email: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
        
        <div className="mt-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Company Motto
          </label>
          <textarea
            value={companyProfile.motto}
            onChange={(e) => setCompanyProfile({ ...companyProfile, motto: e.target.value })}
            rows={3}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          />
        </div>
        
        <div className="mt-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCompanyProfile({ ...companyProfile, is_public: !companyProfile.is_public })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                companyProfile.is_public ? 'bg-blue-500' : 'bg-gray-300'
              }`}
              type="button"
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  companyProfile.is_public ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            <div>
              <span className="text-sm font-medium text-gray-900">Public Profile</span>
              <p className="text-xs text-gray-500">Make your timeline visible to everyone</p>
            </div>
          </div>
          
          <button
            onClick={saveCompanyProfile}
            disabled={saving}
            className="bg-gradient-to-r from-blue-500 to-purple-500 text-white px-6 py-3 rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50"
            type="button"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </div>
    </div>
  );

  const renderTimelineTab = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200/50">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-green-500" />
            Timeline Management
          </h3>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={addYear} 
              className="bg-gradient-to-r from-green-500 to-blue-500 text-white px-4 py-2 rounded-lg hover:shadow-lg transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
            </button> 
            <button
              onClick={saveTimeline}
              disabled={saving}
              className="bg-gradient-to-r from-blue-500 to-purple-500 text-white px-6 py-3 rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50"
              type="button"
            >
              {saving ? 'Saving...' : 'Save Timeline'}
            </button>
          </div>
        </div>
        
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-gray-600">Loading timeline data...</p>
          </div>
        ) : (
          <div className="space-y-4">
            {years.map((year, index) => (
              <div key={year.id ?? index} className="border border-gray-200 rounded-xl p-4">
                <div className="flex items-center gap-4 mb-4">
                  <div className="flex-1">
                    <input
                      type="text"
                      value={year.title}
                      onChange={(e) => updateYear(index, 'title', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-semibold"
                      placeholder="Year title"
                    />
                  </div>
                  <button
                    onClick={() => deleteYear(index)}
                    className="text-red-500 hover:text-red-700 p-2"
                    type="button"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                
                <textarea
                  value={year.description}
                  onChange={(e) => updateYear(index, 'description', e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none mb-4"
                  placeholder="Year description"
                />
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Media URL</label>
                    <input
                      type="url"
                      value={year.media_url || ''}
                      onChange={(e) => updateYear(index, 'media_url', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="External media URL"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Uploaded File</label>
                    <select
                      value={year.file_url || ''}
                      onChange={(e) => updateYear(index, 'file_url', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Select uploaded file</option>
                      {uploadedFiles.filter(f => f.uploaded).map((file, fileIndex) => (
                        <option key={fileIndex} value={file.url}>
                          {file.file.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                
                <div className="mt-4">
                  <select
                    value={year.media_type || 'image'}
                    onChange={(e) => updateYear(index, 'media_type', e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="image">Image</option>
                    <option value="video">Video</option>
                  </select>
                </div>
                
                {year.id && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <button
                      type="button"
                      onClick={() => addMonth(year.id!)}
                      className="text-blue-500 hover:text-blue-700 text-sm flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      Add Month
                    </button>
                    
                    {months[year.id] && months[year.id].length > 0 && (
                      <div className="mt-3 space-y-2">
                        {months[year.id].map((month, monthIndex) => (
                          <div key={monthIndex} className="bg-gray-50 rounded-lg p-3">
                            <input
                              type="text"
                              value={month.title}
                              onChange={(e) => {
                                const updated = { ...months };
                                updated[year.id!][monthIndex].title = e.target.value;
                                setMonths(updated);
                              }}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                              placeholder="Month title"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
            
            {years.length === 0 && (
              <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-xl">
                <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h4 className="text-lg font-semibold text-gray-900 mb-2">No timeline created yet</h4>
                <p className="text-gray-600 mb-4">Start building your timeline by adding your first year</p>
                <button
                  onClick={addYear}
                  className="bg-gradient-to-r from-green-500 to-blue-500 text-white px-6 py-3 rounded-lg hover:shadow-lg transition-all"
                  type="button"
                >
                  Create Your First Year
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  const renderMediaTab = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200/50">
        <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <Upload className="w-5 h-5 text-purple-500" />
          Media Upload
        </h3>
        
        {user && (
          <MediaUploadZone
            user={user}
            onFilesChange={handleFilesChange}
            storageData={storageData}
          />
        )}
      </div>
    </div>
  );

  const renderProjectsTab = () => (
    <div className="space-y-6">
      {/* Project Gallery Toggle */}
      {user && (
        <ProjectGalleryToggle
          user={user}
          onToggleChange={handleProjectGalleryToggle}
        />
      )}
      
      <ProjectUploadSection 
        user={user} 
        storageData={storageData}
        onStorageUpdate={() => {
          // Reload storage data
          if (user) {
            loadUserData();
          }
        }}
      />
    </div>
  );

  const renderStorageTab = () => (
    <div className="space-y-6">
      {user && (
        <StorageMeter 
          user={user} 
          onStorageUpdate={handleStorageUpdate}
        />
      )}
      
      {/* Storage Usage Breakdown */}
      <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200/50">
        <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <HardDrive className="w-5 h-5 text-blue-500" />
          Storage Usage Breakdown
        </h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3">
              <Image className="w-5 h-5 text-purple-500" />
              <span className="font-medium">Timeline Images</span>
            </div>
            <span className="text-gray-600">
              {uploadedFiles.filter(f => f.file?.type?.startsWith('image/')).length} files
            </span>
          </div>
          
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3">
              <Video className="w-5 h-5 text-red-500" />
              <span className="font-medium">Timeline Videos</span>
            </div>
            <span className="text-gray-600">
              {uploadedFiles.filter(f => f.file?.type?.startsWith('video/')).length} files
            </span>
          </div>
          
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3">
              <Headphones className="w-5 h-5 text-orange-500" />
              <span className="font-medium">Audio Files</span>
            </div>
            <span className="text-gray-600">
              {uploadedFiles.filter(f => f.file?.type?.startsWith('audio/')).length} files
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderBrandingTab = () => (
    <div className="space-y-6">
      {/* Organization Logo Upload */}
      {user && (
      <CompanyLogoUpload
        user={user}
        currentLogo={companyProfile.logo_url}
        onLogoUpdate={handleLogoUpdate}
        storageData={storageData}
      />
      )}
    </div>
  );

  const renderPublishTab = () => (
    <div className="space-y-6">
      {user && (
        <TimelinePublisher
          user={user}
          onPublishSuccess={handlePublishSuccess}
          hasContent={hasContent()}
        />
      )}
      
      {/* Publishing Guidelines */}
      <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200/50">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Publishing Guidelines</h3>
        
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-blue-600 text-sm font-bold">1</span>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900">Complete Your Profile</h4>
              <p className="text-gray-600 text-sm">Fill out your company information and contact details.</p>
            </div>
          </div>
          
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-blue-600 text-sm font-bold">2</span>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900">Add Timeline Content</h4>
              <p className="text-gray-600 text-sm">Create years, months, and upload media to tell your story.</p>
            </div>
          </div>
          
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-blue-600 text-sm font-bold">3</span>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900">Upload Media</h4>
              <p className="text-gray-600 text-sm">Add images, videos, and audio files to enhance your timeline.</p>
            </div>
          </div>
          
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-green-600 text-sm font-bold">4</span>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900">Publish & Share</h4>
              <p className="text-gray-600 text-sm">Make your timeline public and share it with the world.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-100 to-gray-300 editor-page-enter">
      {/* Header */}
      <div className="bg-white/90 backdrop-blur-md border-b border-gray-200/50 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={onBack}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="font-medium">Back to Vision Swipe</span>
            </button>
            
            <h1 className="text-2xl font-bold text-gray-900">Vision Swipe Editor</h1>
            
            <div className="flex items-center gap-4">
              {companyProfile.is_published ? (
                <div className="flex items-center gap-2 text-green-600">
                  <Eye className="w-4 h-4" />
                  <span className="text-sm font-medium">Published</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-gray-500">
                  <EyeOff className="w-4 h-4" />
                  <span className="text-sm font-medium">Draft</span>
                </div>
              )}
              
              <button
                onClick={onSignOut}
                className="text-red-600 hover:text-red-700 text-sm font-medium"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex gap-8">
          {/* Sidebar */}
          <div className="w-64 flex-shrink-0">
            <div className="bg-white rounded-2xl p-4 shadow-lg border border-gray-200/50 sticky top-24">
              <nav className="space-y-2">
                <button
                  onClick={() => setActiveTab('profile')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all editor-tab ${
                    activeTab === 'profile'
                      ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white active'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Building2 className="w-5 h-5" />
                  <span className="font-medium">Company Profile</span>
                </button>
                
                <button
                  onClick={() => setActiveTab('timeline')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all editor-tab ${
                    activeTab === 'timeline'
                      ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white active'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Calendar className="w-5 h-5" />
                  <span className="font-medium">Timeline</span>
                </button>
                
                <button
                  onClick={() => setActiveTab('media')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all editor-tab ${
                    activeTab === 'media'
                      ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white active'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Upload className="w-5 h-5" />
                  <span className="font-medium">Media Upload</span>
                </button>
                
                <button
                  onClick={() => setActiveTab('projects')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all editor-tab ${
                    activeTab === 'projects'
                      ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white active'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Upload className="w-5 h-5" />
                  <span className="font-medium">Project Gallery</span>
                </button>

                <button
                  onClick={() => setActiveTab('branding')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all editor-tab ${
                    activeTab === 'branding'
                      ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white active'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Settings className="w-5 h-5" />
                  <span className="font-medium">Branding</span>
                </button>
                
                <button
                  onClick={() => setActiveTab('storage')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all editor-tab ${
                    activeTab === 'storage'
                      ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white active'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <HardDrive className="w-5 h-5" />
                  <span className="font-medium">Storage & Billing</span>
                </button>
                
                <button
                  onClick={() => setActiveTab('publish')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all editor-tab ${
                    activeTab === 'publish'
                      ? 'bg-gradient-to-r from-green-500 to-blue-500 text-white active'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Upload className="w-5 h-5" />
                  <span className="font-medium">Publish Timeline</span>
                </button>
              </nav>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1">
            {activeTab === 'profile' && renderProfileTab()}
            {activeTab === 'timeline' && renderTimelineTab()}
            {activeTab === 'media' && renderMediaTab()}
            {activeTab === 'projects' && renderProjectsTab()}
            {activeTab === 'branding' && renderBrandingTab()}
            {activeTab === 'storage' && renderStorageTab()}
            {activeTab === 'publish' && renderPublishTab()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditorPage;