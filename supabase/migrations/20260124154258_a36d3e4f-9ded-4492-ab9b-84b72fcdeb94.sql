-- إنشاء جدول الأفرع
CREATE TABLE public.branches (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  cinema_id UUID NOT NULL REFERENCES public.cinemas(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  name_en TEXT,
  location TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(cinema_id, name)
);

-- تفعيل RLS
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;

-- سياسات الأمان
CREATE POLICY "Anyone can view branches" ON public.branches FOR SELECT USING (true);
CREATE POLICY "Service can insert branches" ON public.branches FOR INSERT WITH CHECK (true);
CREATE POLICY "Service can update branches" ON public.branches FOR UPDATE USING (true);
CREATE POLICY "Service can delete branches" ON public.branches FOR DELETE USING (true);

-- إضافة عمود لتتبع حالة السحب لكل سينما
ALTER TABLE public.cinemas ADD COLUMN IF NOT EXISTS last_scrape_status TEXT DEFAULT 'pending';
ALTER TABLE public.cinemas ADD COLUMN IF NOT EXISTS last_scrape_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.cinemas ADD COLUMN IF NOT EXISTS scrape_error TEXT;
ALTER TABLE public.cinemas ADD COLUMN IF NOT EXISTS website_url TEXT;

-- تحديث جدول bot_runs لإضافة تفاصيل كل سينما
CREATE TABLE public.cinema_scrape_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  run_id UUID REFERENCES public.bot_runs(id) ON DELETE CASCADE,
  cinema_id UUID REFERENCES public.cinemas(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending',
  movies_found INTEGER DEFAULT 0,
  showtimes_found INTEGER DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.cinema_scrape_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view cinema scrape results" ON public.cinema_scrape_results FOR SELECT USING (true);
CREATE POLICY "Service can insert cinema scrape results" ON public.cinema_scrape_results FOR INSERT WITH CHECK (true);
CREATE POLICY "Service can update cinema scrape results" ON public.cinema_scrape_results FOR UPDATE USING (true);

-- تحديث الـ showtimes لربطها بجدول الأفرع
ALTER TABLE public.showtimes ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES public.branches(id);

-- إنشاء دالة لتنظيف العروض القديمة
CREATE OR REPLACE FUNCTION public.cleanup_old_showtimes()
RETURNS void AS $$
BEGIN
  DELETE FROM public.showtimes WHERE show_date < CURRENT_DATE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;