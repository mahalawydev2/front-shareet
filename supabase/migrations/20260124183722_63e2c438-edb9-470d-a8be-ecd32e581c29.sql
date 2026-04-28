-- Create banner click events table
CREATE TABLE public.banner_clicks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  banner_id UUID REFERENCES public.banners(id) ON DELETE CASCADE,
  banner_title TEXT,
  link_url TEXT,
  clicked_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.banner_clicks ENABLE ROW LEVEL SECURITY;

-- Anyone can insert click events
CREATE POLICY "Anyone can insert banner clicks"
ON public.banner_clicks
FOR INSERT
WITH CHECK (true);

-- Anyone can view banner clicks (for analytics)
CREATE POLICY "Anyone can view banner clicks"
ON public.banner_clicks
FOR SELECT
USING (true);