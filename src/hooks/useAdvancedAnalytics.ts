import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

// Hook to get clicks by branch
export const useClicksByBranch = () => {
  return useQuery({
    queryKey: ["analytics", "by-branch"],
    queryFn: async () => {
      // Get click events with showtime branch info
      const { data: clicks, error } = await supabase
        .from("click_events")
        .select(`
          showtime_id,
          cinema_name
        `);
      
      if (error) throw error;
      
      // Get showtimes to map branch info
      const { data: showtimes, error: showtimeError } = await supabase
        .from("showtimes")
        .select("id, branch");
      
      if (showtimeError) throw showtimeError;
      
      const showtimeMap = new Map(showtimes.map(s => [s.id, s.branch]));
      
      const counts: Record<string, number> = {};
      clicks.forEach((click) => {
        const branch = click.showtime_id 
          ? showtimeMap.get(click.showtime_id) || "غير محدد"
          : "غير محدد";
        counts[branch] = (counts[branch] || 0) + 1;
      });
      
      return Object.entries(counts)
        .map(([name, value]) => ({ name, value }))
        .filter(item => item.name !== "غير محدد")
        .sort((a, b) => b.value - a.value)
        .slice(0, 10);
    },
  });
};

// Hook to get clicks over time (last 30 days)
export const useClicksOverTime = () => {
  return useQuery({
    queryKey: ["analytics", "clicks-over-time"],
    queryFn: async () => {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const { data, error } = await supabase
        .from("click_events")
        .select("clicked_at")
        .gte("clicked_at", thirtyDaysAgo.toISOString());
      
      if (error) throw error;
      
      const counts: Record<string, number> = {};
      data.forEach((click) => {
        const date = new Date(click.clicked_at).toLocaleDateString("ar-EG", {
          month: "short",
          day: "numeric",
        });
        counts[date] = (counts[date] || 0) + 1;
      });
      
      return Object.entries(counts).map(([date, count]) => ({
        date,
        count,
      }));
    },
  });
};

// Hook to get top movies with full details
export const useTopMoviesDetailed = (limit: number = 10, days: number = 7) => {
  return useQuery({
    queryKey: ["analytics", "top-movies-detailed", limit, days],
    queryFn: async () => {
      const since = new Date();
      since.setDate(since.getDate() - days);

      const { data, error } = await supabase
        .from("click_events")
        .select("movie_title, movie_id, cinema_name")
        .gte("clicked_at", since.toISOString());
      
      if (error) throw error;
      
      const movieCounts: Record<string, { 
        title: string; 
        clicks: number; 
        cinemas: Set<string>;
      }> = {};
      
      data.forEach((click) => {
        if (click.movie_title) {
          if (!movieCounts[click.movie_title]) {
            movieCounts[click.movie_title] = {
              title: click.movie_title,
              clicks: 0,
              cinemas: new Set(),
            };
          }
          movieCounts[click.movie_title].clicks++;
          if (click.cinema_name) {
            movieCounts[click.movie_title].cinemas.add(click.cinema_name);
          }
        }
      });
      
      return Object.values(movieCounts)
        .map(movie => ({
          title: movie.title,
          clicks: movie.clicks,
          cinemaCount: movie.cinemas.size,
        }))
        .sort((a, b) => b.clicks - a.clicks)
        .slice(0, limit);
    },
  });
};

// Hook to get all analytics data for export
export const useExportAnalytics = () => {
  return useQuery({
    queryKey: ["analytics", "export-data"],
    queryFn: async () => {
      // Get all click events
      const { data: clicks, error: clicksError } = await supabase
        .from("click_events")
        .select("*")
        .order("clicked_at", { ascending: false });
      
      if (clicksError) throw clicksError;
      
      // Get unique visitors count
      const { data: pageViews, error: viewsError } = await supabase
        .from("page_views")
        .select("visitor_id");
      
      if (viewsError) throw viewsError;
      
      const uniqueVisitors = new Set(pageViews.map(v => v.visitor_id)).size;
      
      // Get showtimes for branch info
      const { data: showtimes, error: showtimeError } = await supabase
        .from("showtimes")
        .select("id, branch");
      
      if (showtimeError) throw showtimeError;
      
      const showtimeMap = new Map(showtimes.map(s => [s.id, s.branch]));
      
      return {
        totalClicks: clicks.length,
        uniqueVisitors,
        clicks: clicks.map(click => ({
          ...click,
          branch: click.showtime_id ? showtimeMap.get(click.showtime_id) || "" : "",
        })),
      };
    },
    enabled: false, // Only run when needed
  });
};
