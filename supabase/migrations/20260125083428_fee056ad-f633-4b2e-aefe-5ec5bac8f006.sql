-- Add genre column to movies table
ALTER TABLE public.movies ADD COLUMN IF NOT EXISTS genre text;

-- Optional: Remove rating column if no longer needed
-- ALTER TABLE public.movies DROP COLUMN IF EXISTS rating;