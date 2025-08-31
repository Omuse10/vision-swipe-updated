/*
  # Premium Storage and Project Gallery System

  1. New Tables
    - `user_subscriptions`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to profiles)
      - `plan` (text, subscription plan type)
      - `storage_limit_mb` (integer, storage limit in MB)
      - `storage_used_mb` (integer, current storage usage)
      - `is_active` (boolean, subscription status)
      - `expires_at` (timestamp, subscription expiry)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Updates to existing tables
    - Update projects table to include file size tracking
    - Add storage tracking for media uploads

  3. Security
    - Enable RLS on user_subscriptions table
    - Add policies for users to manage their own subscriptions
    - Add storage validation functions
*/

-- Create user_subscriptions table
CREATE TABLE IF NOT EXISTS user_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL UNIQUE,
  plan text NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'creator', 'pro', 'unlimited')),
  storage_limit_mb integer NOT NULL DEFAULT 2048,
  storage_used_mb integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  expires_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE user_subscriptions ENABLE ROW LEVEL SECURITY;

-- User subscriptions policies
CREATE POLICY "Users can manage own subscription"
  ON user_subscriptions
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Add updated_at trigger
CREATE TRIGGER update_user_subscriptions_updated_at
  BEFORE UPDATE ON user_subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Add file_size_mb column to projects table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'projects' AND column_name = 'file_size_mb'
  ) THEN
    ALTER TABLE projects ADD COLUMN file_size_mb integer DEFAULT 0;
  END IF;
END $$;

-- Function to create default subscription for new users
CREATE OR REPLACE FUNCTION create_default_subscription()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.user_subscriptions (user_id, plan, storage_limit_mb, storage_used_mb)
  VALUES (NEW.id, 'free', 2048, 0)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING 'Error creating default subscription for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update the handle_new_user function to include subscription creation
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, created_at, updated_at)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NOW(),
    NOW()
  );
  
  -- Create default subscription
  INSERT INTO public.user_subscriptions (user_id, plan, storage_limit_mb, storage_used_mb)
  VALUES (NEW.id, 'free', 2048, 0);
  
  RETURN NEW;
EXCEPTION
  WHEN unique_violation THEN
    -- Profile already exists, update it instead
    UPDATE public.profiles 
    SET 
      email = NEW.email,
      full_name = COALESCE(NEW.raw_user_meta_data->>'full_name', full_name),
      updated_at = NOW()
    WHERE id = NEW.id;
    
    -- Ensure subscription exists
    INSERT INTO public.user_subscriptions (user_id, plan, storage_limit_mb, storage_used_mb)
    VALUES (NEW.id, 'free', 2048, 0)
    ON CONFLICT (user_id) DO NOTHING;
    
    RETURN NEW;
  WHEN OTHERS THEN
    -- Log error but don't fail the signup
    RAISE WARNING 'Error creating profile/subscription for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check storage quota before upload
CREATE OR REPLACE FUNCTION check_storage_quota(user_uuid uuid, file_size_mb integer)
RETURNS boolean AS $$
DECLARE
  current_usage integer;
  storage_limit integer;
BEGIN
  SELECT storage_used_mb, storage_limit_mb
  INTO current_usage, storage_limit
  FROM user_subscriptions
  WHERE user_id = user_uuid AND is_active = true;
  
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  
  RETURN (current_usage + file_size_mb) <= storage_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update storage usage
CREATE OR REPLACE FUNCTION update_storage_usage(user_uuid uuid, file_size_mb integer)
RETURNS void AS $$
BEGIN
  UPDATE user_subscriptions
  SET 
    storage_used_mb = storage_used_mb + file_size_mb,
    updated_at = now()
  WHERE user_id = user_uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user_id ON user_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_plan ON user_subscriptions(plan);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_active ON user_subscriptions(is_active);