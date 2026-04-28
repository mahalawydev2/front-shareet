  export interface Movie {
    id: string;
    title: string;
    title_ar: string | null;          
    poster_url: string;
    trailer_url: string | null;
    rating: number;
    genre: string | null;
    story: string | null;
    story_ar: string | null;          
    duration_minutes: number | null;
    age_rating: string | null;
    language: string | null;
    is_now_showing: boolean;
    is_trending: boolean;
    created_at: string;
  }

  export interface Cinema {
    id: string;
    name: string;
    logo_url: string | null;
    branch: string | null;
    screen_types: string[] | null;
    created_at: string;
  }

  export interface Showtime {
    id: string;
    movie_id: string;
    cinema_id: string;
    show_date: string;
    show_time: string;
    booking_link: string;
    screen_type: string | null;
    branch: string | null;
    is_sold_out: boolean | null;
    affiliate_link: string | null;
    language: string | null;           
    created_at: string;
    cinema?: Cinema;
  }

  export interface ClickEvent {
    id?: string;
    movie_id: string | null;
    cinema_id: string | null;
    showtime_id: string | null;
    movie_title: string | null;
    cinema_name: string | null;
    show_time: string | null;
    clicked_at?: string;
  }

  export interface ShowtimeWithCinema extends Showtime {
    cinemas: Cinema;
  }