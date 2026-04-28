import HeroCarousel from "@/components/HeroCarousel";
import MovieGrid from "@/components/MovieGrid";
import BottomNav from "@/components/BottomNav";
import cinemaLogo from "@/assets/cinema-logo-new.png";
import { useTrackPageView } from "@/hooks/usePageViews";

const Index = () => {
  useTrackPageView();
  
  return (
    <div className="min-h-screen bg-background pb-20">
      {/* الشعار في الوسط */}
      <header className="w-full bg-background pt-6 pb-4 flex justify-center">
        <img 
          src={cinemaLogo} 
          alt="شريط"  
          className="h-20 sm:h-28 md:h-36 lg:h-40 w-auto"
        />
      </header>

      {/* البانر الرئيسي - تحت الشعار */}
      <HeroCarousel />

      {/* شبكة الأفلام */}
      <MovieGrid />

      {/* شريط التنقل السفلي */}
      <BottomNav />
    </div>
  );
};

export default Index;