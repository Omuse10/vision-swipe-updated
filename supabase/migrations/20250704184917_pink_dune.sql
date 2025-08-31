/*
  # Add Cover Media Support for Years and Months

  1. Changes
    - Add cover_image_url and cover_video_url columns to years table
    - Add cover_image_url and cover_video_url columns to months table
    - Add background_media_url and background_media_type columns to company_profiles table

  2. Security
    - Maintain existing RLS policies
    - No changes to security model
*/

-- Add cover media columns to years table
DO $$
BEGIN
  -- Add cover_image_url column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'years' AND column_name = 'cover_image_url'
  ) THEN
    ALTER TABLE years ADD COLUMN cover_image_url text;
  END IF;

  -- Add cover_video_url column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'years' AND column_name = 'cover_video_url'
  ) THEN
    ALTER TABLE years ADD COLUMN cover_video_url text;
  END IF;
END $$;

-- Add cover media columns to months table
DO $$
BEGIN
  -- Add cover_image_url column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'months' AND column_name = 'cover_image_url'
  ) THEN
    ALTER TABLE months ADD COLUMN cover_image_url text;
  END IF;

  -- Add cover_video_url column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'months' AND column_name = 'cover_video_url'
  ) THEN
    ALTER TABLE months ADD COLUMN cover_video_url text;
  END IF;
END $$;

-- Add background media columns to company_profiles table
DO $$
BEGIN
  -- Add background_media_url column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'company_profiles' AND column_name = 'background_media_url'
  ) THEN
    ALTER TABLE company_profiles ADD COLUMN background_media_url text;
  END IF;

  -- Add background_media_type column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'company_profiles' AND column_name = 'background_media_type'
  ) THEN
    ALTER TABLE company_profiles ADD COLUMN background_media_type text CHECK (background_media_type IN ('image', 'video'));
  END IF;
END $$;