export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
      }
      company_profiles: {
        Row: {
          id: string
          user_id: string
          logo_url: string | null
          company_name: string | null
          location: string | null
          field: string | null
          email: string | null
          motto: string | null
          is_public: boolean | null
          is_published: boolean | null
          show_project_gallery: boolean | null
          brand_colors: any | null
          font_family: string | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          logo_url?: string | null
          company_name?: string | null
          location?: string | null
          field?: string | null
          email?: string | null
          motto?: string | null
          is_public?: boolean | null
          is_published?: boolean | null
          show_project_gallery?: boolean | null
          brand_colors?: any | null
          font_family?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          logo_url?: string | null
          company_name?: string | null
          location?: string | null
          field?: string | null
          email?: string | null
          motto?: string | null
          is_public?: boolean | null
          is_published?: boolean | null
          show_project_gallery?: boolean | null
          brand_colors?: any | null
          font_family?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
      }
      years: {
        Row: {
          id: string
          user_id: string
          title: string
          description: string | null
          media_url: string | null
          media_type: string | null
          file_url: string | null
          order_index: number | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          description?: string | null
          media_url?: string | null
          media_type?: string | null
          file_url?: string | null
          order_index?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          description?: string | null
          media_url?: string | null
          media_type?: string | null
          file_url?: string | null
          order_index?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
      }
      months: {
        Row: {
          id: string
          year_id: string
          title: string
          description: string | null
          media_url: string | null
          media_type: string | null
          file_url: string | null
          order_index: number | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          year_id: string
          title: string
          description?: string | null
          media_url?: string | null
          media_type?: string | null
          file_url?: string | null
          order_index?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          year_id?: string
          title?: string
          description?: string | null
          media_url?: string | null
          media_type?: string | null
          file_url?: string | null
          order_index?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
      }
      gallery_items: {
        Row: {
          id: string
          month_id: string
          title: string
          description: string | null
          media_url: string
          media_type: string
          gallery_type: string
          duration: string | null
          file_url: string | null
          order_index: number | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          month_id: string
          title: string
          description?: string | null
          media_url: string
          media_type: string
          gallery_type: string
          duration?: string | null
          file_url?: string | null
          order_index?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          month_id?: string
          title?: string
          description?: string | null
          media_url?: string
          media_type?: string
          gallery_type?: string
          duration?: string | null
          file_url?: string | null
          order_index?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
      }
      media_uploads: {
        Row: {
          id: string
          user_id: string
          file_name: string
          file_url: string
          file_type: string
          file_size_mb: number
          mime_type: string
          caption: string | null
          is_used: boolean | null
          created_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          file_name: string
          file_url: string
          file_type: string
          file_size_mb?: number
          mime_type: string
          caption?: string | null
          is_used?: boolean | null
          created_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          file_name?: string
          file_url?: string
          file_type?: string
          file_size_mb?: number
          mime_type?: string
          caption?: string | null
          is_used?: boolean | null
          created_at?: string | null
        }
      }
      bookmarks: {
        Row: {
          id: string
          user_id: string
          item_id: string
          type: string
          title: string
          description: string | null
          media_url: string | null
          media_type: string | null
          year: string | null
          month: string | null
          created_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          item_id: string
          type: string
          title: string
          description?: string | null
          media_url?: string | null
          media_type?: string | null
          year?: string | null
          month?: string | null
          created_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          item_id?: string
          type?: string
          title?: string
          description?: string | null
          media_url?: string | null
          media_type?: string | null
          year?: string | null
          month?: string | null
          created_at?: string | null
        }
      }
      user_timelines: {
        Row: {
          id: string
          user_id: string
          title: string
          description: string | null
          is_published: boolean | null
          is_featured: boolean | null
          view_count: number | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          description?: string | null
          is_published?: boolean | null
          is_featured?: boolean | null
          view_count?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          description?: string | null
          is_published?: boolean | null
          is_featured?: boolean | null
          view_count?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
      }
      timeline_years: {
        Row: {
          id: string
          timeline_id: string
          title: string
          description: string | null
          media_url: string | null
          media_type: string | null
          order_index: number | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          timeline_id: string
          title: string
          description?: string | null
          media_url?: string | null
          media_type?: string | null
          order_index?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          timeline_id?: string
          title?: string
          description?: string | null
          media_url?: string | null
          media_type?: string | null
          order_index?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
      }
      timeline_months: {
        Row: {
          id: string
          timeline_year_id: string
          title: string
          description: string | null
          media_url: string | null
          media_type: string | null
          order_index: number | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          timeline_year_id: string
          title: string
          description?: string | null
          media_url?: string | null
          media_type?: string | null
          order_index?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          timeline_year_id?: string
          title?: string
          description?: string | null
          media_url?: string | null
          media_type?: string | null
          order_index?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
      }
      timeline_gallery_items: {
        Row: {
          id: string
          timeline_month_id: string
          title: string
          description: string | null
          media_url: string
          media_type: string
          gallery_type: string
          duration: string | null
          order_index: number | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          timeline_month_id: string
          title: string
          description?: string | null
          media_url: string
          media_type: string
          gallery_type: string
          duration?: string | null
          order_index?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          timeline_month_id?: string
          title?: string
          description?: string | null
          media_url?: string
          media_type?: string
          gallery_type?: string
          duration?: string | null
          order_index?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
      }
      projects: {
        Row: {
          id: string
          user_id: string
          title: string
          organization: string
          year: string
          description: string | null
          media_url: string
          media_type: string
          tags: string[] | null
          external_link: string | null
          is_published: boolean | null
          view_count: number | null
          slug: string
          file_size_mb: number | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          organization: string
          year: string
          description?: string | null
          media_url: string
          media_type: string
          tags?: string[] | null
          external_link?: string | null
          is_published?: boolean | null
          view_count?: number | null
          slug: string
          file_size_mb?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          organization?: string
          year?: string
          description?: string | null
          media_url?: string
          media_type?: string
          tags?: string[] | null
          external_link?: string | null
          is_published?: boolean | null
          view_count?: number | null
          slug?: string
          file_size_mb?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
      }
      user_subscriptions: {
        Row: {
          id: string
          user_id: string
          plan: string
          storage_limit_mb: number
          storage_used_mb: number
          is_active: boolean
          expires_at: string | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          plan?: string
          storage_limit_mb?: number
          storage_used_mb?: number
          is_active?: boolean
          expires_at?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          plan?: string
          storage_limit_mb?: number
          storage_used_mb?: number
          is_active?: boolean
          expires_at?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
      }
      comments: {
        Row: {
          id: string
          user_id: string
          item_id: string
          item_type: string
          content: string
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          item_id: string
          item_type: string
          content: string
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          item_id?: string
          item_type?: string
          content?: string
          created_at?: string | null
          updated_at?: string | null
        }
      }
      likes: {
        Row: {
          id: string
          user_id: string
          item_id: string
          item_type: string
          created_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          item_id: string
          item_type: string
          created_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          item_id?: string
          item_type?: string
          created_at?: string | null
        }
      }
    }
    Functions: {
      check_storage_quota: {
        Args: {
          user_uuid: string
          file_size_mb: number
        }
        Returns: boolean
      }
      update_storage_usage: {
        Args: {
          user_uuid: string
          file_size_mb: number
        }
        Returns: void
      }
      publish_timeline: {
        Args: {
          user_uuid: string
        }
        Returns: boolean
      }
      get_published_timelines: {
        Args: {}
        Returns: Array<{
          timeline_id: string
          company_name: string
          location: string
          field: string
          motto: string
          logo_url: string
          user_name: string
          created_at: string
          years_count: number
        }>
      }
      toggle_project_gallery_visibility: {
        Args: {
          user_uuid: string
          show_gallery: boolean
        }
        Returns: boolean
      }
    }
  }
}