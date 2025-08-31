/*
  # Create Project Gallery Tables

  1. New Tables
    - `projects`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to profiles)
      - `title` (text)
      - `organization` (text)
      - `year` (text)
      - `description` (text)
      - `media_url` (text)
      - `media_type` (text)
      - `tags` (text array)
      - `external_link` (text, optional)
      - `is_published` (boolean)
      - `view_count` (integer)
      - `slug` (text, unique for shareable URLs)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on projects table
    - Add policies for users to manage their own projects
    - Add policies for public read access to published projects

  3. Indexes
    - Add indexes for efficient querying and searching
    - Add unique index on slug for shareable URLs
*/

-- Create projects table
CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  organization text NOT NULL,
  year text NOT NULL,
  description text DEFAULT '',
  media_url text NOT NULL,
  media_type text NOT NULL CHECK (media_type IN ('image', 'video')),
  tags text[] DEFAULT '{}',
  external_link text,
  is_published boolean DEFAULT false,
  view_count integer DEFAULT 0,
  slug text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- Projects policies
CREATE POLICY "Users can manage own projects"
  ON projects
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Anyone can read published projects"
  ON projects
  FOR SELECT
  TO public
  USING (is_published = true);

-- Add updated_at trigger
CREATE TRIGGER update_projects_updated_at
  BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_published ON projects(is_published);
CREATE INDEX IF NOT EXISTS idx_projects_year ON projects(year);
CREATE INDEX IF NOT EXISTS idx_projects_tags ON projects USING gin(tags);
CREATE INDEX IF NOT EXISTS idx_projects_search ON projects USING gin(to_tsvector('english', title || ' ' || organization || ' ' || description));
CREATE UNIQUE INDEX IF NOT EXISTS idx_projects_slug ON projects(slug);

-- Update likes table to support projects
DO $$
BEGIN
  -- Drop existing constraint
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'likes_item_type_check' 
    AND table_name = 'likes'
  ) THEN
    ALTER TABLE likes DROP CONSTRAINT likes_item_type_check;
  END IF;

  -- Add new constraint with project support
  ALTER TABLE likes ADD CONSTRAINT likes_item_type_check 
    CHECK (item_type IN ('year', 'month', 'gallery_item', 'timeline', 'project'));
END $$;

-- Update comments table to support projects
DO $$
BEGIN
  -- Drop existing constraint
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'comments_item_type_check' 
    AND table_name = 'comments'
  ) THEN
    ALTER TABLE comments DROP CONSTRAINT comments_item_type_check;
  END IF;

  -- Add new constraint with project support
  ALTER TABLE comments ADD CONSTRAINT comments_item_type_check 
    CHECK (item_type IN ('year', 'month', 'gallery_item', 'timeline', 'project'));
END $$;

-- Update bookmarks table to support projects
DO $$
BEGIN
  -- Drop existing constraint
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'bookmarks_type_check' 
    AND table_name = 'bookmarks'
  ) THEN
    ALTER TABLE bookmarks DROP CONSTRAINT bookmarks_type_check;
  END IF;

  -- Add new constraint with project support
  ALTER TABLE bookmarks ADD CONSTRAINT bookmarks_type_check 
    CHECK (type IN ('year', 'month', 'gallery_item', 'timeline', 'project'));
END $$;