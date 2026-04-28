
-- Add permissions column to user_roles table
ALTER TABLE public.user_roles 
ADD COLUMN permissions text[] DEFAULT ARRAY[]::text[];

-- Comment for clarity
COMMENT ON COLUMN public.user_roles.permissions IS 'Custom permissions: banners, movies, cinemas, showtimes';
