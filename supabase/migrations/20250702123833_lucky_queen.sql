/*
  # Fix bookmarks table item_id column type

  1. Changes
    - Change `item_id` column from UUID to TEXT to accommodate various ID formats
    - This allows bookmarking items with different ID formats (not just UUIDs)

  2. Security
    - Maintains existing RLS policies
    - No changes to security model
*/

-- Change the item_id column from UUID to TEXT
ALTER TABLE bookmarks ALTER COLUMN item_id TYPE TEXT;