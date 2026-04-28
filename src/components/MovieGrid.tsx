import { useState, useMemo, useRef, useEffect } from "react";
import { useMovies } from "@/hooks/useMovies";
import { useCinemasWithBranches, useMovieIdsByBranch,useShowtimeCounts  } from "@/hooks/useCinemasWithBranches";


import MovieCard from "./MovieCard";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ChevronDown, ChevronLeft, Film, XCircle } from "lucide-react";

// ── Constants ──
const TABS = [
  { id: "now_showing", label: "يعرض الآن" },
  { id: "coming_soon", label: "قريباً" },
  { id: "kids", label: "للأطفال" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const GENRE_MAP: Record<string, string> = {
  action: "أكشن",
  drama: "دراما",
  comedy: "كوميديا",
  horror: "رعب",
  thriller: "إثارة",
  romance: "رومانسي",
  animation: "أنيميشن",
  animated: "أنيميشن",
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

const KIDS_GENRES = ["animation", "family", "animated"];
const KIDS_RATINGS = ["G", "PG", "E"];

// ── Helpers ──
interface GenreFilter {
  id: string;
  label: string;
}

function buildGenreFilters(movies: any[]): GenreFilter[] {
  const seen = new Set<string>();
  const filters: GenreFilter[] = [];
  for (const movie of movies) {
    if (!movie.genre) continue;
    const parts = movie.genre.split(/[,|]/);
    for (const part of parts) {
      const key = part.trim().toLowerCase();
      const arabic = GENRE_MAP[key];
      if (arabic && !seen.has(key)) {
        seen.add(key);
        filters.push({ id: key, label: arabic });
      }
    }
  }
  filters.sort((a, b) => a.label.localeCompare(b.label, "ar"));
  return [{ id: "all", label: "الكل" }, ...filters];
}

function movieHasGenre(movie: any, genreKey: string): boolean {
  if (!movie.genre) return false;
  return movie.genre
    .split(/[,|]/)
    .map((p: string) => p.trim().toLowerCase())
    .includes(genreKey);
}

function isKidsMovie(movie: any): boolean {
  if (movie.age_rating && KIDS_RATINGS.includes(movie.age_rating)) return true;
  if (movie.genre) {
    const parts = movie.genre.split(/[,|]/).map((p: string) => p.trim().toLowerCase());
    return parts.some((g: string) => KIDS_GENRES.some((kg) => g.includes(kg)));
  }
  return false;
}

// ══════════════════════════════════════════
//  Cinema Dropdown Component (Redesigned)
// ══════════════════════════════════════════
interface CinemaDropdownProps {
  selectedLabel: string;
  onSelectAll: () => void;
  onSelectCinema: (cinemaId: string, cinemaName: string) => void;
  onSelectBranch: (branchId: string, branchName: string, cinemaId: string) => void;
}

const CinemaDropdown = ({
  selectedLabel,
  onSelectAll,
  onSelectCinema,
}: CinemaDropdownProps) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const { data: cinemas, isLoading } = useCinemasWithBranches();

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative inline-block text-right" dir="rtl">
      {/* Trigger Button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex items-center gap-3 rounded-xl border px-5 py-2.5 text-sm font-bold transition-all duration-300",
          "bg-card/40 backdrop-blur-md border-white/10 hover:border-primary/50 hover:bg-card/60",
          open ? "border-primary bg-card/80 ring-4 ring-primary/10" : "shadow-lg shadow-black/20"
        )}
      >
        <ChevronDown className={cn("h-4 w-4 text-primary transition-transform duration-300", open && "rotate-180")} />
        <span className="min-w-[70px] text-foreground text-center">{selectedLabel}</span>
      </button>

      {/* Dropdown Panel */}
      {open && (
        <div
          className="absolute top-[calc(100%+8px)] z-50 w-56 rounded-2xl border border-white/10 bg-[#1A1A1A]/95 backdrop-blur-xl shadow-2xl ring-1 ring-black/5 overflow-hidden animate-in fade-in zoom-in-95 duration-200 sm:right-0"
          style={{
            right: "0",
            maxWidth: "calc(100vw - 2rem)",
          }}
        >
          {/* "All" option */}
          <button
            className={cn(
              "w-full px-5 py-4 text-right text-sm font-bold transition-colors border-b border-white/5",
              selectedLabel === "السينما" || selectedLabel === "الكل"
                ? "text-primary bg-primary/5"
                : "text-foreground hover:bg-white/5"
            )}
            onClick={() => {
              onSelectAll();
              setOpen(false);
            }}
          >
            الكل
          </button>

          {/* Cinema list — flat, no branches */}
          <div className="max-h-[300px] overflow-y-auto scrollbar-thin scrollbar-thumb-white/10">
            {isLoading ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-10 w-full rounded-lg bg-white/5" />
                ))}
              </div>
            ) : (
              (cinemas || []).map((cinema) => (
                <button
                  key={cinema.id}
                  className={cn(
                    "w-full px-5 py-3.5 text-right text-sm font-medium transition-all border-b border-white/[0.03] last:border-0",
                    selectedLabel === cinema.name
                      ? "text-primary font-bold bg-primary/5"
                      : "text-gray-300 hover:bg-white/5 hover:text-white"
                  )}
                  onClick={() => {
                    onSelectCinema(cinema.id, cinema.name);
                    setOpen(false);
                  }}
                >
                  {cinema.name}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ══════════════════════════════════════════
//  Main MovieGrid Component
// ══════════════════════════════════════════
interface CinemaFilter {
  type: "all" | "cinema" | "branch";
  cinemaId: string | null;
  branchId: string | null;
  label: string;
}

const CINEMA_ALL: CinemaFilter = { type: "all", cinemaId: null, branchId: null, label: "السينما" };

const MovieGrid = () => {
  const [activeTab, setActiveTab] = useState<TabId>("now_showing");
  const [activeGenre, setActiveGenre] = useState<string>("all");
  const [cinemaFilter, setCinemaFilter] = useState<CinemaFilter>(CINEMA_ALL);

  const { data: nowShowingMovies, isLoading: loadingNow } = useMovies(true);
  const { data: comingSoonMovies, isLoading: loadingComing } = useMovies(false);

  const { data: filteredMovieIds, isLoading: loadingCinemaFilter } = useMovieIdsByBranch(
    cinemaFilter.type === "cinema" ? cinemaFilter.cinemaId : null,
    cinemaFilter.type === "branch" ? cinemaFilter.branchId : null
  );

  const { data: showtimeCounts } = useShowtimeCounts(
    cinemaFilter.type === "cinema" ? cinemaFilter.cinemaId : null,
    cinemaFilter.type === "branch" ? cinemaFilter.branchId : null
  );

  const isLoading = loadingNow || loadingComing;

  const baseMovies = useMemo(() => {
    switch (activeTab) {
      case "now_showing":
        return nowShowingMovies || [];
      case "coming_soon":
        return comingSoonMovies || [];
      case "kids":
        return (nowShowingMovies || []).filter(isKidsMovie);
      default:
        return [];
    }
  }, [activeTab, nowShowingMovies, comingSoonMovies]);

  const cinemaFilteredMovies = useMemo(() => {
    if (cinemaFilter.type === "all" || !filteredMovieIds) return baseMovies;
    return baseMovies.filter((m) => filteredMovieIds.has(m.id));
  }, [baseMovies, cinemaFilter, filteredMovieIds]);

  const genreFilters = useMemo(
    () => buildGenreFilters(cinemaFilteredMovies),
    [cinemaFilteredMovies]
  );

  const filteredMovies = useMemo(() => {
    let movies =
      activeGenre === "all"
        ? cinemaFilteredMovies
        : cinemaFilteredMovies.filter((movie) => movieHasGenre(movie, activeGenre));

    // Sort by most showtimes first
    if (showtimeCounts && showtimeCounts.size > 0) {
      movies = [...movies].sort((a, b) => {
        const countA = showtimeCounts.get(a.id) || 0;
        const countB = showtimeCounts.get(b.id) || 0;
        return countB - countA;
      });
    }

    return movies;
  }, [cinemaFilteredMovies, activeGenre, showtimeCounts]);

  const handleReset = () => {
    setCinemaFilter(CINEMA_ALL);
    setActiveGenre("all");
  };

  return (
    <section className="py-12">
      <div className="container">
        {/* Header Section */}
        <div className="mb-8 flex items-center gap-4 flex-wrap" dir="rtl">
  {/* Cinema dropdown FIRST (rightmost in RTL) */}
  <CinemaDropdown
    selectedLabel={cinemaFilter.label}
    onSelectAll={handleReset}
    onSelectCinema={(id, name) => {
      setCinemaFilter({
        type: "cinema",
        cinemaId: id,
        branchId: null,
        label: name,
      });
      setActiveGenre("all");
    }}
    onSelectBranch={(bid, bname, cid) => {
      setCinemaFilter({
        type: "branch",
        cinemaId: cid,
        branchId: bid,
        label: bname,
      });
      setActiveGenre("all");
    }}
  />

  {/* Tabs AFTER the dropdown */}
  <div className="flex gap-1 rounded-2xl bg-card/40 backdrop-blur-md p-1.5 border border-white/5">
    {TABS.map((tab) => (
      <button
        key={tab.id}
        onClick={() => {
          setActiveTab(tab.id);
          setActiveGenre("all");
        }}
        className={cn(
          "rounded-xl px-6 py-2.5 text-sm font-bold transition-all duration-300",
          activeTab === tab.id
            ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
            : "text-muted-foreground hover:text-foreground hover:bg-white/5"
        )}
      >
        {tab.label}
      </button>
    ))}
  </div>
</div>

        {/* Genre Chips */}
        {genreFilters.length > 1 && (
          <div
            className="mb-8 flex gap-2 overflow-x-auto pb-3 scrollbar-hide"
            dir="rtl"
          >
            {genreFilters.map((filter) => (
              <button
                key={filter.id}
                onClick={() => setActiveGenre(filter.id)}
                className={cn(
                  "whitespace-nowrap rounded-full px-5 py-2 text-xs font-bold transition-all border",
                  activeGenre === filter.id
                    ? "bg-primary border-primary text-primary-foreground"
                    : "bg-card/40 border-white/5 text-muted-foreground hover:border-white/20"
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
        )}

        {/* Results Area */}
        {isLoading || loadingCinemaFilter ? (
          <MoviesGridSkeleton />
        ) : filteredMovies && filteredMovies.length > 0 ? (
          <div
            className="grid grid-cols-2 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
            dir="rtl"
          >
            {filteredMovies.map((movie, index) => (
              <MovieCard key={movie.id} movie={movie} index={index} />
            ))}
          </div>
        ) : (
          /* Enhanced Empty State */
          <div
            className="flex flex-col items-center justify-center min-h-[60vh] py-20 text-center animate-in fade-in slide-in-from-bottom-4 duration-700"
            dir="rtl"
          >
            <div className="mb-6 rounded-full bg-secondary/20 p-6 ring-1 ring-white/10">
              <Film className="h-12 w-12 text-primary/40" />
            </div>
            <h3 className="text-xl font-bold text-foreground mb-2">
              لا توجد أفلام حالياً
            </h3>
            <p className="max-w-xs text-sm text-muted-foreground leading-relaxed">
              {cinemaFilter.type !== "all"
                ? `لم نجد أي أفلام معروضة في ${cinemaFilter.label} ضمن هذه الفئة.`
                : "جرب تغيير الفئة أو البحث في وقت لاحق."}
            </p>
            {cinemaFilter.type !== "all" && (
              <button
                onClick={handleReset}
                className="mt-6 text-sm font-bold text-primary hover:underline flex items-center gap-2"
              >
                عرض جميع السينمات
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

const MoviesGridSkeleton = () => (
  <div className="grid grid-cols-2 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
    {Array.from({ length: 12 }).map((_, i) => (
      <div key={i} className="space-y-4">
        <Skeleton className="aspect-[2/3] w-full rounded-2xl bg-white/5" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-3/4 bg-white/5" />
          <Skeleton className="h-3 w-1/2 bg-white/5" />
        </div>
      </div>
    ))}
  </div>
);

export default MovieGrid;