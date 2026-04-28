-- Drop the existing restrictive delete policy
DROP POLICY IF EXISTS "Service can delete branches" ON public.branches;

-- Create a new policy that allows anyone to delete branches
CREATE POLICY "Anyone can delete branches"
ON public.branches
FOR DELETE
USING (true);