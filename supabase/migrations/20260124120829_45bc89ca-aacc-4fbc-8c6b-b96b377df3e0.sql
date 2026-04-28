-- إضافة حقل الفرع لجدول أوقات العرض
ALTER TABLE public.showtimes 
ADD COLUMN branch text;

-- تحديث البيانات التجريبية بفروع مختلفة
UPDATE public.showtimes 
SET branch = 'الأفنيوز'
WHERE show_time = '18:30:00';

UPDATE public.showtimes 
SET branch = '360 مول'
WHERE show_time = '21:00:00';

UPDATE public.showtimes 
SET branch = 'الكوت'
WHERE show_time = '15:00:00';

UPDATE public.showtimes 
SET branch = 'الفحيحيل'
WHERE show_time = '19:30:00';