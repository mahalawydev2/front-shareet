import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Showtime, Cinema } from "@/types/cinema";

interface ShowtimeWithDetails extends Showtime {
  movies: { title: string; poster_url: string } | null;
  cinemas: Cinema | null;
}

export const useAllShowtimes = (movieId?: string, date?: string) => {
  return useQuery({
    queryKey: ["showtimes", "all", movieId, date],
    queryFn: async () => {
      let query = supabase
        .from("showtimes")
        .select(`
          *,
          movies (title, poster_url),
          cinemas (*)
        `)
        .order("show_date", { ascending: true })
        .order("show_time", { ascending: true });
      
      if (movieId) {
        query = query.eq("movie_id", movieId);
      }
      
      if (date) {
        query = query.eq("show_date", date);
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      return data as ShowtimeWithDetails[];
    },
  });
};

export const useCreateShowtime = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (showtime: {
      movie_id: string;
      cinema_id: string;
      show_date: string;
      show_time: string;
      booking_link: string;
      screen_type?: string;
      branch?: string;
      branch_id?: string;
      is_sold_out?: boolean;
    }) => {
      const { data, error } = await supabase
        .from("showtimes")
        .insert([showtime])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["showtimes"] });
    },
  });
};

// إضافة أوقات عرض متعددة دفعة واحدة
export const useBulkCreateShowtimes = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (showtimes: Array<{
      movie_id: string;
      cinema_id: string;
      show_date: string;
      show_time: string;
      booking_link: string;
      screen_type?: string;
      branch?: string;
      branch_id?: string;
      is_sold_out?: boolean;
    }>) => {
      const { data, error } = await supabase
        .from("showtimes")
        .insert(showtimes)
        .select();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["showtimes"] });
    },
  });
};

export const useUpdateShowtime = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...showtime }: Partial<Showtime> & { id: string }) => {
      const { data, error } = await supabase
        .from("showtimes")
        .update(showtime)
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["showtimes"] });
    },
  });
};

export const useDeleteShowtime = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("showtimes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["showtimes"] });
    },
  });
};

export const useBulkDeleteShowtimes = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.from("showtimes").delete().in("id", ids);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["showtimes"] });
    },
  });
};
