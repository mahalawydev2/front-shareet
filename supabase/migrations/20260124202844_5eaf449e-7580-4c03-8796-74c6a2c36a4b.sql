-- السماح بإدراج الأفلام يدوياً
CREATE POLICY "Service can insert movies" 
ON public.movies 
FOR INSERT 
WITH CHECK (true);

-- السماح بتحديث الأفلام
CREATE POLICY "Service can update movies" 
ON public.movies 
FOR UPDATE 
USING (true);

-- السماح بحذف الأفلام
CREATE POLICY "Service can delete movies" 
ON public.movies 
FOR DELETE 
USING (true);

-- السماح بحذف أوقات العرض
CREATE POLICY "Service can delete showtimes" 
ON public.showtimes 
FOR DELETE 
USING (true);