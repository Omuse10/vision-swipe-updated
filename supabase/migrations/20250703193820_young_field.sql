/*
  # Add Project Gallery Visibility Toggle

  1. Changes
    - Add `show_project_gallery` column to company_profiles table
    - Create function to auto-disable toggle when no projects exist
    - Add trigger to manage toggle state based on project count

  2. Security
    - Maintain existing RLS policies
    - Add validation for toggle state
*/

-- Add show_project_gallery column to company_profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'company_profiles' AND column_name = 'show_project_gallery'
  ) THEN
    ALTER TABLE company_profiles ADD COLUMN show_project_gallery boolean DEFAULT false;
  END IF;
END $$;

-- Function to check if user has projects and update toggle accordingly
CREATE OR REPLACE FUNCTION update_project_gallery_visibility()
RETURNS trigger AS $$
DECLARE
  project_count integer;
  user_profile_id uuid;
BEGIN
  -- Get the user_id from the project
  IF TG_OP = 'DELETE' THEN
    user_profile_id := OLD.user_id;
  ELSE
    user_profile_id := NEW.user_id;
  END IF;

  -- Count published projects for this user
  SELECT COUNT(*)
  INTO project_count
  FROM projects
  WHERE user_id = user_profile_id AND is_published = true;

  -- Update company profile based on project count
  UPDATE company_profiles
  SET 
    show_project_gallery = CASE 
      WHEN project_count > 0 THEN show_project_gallery 
      ELSE false 
    END,
    updated_at = now()
  WHERE user_id = user_profile_id;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to automatically manage project gallery visibility
DROP TRIGGER IF EXISTS project_gallery_visibility_trigger ON projects;
CREATE TRIGGER project_gallery_visibility_trigger
  AFTER INSERT OR UPDATE OR DELETE ON projects
  FOR EACH ROW EXECUTE FUNCTION update_project_gallery_visibility();

-- Function to toggle project gallery visibility (with validation)
CREATE OR REPLACE FUNCTION toggle_project_gallery_visibility(user_uuid uuid, show_gallery boolean)
RETURNS boolean AS $$
DECLARE
  project_count integer;
  can_enable boolean := false;
BEGIN
  -- Count published projects for this user
  SELECT COUNT(*)
  INTO project_count
  FROM projects
  WHERE user_id = user_uuid AND is_published = true;

  -- Can only enable if user has projects
  can_enable := project_count > 0;

  -- Update company profile
  UPDATE company_profiles
  SET 
    show_project_gallery = CASE 
      WHEN show_gallery = true AND can_enable THEN true
      ELSE false 
    END,
    updated_at = now()
  WHERE user_id = user_uuid;

  -- Return the actual state (might be different from requested if no projects)
  RETURN CASE 
    WHEN show_gallery = true AND can_enable THEN true
    ELSE false 
  END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_company_profiles_project_gallery ON company_profiles(show_project_gallery);