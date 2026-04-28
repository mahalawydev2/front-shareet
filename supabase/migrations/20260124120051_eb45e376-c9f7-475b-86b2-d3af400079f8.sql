-- إضافة حقل الفرع لجدول السينمات
ALTER TABLE public.cinemas 
ADD COLUMN branch text;

-- إضافة حقل نوع الشاشة لجدول أوقات العرض (VIP, IMAX, Standard, etc.)
ALTER TABLE public.showtimes 
ADD COLUMN screen_type text DEFAULT 'Standard';

-- تحديث بيانات السينمات بالفروع والشعارات
UPDATE public.cinemas 
SET branch = 'الأفنيوز', 
    logo_url = 'https://upload.wikimedia.org/wikipedia/en/thumb/8/8e/Cinescape_logo.png/200px-Cinescape_logo.png'
WHERE name = 'سينسكيب';

UPDATE public.cinemas 
SET branch = '360 مول',
    logo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/VOX_Cinemas_logo.svg/200px-VOX_Cinemas_logo.svg.png'
WHERE name = 'ڤوكس سينما';

-- تحديث أوقات العرض بأنواع الشاشات
UPDATE public.showtimes 
SET screen_type = 'VIP'
WHERE show_time = '21:00:00';

UPDATE public.showtimes 
SET screen_type = 'IMAX'
WHERE show_time = '18:30:00';