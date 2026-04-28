import { useState, useMemo, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Sparkles, Loader2, Trash2, Save, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useCinemas } from "@/hooks/useShowtimes";
import { useBranches } from "@/hooks/useBranches";
import { useAllMovies } from "@/hooks/useMovieManager";
import { useBulkCreateShowtimes } from "@/hooks/useShowtimeManager";

interface ExtractedShowtime {
  movie_title: string;
  show_date: string;
  show_time: string;
  screen_type: string;
  booking_link?: string;
  movie_id?: string;
}

const ShowtimeUploader = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preSelectedMovieId = searchParams.get("movie");
  
  const [selectedCinema, setSelectedCinema] = useState<string>("");
  const [selectedBranch, setSelectedBranch] = useState<string>("");
  const [selectedScreenType, setSelectedScreenType] = useState<string>("Standard");
  const [bookingLink, setBookingLink] = useState<string>("");
  const [textContent, setTextContent] = useState<string>("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [extractedData, setExtractedData] = useState<ExtractedShowtime[]>([]);
  
  const { data: cinemas } = useCinemas();
  const { data: branches } = useBranches();
  const { data: movies } = useAllMovies();
  const bulkCreate = useBulkCreateShowtimes();
  
  // الفيلم المحدد مسبقاً
  const preSelectedMovie = movies?.find(m => m.id === preSelectedMovieId);

  const availableBranches = branches?.filter(b => b.cinema_id === selectedCinema && b.is_active) || [];
  const selectedCinemaData = cinemas?.find(c => c.id === selectedCinema);
  
  // أنواع الشاشات المتاحة للسينما المختارة
  const availableScreenTypes = useMemo(() => {
    if (!selectedCinemaData?.screen_types) return ["Standard"];
    return selectedCinemaData.screen_types;
  }, [selectedCinemaData]);

  // دمج أنواع الشاشات المستخرجة مع الأنواع المتاحة (حتى لا تظهر قيمة فارغة)
  const screenTypeOptions = useMemo(() => {
    const set = new Set<string>(availableScreenTypes);
    extractedData.forEach((st) => {
      if (st.screen_type) set.add(st.screen_type);
    });
    return Array.from(set);
  }, [availableScreenTypes, extractedData]);

  const handleAnalyze = async () => {
    if (!selectedCinema) {
      toast.error("يرجى اختيار السينما أولاً");
      return;
    }

    if (!textContent.trim()) {
      toast.error("يرجى إدخال نص أوقات العرض");
      return;
    }

    setIsAnalyzing(true);
    setExtractedData([]);

    try {
      const cinemaName = selectedCinemaData?.name || "";
      const branchName = branches?.find(b => b.id === selectedBranch)?.name || "";

      const { data, error } = await supabase.functions.invoke("analyze-showtime-image", {
        body: { 
          textContent,
          cinemaName,
          branchName,
          screenType: selectedScreenType
        }
      });

      if (error) {
        console.error("Analysis error:", error);
        toast.error("فشل في تحليل النص");
        return;
      }

      if (data.showtimes && Array.isArray(data.showtimes)) {
        // مطابقة الأفلام مع قاعدة البيانات
        const matchedData = data.showtimes.map((st: ExtractedShowtime) => {
          // إذا كان هناك فيلم محدد مسبقاً، استخدمه
          if (preSelectedMovieId) {
            return {
              ...st,
              movie_id: preSelectedMovieId,
              screen_type: st.screen_type || selectedScreenType,
              booking_link: bookingLink
            };
          }
          
          // وإلا حاول مطابقة الفيلم تلقائياً
          const matchedMovie = movies?.find(m => 
            m.title.toLowerCase().includes(st.movie_title.toLowerCase()) ||
            st.movie_title.toLowerCase().includes(m.title.toLowerCase())
          );
          return {
            ...st,
            movie_id: matchedMovie?.id || "",
            screen_type: st.screen_type || selectedScreenType,
            booking_link: bookingLink
          };
        });
        setExtractedData(matchedData);
        toast.success(`تم استخراج ${matchedData.length} وقت عرض`);
      } else {
        toast.error("لم يتم العثور على أوقات عرض في النص");
      }
    } catch (err) {
      console.error("Error:", err);
      toast.error("حدث خطأ أثناء تحليل النص");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const updateExtractedItem = (index: number, field: keyof ExtractedShowtime, value: string) => {
    setExtractedData(prev => prev.map((item, i) => 
      i === index ? { ...item, [field]: value } : item
    ));
  };

  const removeExtractedItem = (index: number) => {
    setExtractedData(prev => prev.filter((_, i) => i !== index));
  };

  const getDateColor = (dateStr: string) => {
    const today = format(new Date(), "yyyy-MM-dd");
    const tomorrow = format(new Date(Date.now() + 86400000), "yyyy-MM-dd");
    
    if (dateStr < today) return "text-red-500";
    if (dateStr === today) return "text-green-500";
    if (dateStr === tomorrow) return "text-blue-500";
    return "";
  };

  const handleSaveAll = async () => {
    if (!selectedCinema) {
      toast.error("يرجى اختيار السينما");
      return;
    }

    if (!bookingLink.trim()) {
      toast.error("يرجى إدخال رابط الحجز");
      return;
    }

    const validData = extractedData.filter(item => item.movie_id && item.show_date && item.show_time);
    
    if (validData.length === 0) {
      toast.error("لا توجد بيانات صالحة للحفظ. تأكد من اختيار الفيلم لكل صف.");
      return;
    }

    const today = format(new Date(), "yyyy-MM-dd");
    const futureData = validData.filter(item => item.show_date >= today);

    if (futureData.length === 0) {
      toast.error("جميع التواريخ في الماضي");
      return;
    }

    try {
      const showtimesToCreate = futureData.map(item => ({
        movie_id: item.movie_id!,
        cinema_id: selectedCinema,
        branch_id: selectedBranch || undefined,
        branch: branches?.find(b => b.id === selectedBranch)?.name || "",
        show_date: item.show_date,
        show_time: item.show_time,
        screen_type: item.screen_type || selectedScreenType,
        booking_link: item.booking_link || bookingLink,
        is_sold_out: false
      }));

      await bulkCreate.mutateAsync(showtimesToCreate);
      toast.success(`تم حفظ ${showtimesToCreate.length} وقت عرض بنجاح`);
      setExtractedData([]);
      setTextContent("");
    } catch (error) {
      console.error("Save error:", error);
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8" dir="rtl">
      {/* الهيدر */}
      <div className="mb-8 flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate(preSelectedMovieId ? `/admin/showtimes?movie=${preSelectedMovieId}` : "/admin/showtimes")}
        >
          <ArrowRight className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-gradient-gold">
            {preSelectedMovie ? `رفع ذكي: ${preSelectedMovie.title}` : "الرفع الذكي"}
          </h1>
          <p className="text-sm text-muted-foreground">استخراج أوقات العرض من النص بالذكاء الاصطناعي</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* إعدادات الرفع */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              إعدادات الرفع
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>السينما *</Label>
                <Select value={selectedCinema} onValueChange={(value) => {
                  setSelectedCinema(value);
                  setSelectedBranch("");
                  setSelectedScreenType("Standard");
                }}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر السينما" />
                  </SelectTrigger>
                  <SelectContent>
                    {cinemas?.map(cinema => (
                      <SelectItem key={cinema.id} value={cinema.id}>
                        {cinema.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>الفرع</Label>
                <Select 
                  value={selectedBranch} 
                  onValueChange={setSelectedBranch}
                  disabled={availableBranches.length === 0}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={availableBranches.length === 0 ? "لا توجد فروع" : "اختر الفرع"} />
                  </SelectTrigger>
                  <SelectContent>
                    {availableBranches.map(branch => (
                      <SelectItem key={branch.id} value={branch.id}>
                        {branch.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>نوع الشاشة *</Label>
                <Select 
                  value={selectedScreenType} 
                  onValueChange={setSelectedScreenType}
                  disabled={!selectedCinema}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {availableScreenTypes.map(type => (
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
                  value={bookingLink}
                  onChange={(e) => setBookingLink(e.target.value)}
                  placeholder="https://..."
                  dir="ltr"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>نص أوقات العرض *</Label>
              <Textarea
                value={textContent}
                onChange={(e) => setTextContent(e.target.value)}
                placeholder="الصق هنا نص جدول العروض...

مثال:
فيلم الرسالة - اليوم 6:00 PM, 9:00 PM
فيلم آخر - غداً 3:00, 6:00, 9:00"
                className="min-h-40"
                dir="auto"
              />
            </div>

            <Button
              className="w-full gap-2"
              onClick={handleAnalyze}
              disabled={!selectedCinema || !textContent.trim() || isAnalyzing}
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  جاري التحليل...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  تحليل النص
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* البيانات المستخرجة */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>البيانات المستخرجة</span>
              {extractedData.length > 0 && (
                <Badge variant="secondary">{extractedData.length} وقت</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {extractedData.length === 0 ? (
              <div className="flex h-48 flex-col items-center justify-center text-center text-muted-foreground">
                <Sparkles className="mb-4 h-12 w-12 opacity-50" />
                <p>أدخل نص أوقات العرض واضغط تحليل</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="max-h-96 overflow-auto rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right">الفيلم</TableHead>
                        <TableHead className="text-center">التاريخ</TableHead>
                        <TableHead className="text-center">الوقت</TableHead>
                        <TableHead className="text-center">الشاشة</TableHead>
                        <TableHead className="w-12"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {extractedData.map((item, index) => (
                        <TableRow key={index}>
                          <TableCell>
                            <Select
                              value={item.movie_id || ""}
                              onValueChange={(value) => updateExtractedItem(index, "movie_id", value)}
                            >
                              <SelectTrigger className="w-44">
                                <SelectValue placeholder="اختر الفيلم" />
                              </SelectTrigger>
                              <SelectContent position="popper" sideOffset={5} className="max-h-60">
                                {movies?.map(movie => (
                                  <SelectItem key={movie.id} value={movie.id}>
                                    {movie.title}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            {!item.movie_id && (
                              <p className="mt-1 text-xs text-yellow-500">{item.movie_title}</p>
                            )}
                          </TableCell>
                          <TableCell className="text-center">
                            <Input
                              type="date"
                              value={item.show_date}
                              onChange={(e) => updateExtractedItem(index, "show_date", e.target.value)}
                              className={`w-36 text-center ${getDateColor(item.show_date)}`}
                            />
                          </TableCell>
                          <TableCell className="text-center">
                            <Input
                              type="text"
                              value={item.show_time}
                              onChange={(e) => updateExtractedItem(index, "show_time", e.target.value)}
                              className="w-20 text-center"
                              dir="ltr"
                            />
                          </TableCell>
                          <TableCell className="text-center">
                            <Select
                              value={item.screen_type || selectedScreenType}
                              onValueChange={(value) => updateExtractedItem(index, "screen_type", value)}
                            >
                              <SelectTrigger className="w-28">
                                <SelectValue placeholder="نوع الشاشة" />
                              </SelectTrigger>
                              <SelectContent position="popper" sideOffset={5}>
                                {screenTypeOptions.map(type => (
                                  <SelectItem key={type} value={type}>
                                    {type}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => removeExtractedItem(index)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <div className="flex items-center gap-2 rounded-lg bg-yellow-500/10 p-3 text-sm text-yellow-500">
                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                  <span>تأكد من اختيار الفيلم الصحيح لكل صف قبل الحفظ</span>
                </div>

                <Button
                  className="w-full gap-2"
                  onClick={handleSaveAll}
                  disabled={bulkCreate.isPending}
                >
                  {bulkCreate.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      جاري الحفظ...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      حفظ الكل
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ShowtimeUploader;
