import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Showtime, Cinema, ClickEvent } from "@/types/cinema";
import { format, addDays } from "date-fns";

interface ShowtimeWithCinema extends Showtime {
  cinemas: Cinema;
}

/** Returns the cinema-day hour */
const getCinemaDayHour = (showTime: string): number => {
  return parseInt(showTime?.slice(0, 2) ?? "12", 10);
};

export const useShowtimes = (movieId: string, date: string) => {
  return useQuery({
    queryKey: ["showtimes", movieId, date],
    queryFn: async () => {
      // The calendar date of TOMORROW
      const nextDay = format(
        addDays(new Date(date + "T00:00:00"), 1),
        "yyyy-MM-dd"
      );

      // ── Query 1: Daytime + evening shows for selected date (04:00 to 23:59) ──
      const { data: dayData, error: dayError } = await supabase
        .from("showtimes")
        .select(`*, cinemas (*)`)
        .eq("movie_id", movieId)
        .eq("show_date", date)
        .gte("show_time", "04:00:00");

      if (dayError) throw dayError;

      // ── Query 2: Late-night shows (00:00 to 03:59) stored under TOMORROW ──
      const { data: nightData, error: nightError } = await supabase
        .from("showtimes")
        .select(`*, cinemas (*)`)
        .eq("movie_id", movieId)
        .eq("show_date", nextDay)
        .lt("show_time", "04:00:00");

      if (nightError) throw nightError;

      // Deduplicate in case of bad database rows
      const seen = new Set<string>();
      const allShowtimes: ShowtimeWithCinema[] = [];

      for (const st of [...(dayData || []), ...(nightData || [])]) {
        const key = `${st.cinema_id}-${st.show_date}-${st.show_time}-${st.screen_type}-${st.branch || ""}`;
        if (!seen.has(key)) {
          seen.add(key);
          allShowtimes.push(st as ShowtimeWithCinema);
        }
      }

      return allShowtimes;
    },
    enabled: !!movieId && !!date,
  });
};

export const useCinemas = () => {
  return useQuery({
    queryKey: ["cinemas"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cinemas")
        .select("*")
        .order("name");

      if (error) throw error;
      return data as Cinema[];
    },
  });
};

export const useRecordClick = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (clickEvent: ClickEvent) => {
      const { data, error } = await supabase
        .from("click_events")
        .insert([clickEvent]);

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["click_events"] });
    },
  });
};

export function useAvailableDates(movieId: string) {
  const today = format(new Date(), "yyyy-MM-dd");

  return useQuery({
    queryKey: ["available-dates", movieId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("showtimes")
        .select("show_date, show_time")
        .eq("movie_id", movieId)
        .gte("show_date", today);

      if (error) throw error;

      const cinemaDays = new Set<string>();

      for (const row of data ?? []) {
        if (!row.show_date || !row.show_time) continue;

        const hour = getCinemaDayHour(row.show_time);

        if (hour < 4) {
          // Late-night (00:00 - 03:59) belongs to the PREVIOUS day
          const prevDay = format(
            addDays(new Date(row.show_date + "T00:00:00"), -1),
            "yyyy-MM-dd"
          );
          if (prevDay >= today) {
            cinemaDays.add(prevDay);
          }
        } else {
          // Regular show belongs to its CURRENT day
          cinemaDays.add(row.show_date);
        }
      }

      return cinemaDays;
    },
    enabled: !!movieId,
    staleTime: 5 * 60 * 1000,
  });
}