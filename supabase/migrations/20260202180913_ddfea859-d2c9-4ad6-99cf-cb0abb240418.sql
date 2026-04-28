-- Function to check if cron job exists
CREATE OR REPLACE FUNCTION public.check_cron_exists()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM cron.job WHERE jobname = 'cinema-scraper-daily'
  );
END;
$$;

-- Function to disable bot schedule
CREATE OR REPLACE FUNCTION public.disable_bot_schedule()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM cron.unschedule('cinema-scraper-daily');
EXCEPTION WHEN OTHERS THEN
  NULL;
END;
$$;

-- Function to enable bot schedule
CREATE OR REPLACE FUNCTION public.enable_bot_schedule()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  cron_command TEXT;
BEGIN
  -- First remove if exists
  PERFORM cron.unschedule('cinema-scraper-daily');
  
  cron_command := E'SELECT net.http_post(url := \'https://ojvsvltfbhxsjotarbsj.supabase.co/functions/v1/cinema-scraper\', headers := \'{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9qdnN2bHRmYmh4c2pvdGFyYnNqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjkyNDU0NzgsImV4cCI6MjA4NDgyMTQ3OH0.gyaf4RNrM3W6aiu6MHcKW5nzJDpcJExTbUR976WbJ_k"}\'::jsonb, body := \'{}\'::jsonb);';
  
  -- Schedule daily at 4:00 AM Kuwait time (1:00 AM UTC)
  PERFORM cron.schedule('cinema-scraper-daily', '0 1 * * *', cron_command);
EXCEPTION WHEN OTHERS THEN
  NULL;
END;
$$;