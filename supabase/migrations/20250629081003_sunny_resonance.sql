/*
  # Update likes and comments to support timelines

  1. Changes
    - Update likes table to support timeline item type
    - Update comments table to support timeline item type
    - Update check constraints to include 'timeline' as valid item type

  2. Security
    - Maintain existing RLS policies
    - Ensure timeline support in engagement features
*/

-- Update likes table constraint to include timeline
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

  -- Add new constraint with timeline support
  ALTER TABLE likes ADD CONSTRAINT likes_item_type_check 
    CHECK (item_type IN ('year', 'month', 'gallery_item', 'timeline'));
END $$;

-- Update comments table constraint to include timeline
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

  -- Add new constraint with timeline support
  ALTER TABLE comments ADD CONSTRAINT comments_item_type_check 
    CHECK (item_type IN ('year', 'month', 'gallery_item', 'timeline'));
END $$;

-- Update bookmarks table constraint to include timeline (if not already done)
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

  -- Add new constraint with timeline support
  ALTER TABLE bookmarks ADD CONSTRAINT bookmarks_type_check 
    CHECK (type IN ('year', 'month', 'gallery_item', 'timeline'));
END $$;