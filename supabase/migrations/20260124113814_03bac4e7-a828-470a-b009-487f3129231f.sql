-- جدول الأفلام
CREATE TABLE public.movies (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  poster_url TEXT NOT NULL,
  trailer_url TEXT,
  rating DECIMAL(2,1) DEFAULT 0,
  story TEXT,
  duration_minutes INTEGER,
  is_now_showing BOOLEAN DEFAULT true,
  is_trending BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- جدول السينمات
CREATE TABLE public.cinemas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  logo_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- جدول أوقات العرض
CREATE TABLE public.showtimes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  movie_id UUID NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  cinema_id UUID NOT NULL REFERENCES public.cinemas(id) ON DELETE CASCADE,
  show_date DATE NOT NULL,
  show_time TIME NOT NULL,
  booking_link TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- جدول تسجيل النقرات للتحليلات
CREATE TABLE public.click_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  movie_id UUID REFERENCES public.movies(id) ON DELETE SET NULL,
  cinema_id UUID REFERENCES public.cinemas(id) ON DELETE SET NULL,
  showtime_id UUID REFERENCES public.showtimes(id) ON DELETE SET NULL,
  movie_title TEXT,
  cinema_name TEXT,
  show_time TEXT,
  clicked_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- تفعيل RLS
ALTER TABLE public.movies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cinemas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.showtimes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.click_events ENABLE ROW LEVEL SECURITY;

-- سياسات القراءة العامة للأفلام والسينمات وأوقات العرض
CREATE POLICY "Anyone can view movies" ON public.movies FOR SELECT USING (true);
CREATE POLICY "Anyone can view cinemas" ON public.cinemas FOR SELECT USING (true);
CREATE POLICY "Anyone can view showtimes" ON public.showtimes FOR SELECT USING (true);

-- سماح للجميع بإضافة أحداث النقر (للتحليلات)
CREATE POLICY "Anyone can insert click events" ON public.click_events FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can view click events" ON public.click_events FOR SELECT USING (true);

-- إضافة بيانات تجريبية للسينمات
INSERT INTO public.cinemas (name, logo_url) VALUES
  ('سينسكيب', 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=200'),
  ('ڤوكس سينما', 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=200'),
  ('غراند سينما', 'https://images.unsplash.com/photo-1595769816263-9b910be24d5f?w=200');

-- إضافة بيانات تجريبية للأفلام
INSERT INTO public.movies (title, poster_url, trailer_url, rating, story, duration_minutes, is_now_showing, is_trending) VALUES
  ('المغامرة الكبرى', 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=400', 'https://youtube.com/watch?v=example1', 8.5, 'قصة مثيرة عن مغامرة لا تُنسى في أعماق الصحراء العربية', 120, true, true),
  ('ليلة في دبي', 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=400', 'https://youtube.com/watch?v=example2', 7.8, 'دراما رومانسية تدور أحداثها في قلب مدينة دبي الساحرة', 95, true, true),
  ('الفارس الأخير', 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=400', 'https://youtube.com/watch?v=example3', 9.0, 'ملحمة تاريخية عن آخر الفرسان في العصور الوسطى', 150, true, false),
  ('أسرار المحيط', 'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=400', 'https://youtube.com/watch?v=example4', 8.2, 'وثائقي مذهل يستكشف أعماق المحيط وكائناته الغامضة', 90, true, false),
  ('مدينة الأحلام', 'https://images.unsplash.com/photo-1594909122845-11baa439b7bf?w=400', 'https://youtube.com/watch?v=example5', 7.5, 'قصة ملهمة عن شاب يسعى لتحقيق حلمه في المدينة الكبيرة', 110, false, false),
  ('رحلة إلى القمر', 'https://images.unsplash.com/photo-1518676590629-3dcbd9c5a5c9?w=400', 'https://youtube.com/watch?v=example6', 8.8, 'مغامرة خيال علمي مثيرة إلى الفضاء الخارجي', 130, false, false);