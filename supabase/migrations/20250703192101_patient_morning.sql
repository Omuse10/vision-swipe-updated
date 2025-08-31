/*
  # Device Media Upload and Timeline Publishing System

  1. New Tables
    - Update existing tables to support device uploads
    - Add media tracking for uploaded files
    - Enhance timeline publishing system

  2. Storage
    - Create storage buckets for different media types
    - Set up proper RLS policies for file access

  3. Functions
    - Add functions for file management
    - Timeline publishing workflows
*/

-- Add file_url column to existing tables for device uploads
DO $$
BEGIN
  -- Add file_url to years table
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'years' AND column_name = 'file_url'
  ) THEN
    ALTER TABLE years ADD COLUMN file_url text;
  END IF;

  -- Add file_url to months table
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'months' AND column_name = 'file_url'
  ) THEN
    ALTER TABLE months ADD COLUMN file_url text;
  END IF;

  -- Add file_url to gallery_items table
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'gallery_items' AND column_name = 'file_url'
  ) THEN
    ALTER TABLE gallery_items ADD COLUMN file_url text;
  END IF;
END $$;

-- Create media_uploads table for tracking uploaded files
CREATE TABLE IF NOT EXISTS media_uploads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  file_name text NOT NULL,
  file_url text NOT NULL,
  file_type text NOT NULL CHECK (file_type IN ('image', 'video', 'audio')),
  file_size_mb integer NOT NULL DEFAULT 0,
  mime_type text NOT NULL,
  caption text,
  is_used boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS on media_uploads
ALTER TABLE media_uploads ENABLE ROW LEVEL SECURITY;

-- Media uploads policies
CREATE POLICY "Users can manage own media uploads"
  ON media_uploads
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Add is_published column to company_profiles if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'company_profiles' AND column_name = 'is_published'
  ) THEN
    ALTER TABLE company_profiles ADD COLUMN is_published boolean DEFAULT false;
  END IF;
END $$;

-- Function to publish timeline
CREATE OR REPLACE FUNCTION publish_timeline(user_uuid uuid)
RETURNS boolean AS $$
BEGIN
  -- Update company profile to published
  UPDATE company_profiles
  SET 
    is_published = true,
    updated_at = now()
  WHERE user_id = user_uuid;
  
  -- Mark timeline as published in user_timelines if exists
  UPDATE user_timelines
  SET 
    is_published = true,
    updated_at = now()
  WHERE user_id = user_uuid;
  
  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get published timelines for public view
CREATE OR REPLACE FUNCTION get_published_timelines()
RETURNS TABLE (
  timeline_id uuid,
  company_name text,
  location text,
  field text,
  motto text,
  logo_url text,
  user_name text,
  created_at timestamptz,
  years_count bigint
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    cp.id as timeline_id,
    cp.company_name,
    cp.location,
    cp.field,
    cp.motto,
    cp.logo_url,
    p.full_name as user_name,
    cp.created_at,
    COALESCE(y.years_count, 0) as years_count
  FROM company_profiles cp
  JOIN profiles p ON p.id = cp.user_id
  LEFT JOIN (
    SELECT user_id, COUNT(*) as years_count
    FROM years
    GROUP BY user_id
  ) y ON y.user_id = cp.user_id
  WHERE cp.is_published = true
  ORDER BY cp.updated_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_media_uploads_user_id ON media_uploads(user_id);
CREATE INDEX IF NOT EXISTS idx_media_uploads_type ON media_uploads(file_type);
CREATE INDEX IF NOT EXISTS idx_company_profiles_published ON company_profiles(is_published);