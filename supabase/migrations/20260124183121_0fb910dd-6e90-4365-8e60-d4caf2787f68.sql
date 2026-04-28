-- Create banners table for manual hero carousel management
CREATE TABLE public.banners (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  image_url TEXT NOT NULL,
  link_url TEXT,
  title TEXT,
  description TEXT,
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date DATE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;

-- Anyone can view active banners
CREATE POLICY "Anyone can view active banners"
ON public.banners
FOR SELECT
USING (is_active = true AND CURRENT_DATE BETWEEN start_date AND end_date);

-- Service can manage banners
CREATE POLICY "Service can insert banners"
ON public.banners
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Service can update banners"
ON public.banners
FOR UPDATE
USING (true);

CREATE POLICY "Service can delete banners"
ON public.banners
FOR DELETE
USING (true);

-- Create storage bucket for banner images
INSERT INTO storage.buckets (id, name, public) VALUES ('banners', 'banners', true);

-- Storage policies for banner images
CREATE POLICY "Anyone can view banner images"
ON storage.objects
FOR SELECT
USING (bucket_id = 'banners');

CREATE POLICY "Service can upload banner images"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'banners');

CREATE POLICY "Service can update banner images"
ON storage.objects
FOR UPDATE
USING (bucket_id = 'banners');

CREATE POLICY "Service can delete banner images"
ON storage.objects
FOR DELETE
USING (bucket_id = 'banners');