-- جدول لتتبع عمليات البوت
CREATE TABLE public.bot_runs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'success', 'failed')),
  movies_added INTEGER DEFAULT 0,
  movies_updated INTEGER DEFAULT 0,
  showtimes_added INTEGER DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- جدول لسجل نشاط البوت
CREATE TABLE public.bot_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  run_id UUID REFERENCES public.bot_runs(id) ON DELETE CASCADE,
  log_type TEXT NOT NULL CHECK (log_type IN ('info', 'success', 'warning', 'error')),
  message TEXT NOT NULL,
  movie_title TEXT,
  cinema_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- إضافة حقل is_sold_out لجدول أوقات العرض
ALTER TABLE public.showtimes 
ADD COLUMN is_sold_out BOOLEAN DEFAULT false;

-- إضافة حقل affiliate_link لجدول أوقات العرض (الرابط مع معرف الأفلييت)
ALTER TABLE public.showtimes 
ADD COLUMN affiliate_link TEXT;

-- تفعيل RLS
ALTER TABLE public.bot_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bot_logs ENABLE ROW LEVEL SECURITY;

-- سياسات القراءة للجميع
CREATE POLICY "Anyone can view bot runs" ON public.bot_runs FOR SELECT USING (true);
CREATE POLICY "Anyone can view bot logs" ON public.bot_logs FOR SELECT USING (true);

-- سياسات الإدراج (للـ Edge Functions)
CREATE POLICY "Service can insert bot runs" ON public.bot_runs FOR INSERT WITH CHECK (true);
CREATE POLICY "Service can update bot runs" ON public.bot_runs FOR UPDATE USING (true);
CREATE POLICY "Service can insert bot logs" ON public.bot_logs FOR INSERT WITH CHECK (true);

-- تحديث سياسات showtimes للسماح بالتعديل
CREATE POLICY "Service can insert showtimes" ON public.showtimes FOR INSERT WITH CHECK (true);
CREATE POLICY "Service can update showtimes" ON public.showtimes FOR UPDATE USING (true);