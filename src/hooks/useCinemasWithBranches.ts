import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Cinema, Branch } from "@/hooks/useBranches";  

export interface CinemaWithBranches extends Cinema {
  branches: Branch[];
}

export const useCinemasWithBranches = () => {
  return useQuery({
    queryKey: ["cinemas-with-branches"],
    queryFn: async () => {
      const [{ data: cinemas, error: cError }, { data: branches, error: bError }] =
        await Promise.all([
          supabase.from("cinemas").select("*").order("name"),
          supabase.from("branches").select("*").eq("is_active", true).order("name"),
        ]);

      if (cError) throw cError;
      if (bError) throw bError;

      const result: CinemaWithBranches[] = (cinemas || []).map((cinema) => ({
        ...cinema,
        branches: (branches || []).filter((b) => b.cinema_id === cinema.id),
      }));

      return result.filter((c) => c.branches.length > 0);
    },
    staleTime: 5 * 60 * 1000,
  });
};

export const useMovieIdsByBranch = (
  cinemaId: string | null,
  branchId: string | null
) => {
  return useQuery({
    queryKey: ["movie-ids-by-branch", cinemaId, branchId],
    queryFn: async () => {
      const allData: any[] = [];
      let page = 0;
      const pageSize = 1000;
      let hasMore = true;

      // Loop to bypass the Supabase 1000 row limit
      while (hasMore) {
        let query = supabase.from("showtimes").select("movie_id");

        if (branchId) {
          query = query.eq("branch_id", branchId);
        } else if (cinemaId) {
          query = query.eq("cinema_id", cinemaId);
        }

        const { data, error } = await query.range(page * pageSize, (page + 1) * pageSize - 1);
        if (error) throw error;

        if (data && data.length > 0) {
          allData.push(...data);
        }

        // If data returns fewer rows than the page size, we've hit the end
        if (!data || data.length < pageSize) {
          hasMore = false;
        } else {
          page++;
        }
      }

      return new Set(allData.map((row) => row.movie_id as string));
    },
    enabled: !!(cinemaId || branchId),
    staleTime: 2 * 60 * 1000,
  });
};

export const useShowtimeCounts = (
  cinemaId: string | null,
  branchId: string | null
) => {
  return useQuery({
    queryKey: ["showtime-counts", cinemaId, branchId],
    queryFn: async () => {
      const allData: any[] = [];
      let page = 0;
      const pageSize = 1000;
      let hasMore = true;

      // Loop to bypass the Supabase 1000 row limit to get accurate sorting counts
      while (hasMore) {
        let query = supabase.from("showtimes").select("movie_id");

        if (branchId) {
          query = query.eq("branch_id", branchId);
        } else if (cinemaId) {
          query = query.eq("cinema_id", cinemaId);
        }

        const { data, error } = await query.range(page * pageSize, (page + 1) * pageSize - 1);
        if (error) throw error;

        if (data && data.length > 0) {
          allData.push(...data);
        }

        if (!data || data.length < pageSize) {
          hasMore = false;
        } else {
          page++;
        }
      }

      // Count showtimes per movie
      const counts = new Map<string, number>();
      for (const row of allData) {
        const id = row.movie_id as string;
        counts.set(id, (counts.get(id) || 0) + 1);
      }
      return counts;
    },
    staleTime: 2 * 60 * 1000,
  });
};