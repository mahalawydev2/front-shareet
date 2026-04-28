import { useNavigate } from "react-router-dom";
import type { Movie } from "@/types/cinema";
import { cn } from "@/lib/utils";

interface MovieCardProps {
  movie: Movie;
  index?: number;
}

const RATING_COLORS: Record<string, string> = {
  G: "bg-green-500/90",
  PG: "bg-blue-500/90",
  "PG-13": "bg-yellow-500/90 text-black",
  R15: "bg-orange-500/90",
  R18: "bg-red-600/90",
  TBC: "bg-gray-500/90",
  E: "bg-green-500/90",
};

// Genre English → Arabic (for card display)
const GENRE_ARABIC: Record<string, string> = {
  action: "أكشن",
  drama: "دراما",
  comedy: "كوميديا",
  horror: "رعب",
  thriller: "إثارة",
  romance: "رومانسي",
  animation: "أنيميشن",
  family: "عائلي",
  adventure: "مغامرة",
  "sci-fi": "خيال علمي",
  "science fiction": "خيال علمي",
  crime: "جريمة",
  documentary: "وثائقي",
  mystery: "غموض",
  fantasy: "فانتازيا",
  war: "حرب",
  history: "تاريخي",
  musical: "موسيقي",
  biography: "سيرة ذاتية",
};

function getArabicGenres(genre: string | null): string {
  if (!genre) return "";
  const parts = genre.split(/[,|]/).map((p) => p.trim().toLowerCase());
  const arabic = parts
    .map((g) => GENRE_ARABIC[g] || g)
    .slice(0, 2);
  return arabic.join("، ");
}

function isValidPoster(url: string): boolean {
  if (!url) return false;
  if (url.includes("placehold.co")) return false;
  if (url.includes("placeholder")) return false;
  return true;
}

const MovieCard = ({ movie, index = 0 }: MovieCardProps) => {
  const navigate = useNavigate();
  const hasValidPoster = isValidPoster(movie.poster_url);
  const arabicGenre = getArabicGenres(movie.genre);
  const ratingColor = RATING_COLORS[movie.age_rating || ""] || "bg-gray-500/90";

  return (
    <div
      onClick={() => navigate(`/movie/${movie.id}`)}
      className="group cursor-pointer animate-fade-in"
      
    >
      <div className="card-cinema overflow-hidden">
        {/* Poster */}
        <div className="relative aspect-[2/3] overflow-hidden">
          {hasValidPoster ? (
            <img
              src={movie.poster_url}
              alt={movie.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
              loading="lazy"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = "none";
                target.parentElement?.classList.add("poster-fallback");
              }}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-muted to-muted/80">
              <div className="text-center p-4">
                <div className="text-4xl mb-2">🎬</div>
                <p className="text-sm text-muted-foreground font-medium line-clamp-2">
                  {movie.title}
                </p>
              </div>
            </div>
          )}

          {/* Hover gradient */}
          <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

          {/* Age rating badge */}
          {movie.age_rating && (
            <div
              className={cn(
                "absolute left-3 top-3 flex items-center justify-center rounded-md px-2 py-1 text-xs font-bold text-white shadow-lg backdrop-blur-sm",
                ratingColor
              )}
            >
              {movie.age_rating}
            </div>
          )}

          {/* Coming soon badge */}
          {!movie.is_now_showing && (
            <div className="absolute right-3 top-3 rounded-md bg-primary/90 px-2 py-1 text-xs font-bold text-primary-foreground shadow-lg backdrop-blur-sm">
              قريباً
            </div>
          )}
        </div>

        {/* Movie info */}
        <div className="p-4">
          <h3 className="mb-1 text-lg font-bold leading-tight line-clamp-1 group-hover:text-primary transition-colors">
            {movie.title}
          </h3>

          {/* Genre in Arabic */}
          {arabicGenre && (
            <p className="mb-1 text-xs text-muted-foreground line-clamp-1">
              {arabicGenre}
            </p>
          )}

          {movie.duration_minutes && (
            <p className="text-sm text-muted-foreground">
              {movie.duration_minutes} دقيقة
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default MovieCard;