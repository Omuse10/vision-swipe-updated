-- Add branding columns to company_profiles table
DO $$
BEGIN
  -- Add brand_colors column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'company_profiles' AND column_name = 'brand_colors'
  ) THEN
    ALTER TABLE company_profiles ADD COLUMN brand_colors jsonb DEFAULT '{"primary": "#3B82F6", "secondary": "#10B981", "accent": "#F59E0B"}';
  END IF;

  -- Add font_family column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'company_profiles' AND column_name = 'font_family'
  ) THEN
    ALTER TABLE company_profiles ADD COLUMN font_family text DEFAULT 'Inter';
  END IF;
END $$;