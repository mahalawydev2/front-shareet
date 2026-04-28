-- إضافة حقل العمر المناسب لجدول الأفلام
ALTER TABLE public.movies 
ADD COLUMN age_rating text;

-- تحديث الأفلام الموجودة بتصنيفات عمرية
UPDATE public.movies SET age_rating = '+13' WHERE title LIKE '%قلب%';
UPDATE public.movies SET age_rating = '+18' WHERE title LIKE '%ظلام%';
UPDATE public.movies SET age_rating = 'عائلي' WHERE title LIKE '%مغامرة%';
UPDATE public.movies SET age_rating = '+15' WHERE age_rating IS NULL;