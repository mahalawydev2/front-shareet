import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Clapperboard } from "lucide-react";
import { useActiveBanners, useTrackBannerClick, Banner } from "@/hooks/useBanners";
import { Skeleton } from "@/components/ui/skeleton";

const HeroCarousel = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const { data: banners, isLoading } = useActiveBanners();
  const trackClick = useTrackBannerClick();

  useEffect(() => {
    if (!banners || banners.length === 0) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % banners.length);
    }, 5000);

    return () => clearInterval(timer);
  }, [banners?.length]);

  if (isLoading) {
    return (
      <div className="w-full aspect-[1920/700] sm:aspect-auto sm:h-[50vh] md:h-[60vh] sm:min-h-[350px] md:min-h-[450px]">
        <Skeleton className="h-full w-full rounded-none" />
      </div>
    );
  }

  if (!banners || banners.length === 0) return null;

  const currentBanner = banners[currentIndex];

  const goToNext = () => {
    setCurrentIndex((prev) => (prev + 1) % banners.length);
  };

  const goToPrev = () => {
    setCurrentIndex((prev) => (prev - 1 + banners.length) % banners.length);
  };

  const handleBannerClick = () => {
    if (currentBanner.link_url) {
      trackClick.mutate(currentBanner);
      window.open(currentBanner.link_url, "_blank");
    }
  };

  return (
    <div className="relative w-full aspect-[1920/700] sm:aspect-auto sm:h-[50vh] md:h-[60vh] sm:min-h-[350px] md:min-h-[450px] overflow-hidden group">
      
         <div className="absolute top-0 left-0 right-0 z-30 flex justify-center pt-6 sm:pt-10 pointer-events-none">
        <div className="flex items-center gap-2 drop-shadow-2xl animate-fade-in">
          
         
         
         
          
        </div>
      </div>

      {/* ── Background Image ── */}
      <div
        className={`absolute inset-0 bg-cover bg-center transition-all duration-1000 ease-in-out ${
          currentBanner.link_url ? "cursor-pointer" : ""
        }`}
        style={{
          backgroundImage: `url(${currentBanner.image_url})`,
        }}
        onClick={handleBannerClick}
      >
        {/* Top Dark Gradient (Ensures logo is ALWAYS readable) */}
        <div className="absolute top-0 left-0 right-0 h-40 bg-gradient-to-b from-background/90 via-background/40 to-transparent pointer-events-none" />

        {/* Bottom Dark Gradient (Ensures text is ALWAYS readable) */}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 sm:via-background/40 to-transparent pointer-events-none" />
      </div>

      {/* ── Content ── */}
      {(currentBanner.title || currentBanner.description) && (
        <div className="relative z-10 flex h-full items-end pb-12 sm:pb-16 md:pb-20 pointer-events-none">
          <div className="container px-4 sm:px-8">
            <div className="max-w-3xl transform transition-all duration-700 translate-y-0 opacity-100 drop-shadow-xl">
              {currentBanner.title && (
                <h1 className="mb-2 sm:mb-4 text-2xl sm:text-4xl md:text-6xl font-extrabold leading-tight text-white drop-shadow-lg">
                  {currentBanner.title}
                </h1>
              )}

              {currentBanner.description && (
                <p className="mb-2 sm:mb-6 text-sm sm:text-lg text-slate-200 line-clamp-2 md:line-clamp-3 max-w-2xl drop-shadow-md">
                  {currentBanner.description}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Navigation Arrows ── */}
      {banners.length > 1 && (
        <>
          <button
            onClick={goToPrev}
            className="absolute right-2 sm:right-6 top-1/2 z-20 -translate-y-1/2 rounded-full bg-background/30 p-2 sm:p-3 backdrop-blur-md border border-white/10 text-white transition-all hover:bg-primary hover:scale-110 hover:border-primary opacity-0 group-hover:opacity-100 shadow-lg"
          >
            <ChevronRight className="h-5 w-5 sm:h-7 sm:w-7" />
          </button>

          <button
            onClick={goToNext}
            className="absolute left-2 sm:left-6 top-1/2 z-20 -translate-y-1/2 rounded-full bg-background/30 p-2 sm:p-3 backdrop-blur-md border border-white/10 text-white transition-all hover:bg-primary hover:scale-110 hover:border-primary opacity-0 group-hover:opacity-100 shadow-lg"
          >
            <ChevronLeft className="h-5 w-5 sm:h-7 sm:w-7" />
          </button>

          {/* ── Dots Indicator ── */}
          <div className="absolute bottom-4 sm:bottom-8 left-1/2 z-20 flex -translate-x-1/2 gap-2 sm:gap-3 bg-background/20 px-3 py-2 rounded-full backdrop-blur-sm border border-white/10">
            {banners.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentIndex(index)}
                className={`h-1.5 sm:h-2 rounded-full transition-all duration-300 ${
                  index === currentIndex
                    ? "w-6 sm:w-8 bg-primary shadow-[0_0_10px_rgba(var(--primary),0.8)]"
                    : "w-1.5 sm:w-2 bg-white/50 hover:bg-white"
                }`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default HeroCarousel;