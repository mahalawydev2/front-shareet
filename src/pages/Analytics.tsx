import { useState } from "react";
import { ArrowRight, TrendingUp, Users, Film, Download, Building2, Image, MapPin, LogOut, Shield, Ticket } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import BottomNav from "@/components/BottomNav";
import { useTotalClicks, useClicksByCinema } from "@/hooks/useAnalytics";
import { useUniqueVisitors } from "@/hooks/usePageViews";
import { useTopMoviesDetailed, useExportAnalytics } from "@/hooks/useAdvancedAnalytics";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

const COLORS = ["hsl(43, 74%, 49%)", "hsl(43, 80%, 60%)", "hsl(43, 70%, 35%)", "#10b981", "#6366f1", "#f59e0b", "#ef4444"];

const Analytics = () => {
  const navigate = useNavigate();
  const { user, signOut, isAdmin, hasPermission } = useAuth();
  
  const handleSignOut = async () => {
    await signOut();
    toast.success("تم تسجيل الخروج بنجاح");
  };

  // Analytics hooks
  const [movieDays, setMovieDays] = useState(7);
  const { data: totalClicks, isLoading: loadingTotal } = useTotalClicks();
  const { data: uniqueVisitors, isLoading: loadingVisitors } = useUniqueVisitors();
  const { data: clicksByCinema, isLoading: loadingCinema } = useClicksByCinema();
  const { data: topMovies, isLoading: loadingMovies } = useTopMoviesDetailed(5, movieDays);
  const { refetch: fetchExportData, isFetching: isExporting } = useExportAnalytics();

  // Export to CSV
  const handleExportCSV = async () => {
    try {
      const result = await fetchExportData();
      if (!result.data) {
        toast.error("حدث خطأ في جلب البيانات");
        return;
      }

      const { totalClicks: exportTotalClicks, uniqueVisitors: exportUniqueVisitors, clicks } = result.data;
      
      // Create CSV content
      let csv = "تقرير أداء شريط\n";
      csv += `تاريخ التقرير: ${new Date().toLocaleDateString("ar-EG")}\n\n`;
      csv += `إجمالي التحويلات,${exportTotalClicks}\n`;
      csv += `الزوار الفريدون,${exportUniqueVisitors}\n\n`;
      csv += "تفاصيل النقرات\n";
      csv += "الفيلم,السينما,الفرع,التاريخ,الوقت\n";
      
      clicks.forEach((click) => {
        const clickDate = new Date(click.clicked_at);
        csv += `"${click.movie_title || ""}","${click.cinema_name || ""}","${click.branch || ""}","${clickDate.toLocaleDateString("ar-EG")}","${click.show_time || ""}"\n`;
      });
      
      // Download file
      const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `تقرير_شريط_${new Date().toISOString().split("T")[0]}.csv`;
      link.click();
      
      toast.success("تم تحميل التقرير بنجاح");
    } catch (error) {
      console.error("Export error:", error);
      toast.error("حدث خطأ في تصدير البيانات");
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* الهيدر */}
      <header className="border-b border-border bg-card">
        <div className="container py-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate("/")}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary transition-colors hover:bg-muted"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-2xl font-bold">لوحة التحكم</h1>
                
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isAdmin && (
                <Button
                  onClick={handleExportCSV}
                  disabled={isExporting}
                  size="sm"
                  className="gap-2 bg-primary hover:bg-primary/90"
                >
                  <Download className="h-4 w-4" />
                  <span className="hidden sm:inline">{isExporting ? "جاري التحميل..." : "تحميل التقرير"}</span>
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-destructive"
                onClick={handleSignOut}
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {hasPermission("banners") && (
              <Button variant="outline" size="sm" className="gap-2" onClick={() => navigate("/admin/banners")}>
                <Image className="h-4 w-4" />
                البانرات
              </Button>
            )}
            {hasPermission("cinemas") && (
              <Button variant="outline" size="sm" className="gap-2" onClick={() => navigate("/admin/cinemas")}>
                <MapPin className="h-4 w-4" />
                السينمات
              </Button>
            )}
            {hasPermission("movies") && (
              <Button variant="outline" size="sm" className="gap-2" onClick={() => navigate("/admin/movies")}>
                <Film className="h-4 w-4" />
                الأفلام
              </Button>
            )}
            {isAdmin && (
              <Button variant="outline" size="sm" className="gap-2" onClick={() => navigate("/admin/users")}>
                <Shield className="h-4 w-4" />
                الصلاحيات
              </Button>
            )}
            {isAdmin && (
              <Button variant="outline" size="sm" className="gap-2" onClick={() => navigate("/admin/prices")}>
                <Ticket className="h-4 w-4" />
                الاسعار
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="container space-y-6 py-6">
        {isAdmin ? (
        <>
        {/* البطاقات الرئيسية */}
        <div className="grid gap-4 sm:grid-cols-2">
          {/* إجمالي التحويلات */}
          <Card className="card-cinema border-primary/30">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <TrendingUp className="h-5 w-5 text-primary" />
                إجمالي التحويلات
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-5xl font-extrabold text-gradient-gold">
                {loadingTotal ? "..." : totalClicks?.toLocaleString("ar-EG")}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                عدد مرات الضغط على روابط الحجز
              </p>
            </CardContent>
          </Card>

          {/* الزوار الفريدون */}
          <Card className="card-cinema border-primary/30">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Users className="h-5 w-5 text-primary" />
                الزوار الفريدون
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-5xl font-extrabold text-gradient-gold">
                {loadingVisitors ? "..." : uniqueVisitors?.toLocaleString("ar-EG")}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                عدد الأشخاص الذين زاروا الموقع
              </p>
            </CardContent>
          </Card>
        </div>

        {/* التحويلات حسب السينما */}
        <Card className="card-cinema">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Building2 className="h-5 w-5 text-primary" />
              توزيع النقرات حسب السينما
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loadingCinema ? (
              <div className="flex h-64 items-center justify-center">جاري التحميل...</div>
            ) : clicksByCinema && clicksByCinema.length > 0 ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={clicksByCinema}>
                    <XAxis 
                      dataKey="name" 
                      tick={{ fill: "hsl(45 10% 95%)", fontSize: 11 }}
                      interval={0}
                      textAnchor="middle"
                      height={40}
                    />
                    <YAxis tick={{ fill: "hsl(45 10% 95%)", fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(0 0% 8%)",
                        border: "1px solid hsl(0 0% 20%)",
                        borderRadius: "8px",
                        direction: "rtl",
                      }}
                      formatter={(value: number) => [value.toLocaleString("ar-EG"), "نقرات"]}
                    />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      {clicksByCinema.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-64 items-center justify-center text-muted-foreground">
                لا توجد بيانات بعد
              </div>
            )}
          </CardContent>
        </Card>

        {/* قائمة الأفلام الأكثر طلباً */}
        <Card className="card-cinema">
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Film className="h-5 w-5 text-primary" />
                الأفلام الأكثر طلباً (أعلى 5)
              </CardTitle>
              <div className="flex gap-1">
                {[
                  { label: "٧ أيام", value: 7 },
                  { label: "٣٠ يوم", value: 30 },
                  { label: "الكل", value: 9999 },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setMovieDays(opt.value)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-all border ${
                      movieDays === opt.value
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-secondary/50 border-border text-muted-foreground hover:border-primary/50"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loadingMovies ? (
              <div className="flex h-40 items-center justify-center">جاري التحميل...</div>
            ) : topMovies && topMovies.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">#</TableHead>
                    <TableHead className="text-right">اسم الفيلم</TableHead>
                    <TableHead className="text-center">عدد النقرات</TableHead>
                    <TableHead className="text-center">السينمات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topMovies.map((movie, index) => (
                    <TableRow key={movie.title}>
                      <TableCell className="font-bold text-primary">
                        {(index + 1).toLocaleString("ar-EG")}
                      </TableCell>
                      <TableCell className="font-medium">{movie.title}</TableCell>
                      <TableCell className="text-center font-bold text-gradient-gold">
                        {movie.clicks.toLocaleString("ar-EG")}
                      </TableCell>
                      <TableCell className="text-center text-muted-foreground">
                        {movie.cinemaCount.toLocaleString("ar-EG")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="flex h-40 items-center justify-center text-muted-foreground">
                لا توجد بيانات بعد
              </div>
            )}
          </CardContent>
        </Card>
        </>
        ) : (
          <div className="flex h-40 items-center justify-center text-muted-foreground">
            <p>مرحباً! استخدم الأزرار أعلاه للوصول إلى الأقسام المتاحة لك.</p>
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
};

export default Analytics;
