import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Movie } from "@/types/cinema";

export const useMovies = (nowShowing?: boolean) => {
  return useQuery({
    queryKey: ["movies", nowShowing],
    queryFn: async () => {
      let query = supabase.from("movies").select("*");

      if (nowShowing !== undefined) {
        query = query.eq("is_now_showing", nowShowing);
      }

      const { data, error } = await query.order("created_at", {
        ascending: false,
      });

      if (error) throw error;
      return data as Movie[];
    },
  });
};

export const useNowShowingMovies = () => useMovies(true);
export const useComingSoonMovies = () => useMovies(false);
export const useAllMovies = () => useMovies(undefined);

export const useTrendingMovies = () => {
  return useQuery({
    queryKey: ["movies", "trending"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("movies")
        .select("*")
        .eq("is_trending", true)
        .eq("is_now_showing", true)
        .order("rating", { ascending: false });

      if (error) throw error;
      return data as Movie[];
    },
  });
};

export const useMovie = (id: string) => {
  return useQuery({
    queryKey: ["movie", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("movies")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;
      return data as Movie;
    },
    enabled: !!id,
  });
};