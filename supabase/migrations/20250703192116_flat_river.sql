-- Create storage buckets for media uploads
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('timeline-images', 'timeline-images', true, 52428800, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('timeline-videos', 'timeline-videos', true, 104857600, ARRAY['video/mp4', 'video/quicktime', 'video/webm']),
  ('timeline-audio', 'timeline-audio', true, 52428800, ARRAY['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp3'])
ON CONFLICT (id) DO NOTHING;

-- Set up RLS policies for timeline media buckets

-- Timeline Images Bucket Policies
CREATE POLICY "Users can upload timeline images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'timeline-images' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update their timeline images"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'timeline-images' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their timeline images"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'timeline-images' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Anyone can view timeline images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'timeline-images');

-- Timeline Videos Bucket Policies
CREATE POLICY "Users can upload timeline videos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'timeline-videos' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update their timeline videos"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'timeline-videos' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their timeline videos"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'timeline-videos' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Anyone can view timeline videos"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'timeline-videos');

-- Timeline Audio Bucket Policies
CREATE POLICY "Users can upload timeline audio"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'timeline-audio' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update their timeline audio"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'timeline-audio' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their timeline audio"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'timeline-audio' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Anyone can view timeline audio"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'timeline-audio');