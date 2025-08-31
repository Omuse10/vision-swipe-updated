/*
  # Create engagement and personalization tables

  1. New Tables
    - `bookmarks`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to profiles)
      - `item_id` (uuid, references various content)
      - `type` (text, content type: year/month/gallery_item)
      - `title` (text)
      - `description` (text, optional)
      - `media_url` (text, optional)
      - `media_type` (text, optional)
      - `year` (text, optional)
      - `month` (text, optional)
      - `created_at` (timestamp)

    - `likes`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to profiles)
      - `item_id` (uuid, references various content)
      - `item_type` (text, content type: year/month/gallery_item)
      - `created_at` (timestamp)

    - `comments`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to profiles)
      - `item_id` (uuid, references various content)
      - `item_type` (text, content type: year/month/gallery_item)
      - `content` (text)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their own data
    - Add policies for public read access where appropriate
*/

-- Create bookmarks table
CREATE TABLE IF NOT EXISTS bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  item_id uuid NOT NULL,
  type text NOT NULL CHECK (type IN ('year', 'month', 'gallery_item')),
  title text NOT NULL,
  description text,
  media_url text,
  media_type text,
  year text,
  month text,
  created_at timestamptz DEFAULT now()
);

-- Create likes table
CREATE TABLE IF NOT EXISTS likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  item_id uuid NOT NULL,
  item_type text NOT NULL CHECK (item_type IN ('year', 'month', 'gallery_item')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, item_id, item_type)
);

-- Create comments table
CREATE TABLE IF NOT EXISTS comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  item_id uuid NOT NULL,
  item_type text NOT NULL CHECK (item_type IN ('year', 'month', 'gallery_item')),
  content text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;

-- Bookmarks policies
CREATE POLICY "Users can manage own bookmarks"
  ON bookmarks
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Likes policies
CREATE POLICY "Users can manage own likes"
  ON likes
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Anyone can read likes"
  ON likes
  FOR SELECT
  TO public
  USING (true);

-- Comments policies
CREATE POLICY "Users can manage own comments"
  ON comments
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Anyone can read comments"
  ON comments
  FOR SELECT
  TO public
  USING (true);

-- Add updated_at trigger for comments
CREATE TRIGGER update_comments_updated_at
  BEFORE UPDATE ON comments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_bookmarks_user_id ON bookmarks(user_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_item ON bookmarks(item_id, type);
CREATE INDEX IF NOT EXISTS idx_likes_user_id ON likes(user_id);
CREATE INDEX IF NOT EXISTS idx_likes_item ON likes(item_id, item_type);
CREATE INDEX IF NOT EXISTS idx_comments_user_id ON comments(user_id);
CREATE INDEX IF NOT EXISTS idx_comments_item ON comments(item_id, item_type);