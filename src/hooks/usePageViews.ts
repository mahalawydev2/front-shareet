import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

// Generate or retrieve a unique visitor ID
const getVisitorId = (): string => {
  const storageKey = "cinema_visitor_id";
  let visitorId = localStorage.getItem(storageKey);
  
  if (!visitorId) {
    visitorId = `v_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
    localStorage.setItem(storageKey, visitorId);
  }
  
  return visitorId;
};

// Hook to track page views
export const useTrackPageView = () => {
  useEffect(() => {
    const trackView = async () => {
      try {
        const visitorId = getVisitorId();
        await supabase.from("page_views").insert({
          visitor_id: visitorId,
          page_path: window.location.pathname,
          referrer: document.referrer || null,
          user_agent: navigator.userAgent,
        });
      } catch (error) {
        console.error("Error tracking page view:", error);
      }
    };
    
    trackView();
  }, []);
};

// Hook to get unique visitors count
export const useUniqueVisitors = () => {
  return useQuery({
    queryKey: ["analytics", "unique-visitors"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("page_views")
        .select("visitor_id");
      
      if (error) throw error;
      
      const uniqueVisitors = new Set(data.map((view) => view.visitor_id));
      return uniqueVisitors.size;
    },
  });
};

// Hook to get page views over time (last 30 days)
export const usePageViewsOverTime = () => {
  return useQuery({
    queryKey: ["analytics", "views-over-time"],
    queryFn: async () => {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const { data, error } = await supabase
        .from("page_views")
        .select("created_at")
        .gte("created_at", thirtyDaysAgo.toISOString());
      
      if (error) throw error;
      
      // Group by date
      const counts: Record<string, number> = {};
      data.forEach((view) => {
        const date = new Date(view.created_at).toLocaleDateString("ar-EG", {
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
