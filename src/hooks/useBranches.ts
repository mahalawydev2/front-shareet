import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Branch {
  id: string;
  cinema_id: string;
  name: string;
  name_en: string | null;
  location: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Cinema {
  id: string;
  name: string;
  logo_url: string | null;
  website_url: string | null;
  last_scrape_status: string | null;
  last_scrape_at: string | null;
  scrape_error: string | null;
  screen_types: string[] | null;
  created_at: string;
}

export interface CinemaScrapeResult {
  id: string;
  run_id: string;
  cinema_id: string;
  status: string;
  movies_found: number;
  showtimes_found: number;
  error_message: string | null;
  started_at: string;
  completed_at: string | null;
  created_at: string;
}

export const useCinemasWithStatus = () => {
  return useQuery({
    queryKey: ["cinemas-with-status"],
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

export const useBranches = (cinemaId?: string) => {
  return useQuery({
    queryKey: ["branches", cinemaId],
    queryFn: async () => {
      let query = supabase
        .from("branches")
        .select("*")
        .order("name");

      if (cinemaId) {
        query = query.eq("cinema_id", cinemaId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Branch[];
    },
  });
};

export const useCinemaScrapeResults = (runId?: string) => {
  return useQuery({
    queryKey: ["cinema-scrape-results", runId],
    queryFn: async () => {
      let query = supabase
        .from("cinema_scrape_results")
        .select(`
          *,
          cinemas:cinema_id (name, logo_url)
        `)
        .order("created_at", { ascending: false })
        .limit(20);

      if (runId) {
        query = query.eq("run_id", runId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: true,
  });
};

export const useAddBranch = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (branch: { cinema_id: string; name: string; name_en?: string; location?: string }) => {
      const { data, error } = await supabase
        .from("branches")
        .insert([branch])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["branches"] });
    },
  });
};

export const useUpdateBranch = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; name?: string; name_en?: string; location?: string; is_active?: boolean }) => {
      const { data, error } = await supabase
        .from("branches")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["branches"] });
    },
  });
};

export const useDeleteBranch = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("branches")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["branches"] });
    },
  });
};

export const useRunCinemaScraper = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (cinemaName?: string) => {
      const { data, error } = await supabase.functions.invoke("cinema-scraper", {
        body: cinemaName ? { cinema_name: cinemaName } : undefined,
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bot-runs"] });
      queryClient.invalidateQueries({ queryKey: ["bot-logs"] });
      queryClient.invalidateQueries({ queryKey: ["cinemas-with-status"] });
      queryClient.invalidateQueries({ queryKey: ["cinema-scrape-results"] });
      queryClient.invalidateQueries({ queryKey: ["movies"] });
      queryClient.invalidateQueries({ queryKey: ["showtimes"] });
    },
  });
};
