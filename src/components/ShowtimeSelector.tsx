import { useState, useRef, useMemo, useEffect } from "react";
import { format, addDays } from "date-fns";
import { ar } from "date-fns/locale";
import { ChevronLeft, ChevronRight, ChevronDown, Crown, Clapperboard, Ticket, Moon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useShowtimes, useRecordClick, useAvailableDates } from "@/hooks/useShowtimes";
import type { Movie, Cinema, Showtime } from "@/types/cinema";
import { cn } from "@/lib/utils";
import { getPrice, initPrices } from "@/lib/prices";

interface ShowtimeSelectorProps {
  movie: Movie;
}

interface ShowtimeWithCinema extends Showtime {
  cinemas: Cinema;
}

// ── Time formatting ──
const formatTime12Hour = (time24: string): string => {
  const [hours, minutes] = time24.slice(0, 5).split(":");
  const hour = parseInt(hours, 10);
  const period = hour >= 12 ? "م" : "ص";
  const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  return `${hour12}:${minutes} ${period}`;
};

// ── Date generation ──
const generateDates = () => {
  const dates = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < 14; i++) {
    const date = addDays(today, i);
    dates.push({
      date: format(date, "yyyy-MM-dd"),
      dayName:
        i === 0 ? "اليوم" : i === 1 ? "غداً" : format(date, "EEEE", { locale: ar }),
      dayNumber: format(date, "d"),
      monthName: format(date, "MMM", { locale: ar }),
    });
  }
  return dates;
};

// ── Screen type ordering ──
const BASE_SCREEN_TYPE_ORDER = [
  "Standard",
  "Theatre",
  "Theater",
  "VIP",
  "Gold",
  "G-Class",
  "Prime",
  "IMAX",
  "Dolby",
  "4DX",
  "MAX",
  "ELEVEN",
  "SKYLINE",
  "Screen X",
  "Kids",
];

// ══════════════════════════════════════════════════
// GRAND-ONLY LABELS: (GCLASS) for VIP, (ATMOS) for Dolby
// ══════════════════════════════════════════════════

const SCREEN_TYPE_LABELS_DEFAULT: Record<string, string> = {
  Standard: "Standard",
  Theatre: "Theatre",
  Theater: "Theatre",
  VIP: "VIP",
  Gold: "Gold",
  "G-Class": "G-Class",
  Prime: "Prime",
  IMAX: "IMAX",
  Dolby: "Dolby",
  "4DX": "4DX",
  MAX: "MAX",
  ELEVEN: "ELEVEN",
  SKYLINE: "SKYLINE",
  "Screen X": "Screen X",
  Kids: "Kids",
};

const SCREEN_TYPE_LABELS_GRAND: Record<string, string> = {
  ...SCREEN_TYPE_LABELS_DEFAULT,
  VIP: "VIP (GCLASS)",
  "G-Class": "VIP (GCLASS)",
  Dolby: "Dolby (ATMOS)",
  Atom: "Dolby (ATMOS)",
};

/** Returns the display label for a screen type. Grand gets special parenthetical labels. */
const screenTypeLabel = (type: string, cinemaName?: string): string => {
  const isGrand = cinemaName?.toLowerCase().includes("grand") ?? false;
  const map = isGrand ? SCREEN_TYPE_LABELS_GRAND : SCREEN_TYPE_LABELS_DEFAULT;
  return map[type] ?? type;
};

// ── Screen type colors (per type) ──
const SCREEN_TYPE_COLORS: Record<
  string,
  { border: string; bg: string; text: string }
> = {
  Standard:   { border: "border-red-500/60",     bg: "bg-red-500/15",     text: "text-red-400" },
  Theatre:    { border: "border-slate-400/60",   bg: "bg-slate-400/15",   text: "text-slate-300" },
  Theater:    { border: "border-slate-400/60",   bg: "bg-slate-400/15",   text: "text-slate-300" },
  VIP:        { border: "border-yellow-500/60",  bg: "bg-yellow-500/15",  text: "text-yellow-400" },
  Gold:       { border: "border-amber-500/60",   bg: "bg-amber-500/15",   text: "text-amber-400" },
  "G-Class":  { border: "border-amber-600/60",   bg: "bg-amber-600/15",   text: "text-amber-300" },
  Prime:      { border: "border-emerald-500/60", bg: "bg-emerald-500/15", text: "text-emerald-400" },
  IMAX:       { border: "border-blue-500/60",    bg: "bg-blue-500/15",    text: "text-blue-400" },
  Dolby:      { border: "border-purple-500/60",  bg: "bg-purple-500/15",  text: "text-purple-400" },
  Atom:       { border: "border-purple-500/60",  bg: "bg-purple-500/15",  text: "text-purple-400" },
  "4DX":      { border: "border-orange-500/60",  bg: "bg-orange-500/15",  text: "text-orange-400" },
  MAX:        { border: "border-cyan-500/60",    bg: "bg-cyan-500/15",    text: "text-cyan-400" },
  ELEVEN:     { border: "border-indigo-500/60",  bg: "bg-indigo-500/15",  text: "text-indigo-400" },
  SKYLINE:    { border: "border-teal-500/60",    bg: "bg-teal-500/15",    text: "text-teal-400" },
  "Screen X": { border: "border-slate-500/60",   bg: "bg-slate-500/15",   text: "text-slate-400" },
  Kids:       { border: "border-pink-500/60",    bg: "bg-pink-500/15",    text: "text-pink-400" },
};

const DEFAULT_SCREEN_COLORS = [
  { border: "border-gray-500/60", bg: "bg-gray-500/15", text: "text-gray-400" },
  { border: "border-lime-500/60", bg: "bg-lime-500/15", text: "text-lime-400" },
  { border: "border-rose-500/60", bg: "bg-rose-500/15", text: "text-rose-400" },
];

const getScreenTypeColor = (screenType: string) => {
  if (SCREEN_TYPE_COLORS[screenType]) return SCREEN_TYPE_COLORS[screenType];
  const hash = screenType.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return DEFAULT_SCREEN_COLORS[hash % DEFAULT_SCREEN_COLORS.length];
};

// ── Time period filters ──
const TIME_FILTERS = [
  { value: "all", label: "كل الأوقات" },
  { value: "morning", label: "صباحًا", start: "00:00", end: "12:00" },
  { value: "afternoon", label: "ظهرًا", start: "12:00", end: "17:00" },
  { value: "evening", label: "مساءً", start: "17:00", end: "23:59" },
];

// ══════════════════════════════════════════════════
// COMPONENT
// ══════════════════════════════════════════════════

const ShowtimeSelector = ({ movie }: ShowtimeSelectorProps) => {
  const [selectedDateIndex, setSelectedDateIndex] = useState(0);
  const [selectedScreenType, setSelectedScreenType] = useState("all");
  const [selectedTimeFilter, setSelectedTimeFilter] = useState("all");
  const [selectedLanguage, setSelectedLanguage] = useState("all");
  const [selectedBranches, setSelectedBranches] = useState<Record<string, string>>({});
  const [openBranchDropdown, setOpenBranchDropdown] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recordClick = useRecordClick();
  const dates = useMemo(() => generateDates(), []);
  const [, forceUpdate] = useState(0);

  useEffect(() => {
    initPrices().then(() => {
      forceUpdate((n) => n + 1);
    });
  }, []);

  const { data: showtimes, isLoading } = useShowtimes(
    movie.id,
    dates[selectedDateIndex].date
  );

  const { data: availableDates } = useAvailableDates(movie.id);

  // ── Screen type filter options ──
  const screenTypesForFilter = useMemo(() => {
    const types = new Set<string>();
    (showtimes ?? []).forEach((st) => {
      if (st.screen_type) types.add(st.screen_type);
    });
    const sorted = BASE_SCREEN_TYPE_ORDER.filter((t) => types.has(t));
    const extra = Array.from(types)
      .filter((t) => !BASE_SCREEN_TYPE_ORDER.includes(t))
      .sort();
    const all = [...sorted, ...extra];
    if (all.length <= 1) return [];
    return [
      { value: "all", label: "الكل" },
      ...all.map((t) => ({ value: t, label: t })),
    ];
  }, [showtimes]);

  // ── Language filter options ──
  const languagesForFilter = useMemo(() => {
    const set = new Set<string>();
    (showtimes ?? []).forEach((st) => {
      const lang = (st as any).language;
      if (lang && lang.trim()) {
        set.add(lang.trim());
      }
    });
    const items = Array.from(set).sort();
    if (items.length <= 1) return []; // No filter needed if only 1 language
    return [
      { value: "all", label: "كل اللغات" },
      ...items.map((lang) => ({
        value: lang,
        label:
          lang === "Arabic"    ? "عربي"
        : lang === "English"   ? "إنجليزي"
        : lang === "Hindi"     ? "هندي"
        : lang === "Malayalam" ? "مالايالام"
        : lang === "Tamil"     ? "تاميل"
        : lang === "Telugu"    ? "تيلوجو"
        : lang === "Spanish"   ? "إسباني"
        : lang === "French"    ? "فرنسي"
        : lang === "Korean"    ? "كوري"
        : lang === "Turkish"   ? "تركي"
        : lang,
      })),
    ];
  }, [showtimes]);

  // ── Filtered showtimes ──
  const filteredShowtimes = showtimes?.filter((showtime) => {
    // Language filter
    if (selectedLanguage !== "all") {
      const stLang = (showtime as any).language || "";
      if (stLang !== selectedLanguage) return false;
    }

    // Screen type filter
    if (
      selectedScreenType !== "all" &&
      showtime.screen_type !== selectedScreenType
    ) {
      return false;
    }

    // Hide past showtimes for today
    if (selectedDateIndex === 0) {
      const now = new Date();
      const [hours, minutes] = showtime.show_time
        .slice(0, 5)
        .split(":")
        .map(Number);

      if (hours < 4) {
        if (now.getHours() < 4) {
          const nowMins = now.getHours() * 60 + now.getMinutes();
          const showMins = hours * 60 + minutes;
          if (showMins <= nowMins) return false;
        }
        return true;
      }

      const showDateTime = new Date();
      showDateTime.setHours(hours, minutes, 0, 0);
      if (showDateTime <= now) {
        return false;
      }
    }

    // Time period filter
    if (selectedTimeFilter !== "all") {
      const timeFilter = TIME_FILTERS.find(
        (t) => t.value === selectedTimeFilter
      );
      if (timeFilter && timeFilter.start && timeFilter.end) {
        const showTime = showtime.show_time.slice(0, 5);
        const hour = parseInt(showTime.slice(0, 2), 10);
        if (hour < 4) {
          if (selectedTimeFilter !== "evening") {
            return false;
          }
        } else {
          if (showTime < timeFilter.start || showTime >= timeFilter.end) {
            return false;
          }
        }
      }
    }

    return true;
  });

  const handleShowtimeClick = (showtime: ShowtimeWithCinema) => {
    recordClick.mutateAsync({
      movie_id: movie.id,
      cinema_id: showtime.cinema_id,
      showtime_id: showtime.id,
      movie_title: movie.title,
      cinema_name: showtime.cinemas.name,
      show_time: showtime.show_time,
    }).catch((error) => console.error("Error recording click:", error));
  };

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({
        left: direction === "left" ? -200 : 200,
        behavior: "smooth",
      });
    }
  };

  const getSortableTime = (time: string) => {
    const hour = parseInt(time.slice(0, 2), 10);
    return hour < 4
      ? `${(hour + 24).toString().padStart(2, "0")}${time.slice(2)}`
      : time;
  };

  const groupedByBrand = filteredShowtimes
    ?.sort((a, b) =>
      getSortableTime(a.show_time).localeCompare(getSortableTime(b.show_time))
    )
    ?.reduce(
      (acc, showtime) => {
        const brandName = showtime.cinemas.name;
        const screenType = showtime.screen_type || "Standard";
        const branch = showtime.branch || "الفرع الرئيسي";

        if (!acc[brandName]) {
          acc[brandName] = {
            name: brandName,
            logo_url: showtime.cinemas.logo_url,
            screenTypes: {},
            branches: new Set<string>(),
          };
        }

        acc[brandName].branches.add(branch);

        if (!acc[brandName].screenTypes[screenType]) {
          acc[brandName].screenTypes[screenType] = [];
        }

        acc[brandName].screenTypes[screenType].push(showtime);
        return acc;
      },
      {} as Record<
        string,
        {
          name: string;
          logo_url: string | null;
          screenTypes: Record<string, ShowtimeWithCinema[]>;
          branches: Set<string>;
        }
      >
    );

  const getScreenTypeOrderForBrand = (
    brandScreenTypes: Record<string, ShowtimeWithCinema[]>
  ) => {
    const types = Object.keys(brandScreenTypes);
    return [
      ...BASE_SCREEN_TYPE_ORDER.filter((t) => types.includes(t)),
      ...types
        .filter((t) => !BASE_SCREEN_TYPE_ORDER.includes(t))
        .sort((a, b) => a.localeCompare(b)),
    ];
  };

  return (
    <div className="space-y-6">
      <h3 className="text-xl font-bold">اختر التاريخ والوقت</h3>

      {/* ── Date carousel ── */}
      <div className="relative">
        <button
          onClick={() => scroll("right")}
          className="absolute -right-2 top-1/2 z-10 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-background/80 border border-border backdrop-blur-sm hover:bg-secondary transition-colors"
          aria-label="التالي"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <button
          onClick={() => scroll("left")}
          className="absolute -left-2 top-1/2 z-10 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-background/80 border border-border backdrop-blur-sm hover:bg-secondary transition-colors"
          aria-label="السابق"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div
          ref={scrollRef}
          className="flex gap-2 overflow-x-auto scrollbar-hide px-6 py-4 bg-background/50"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {dates.map((date, index) => {
            const hasShowtimes = availableDates ? availableDates.has(date.date) : true;
            const isSelected = selectedDateIndex === index;

            return (
              <button
                key={date.date}
                disabled={!hasShowtimes}
                onClick={() => {
                  setSelectedDateIndex(index);
                  setSelectedLanguage("all");
                }}
                className={cn(
                  "flex-shrink-0 flex flex-col items-center justify-center transition-all duration-300 min-w-[80px] h-[100px] rounded-2xl border",
                  isSelected
                    ? "bg-primary/5 border-primary text-primary shadow-sm"
                    : "bg-background border-transparent text-muted-foreground",
                  !isSelected && hasShowtimes && "hover:border-border hover:bg-secondary/30",
                  !hasShowtimes && "opacity-30 cursor-not-allowed"
                )}
              >
                <span
                  className={cn(
                    "text-[10px] uppercase tracking-wider font-semibold mb-1",
                    isSelected ? "text-primary" : "text-muted-foreground/60"
                  )}
                >
                  {date.monthName.substring(0, 3)}
                </span>

                <span className="text-2xl font-semibold tracking-tight">
                  {date.dayNumber}
                </span>

                <span className="text-[11px] font-medium mt-1">
                  {date.dayName}
                </span>

                {isSelected && (
                  <div className="absolute -bottom-1 w-6 h-1 bg-primary rounded-full" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Screen type filter ── */}
      {screenTypesForFilter.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {screenTypesForFilter.map((type) => (
            <button
              key={type.value}
              onClick={() => setSelectedScreenType(type.value)}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium transition-all duration-200",
                selectedScreenType === type.value
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground hover:bg-secondary/80 hover:text-foreground"
              )}
            >
              {type.label}
            </button>
          ))}
        </div>
      )}

      {/* ── Language filter — only shows when movie has multiple languages ── */}
      {languagesForFilter.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {languagesForFilter.map((lang) => (
            <button
              key={lang.value}
              onClick={() => setSelectedLanguage(lang.value)}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 border",
                selectedLanguage === lang.value
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-secondary text-muted-foreground border-border hover:bg-secondary/80 hover:text-foreground"
              )}
            >
              {lang.label}
            </button>
          ))}
        </div>
      )}

      {/* ── Time period filter ── */}
      <div className="flex gap-2 flex-wrap">
        {TIME_FILTERS.map((filter) => (
          <button
            key={filter.value}
            onClick={() => setSelectedTimeFilter(filter.value)}
            className={cn(
              "px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 border",
              selectedTimeFilter === filter.value
                ? "bg-accent text-accent-foreground border-accent"
                : "bg-transparent text-muted-foreground border-border hover:bg-secondary hover:text-foreground"
            )}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* ── Cinemas ── */}
      <div
        className="space-y-4"
        onClick={() => setOpenBranchDropdown(null)}
      >
        {isLoading ? (
          <ShowtimesSkeleton />
        ) : groupedByBrand && Object.keys(groupedByBrand).length > 0 ? (
          Object.values(groupedByBrand).map((brand) => {
            const branchList = Array.from(brand.branches).sort();
            const hasMultipleBranches = branchList.length > 1;
            const selectedBranch = selectedBranches[brand.name] || "all";

            const filterByBranch = (times: ShowtimeWithCinema[]) => {
              if (!hasMultipleBranches || selectedBranch === "all")
                return times;
              return times.filter(
                (st) => (st.branch || "الفرع الرئيسي") === selectedBranch
              );
            };

            return (
              <div key={brand.name} className="card-cinema p-4">
<div className="mb-4 flex items-center gap-3" dir="rtl">
  {/* Cinema logo */}
  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-secondary overflow-hidden flex-shrink-0">
    {brand.logo_url ? (
      <img
        src={brand.logo_url}
        alt={brand.name}
        className="h-full w-full object-cover"
      />
    ) : (
      <Clapperboard className="h-6 w-6 text-primary" />
    )}
  </div>

  {/* Cinema name + count — NO flex-1 so it doesn't push dropdown away */}
  <div className="flex-shrink-0">
    <h4 className="font-bold text-lg">{brand.name}</h4>
    <span className="text-xs text-muted-foreground">
      {Object.keys(brand.screenTypes).length} أنواع التجربة
    </span>
  </div>

  {/* Branch dropdown — sits RIGHT NEXT to the name */}
  {hasMultipleBranches && (
    <div
      className="relative flex-shrink-0"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        onClick={() =>
          setOpenBranchDropdown(
            openBranchDropdown === brand.name
              ? null
              : brand.name
          )
        }
        className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-secondary text-muted-foreground hover:text-foreground transition-colors border border-border"
      >
        {selectedBranch === "all"
          ? "كل الفروع"
          : selectedBranch}
        <ChevronDown
          className={cn(
            "h-3 w-3 transition-transform",
            openBranchDropdown === brand.name && "rotate-180"
          )}
        />
      </button>
      {openBranchDropdown === brand.name && (
        <div className="absolute right-0 top-full mt-1 z-20 min-w-[140px] rounded-lg bg-popover border border-border shadow-lg py-1">
          <button
            onClick={() => {
              setSelectedBranches((prev) => ({
                ...prev,
                [brand.name]: "all",
              }));
              setOpenBranchDropdown(null);
            }}
            className={cn(
              "w-full text-right px-3 py-2 text-xs hover:bg-secondary transition-colors",
              selectedBranch === "all"
                ? "text-primary font-bold"
                : "text-foreground"
            )}
          >
            كل الفروع
          </button>
          {branchList.map((branch) => (
            <button
              key={branch}
              onClick={() => {
                setSelectedBranches((prev) => ({
                  ...prev,
                  [brand.name]: branch,
                }));
                setOpenBranchDropdown(null);
              }}
              className={cn(
                "w-full text-right px-3 py-2 text-xs hover:bg-secondary transition-colors",
                selectedBranch === branch
                  ? "text-primary font-bold"
                  : "text-foreground"
              )}
            >
              {branch}
            </button>
          ))}
        </div>
      )}
    </div>
  )}

  <div className="flex-1" />
</div>

                <div className="space-y-4">
                  {getScreenTypeOrderForBrand(brand.screenTypes)
                    .filter((type) => brand.screenTypes[type])
                    .map((screenType) => {
                      const times = filterByBranch(
                        brand.screenTypes[screenType]
                      );
                      if (times.length === 0) return null;

                      const colors = getScreenTypeColor(screenType);
                      const price = getPrice(brand.name, screenType);

                      return (
                        <div
                          key={screenType}
                          className="border-t border-border/50 pt-4 first:border-0 first:pt-0"
                        >
                   <div className="mb-3 flex items-center gap-3 w-full" dir="rtl">
  <h5 className={cn("text-base font-bold tracking-wide flex-shrink-0", colors.text)}>
    {screenTypeLabel(screenType, brand.name)}
  </h5>

  {price !== null && (
    <div
      className={cn(
        "flex items-center gap-1.5 px-3 py-1 rounded-lg border backdrop-blur-sm shadow-sm transition-all duration-200 flex-shrink-0",
        colors.bg,
        colors.border
      )}
    >
      <Ticket className={cn("h-4 w-4", colors.text)} />
      <div className={cn("flex items-baseline gap-1 font-bold", colors.text)}>
        <span className="text-sm">{price}</span>
        <span className="text-[10px] font-medium opacity-80">د.ك</span>
      </div>
    </div>
  )}

  <div className="flex-1 border-b-2 border-dotted border-border/40 opacity-70 relative top-[2px]" />
</div>

                          <div className="flex flex-wrap gap-2 gap-y-4 pt-3">
                            {times.map((showtime) => {
                              const showHour = parseInt(showtime.show_time.slice(0, 2), 10);
                              const isLateNight = showHour < 4;

                              return (
                                <a
                                  key={showtime.id}
                                  href={showtime.booking_link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => handleShowtimeClick(showtime)}
                                  className={cn(
                                    "flex flex-col items-center px-3 py-2.5 rounded-xl transition-all duration-200 min-w-[85px] hover:scale-105 border-2 cursor-pointer no-underline relative",
                                    colors.border,
                                    colors.bg,
                                    "hover:shadow-lg hover:shadow-current/10"
                                  )}
                                >
                                  {isLateNight && (
                                    <div
                                      className={cn(
                                        "absolute -top-3 left-1/2 -translate-x-1/2 bg-background border px-1.5 py-0.5 rounded-full flex items-center gap-0.5 shadow-sm whitespace-nowrap z-10",
                                        colors.border
                                      )}
                                    >
                                      <Moon className={cn("h-2.5 w-2.5", colors.text)} />
                                      <span className={cn("text-[9px] font-bold", colors.text)}>
                                        متأخر
                                      </span>
                                    </div>
                                  )}

                                  {(screenType === "VIP" ||
                                    screenType === "Gold" ||
                                    screenType === "G-Class" ||
                                    screenType === "Prime") && (
                                    <Crown
                                      className={cn(
                                        "h-4 w-4 mb-0.5",
                                        colors.text
                                      )}
                                    />
                                  )}

                                  <div
                                    className={cn(
                                      "font-bold text-base",
                                      colors.text
                                    )}
                                  >
                                    {formatTime12Hour(showtime.show_time)}
                                  </div>

                                  <span className="text-[9px] text-muted-foreground mt-0.5 max-w-[80px] truncate">
                                    {showtime.branch || "الفرع الرئيسي"}
                                  </span>
                                </a>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            );
          })
        ) : (
          <div className="flex h-40 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
            لا توجد عروض متاحة في هذا اليوم
          </div>
        )}
      </div>
    </div>
  );
};

const ShowtimesSkeleton = () => (
  <div className="space-y-4">
    {Array.from({ length: 2 }).map((_, i) => (
      <div key={i} className="card-cinema p-4">
        <div className="mb-4 flex items-center gap-3">
          <Skeleton className="h-12 w-12 rounded-lg" />
          <div>
            <Skeleton className="mb-2 h-5 w-32" />
            <Skeleton className="h-4 w-20" />
          </div>
        </div>
        <div className="flex gap-2">
          {Array.from({ length: 4 }).map((_, j) => (
            <Skeleton key={j} className="h-9 w-20 rounded-lg" />
          ))}
        </div>
      </div>
    ))}
  </div>
);

export default ShowtimeSelector;