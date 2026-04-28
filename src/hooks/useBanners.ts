import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface Banner {
  id: string;
  image_url: string;
  link_url: string | null;
  title: string | null;
  description: string | null;
  start_date: string;
  end_date: string;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface BannerClick {
  id: string;
  banner_id: string;
  banner_title: string | null;
  link_url: string | null;
  clicked_at: string;
}

export const useActiveBanners = () => {
  return useQuery({
    queryKey: ["banners", "active"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("banners")
        .select("*")
        .order("display_order", { ascending: true });

      if (error) throw error;
      return data as Banner[];
    },
  });
};

export const useAllBanners = () => {
  return useQuery({
    queryKey: ["banners", "all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("banners")
        .select("*")
        .order("display_order", { ascending: true });

      if (error) throw error;
      return data as Banner[];
    },
  });
};

export const useBannerClicks = () => {
  return useQuery({
    queryKey: ["banner-clicks"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("banner_clicks")
        .select("*")
        .order("clicked_at", { ascending: false });

      if (error) throw error;
      return data as BannerClick[];
    },
  });
};

export const useBannerClickStats = () => {
  return useQuery({
    queryKey: ["banner-click-stats"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("banner_clicks")
        .select("banner_id, banner_title");

      if (error) throw error;

      // Group by banner_id and count
      const stats: Record<string, { count: number; title: string }> = {};
      data?.forEach((click) => {
        if (click.banner_id) {
          if (!stats[click.banner_id]) {
            stats[click.banner_id] = { count: 0, title: click.banner_title || "بدون عنوان" };
          }
          stats[click.banner_id].count++;
        }
      });

      return stats;
    },
  });
};

export const useTrackBannerClick = () => {
  return useMutation({
    mutationFn: async (banner: Banner) => {
      const { error } = await supabase.from("banner_clicks").insert({
        banner_id: banner.id,
        banner_title: banner.title,
        link_url: banner.link_url,
      });

      if (error) throw error;
    },
  });
};

export const useCreateBanner = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (banner: Omit<Banner, "id" | "created_at" | "updated_at">) => {
      const { data, error } = await supabase
        .from("banners")
        .insert(banner)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["banners"] });
      toast.success("تم إضافة البانر بنجاح");
    },
    onError: (error) => {
      toast.error("فشل في إضافة البانر: " + error.message);
    },
  });
};

export const useUpdateBanner = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Banner> & { id: string }) => {
      const { data, error } = await supabase
        .from("banners")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["banners"] });
      toast.success("تم تحديث البانر بنجاح");
    },
    onError: (error) => {
      toast.error("فشل في تحديث البانر: " + error.message);
    },
  });
};

export const useDeleteBanner = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("banners")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["banners"] });
      toast.success("تم حذف البانر بنجاح");
    },
    onError: (error) => {
      toast.error("فشل في حذف البانر: " + error.message);
    },
  });
};

export const uploadBannerImage = async (file: File): Promise<string> => {
  const fileExt = file.name.split(".").pop();
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

  const { error: uploadError } = await supabase.storage
    .from("banners")
    .upload(fileName, file);

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from("banners").getPublicUrl(fileName);
  return data.publicUrl;
};
