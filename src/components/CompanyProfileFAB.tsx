import React, { useState, useEffect } from 'react';
import { Building2, X, MapPin, Mail, Briefcase, Heart } from 'lucide-react';

interface CompanyProfile {
  id: string;
  company_name: string;
  location: string;
  field: string;
  email: string;
  motto: string;
  logo_url?: string;
}

interface CompanyProfileFABProps {
  isVisible: boolean;
  companyProfile?: CompanyProfile | null;
}

const CompanyProfileFAB: React.FC<CompanyProfileFABProps> = ({ isVisible, companyProfile }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  // Default company profile data
  const defaultProfile: CompanyProfile = {
    id: '1',
    company_name: 'Sanaa Studios',
    location: 'Kenya',
    field: 'Art Studio',
    email: 'sanaastudio@gmail.com',
    motto: 'Where African soul meets creative expression.'
  };

  const profile = companyProfile || defaultProfile;

  const openModal = () => {
    setIsAnimating(true);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsAnimating(false);
    setTimeout(() => setIsModalOpen(false), 300);
  };

  // Handle escape key to close modal
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isModalOpen) {
        closeModal();
      }
    };

    if (isModalOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isModalOpen]);

  // Handle click outside modal to close
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      closeModal();
    }
  };

  if (!isVisible) return null;

  return (
    <>
      {/* Floating Action Button */}
      <button
        onClick={openModal}
        className={`fixed bottom-8 right-8 z-50 w-16 h-16 bg-gradient-to-br from-orange-400 to-yellow-500 rounded-full shadow-2xl hover:shadow-3xl transition-all duration-300 hover:scale-110 focus:outline-none focus:ring-4 focus:ring-orange-300 focus:ring-opacity-50 group ${
          isModalOpen ? 'scale-0 opacity-0' : 'scale-100 opacity-100'
        }`}
        aria-label="Open company profile"
      >
        <div className="flex items-center justify-center w-full h-full">
          <Building2 className="w-7 h-7 text-white group-hover:scale-110 transition-transform duration-200" />
        </div>
        
        {/* Ripple effect */}
        <div className="absolute inset-0 rounded-full bg-white opacity-0 group-active:opacity-20 group-active:scale-110 transition-all duration-200"></div>
        
        {/* Pulse animation */}
        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-orange-400 to-yellow-500 animate-ping opacity-20"></div>
      </button>

      {/* Modal Backdrop and Bottom Sheet */}
      {isModalOpen && (
        <div
          className={`fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm transition-opacity duration-300 ${
            isAnimating ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={handleBackdropClick}
        >
          {/* Bottom Sheet Modal */}
          <div
            className={`absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl transition-transform duration-300 ease-out ${
              isAnimating ? 'translate-y-0' : 'translate-y-full'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Handle */}
            <div className="flex justify-center pt-4 pb-2">
              <div className="w-12 h-1.5 bg-gray-300 rounded-full"></div>
            </div>

            {/* Close Button */}
            <button
              onClick={closeModal}
              className="absolute top-6 right-6 w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gray-300"
              aria-label="Close company profile"
            >
              <X className="w-5 h-5 text-gray-600" />
            </button>

            {/* Modal Content */}
            <div className="px-8 pb-8 pt-4">
              {/* Company Header */}
              <div className="flex items-center gap-6 mb-8">
                {/* Company Logo */}
                <div className="w-20 h-20 bg-gradient-to-br from-orange-400 to-yellow-500 rounded-2xl flex items-center justify-center shadow-lg flex-shrink-0">
                  {profile.logo_url ? (
                    <img
                      src={profile.logo_url}
                      alt={`${profile.company_name} logo`}
                      className="w-12 h-12 rounded-lg object-cover"
                    />
                  ) : (
                    <Building2 className="w-10 h-10 text-white" />
                  )}
                </div>

                {/* Company Name and Basic Info */}
                <div className="flex-1 min-w-0">
                  <h1 className="text-3xl font-light text-gray-800 mb-2 truncate">
                    {profile.company_name}
                  </h1>
                  <div className="flex items-center gap-4 text-gray-600">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      <span className="text-sm">{profile.location}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Briefcase className="w-4 h-4" />
                      <span className="text-sm">{profile.field}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Company Details */}
              <div className="space-y-6">
                {/* Contact Information */}
                <div className="bg-gray-50 rounded-2xl p-6">
                  <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <Mail className="w-5 h-5 text-orange-500" />
                    Contact Information
                  </h2>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-orange-400 rounded-full"></div>
                      <span className="text-gray-700">{profile.email}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                      <span className="text-gray-700">{profile.location}</span>
                    </div>
                  </div>
                </div>

                {/* Company Motto */}
                <div className="bg-gradient-to-r from-orange-50 to-yellow-50 rounded-2xl p-6 border border-orange-100">
                  <h2 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                    <Heart className="w-5 h-5 text-orange-500" />
                    Our Philosophy
                  </h2>
                  <p className="text-gray-700 leading-relaxed italic">
                    "{profile.motto}"
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-4 pt-4">
                  <button className="flex-1 bg-gradient-to-r from-orange-400 to-yellow-500 text-white py-4 px-6 rounded-2xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 focus:outline-none focus:ring-4 focus:ring-orange-300 focus:ring-opacity-50">
                    View Portfolio
                  </button>
                  <button className="flex-1 bg-white border-2 border-gray-200 text-gray-700 py-4 px-6 rounded-2xl font-semibold hover:bg-gray-50 hover:border-gray-300 transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-gray-300 focus:ring-opacity-50">
                    Contact Us
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default CompanyProfileFAB;