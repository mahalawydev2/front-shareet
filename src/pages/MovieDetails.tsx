import { useParams, useNavigate } from "react-router-dom";
import { Clock, Play, Share2, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useMovie } from "@/hooks/useMovies";
import ShowtimeSelector from "@/components/ShowtimeSelector";
import BottomNav from "@/components/BottomNav";
import { toast } from "sonner";

const MovieDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: movie, isLoading, error } = useMovie(id!);
  const ARABIC_PLACEHOLDERS = ["قريبا", "قريباً", "قريبًا", "غير متوفر", "لا يوجد"];

  if (isLoading) {
    return <MovieDetailsSkeleton />;
  }

  if (error || !movie) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <h1 className="mb-4 text-2xl font-bold">الفيلم غير موجود</h1>
          <Button onClick={() => navigate("/")} variant="outline">
            العودة للرئيسية
          </Button>
        </div>
      </div>
    );
  }

  const handleShare = async () => {
    const shareUrl = window.location.href;

    if (navigator.share && navigator.canShare) {
      try {
        await navigator.share({
          title: movie.title,
          text: `شاهد فيلم ${movie.title}`,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("تم نسخ الرابط");
    } catch {
      const textArea = document.createElement("textarea");
      textArea.value = shareUrl;
      textArea.style.position = "fixed";
      textArea.style.opacity = "0";
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      toast.success("تم نسخ الرابط");
    }
  };

  // ── Determine which synopses we have ──
  const hasEnglishStory = movie.story && !/[\u0600-\u06FF]/.test(movie.story);
  const hasArabicStory = !!movie.story_ar;
  const storyIsArabic = movie.story && /[\u0600-\u06FF]/.test(movie.story);

  const showArabicStory =
    hasArabicStory &&
    !ARABIC_PLACEHOLDERS.includes(movie.story_ar?.trim() ?? "");

  const hasAnySynopsis =
    hasEnglishStory || showArabicStory || (!hasEnglishStory && storyIsArabic && !hasArabicStory);

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* ✅ Back button REMOVED */}

      <div className="container pt-8 pb-6">
        {/* Top section — Poster + Info */}
        <div className="flex gap-5 mb-6">
          {/* Poster */}
          <div className="flex-shrink-0">
            <img
              src={movie.poster_url}
              alt={movie.title}
              className="w-36 h-52 sm:w-44 sm:h-64 lg:w-52 lg:h-80 rounded-xl object-cover shadow-xl"
            />
          </div>

          {/* Info */}
          <div className="flex-1 flex flex-col">
            {movie.is_now_showing && (
              <span className="mb-2 inline-block w-fit rounded-full bg-green-500/20 px-3 py-1 text-xs text-green-400">
                يعرض الآن
              </span>
            )}
            <h1 className="mb-2 text-xl font-extrabold sm:text-2xl lg:text-3xl">
              {movie.title}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-sm mb-3">
              {movie.duration_minutes && (
                <div className="flex items-center gap-1 text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  <span>{movie.duration_minutes} دقيقة</span>
                </div>
              )}
              {movie.age_rating && (
                <div className="flex items-center gap-1 rounded-md bg-red-500/20 px-2 py-0.5 text-red-400">
                  <User className="h-3 w-3" />
                  <span className="font-bold text-xs">{movie.age_rating}</span>
                </div>
              )}
            </div>

            {/* ── Bilingual Synopsis — bordered box with separator, centered text ── */}
            {hasAnySynopsis ? (
              <div className="mb-4 rounded-2xl border border-border/50 p-4   border-yellow-500/40">
                {/* English synopsis */}
                {hasEnglishStory && (
                  <p
                    className="text-muted-foreground text-sm leading-relaxed text-center line-clamp-4 sm:line-clamp-6 lg:line-clamp-none"
                    dir="ltr"
                  >
                    {movie.story}
                  </p>
                )}

                {/* Separator line between English and Arabic */}
                {hasEnglishStory && showArabicStory && (
                  <hr className="my-3 border-border/50" />
                )}

                {/* Arabic synopsis */}
                {showArabicStory && (
                  <p
                    className="text-muted-foreground/80 text-sm leading-relaxed text-center line-clamp-4 sm:line-clamp-6 lg:line-clamp-none"
                    dir="rtl"
                  >
                    {movie.story_ar}
                  </p>
                )}

                {/* If story itself is Arabic (no separate story_ar yet) */}
                {!hasEnglishStory && storyIsArabic && !hasArabicStory && (
                  <p
                    className="text-muted-foreground text-sm leading-relaxed text-center line-clamp-4 sm:line-clamp-6 lg:line-clamp-none"
                    dir="rtl"
                  >
                    {movie.story}
                  </p>
                )}
              </div>
            ) : (
              <div className="mb-4">
                <p className="text-muted-foreground/40 text-xs italic text-center">
                  لا يوجد وصف متاح
                </p>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-3">
              {movie.trailer_url && (
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-2 border-primary/50 hover:bg-primary/10"
                  onClick={() => window.open(movie.trailer_url!, "_blank")}
                >
                  <Play className="h-4 w-4" />
                  المقدمة
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                className="gap-2 border-border hover:bg-secondary"
                onClick={handleShare}
              >
                <Share2 className="h-4 w-4" />
                مشاركة
              </Button>
            </div>
          </div>
        </div>

        {/* Showtimes */}
        <div id="showtimes-section">
          <ShowtimeSelector movie={movie} />
        </div>
      </div>

      <BottomNav />
    </div>
  );
};

const MovieDetailsSkeleton = () => (
  <div className="min-h-screen bg-background pb-24">
    <div className="container pt-8 pb-6">
      <div className="flex gap-5 mb-6">
        <Skeleton className="w-36 h-52 sm:w-44 sm:h-64 rounded-xl flex-shrink-0" />
        <div className="flex-1">
          <Skeleton className="mb-2 h-6 w-20" />
          <Skeleton className="mb-3 h-8 w-3/4" />
          <Skeleton className="mb-3 h-5 w-32" />
          <Skeleton className="h-16 w-full mb-2" />
          <Skeleton className="h-14 w-full" />
        </div>
      </div>
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
    <BottomNav />
  </div>
);

export default MovieDetails;