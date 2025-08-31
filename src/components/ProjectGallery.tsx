import React, { useState, useEffect } from 'react';
import { ArrowLeft, Heart, Share2, Play, ExternalLink, Building2, Eye, ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { User } from '@supabase/supabase-js';
import BookmarkButton from './BookmarkButton';

interface Project {
  id: string;
  title: string;
  organization: string;
  year: string;
  description: string;
  media_url: string;
  media_type: string;
  tags: string[];
  external_link?: string;
  view_count: number;
  slug: string;
  created_at: string;
  user_profile?: {
    full_name: string;
  };
}

interface ProjectGalleryProps {
  onBack: () => void;
  user?: User | null;
  initialProjectSlug?: string;
}

const ProjectGallery: React.FC<ProjectGalleryProps> = ({ onBack, user, initialProjectSlug }) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isScrolling, setIsScrolling] = useState(false);
  const [likedProjects, setLikedProjects] = useState<Set<string>>(new Set());
  const [likeCounts, setLikeCounts] = useState<{ [key: string]: number }>({});
  const [showSpotlight, setShowSpotlight] = useState(false);
  const [spotlightProject, setSpotlightProject] = useState<Project | null>(null);

  useEffect(() => {
    loadProjects();
    checkSpotlightStatus();
    if (user) {
      loadUserLikes();
    }
  }, [user]);

  useEffect(() => {
    if (initialProjectSlug && projects.length > 0) {
      const projectIndex = projects.findIndex(p => p.slug === initialProjectSlug);
      if (projectIndex !== -1) {
        setCurrentIndex(projectIndex);
      }
    }
  }, [initialProjectSlug, projects]);

  const loadProjects = async () => {
    try {
      setLoading(true);
      
      const { data: projectsData, error } = await supabase
        .from('projects')
        .select(`
          *,
          profiles!inner(
            full_name
          )
        `)
        .eq('is_published', true)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading projects:', error);
        return;
      }

      if (projectsData) {
        const processedProjects = projectsData.map(project => ({
          ...project,
          user_profile: {
            full_name: project.profiles?.full_name || 'Anonymous'
          }
        }));
        
        setProjects(processedProjects);
        
        // Load like counts for all projects
        const likeCounts: { [key: string]: number } = {};
        for (const project of processedProjects) {
          const { count } = await supabase
            .from('likes')
            .select('*', { count: 'exact', head: true })
            .eq('item_id', project.id)
            .eq('item_type', 'project');
          
          likeCounts[project.id] = count || 0;
        }
        setLikeCounts(likeCounts);
      }
    } catch (error) {
      console.error('Error loading projects:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUserLikes = async () => {
    if (!user) return;

    try {
      const { data: likes } = await supabase
        .from('likes')
        .select('item_id')
        .eq('user_id', user.id)
        .eq('item_type', 'project');

      if (likes) {
        setLikedProjects(new Set(likes.map(like => like.item_id)));
      }
    } catch (error) {
      console.error('Error loading user likes:', error);
    }
  };

  const checkSpotlightStatus = () => {
    const lastSpotlightWeek = localStorage.getItem('project_spotlight_week');
    const currentWeek = Math.ceil(((new Date().getTime() - new Date(new Date().getFullYear(), 0, 1).getTime()) / 86400000 + new Date(new Date().getFullYear(), 0, 1).getDay() + 1) / 7);
    
    if (lastSpotlightWeek !== currentWeek.toString()) {
      setShowSpotlight(true);
      // Set a random featured project for spotlight
      if (projects.length > 0) {
        const randomProject = projects[Math.floor(Math.random() * projects.length)];
        setSpotlightProject(randomProject);
      }
    }
  };

  const dismissSpotlight = () => {
    const currentWeek = Math.ceil(((new Date().getTime() - new Date(new Date().getFullYear(), 0, 1).getTime()) / 86400000 + new Date(new Date().getFullYear(), 0, 1).getDay() + 1) / 7);
    localStorage.setItem('project_spotlight_week', currentWeek.toString());
    setShowSpotlight(false);
  };

  const handleLike = async (project: Project) => {
    if (!user) return;

    try {
      const isLiked = likedProjects.has(project.id);
      
      if (isLiked) {
        // Remove like
        await supabase
          .from('likes')
          .delete()
          .eq('user_id', user.id)
          .eq('item_id', project.id)
          .eq('item_type', 'project');
        
        setLikedProjects(prev => {
          const newSet = new Set(prev);
          newSet.delete(project.id);
          return newSet;
        });
        
        setLikeCounts(prev => ({
          ...prev,
          [project.id]: Math.max(0, (prev[project.id] || 0) - 1)
        }));
      } else {
        // Add like
        await supabase
          .from('likes')
          .insert({
            user_id: user.id,
            item_id: project.id,
            item_type: 'project'
          });
        
        setLikedProjects(prev => new Set([...prev, project.id]));
        
        setLikeCounts(prev => ({
          ...prev,
          [project.id]: (prev[project.id] || 0) + 1
        }));
      }
    } catch (error) {
      console.error('Error toggling like:', error);
    }
  };

  const handleShare = async (project: Project) => {
    const shareUrl = `${window.location.origin}/projects/${project.organization.toLowerCase().replace(/\s+/g, '-')}/${project.slug}`;
    
    try {
      await navigator.clipboard.writeText(shareUrl);
      // You could add a toast notification here
    } catch (error) {
      console.error('Error copying to clipboard:', error);
    }
  };

  const handleScroll = (event: React.WheelEvent) => {
    if (isScrolling || showSpotlight) return;
    
    setIsScrolling(true);
    
    if (event.deltaY > 0 && currentIndex < projects.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else if (event.deltaY < 0 && currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
    
    setTimeout(() => {
      setIsScrolling(false);
    }, 800);
  };

  const navigateProject = (direction: 'prev' | 'next') => {
    if (direction === 'prev' && currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    } else if (direction === 'next' && currentIndex < projects.length - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const getCardPosition = (index: number) => {
    const diff = index - currentIndex;
    const baseTranslateY = diff * 120;
    const scale = index === currentIndex ? 1 : 0.85;
    const opacity = Math.abs(diff) > 2 ? 0 : 1 - Math.abs(diff) * 0.3;
    const zIndex = projects.length - Math.abs(diff);
    
    return {
      transform: `translateY(${baseTranslateY}px) scale(${scale})`,
      opacity,
      zIndex
    };
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-[300] bg-gradient-to-br from-gray-100 to-gray-300 flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8 shadow-lg">
          <div className="animate-spin w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">Loading Project Gallery...</p>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="fixed inset-0 z-[300] bg-gradient-to-br from-purple-100 to-pink-300 overflow-hidden"
      onWheel={handleScroll}
    >
      {/* Spotlight Modal */}
      {showSpotlight && spotlightProject && (
        <div className="fixed inset-0 z-[400] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden spotlight-enter">
            <div className="bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500 p-6 text-white">
              <h2 className="text-2xl font-bold mb-2">🌟 Project Spotlight</h2>
              <p className="text-white/80">Featured project of the week</p>
            </div>
            
            <div className="p-6">
              <div className="flex gap-6">
                <div className="relative w-32 h-32 flex-shrink-0 rounded-2xl overflow-hidden">
                  <img
                    src={spotlightProject.media_url}
                    alt={spotlightProject.title}
                    className="w-full h-full object-cover"
                  />
                  {spotlightProject.media_type === 'video' && (
                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                      <Play className="w-8 h-8 text-white" />
                    </div>
                  )}
                </div>
                
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{spotlightProject.title}</h3>
                  <p className="text-gray-600 mb-3">{spotlightProject.organization} • {spotlightProject.year}</p>
                  <p className="text-gray-700 text-sm leading-relaxed">{spotlightProject.description}</p>
                </div>
              </div>
              
              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={dismissSpotlight}
                  className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors"
                >
                  Continue to Projects
                </button>
                <button
                  onClick={() => {
                    const projectIndex = projects.findIndex(p => p.id === spotlightProject.id);
                    if (projectIndex !== -1) {
                      setCurrentIndex(projectIndex);
                    }
                    dismissSpotlight();
                  }}
                  className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:shadow-lg transition-all"
                >
                  View Project
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="absolute top-6 left-6 right-6 z-50 flex items-center justify-between">
        <button
          onClick={onBack}
          className="bg-white/80 backdrop-blur-md rounded-full p-3 border border-gray-200/50 shadow-lg hover:bg-white/90 transition-all duration-300 flex items-center gap-2"
        >
          <ArrowLeft className="w-5 h-5 text-gray-700" />
          <span className="text-gray-700 text-sm font-medium">Back to Vision Swipe</span>
        </button>
        
        <div className="bg-white/80 backdrop-blur-md rounded-full px-6 py-3 border border-gray-200/50 shadow-lg">
          <span className="text-gray-800 font-bold text-lg">Project Gallery</span>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="bg-white/80 backdrop-blur-md rounded-full px-4 py-2 border border-gray-200/50 shadow-lg">
            <span className="text-gray-600 text-sm">{projects.length} Projects</span>
          </div>
        </div>
      </div>

      {/* Navigation Arrows */}
      <button
        onClick={() => navigateProject('prev')}
        disabled={currentIndex === 0}
        className={`absolute left-6 top-1/2 -translate-y-1/2 z-50 bg-white/80 backdrop-blur-md rounded-full p-4 border border-gray-200/50 shadow-lg transition-all duration-300 ${
          currentIndex === 0 
            ? 'opacity-50 cursor-not-allowed' 
            : 'hover:bg-white/90 hover:scale-110'
        }`}
      >
        <ChevronLeft className="w-6 h-6 text-gray-700" />
      </button>

      <button
        onClick={() => navigateProject('next')}
        disabled={currentIndex === projects.length - 1}
        className={`absolute right-6 top-1/2 -translate-y-1/2 z-50 bg-white/80 backdrop-blur-md rounded-full p-4 border border-gray-200/50 shadow-lg transition-all duration-300 ${
          currentIndex === projects.length - 1
            ? 'opacity-50 cursor-not-allowed' 
            : 'hover:bg-white/90 hover:scale-110'
        }`}
      >
        <ChevronRight className="w-6 h-6 text-gray-700" />
      </button>

      {/* Project Cards Stack */}
      <div className="flex items-center justify-center min-h-screen relative">
        <div className="relative w-96 h-[600px]">
          {projects.map((project, index) => {
            const position = getCardPosition(index);
            const isActive = index === currentIndex;
            
            return (
              <div
                key={project.id}
                className="absolute inset-0 transition-all duration-700 ease-out"
                style={{
                  transform: position.transform,
                  opacity: position.opacity,
                  zIndex: position.zIndex
                }}
              >
                <div className="relative w-full h-full bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-200/50 hover:shadow-3xl transition-shadow duration-300">
                  {/* Year Badge */}
                  <div className="absolute top-6 left-6 z-10 bg-white/95 backdrop-blur-sm rounded-full px-4 py-2 shadow-lg">
                    <span className="text-gray-800 font-bold text-lg">{project.year}</span>
                  </div>
                  
                  {/* Project Media */}
                  <div className="relative w-full h-2/3">
                    <img
                      src={project.media_url}
                      alt={project.title}
                      className="w-full h-full object-cover"
                    />
                    
                    {/* Video Play Overlay */}
                    {project.media_type === 'video' && (
                      <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity duration-300">
                        <div className="bg-white/90 backdrop-blur-sm rounded-full p-4 shadow-lg">
                          <Play className="w-8 h-8 text-gray-800" />
                        </div>
                      </div>
                    )}
                    
                    {/* Project Info Overlay */}
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-6">
                      <h3 className="text-white font-bold text-xl mb-1">{project.title}</h3>
                      <p className="text-white/80 text-sm">{project.organization}</p>
                    </div>
                    
                    {/* Action Buttons */}
                    {isActive && (
                      <div className="absolute bottom-6 right-6 flex items-center gap-3">
                        {user && (
                          <button
                            onClick={() => handleLike(project)}
                            className={`p-3 rounded-full backdrop-blur-sm border transition-all ${
                              likedProjects.has(project.id)
                                ? 'bg-red-500 text-white border-red-500'
                                : 'bg-white/80 text-gray-700 border-white/50 hover:bg-white'
                            }`}
                          >
                            <Heart className={`w-5 h-5 ${likedProjects.has(project.id) ? 'fill-current' : ''}`} />
                          </button>
                        )}
                        
                        <BookmarkButton
                          itemId={project.id}
                          itemType="project"
                          title={project.title}
                          description={project.description}
                          mediaUrl={project.media_url}
                          mediaType={project.media_type}
                          user={user}
                          className="p-3 rounded-full backdrop-blur-sm border border-white/50"
                        />
                        
                        <button
                          onClick={() => handleShare(project)}
                          className="p-3 bg-white/80 backdrop-blur-sm rounded-full border border-white/50 text-gray-700 hover:bg-white transition-all"
                        >
                          <Share2 className="w-5 h-5" />
                        </button>
                      </div>
                    )}
                  </div>
                  
                  {/* Project Details */}
                  <div className="p-6 h-1/3 flex flex-col justify-between">
                    <div>
                      <p className="text-gray-600 text-sm leading-relaxed mb-3 line-clamp-3">
                        {project.description}
                      </p>
                      
                      {/* Tags */}
                      {project.tags && project.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-3">
                          {project.tags.slice(0, 3).map((tag, tagIndex) => (
                            <span
                              key={tagIndex}
                              className="bg-purple-100 text-purple-700 text-xs px-3 py-1 rounded-full font-medium"
                            >
                              #{tag}
                            </span>
                          ))}
                          {project.tags.length > 3 && (
                            <span className="text-gray-500 text-xs px-2 py-1">
                              +{project.tags.length - 3} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    
                    {/* Bottom Stats */}
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <div className="flex items-center gap-4">
                        <span className="flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          {project.view_count}
                        </span>
                        <span className="flex items-center gap-1">
                          <Heart className="w-3 h-3" />
                          {likeCounts[project.id] || 0}
                        </span>
                      </div>
                      
                      {project.external_link && (
                        <a
                          href={project.external_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-purple-600 hover:text-purple-700"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>View Project</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Project Indicators */}
      <div className="absolute right-8 top-1/2 -translate-y-1/2 z-40">
        <div className="flex flex-col gap-2">
          {projects.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentIndex(index)}
              className={`w-2 h-8 rounded-full transition-all duration-300 ${
                index === currentIndex 
                  ? 'bg-purple-600' 
                  : 'bg-gray-400/50 hover:bg-gray-400/80'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Empty State */}
      {projects.length === 0 && !loading && (
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="w-16 h-16 bg-purple-200 rounded-full flex items-center justify-center mx-auto mb-4">
              <Building2 className="w-8 h-8 text-purple-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Projects Yet</h3>
            <p className="text-gray-600">Be the first to share a project in the gallery!</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectGallery;