-- Allow updating cinemas (for admin logo management)
CREATE POLICY "Service can update cinemas" 
ON public.cinemas 
FOR UPDATE 
USING (true);