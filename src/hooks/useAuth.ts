import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";

export type AppRole = "admin" | "moderator";
export type Permission = "banners" | "movies" | "cinemas" | "showtimes";

export const ALL_PERMISSIONS: Permission[] = ["banners", "movies", "cinemas", "showtimes"];

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const fetchRole = async (userId: string) => {
      try {
        const { data } = await supabase
          .from("user_roles")
          .select("role, permissions")
          .eq("user_id", userId)
          .maybeSingle();
        if (mounted) {
          setRole(data?.role as AppRole | null);
          setPermissions((data?.permissions as Permission[]) || []);
        }
      } catch {
        if (mounted) {
          setRole(null);
          setPermissions([]);
        }
      }
    };

    // Set up auth listener first
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (!mounted) return;
        const currentUser = session?.user ?? null;
        setUser(currentUser);

        if (currentUser) {
          // Use setTimeout to avoid Supabase deadlock on simultaneous calls
          setTimeout(async () => {
            await fetchRole(currentUser.id);
            if (mounted) setLoading(false);
          }, 0);
        } else {
          setRole(null);
          setPermissions([]);
          setLoading(false);
        }
      }
    );

    // Check initial session
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!mounted) return;
      const currentUser = session?.user ?? null;
      setUser(currentUser);

      if (currentUser) {
        await fetchRole(currentUser.id);
      }
      if (mounted) setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    // Clear state immediately
    setUser(null);
    setRole(null);
    setPermissions([]);
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
      // Ignore
    }
    // Force clear all supabase auth storage
    const storageKeys = Object.keys(localStorage).filter(
      (key) => key.startsWith('sb-') || key.includes('supabase')
    );
    storageKeys.forEach((key) => localStorage.removeItem(key));
    // Reload to reset all state
    window.location.reload();
  };

  const hasPermission = (permission: Permission) => {
    if (role === "admin") return true;
    return permissions.includes(permission);
  };

  return { user, role, permissions, loading, signOut, isAdmin: role === "admin", isModerator: role === "moderator", hasAccess: role === "admin" || role === "moderator", hasPermission };
};
