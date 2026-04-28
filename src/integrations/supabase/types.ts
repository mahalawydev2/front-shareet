export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      // Inside Database > public > Tables, add:

      experience_prices: {
        Row: {
          id: string
          chain_key: string
          screen_type: string
          price: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          chain_key: string
          screen_type: string
          price: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          chain_key?: string
          screen_type?: string
          price?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      banner_clicks: {
        Row: {
          banner_id: string | null
          banner_title: string | null
          clicked_at: string
          id: string
          link_url: string | null
        }
        Insert: {
          banner_id?: string | null
          banner_title?: string | null
          clicked_at?: string
          id?: string
          link_url?: string | null
        }
        Update: {
          banner_id?: string | null
          banner_title?: string | null
          clicked_at?: string
          id?: string
          link_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "banner_clicks_banner_id_fkey"
            columns: ["banner_id"]
            isOneToOne: false
            referencedRelation: "banners"
            referencedColumns: ["id"]
          },
        ]
      }
      banners: {
        Row: {
          created_at: string
          description: string | null
          display_order: number | null
          end_date: string
          id: string
          image_url: string
          is_active: boolean | null
          link_url: string | null
          start_date: string
          title: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number | null
          end_date: string
          id?: string
          image_url: string
          is_active?: boolean | null
          link_url?: string | null
          start_date?: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number | null
          end_date?: string
          id?: string
          image_url?: string
          is_active?: boolean | null
          link_url?: string | null
          start_date?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      bot_logs: {
        Row: {
          cinema_name: string | null
          created_at: string
          id: string
          log_type: string
          message: string
          movie_title: string | null
          run_id: string | null
        }
        Insert: {
          cinema_name?: string | null
          created_at?: string
          id?: string
          log_type: string
          message: string
          movie_title?: string | null
          run_id?: string | null
        }
        Update: {
          cinema_name?: string | null
          created_at?: string
          id?: string
          log_type?: string
          message?: string
          movie_title?: string | null
          run_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bot_logs_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "bot_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_runs: {
        Row: {
          completed_at: string | null
          created_at: string
          error_message: string | null
          id: string
          movies_added: number | null
          movies_updated: number | null
          showtimes_added: number | null
          started_at: string
          status: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          movies_added?: number | null
          movies_updated?: number | null
          showtimes_added?: number | null
          started_at?: string
          status?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          movies_added?: number | null
          movies_updated?: number | null
          showtimes_added?: number | null
          started_at?: string
          status?: string
        }
        Relationships: []
      }
      branches: {
        Row: {
          cinema_id: string
          created_at: string
          id: string
          is_active: boolean | null
          location: string | null
          name: string
          name_en: string | null
        }
        Insert: {
          cinema_id: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          location?: string | null
          name: string
          name_en?: string | null
        }
        Update: {
          cinema_id?: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          location?: string | null
          name?: string
          name_en?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "branches_cinema_id_fkey"
            columns: ["cinema_id"]
            isOneToOne: false
            referencedRelation: "cinemas"
            referencedColumns: ["id"]
          },
        ]
      }
      cinema_scrape_results: {
        Row: {
          cinema_id: string | null
          completed_at: string | null
          created_at: string
          error_message: string | null
          id: string
          movies_found: number | null
          run_id: string | null
          showtimes_found: number | null
          started_at: string | null
          status: string
        }
        Insert: {
          cinema_id?: string | null
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          movies_found?: number | null
          run_id?: string | null
          showtimes_found?: number | null
          started_at?: string | null
          status?: string
        }
        Update: {
          cinema_id?: string | null
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          movies_found?: number | null
          run_id?: string | null
          showtimes_found?: number | null
          started_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "cinema_scrape_results_cinema_id_fkey"
            columns: ["cinema_id"]
            isOneToOne: false
            referencedRelation: "cinemas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cinema_scrape_results_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "bot_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      cinemas: {
        Row: {
          branch: string | null
          created_at: string
          id: string
          last_scrape_at: string | null
          last_scrape_status: string | null
          logo_url: string | null
          name: string
          scrape_error: string | null
          screen_types: string[] | null
          website_url: string | null
        }
        Insert: {
          branch?: string | null
          created_at?: string
          id?: string
          last_scrape_at?: string | null
          last_scrape_status?: string | null
          logo_url?: string | null
          name: string
          scrape_error?: string | null
          screen_types?: string[] | null
          website_url?: string | null
        }
        Update: {
          branch?: string | null
          created_at?: string
          id?: string
          last_scrape_at?: string | null
          last_scrape_status?: string | null
          logo_url?: string | null
          name?: string
          scrape_error?: string | null
          screen_types?: string[] | null
          website_url?: string | null
        }
        Relationships: []
      }
      click_events: {
        Row: {
          cinema_id: string | null
          cinema_name: string | null
          clicked_at: string
          id: string
          movie_id: string | null
          movie_title: string | null
          show_time: string | null
          showtime_id: string | null
        }
        Insert: {
          cinema_id?: string | null
          cinema_name?: string | null
          clicked_at?: string
          id?: string
          movie_id?: string | null
          movie_title?: string | null
          show_time?: string | null
          showtime_id?: string | null
        }
        Update: {
          cinema_id?: string | null
          cinema_name?: string | null
          clicked_at?: string
          id?: string
          movie_id?: string | null
          movie_title?: string | null
          show_time?: string | null
          showtime_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "click_events_cinema_id_fkey"
            columns: ["cinema_id"]
            isOneToOne: false
            referencedRelation: "cinemas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "click_events_movie_id_fkey"
            columns: ["movie_id"]
            isOneToOne: false
            referencedRelation: "movies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "click_events_showtime_id_fkey"
            columns: ["showtime_id"]
            isOneToOne: false
            referencedRelation: "showtimes"
            referencedColumns: ["id"]
          },
        ]
      }
      movies: {
        Row: {
          age_rating: string | null
          created_at: string
          duration_minutes: number | null
          genre: string | null
          id: string
          is_now_showing: boolean | null
          is_trending: boolean | null
          language: string | null
          poster_url: string
          rating: number | null
          story: string | null
          title: string
          trailer_url: string | null
        }
        Insert: {
          age_rating?: string | null
          created_at?: string
          duration_minutes?: number | null
          genre?: string | null
          id?: string
          is_now_showing?: boolean | null
          is_trending?: boolean | null
          language?: string | null
          poster_url: string
          rating?: number | null
          story?: string | null
          title: string
          trailer_url?: string | null
        }
        Update: {
          age_rating?: string | null
          created_at?: string
          duration_minutes?: number | null
          genre?: string | null
          id?: string
          is_now_showing?: boolean | null
          is_trending?: boolean | null
          language?: string | null
          poster_url?: string
          rating?: number | null
          story?: string | null
          title?: string
          trailer_url?: string | null
        }
        Relationships: []
      }
      page_views: {
        Row: {
          created_at: string
          id: string
          page_path: string
          referrer: string | null
          user_agent: string | null
          visitor_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          page_path: string
          referrer?: string | null
          user_agent?: string | null
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          page_path?: string
          referrer?: string | null
          user_agent?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      showtimes: {
        Row: {
          affiliate_link: string | null
          booking_link: string
          branch: string | null
          branch_id: string | null
          cinema_id: string
          created_at: string
          id: string
          is_sold_out: boolean | null
          movie_id: string
          screen_type: string | null
          show_date: string
          show_time: string
        }
        Insert: {
          affiliate_link?: string | null
          booking_link: string
          branch?: string | null
          branch_id?: string | null
          cinema_id: string
          created_at?: string
          id?: string
          is_sold_out?: boolean | null
          movie_id: string
          screen_type?: string | null
          show_date: string
          show_time: string
        }
        Update: {
          affiliate_link?: string | null
          booking_link?: string
          branch?: string | null
          branch_id?: string | null
          cinema_id?: string
          created_at?: string
          id?: string
          is_sold_out?: boolean | null
          movie_id?: string
          screen_type?: string | null
          show_date?: string
          show_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "showtimes_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "showtimes_cinema_id_fkey"
            columns: ["cinema_id"]
            isOneToOne: false
            referencedRelation: "cinemas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "showtimes_movie_id_fkey"
            columns: ["movie_id"]
            isOneToOne: false
            referencedRelation: "movies"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          permissions: string[] | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          permissions?: string[] | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          permissions?: string[] | null
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      check_cron_exists: { Args: never; Returns: boolean }
      cleanup_old_showtimes: { Args: never; Returns: undefined }
      disable_bot_schedule: { Args: never; Returns: undefined }
      enable_bot_schedule: { Args: never; Returns: undefined }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin_or_moderator: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "moderator"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator"],
    },
  },
} as const
