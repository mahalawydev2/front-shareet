-- Add screen_types column to cinemas table
ALTER TABLE public.cinemas 
ADD COLUMN screen_types text[] DEFAULT ARRAY['Standard']::text[];

-- Update existing cinemas with default screen types
UPDATE public.cinemas SET screen_types = ARRAY['Standard', 'VIP', 'IMAX', 'Dolby Atmos', '4DX']::text[];