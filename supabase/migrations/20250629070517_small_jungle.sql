/*
  # Multi-User Timeline System

  1. New Tables
    - `user_timelines`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to profiles)
      - `title` (text)
      - `description` (text)
      - `is_published` (boolean)
      - `is_featured` (boolean)
      - `view_count` (integer)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

    - `timeline_years`
      - `id` (uuid, primary key)
      - `timeline_id` (uuid, foreign key to user_timelines)
      - `title` (text)
      - `description` (text)
      - `media_url` (text)
      - `media_type` (text)
      - `order_index` (integer)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

    - `timeline_months`
      - `id` (uuid, primary key)
      - `timeline_year_id` (uuid, foreign key to timeline_years)
      - `title` (text)
      - `description` (text)
      - `media_url` (text)
      - `media_type` (text)
      - `order_index` (integer)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

    - `timeline_gallery_items`
      - `id` (uuid, primary key)
      - `timeline_month_id` (uuid, foreign key to timeline_months)
      - `title` (text)
      - `description` (text)
      - `media_url` (text)
      - `media_type` (text)
      - `gallery_type` (text)
      - `duration` (text)
      - `order_index` (integer)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on all tables
    - Add policies for users to manage their own timelines
    - Add policies for public read access to published timelines

  3. Indexes
    - Add indexes for efficient querying and searching
*/

-- Create user_timelines table
CREATE TABLE IF NOT EXISTS user_timelines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text DEFAULT '',
  is_published boolean DEFAULT false,
  is_featured boolean DEFAULT false,
  view_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create timeline_years table
CREATE TABLE IF NOT EXISTS timeline_years (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  timeline_id uuid REFERENCES user_timelines(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text DEFAULT '',
  media_url text,
  media_type text CHECK (media_type IN ('image', 'video')),
  order_index integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create timeline_months table
CREATE TABLE IF NOT EXISTS timeline_months (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  timeline_year_id uuid REFERENCES timeline_years(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text DEFAULT '',
  media_url text,
  media_type text CHECK (media_type IN ('image', 'video')),
  order_index integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create timeline_gallery_items table
CREATE TABLE IF NOT EXISTS timeline_gallery_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  timeline_month_id uuid REFERENCES timeline_months(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text DEFAULT '',
  media_url text NOT NULL,
  media_type text NOT NULL CHECK (media_type IN ('image', 'video', 'audio')),
  gallery_type text NOT NULL CHECK (gallery_type IN ('images', 'videos', 'audios')),
  duration text,
  order_index integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE user_timelines ENABLE ROW LEVEL SECURITY;
ALTER TABLE timeline_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE timeline_months ENABLE ROW LEVEL SECURITY;
ALTER TABLE timeline_gallery_items ENABLE ROW LEVEL SECURITY;

-- User timelines policies
CREATE POLICY "Users can manage own timelines"
  ON user_timelines
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Anyone can read published timelines"
  ON user_timelines
  FOR SELECT
  TO public
  USING (is_published = true);

-- Timeline years policies
CREATE POLICY "Users can manage own timeline years"
  ON timeline_years
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_timelines
      WHERE user_timelines.id = timeline_years.timeline_id
      AND user_timelines.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_timelines
      WHERE user_timelines.id = timeline_years.timeline_id
      AND user_timelines.user_id = auth.uid()
    )
  );

CREATE POLICY "Anyone can read years from published timelines"
  ON timeline_years
  FOR SELECT
  TO public
  USING (
    EXISTS (
      SELECT 1 FROM user_timelines
      WHERE user_timelines.id = timeline_years.timeline_id
      AND user_timelines.is_published = true
    )
  );

-- Timeline months policies
CREATE POLICY "Users can manage own timeline months"
  ON timeline_months
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM timeline_years
      JOIN user_timelines ON user_timelines.id = timeline_years.timeline_id
      WHERE timeline_years.id = timeline_months.timeline_year_id
      AND user_timelines.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM timeline_years
      JOIN user_timelines ON user_timelines.id = timeline_years.timeline_id
      WHERE timeline_years.id = timeline_months.timeline_year_id
      AND user_timelines.user_id = auth.uid()
    )
  );

CREATE POLICY "Anyone can read months from published timelines"
  ON timeline_months
  FOR SELECT
  TO public
  USING (
    EXISTS (
      SELECT 1 FROM timeline_years
      JOIN user_timelines ON user_timelines.id = timeline_years.timeline_id
      WHERE timeline_years.id = timeline_months.timeline_year_id
      AND user_timelines.is_published = true
    )
  );

-- Timeline gallery items policies
CREATE POLICY "Users can manage own timeline gallery items"
  ON timeline_gallery_items
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM timeline_months
      JOIN timeline_years ON timeline_years.id = timeline_months.timeline_year_id
      JOIN user_timelines ON user_timelines.id = timeline_years.timeline_id
      WHERE timeline_months.id = timeline_gallery_items.timeline_month_id
      AND user_timelines.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM timeline_months
      JOIN timeline_years ON timeline_years.id = timeline_months.timeline_year_id
      JOIN user_timelines ON user_timelines.id = timeline_years.timeline_id
      WHERE timeline_months.id = timeline_gallery_items.timeline_month_id
      AND user_timelines.user_id = auth.uid()
    )
  );

CREATE POLICY "Anyone can read gallery items from published timelines"
  ON timeline_gallery_items
  FOR SELECT
  TO public
  USING (
    EXISTS (
      SELECT 1 FROM timeline_months
      JOIN timeline_years ON timeline_years.id = timeline_months.timeline_year_id
      JOIN user_timelines ON user_timelines.id = timeline_years.timeline_id
      WHERE timeline_months.id = timeline_gallery_items.timeline_month_id
      AND user_timelines.is_published = true
    )
  );

-- Add updated_at triggers
CREATE TRIGGER update_user_timelines_updated_at
  BEFORE UPDATE ON user_timelines
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_timeline_years_updated_at
  BEFORE UPDATE ON timeline_years
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_timeline_months_updated_at
  BEFORE UPDATE ON timeline_months
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_timeline_gallery_items_updated_at
  BEFORE UPDATE ON timeline_gallery_items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_timelines_user_id ON user_timelines(user_id);
CREATE INDEX IF NOT EXISTS idx_user_timelines_published ON user_timelines(is_published);
CREATE INDEX IF NOT EXISTS idx_user_timelines_featured ON user_timelines(is_featured);
CREATE INDEX IF NOT EXISTS idx_user_timelines_search ON user_timelines USING gin(to_tsvector('english', title || ' ' || description));

CREATE INDEX IF NOT EXISTS idx_timeline_years_timeline_id ON timeline_years(timeline_id);
CREATE INDEX IF NOT EXISTS idx_timeline_years_order ON timeline_years(timeline_id, order_index);

CREATE INDEX IF NOT EXISTS idx_timeline_months_year_id ON timeline_months(timeline_year_id);
CREATE INDEX IF NOT EXISTS idx_timeline_months_order ON timeline_months(timeline_year_id, order_index);

CREATE INDEX IF NOT EXISTS idx_timeline_gallery_items_month_id ON timeline_gallery_items(timeline_month_id);
CREATE INDEX IF NOT EXISTS idx_timeline_gallery_items_order ON timeline_gallery_items(timeline_month_id, order_index);