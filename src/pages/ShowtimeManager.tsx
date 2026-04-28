import { useState, useMemo } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { ArrowRight, Pencil, Trash2, Clock, Filter, Sparkles, CheckSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { format, addDays } from "date-fns";
import { ar } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { useAllShowtimes, useUpdateShowtime, useDeleteShowtime, useBulkDeleteShowtimes } from "@/hooks/useShowtimeManager";
import { useAllMovies } from "@/hooks/useMovieManager";
import { useCinemas } from "@/hooks/useShowtimes";
import { useBranches } from "@/hooks/useBranches";

// تحويل الوقت من 24 ساعة إلى 12 ساعة
const formatTime12Hour = (time24: string): string => {
  const [hours, minutes] = time24.slice(0, 5).split(":");
  const hour = parseInt(hours, 10);
  const period = hour >= 12 ? "م" : "ص";
  const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  return `${hour12}:${minutes} ${period}`;
};



const ShowtimeManager = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const movieIdFilter = searchParams.get("movie");

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingShowtime, setEditingShowtime] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState<string>("all");
  const [selectedCinema, setSelectedCinema] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const { data: showtimes, isLoading } = useAllShowtimes(movieIdFilter || undefined, undefined);
  const { data: movies } = useAllMovies();
  const { data: cinemas } = useCinemas();
  const { data: branches } = useBranches();
  const updateShowtime = useUpdateShowtime();
  const deleteShowtime = useDeleteShowtime();
  const bulkDelete = useBulkDeleteShowtimes();

  // بيانات التعديل
  const [editFormData, setEditFormData] = useState({
    show_time: "",
    booking_link: "",
    screen_type: "Standard",
    is_sold_out: false,
  });

  // تواريخ الـ 14 يوم القادمة
  const dates = useMemo(() => {
    return Array.from({ length: 14 }).map((_, i) => {
      const date = addDays(new Date(), i);
      return {
        value: format(date, "yyyy-MM-dd"),
        label: format(date, "EEEE d MMMM", { locale: ar }),
      };
    });
  }, []);

  // أنواع الشاشات المتاحة للسينما المختارة في التعديل
  const availableScreenTypes = useMemo(() => {
    if (!editingShowtime?.cinema_id || !cinemas) return ["Standard"];
    const selectedCinemaData = cinemas.find(c => c.id === editingShowtime.cinema_id);
    return selectedCinemaData?.screen_types || ["Standard"];
  }, [editingShowtime?.cinema_id, cinemas]);

  const openEditDialog = (showtime: any) => {
    setEditingShowtime(showtime);
    setEditFormData({
      show_time: showtime.show_time,
      booking_link: showtime.booking_link,
      screen_type: showtime.screen_type || "Standard",
      is_sold_out: showtime.is_sold_out || false,
    });
    setIsDialogOpen(true);
  };

  const closeEditDialog = () => {
    setIsDialogOpen(false);
    setEditingShowtime(null);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!editingShowtime) return;

    // التحقق من صحة صيغة الوقت
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(editFormData.show_time.trim())) {
      toast.error("صيغة الوقت غير صحيحة (مثال: 18:00)");
      return;
    }

    const [hours, minutes] = editFormData.show_time.trim().split(":");
    const formattedTime = `${hours.padStart(2, "0")}:${minutes}`;

    try {
      await updateShowtime.mutateAsync({ 
        id: editingShowtime.id, 
        show_time: formattedTime,
        booking_link: editFormData.booking_link,
        screen_type: editFormData.screen_type,
        is_sold_out: editFormData.is_sold_out,
      });
      toast.success("تم تحديث وقت العرض بنجاح");
      closeEditDialog();
    } catch (error) {
      toast.error("حدث خطأ أثناء تحديث وقت العرض");
      console.error(error);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteShowtime.mutateAsync(id);
      toast.success("تم حذف وقت العرض بنجاح");
    } catch (error) {
      toast.error("حدث خطأ أثناء الحذف");
      console.error(error);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    try {
      await bulkDelete.mutateAsync(selectedIds);
      toast.success(`تم حذف ${selectedIds.length} وقت عرض`);
      setSelectedIds([]);
    } catch (error) {
      toast.error("حدث خطأ أثناء الحذف");
      console.error(error);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (filteredShowtimes && selectedIds.length === filteredShowtimes.length) {
      setSelectedIds([]);
    } else if (filteredShowtimes) {
      setSelectedIds(filteredShowtimes.map(s => s.id));
    }
  };

  // تصفية أوقات العرض (إخفاء التواريخ السابقة)
  const today = format(new Date(), "yyyy-MM-dd");
  
  const filteredShowtimes = useMemo(() => {
    if (!showtimes) return [];
    return showtimes.filter(s => {
      // إخفاء التواريخ السابقة
      if (s.show_date < today) return false;
      if (selectedDate !== "all" && s.show_date !== selectedDate) return false;
      if (selectedCinema !== "all" && s.cinema_id !== selectedCinema) return false;
      return true;
    });
  }, [showtimes, selectedDate, selectedCinema, today]);

  // تجميع حسب السينما
  const groupedByCinema = useMemo(() => {
    const groups: Record<string, typeof filteredShowtimes> = {};
    filteredShowtimes.forEach(s => {
      const cinemaId = s.cinema_id;
      if (!groups[cinemaId]) groups[cinemaId] = [];
      groups[cinemaId].push(s);
    });
    // ترتيب الأوقات داخل كل سينما حسب التاريخ والوقت
    Object.keys(groups).forEach(cinemaId => {
      groups[cinemaId].sort((a, b) => {
        const dateCompare = a.show_date.localeCompare(b.show_date);
        if (dateCompare !== 0) return dateCompare;
        return a.show_time.localeCompare(b.show_time);
      });
    });
    return groups;
  }, [filteredShowtimes]);

  const selectedMovie = movies?.find(m => m.id === movieIdFilter);

  return (
    <div className="min-h-screen bg-background p-4 md:p-8" dir="rtl">
      {/* الهيدر */}
      <div className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(movieIdFilter ? "/admin/movies" : "/admin")}
          >
            <ArrowRight className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gradient-gold">
              {selectedMovie ? `أوقات عرض: ${selectedMovie.title}` : "إدارة أوقات العرض"}
            </h1>
            <p className="text-sm text-muted-foreground">عرض وتعديل أوقات العرض</p>
          </div>
        </div>

        <Link to={movieIdFilter ? `/admin/showtimes/upload?movie=${movieIdFilter}` : "/admin/showtimes/upload"}>
          <Button className="gap-2">
            <Sparkles className="h-4 w-4" />
            رفع ذكي
          </Button>
        </Link>
        {/* حوار التعديل */}
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          if (!open) closeEditDialog();
          else setIsDialogOpen(open);
        }}>
          <DialogContent className="sm:max-w-md" dir="rtl">
            <DialogHeader>
              <DialogTitle>تعديل وقت العرض</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>الوقت *</Label>
                <Input
                  type="text"
                  value={editFormData.show_time}
                  onChange={(e) => setEditFormData({ ...editFormData, show_time: e.target.value })}
                  placeholder="18:00"
                  className="text-center"
                  dir="ltr"
                />
              </div>

              <div className="space-y-2">
                <Label>نوع الشاشة</Label>
                <Select
                  value={editFormData.screen_type}
                  onValueChange={(value) => setEditFormData({ ...editFormData, screen_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {availableScreenTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>رابط الحجز *</Label>
                <Input
                  value={editFormData.booking_link}
                  onChange={(e) => setEditFormData({ ...editFormData, booking_link: e.target.value })}
                  placeholder="https://..."
                  required
                />
              </div>

              <div className="flex gap-2 pt-4">
                <Button type="submit" className="flex-1" disabled={updateShowtime.isPending}>
                  {updateShowtime.isPending ? "جاري الحفظ..." : "حفظ"}
                </Button>
                <Button type="button" variant="outline" onClick={closeEditDialog}>
                  إلغاء
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* الفلاتر */}
      <Card className="mb-6">
        <CardContent className="flex flex-wrap gap-4 p-4">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">تصفية:</span>
          </div>
          
          <Select value={selectedDate} onValueChange={setSelectedDate}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع التواريخ</SelectItem>
              {dates.map((date) => (
                <SelectItem key={date.value} value={date.value}>
                  {date.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedCinema} onValueChange={setSelectedCinema}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع السينمات</SelectItem>
              {cinemas?.map((cinema) => (
                <SelectItem key={cinema.id} value={cinema.id}>
                  {cinema.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* زر تحديد/إلغاء تحديد الكل */}
          {filteredShowtimes.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1"
              onClick={toggleSelectAll}
            >
              <CheckSquare className="h-3 w-3" />
              {selectedIds.length === filteredShowtimes.length ? "إلغاء تحديد الكل" : "تحديد الكل"}
            </Button>
          )}

          {selectedIds.length > 0 && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm" className="gap-1">
                  <Trash2 className="h-3 w-3" />
                  حذف المحدد ({selectedIds.length})
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent dir="rtl">
                <AlertDialogHeader>
                  <AlertDialogTitle>حذف أوقات العرض</AlertDialogTitle>
                  <AlertDialogDescription>
                    هل أنت متأكد من حذف {selectedIds.length} وقت عرض؟
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="flex-row-reverse gap-2">
                  <AlertDialogCancel>إلغاء</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleBulkDelete}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    حذف
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </CardContent>
      </Card>

      {/* قائمة أوقات العرض */}
      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <Skeleton className="mb-4 h-6 w-48" />
                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: 4 }).map((_, j) => (
                    <Skeleton key={j} className="h-10 w-24" />
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredShowtimes.length > 0 ? (
        <div className="space-y-6">

          {Object.entries(groupedByCinema).map(([cinemaId, cinemaShowtimes]) => {
            const cinema = cinemas?.find(c => c.id === cinemaId);
            return (
              <Card key={cinemaId}>
              <CardHeader className="pb-2">
                  <CardTitle className="flex items-center justify-between text-lg">
                    <div className="flex items-center gap-3">
                      {cinema?.logo_url && (
                        <img src={cinema.logo_url} alt="" className="h-8 w-8 rounded object-contain" />
                      )}
                      {cinema?.name || "سينما غير معروفة"}
                      <Badge variant="secondary">{cinemaShowtimes.length} وقت</Badge>
                    </div>
                    {(() => {
                      const ids = cinemaShowtimes.map(s => s.id);
                      const allSelected = ids.every(id => selectedIds.includes(id));
                      const someSelected = ids.some(id => selectedIds.includes(id));
                      return (
                        <button
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                            allSelected
                              ? "bg-primary/20 border-primary text-primary"
                              : someSelected
                              ? "bg-primary/10 border-primary/50 text-primary/80"
                              : "bg-secondary/50 border-border text-muted-foreground hover:border-primary/50 hover:text-primary"
                          }`}
                          onClick={() => {
                            if (allSelected) {
                              setSelectedIds(prev => prev.filter(id => !ids.includes(id)));
                            } else {
                              setSelectedIds(prev => [...new Set([...prev, ...ids])]);
                            }
                          }}
                        >
                          <Checkbox
                            checked={allSelected}
                            className="h-3.5 w-3.5 border-current data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                            tabIndex={-1}
                          />
                          {allSelected ? "إلغاء التحديد" : "تحديد الكل"}
                        </button>
                      );
                    })()}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {cinemaShowtimes.map((showtime) => (
                      <div key={showtime.id} className="relative">
                        {/* Checkbox for selection */}
                        <div 
                          className="absolute -top-1 -right-1 z-10"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Checkbox
                            checked={selectedIds.includes(showtime.id)}
                            onCheckedChange={() => toggleSelect(showtime.id)}
                            className="h-4 w-4 rounded-full border-primary bg-primary/20 data-[state=checked]:bg-destructive data-[state=checked]:border-destructive"
                          />
                        </div>
                        <Dialog>
                          <DialogTrigger asChild>
                            <button 
                              className={cn(
                                "group relative flex flex-col items-center rounded-lg border bg-card p-3 transition-all hover:border-primary hover:bg-primary/5",
                                selectedIds.includes(showtime.id) && "border-primary ring-2 ring-primary/30"
                              )}
                            >
                              <span className="text-lg font-bold">{formatTime12Hour(showtime.show_time)}</span>
                              <span className="text-xs text-muted-foreground">
                                {format(new Date(showtime.show_date), "d/M", { locale: ar })}
                              </span>
                              {showtime.branch && (
                                <span className="mt-1 text-xs text-muted-foreground">{showtime.branch}</span>
                              )}
                              {showtime.screen_type && showtime.screen_type !== "Standard" && (
                                <Badge variant="default" className="mt-1 text-xs">{showtime.screen_type}</Badge>
                              )}
                            </button>
                        </DialogTrigger>
                        <DialogContent dir="rtl" className="sm:max-w-md">
                          <DialogHeader>
                            <DialogTitle>وقت العرض</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="rounded-lg bg-secondary p-4 text-center">
                              <p className="text-2xl font-bold">{formatTime12Hour(showtime.show_time)}</p>
                              <p className="text-muted-foreground">
                                {format(new Date(showtime.show_date), "EEEE d MMMM", { locale: ar })}
                              </p>
                              <div className="mt-2 flex flex-wrap justify-center gap-2">
                                <Badge>{cinema?.name}</Badge>
                                {showtime.branch && <Badge variant="outline">{showtime.branch}</Badge>}
                                {showtime.screen_type && showtime.screen_type !== "Standard" && (
                                  <Badge variant="default">{showtime.screen_type}</Badge>
                                )}
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                className="flex-1 gap-2"
                                onClick={() => {
                                  openEditDialog(showtime);
                                }}
                              >
                                <Pencil className="h-4 w-4" />
                                تعديل
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="destructive" className="flex-1 gap-2">
                                    <Trash2 className="h-4 w-4" />
                                    حذف
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent dir="rtl">
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>حذف وقت العرض</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      هل أنت متأكد من حذف وقت العرض هذا؟
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter className="flex-row-reverse gap-2">
                                    <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDelete(showtime.id)}
                                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    >
                                      حذف
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </div>
                        </DialogContent>
                        </Dialog>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="flex h-64 flex-col items-center justify-center text-center">
          <Clock className="mb-4 h-16 w-16 text-muted-foreground/50" />
          <p className="text-lg font-medium text-muted-foreground">لا توجد أوقات عرض</p>
          <p className="text-sm text-muted-foreground">اضغط على "إضافة وقت عرض" لإضافة وقت جديد</p>
        </div>
      )}
    </div>
  );
};

export default ShowtimeManager;
