-- Create storage bucket for project media
INSERT INTO storage.buckets (id, name, public)
VALUES ('project-media', 'project-media', true);

-- Set up RLS policies for project media bucket
CREATE POLICY "Users can upload their own project media"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'project-media' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own project media"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'project-media' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own project media"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'project-media' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Anyone can view project media"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'project-media');