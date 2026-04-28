import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const useTotalClicks = () => {
  return useQuery({
    queryKey: ["analytics", "total"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("click_events")
        .select("*", { count: "exact", head: true });
      
      if (error) throw error;
      return count || 0;
    },
  });
};

export const useClicksByCinema = () => {
  return useQuery({
    queryKey: ["analytics", "by-cinema"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("click_events")
        .select("cinema_name");
      
      if (error) throw error;
      
      const counts: Record<string, number> = {};
      data.forEach((click) => {
        if (click.cinema_name) {
          counts[click.cinema_name] = (counts[click.cinema_name] || 0) + 1;
        }
      });
      
      return Object.entries(counts).map(([name, value]) => ({
        name,
        value,
      }));
    },
  });
};

export const useClicksByMovie = () => {
  return useQuery({
    queryKey: ["analytics", "by-movie"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("click_events")
        .select("movie_title");
      
      if (error) throw error;
      
      const counts: Record<string, number> = {};
      data.forEach((click) => {
        if (click.movie_title) {
          counts[click.movie_title] = (counts[click.movie_title] || 0) + 1;
        }
      });
      
      return Object.entries(counts)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 10);
    },
  });
};
