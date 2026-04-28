-- Create storage bucket for cinema logos
INSERT INTO storage.buckets (id, name, public)
VALUES ('cinema-logos', 'cinema-logos', true);

-- Allow anyone to view logos (public bucket)
CREATE POLICY "Anyone can view cinema logos"
ON storage.objects FOR SELECT
USING (bucket_id = 'cinema-logos');

-- Allow uploads to cinema logos bucket
CREATE POLICY "Service can upload cinema logos"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'cinema-logos');

-- Allow updates to cinema logos
CREATE POLICY "Service can update cinema logos"
ON storage.objects FOR UPDATE
USING (bucket_id = 'cinema-logos');

-- Allow deletes from cinema logos
CREATE POLICY "Service can delete cinema logos"
ON storage.objects FOR DELETE
USING (bucket_id = 'cinema-logos');